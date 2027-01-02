"""
===========================================================================
PYROFUEL AUTONOMOUS CRYPTO FUTURES TRADER v3.0
===========================================================================
FULL UNIVERSE SCANNER + 100% BINANCE FUTURES EXECUTION ENGINE

Autonomous background agent that:
1. Fetches FULL Binance Futures universe dynamically (~200+ pairs)
2. Smart-ranks all coins by opportunity score (vol, momentum, range)
3. Scans top movers through 5-Layer AI Pipeline every cycle
4. CORE major coins ALWAYS scanned regardless of rank
5. If APPROVED trade found → EXECUTES ON BINANCE FUTURES (20x ISOLATED)
6. Full futures control: Leverage (20x), Margin Type (ISOLATED), Order Type, TP/SL
7. Updates shared JSON database for Bloomberg Dashboard
8. Currency conversion: Real-time USD & IDR valuations

BINANCE EXECUTION:
- Fixed 20x ISOLATED leverage (user mandate)
- Risk-fractional sizing (2% probation, 5% standard)
- Open position via MARKET/LIMIT order
- Auto place TP + SL hard-capped at 2.5%
- All execution logged to results/execution_log.json
==========================================================================
"""
import os
import sys
import math
import json
import time
import uuid
import queue
import asyncio
import logging
import threading
import requests
from datetime import datetime, timezone, timedelta
from concurrent.futures import ThreadPoolExecutor, as_completed

from state_io import CorruptedStateError, atomic_write_json, get_file_lock, read_json_safe

logger = logging.getLogger(__name__)

try:
    import bootstrap_credentials
    bootstrap_credentials.bootstrap()
except Exception:
    pass

if hasattr(sys.stdout, 'reconfigure'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
if hasattr(sys.stderr, 'reconfigure'):
    try:
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

from pipeline import (
    run_5_layer_pipeline,
    load_env,
    RESULTS_DIR,
    get_trading_config,
    save_trading_config,
    call_ai as _pipeline_call_ai,
)
call_ai = _pipeline_call_ai
from multi_agent_committee import run_multi_agent_committee, get_active_thesis
from market_data import (
    CRYPTO_FUTURES_WATCHLIST,
    get_full_universe,
    get_top_movers,
    get_universe_summary,
    get_market_indicators_fast,
    get_fx_info,
    convert_usd_to_idr,
    convert_idr_to_usd,
    rank_universe_by_opportunity,
    get_binance_24h_tickers,
)
from binance_futures import BinanceFuturesClient

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATE_FILE = os.path.join(RESULTS_DIR, "autotrader_state.json")
POSITIONS_FILE = os.path.join(RESULTS_DIR, "active_positions.json")
QUICK_SCREEN_FILE = os.path.join(RESULTS_DIR, "quick_screen.json")
UNIVERSE_FILE = os.path.join(RESULTS_DIR, "universe_state.json")
EXECUTION_LOG_FILE = os.path.join(RESULTS_DIR, "execution_log.json")

ENV = load_env()
TELEGRAM_TOKEN = ENV.get("TELEGRAM_BOT_TOKEN", "").strip()
TELE_API = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}"

# === BINANCE FUTURES CLIENT ===
binance_client = None

def get_binance_client():
    """Initialize Binance Futures client if API keys are configured"""
    global binance_client
    if binance_client is not None:
        return binance_client
    current_env = load_env()
    ak = current_env.get("BINANCE_API_KEY", "").strip()
    sk = current_env.get("BINANCE_API_SECRET", "").strip()
    if ak and sk:
        binance_client = BinanceFuturesClient(api_key=ak, api_secret=sk)
        print(f"[BINANCE] ✅ Binance Futures Engine initialized ({ak[:8]}...)", flush=True)
        return binance_client
    return None

# === CONFIG (read from schema-validated file, user can change via Telegram /limit) ===
def _get_config():
    return get_trading_config()


def _load_positions_safe(strict: bool = True) -> list:
    data = read_json_safe(
        POSITIONS_FILE,
        default=[],
        strict_on_corrupt=strict,
        expected_type=list,
    )
    return list(data) if isinstance(data, list) else []


def _save_positions_merged(updated_positions: list) -> list:
    """
    Hold POSITIONS_FILE RLock, reload latest disk positions, merge entries by `id`
    (never regressing a non-OPEN closed status back to OPEN), and write atomically.
    """
    with get_file_lock(POSITIONS_FILE):
        disk_positions = read_json_safe(
            POSITIONS_FILE,
            default=[],
            strict_on_corrupt=True,
            expected_type=list,
        )
        merged = list(disk_positions) if isinstance(disk_positions, list) else []
        idx_by_id = {}
        for idx, item in enumerate(merged):
            if isinstance(item, dict) and item.get("id"):
                idx_by_id[item["id"]] = idx

        for item in updated_positions:
            if not isinstance(item, dict):
                continue
            pid = item.get("id")
            if pid and pid in idx_by_id:
                idx = idx_by_id[pid]
                existing = merged[idx]
                if existing.get("status") != "OPEN" and item.get("status") == "OPEN":
                    continue
                merged[idx] = item
            else:
                if pid:
                    idx_by_id[pid] = len(merged)
                merged.append(item)

        atomic_write_json(POSITIONS_FILE, merged, make_bak=True)
        return merged

# Default state
state = {
    "is_running": True,
    "scan_interval_sec": 300,       # 5 min full AI pipeline cycle
    "quick_screen_interval_sec": 60, # 60 sec quick technical screen
    "last_scan_time": None,
    "last_quick_screen_time": None,
    "total_scans_done": 0,
    "total_quick_screens": 0,
    "signals_approved_count": 0,
    "signals_rejected_count": 0,
    "active_positions_count": 0,
    "universe_size": 0,
    "coins_scanned_this_cycle": 0,
    "recent_signals": [],
    "quick_alerts": [],
    "mode": "FULL_UNIVERSE"  # FULL_UNIVERSE or CORE_ONLY
}

def load_state():
    global state
    with get_file_lock(STATE_FILE):
        saved = read_json_safe(STATE_FILE, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(saved, dict):
            # Merge anti-stuck cooldown dicts keeping the newest timestamp per symbol so external writes never wipe memory!
            mem_rj_ts = dict(state.get("recent_reject_ts") or {})
            mem_rj_sk = dict(state.get("recent_reject_streak") or {})
            mem_sl_cd = dict(state.get("symbol_sl_cooldowns") or {})
            state.update(saved)
            for k_map, mem_d in (
                ("recent_reject_ts", mem_rj_ts),
                ("symbol_sl_cooldowns", mem_sl_cd),
            ):
                merged = dict(state.get(k_map) or {})
                for sym_k, ts_v in mem_d.items():
                    if float(ts_v or 0.0) > float(merged.get(sym_k) or 0.0):
                        merged[sym_k] = ts_v
                if merged:
                    state[k_map] = merged
            if mem_rj_sk:
                merged_sk = dict(state.get("recent_reject_streak") or {})
                for sym_k, sk_v in mem_rj_sk.items():
                    if int(sk_v or 0) > int(merged_sk.get(sym_k) or 0):
                        merged_sk[sym_k] = sk_v
                state["recent_reject_streak"] = merged_sk
    return state

def _get_tp1_partial_frac(cfg: dict, default: float = 0.0) -> float:
    """Read tp1_partial_close_pct without coercing explicit 0.0 (clean full Maker TP2 mode) to a truthy fallback."""
    cfg_d = cfg if isinstance(cfg, dict) else {}
    sn_d = cfg_d.get("sniper_75_mode") if isinstance(cfg_d.get("sniper_75_mode"), dict) else {}
    raw = sn_d.get("tp1_partial_close_pct")
    if raw is None:
        raw = cfg_d.get("tp1_partial_close_pct")
    if raw is None:
        return float(default)
    try:
        return max(0.0, min(1.0, float(raw)))
    except (TypeError, ValueError):
        return float(default)


def sync_control_flags_from_disk():
    """Reload authoritative user control flags (is_running, mode, intervals) without clobbering runtime counters."""
    global state
    disk = read_json_safe(STATE_FILE, default=None, strict_on_corrupt=False, expected_type=dict)
    if isinstance(disk, dict):
        for k in ("is_running", "mode", "scan_interval_sec", "quick_screen_interval_sec"):
            if k in disk:
                state[k] = disk[k]
    return bool(state.get("is_running", True))

def save_state():
    try:
        with get_file_lock(STATE_FILE):
            # Preserve authoritative user toggle written externally (e.g. via Web UI or Telegram)
            disk = read_json_safe(STATE_FILE, default=None, strict_on_corrupt=False, expected_type=dict)
            if isinstance(disk, dict) and "is_running" in disk:
                disk_ts = str(disk.get("control_updated_at") or "")
                mem_ts = str(state.get("control_updated_at") or "")
                if disk_ts >= mem_ts:
                    state["is_running"] = disk["is_running"]
                    if disk_ts:
                        state["control_updated_at"] = disk_ts
            atomic_write_json(STATE_FILE, state)
    except Exception as exc:
        logger.warning("save_state error: %s", exc)


# === NON-BLOCKING TELEGRAM QUEUE WORKER (Zero loop stall, no polling getUpdates) ===
_TG_QUEUE = queue.Queue(maxsize=200)
_TG_WORKER_STARTED = False
_TG_WORKER_LOCK = threading.Lock()


_TG_SESSION = requests.Session()
try:
    from requests.adapters import HTTPAdapter as _AT_HTTPAdapter
    _at_adp = _AT_HTTPAdapter(pool_connections=16, pool_maxsize=16, max_retries=0)
    _TG_SESSION.mount("https://", _at_adp)
    _TG_SESSION.mount("http://", _at_adp)
except Exception:
    pass
_REAL_AT_REQUESTS_GET = requests.get


def _at_pooled_get(url, **kwargs):
    if requests.get is _REAL_AT_REQUESTS_GET:
        try:
            return _TG_SESSION.get(url, **kwargs)
        except requests.exceptions.ConnectionError:
            time.sleep(0.25)
            return _TG_SESSION.get(url, **kwargs)
    return requests.get(url, **kwargs)


def _telegram_sender_loop():
    while True:
        item = _TG_QUEUE.get()
        try:
            url, payload = item
            last_exc = None
            for attempt in range(3):
                try:
                    _TG_SESSION.post(url, json=payload, timeout=10)
                    last_exc = None
                    break
                except (requests.exceptions.ConnectionError, requests.exceptions.Timeout) as exc:
                    last_exc = exc
                    if attempt < 2:
                        time.sleep(0.8 * (attempt + 1))
            if last_exc is not None:
                print(f"[TELEGRAM ASYNC ERROR] {last_exc}", flush=True)
        except Exception as e:
            print(f"[TELEGRAM ASYNC ERROR] {e}", flush=True)
        finally:
            try:
                _TG_QUEUE.task_done()
            except Exception:
                pass


def _ensure_telegram_worker():
    global _TG_WORKER_STARTED
    if _TG_WORKER_STARTED:
        return
    with _TG_WORKER_LOCK:
        if not _TG_WORKER_STARTED:
            t = threading.Thread(target=_telegram_sender_loop, name="tg-async-sender", daemon=True)
            t.start()
            _TG_WORKER_STARTED = True


def send_telegram(text, reply_markup=None):
    if not TELEGRAM_TOKEN:
        return
    chat_ids = set()
    cid_file = os.path.join(BASE_DIR, "last_chat_id.txt")
    if os.path.exists(cid_file):
        try:
            with open(cid_file, "r", encoding="utf-8") as f:
                cid = f.read().strip()
                if cid:
                    chat_ids.add(int(cid))
        except Exception:
            pass
    env_cid = ENV.get("TELEGRAM_CHAT_ID", "").strip()
    if env_cid:
        try:
            chat_ids.add(int(env_cid))
        except Exception:
            pass
    if not chat_ids:
        return

    _ensure_telegram_worker()
    url = f"{TELE_API}/sendMessage"
    for cid in chat_ids:
        payload = {"chat_id": cid, "text": text, "parse_mode": "HTML"}
        if reply_markup:
            payload["reply_markup"] = reply_markup
        try:
            _TG_QUEUE.put_nowait((url, payload))
        except queue.Full:
            try:
                _TG_QUEUE.get_nowait()
                _TG_QUEUE.put_nowait((url, payload))
            except Exception:
                pass


# === HARD RISK BREAKER, RUNTIME HEALTH, NON-BLOCKING AI & REALTIME WS ===
_DEFAULT_RESULTS_DIR = RESULTS_DIR
RISK_BREAKER_FILE = os.path.join(RESULTS_DIR, "risk_breaker_state.json")
DEGRADED_STRAT_FILE = os.path.join(RESULTS_DIR, "degraded_strategies.json")
SHIELD_STATE_FILE = os.path.join(RESULTS_DIR, "shield_state.json")


def _get_shield_state_path() -> str:
    """Resolve shield_state.json respecting SHIELD_STATE_FILE, RESULTS_DIR, or RISK_BREAKER_FILE test patches."""
    default_sh = os.path.join(_DEFAULT_RESULTS_DIR, "shield_state.json")
    if SHIELD_STATE_FILE != default_sh:
        return SHIELD_STATE_FILE
    if RESULTS_DIR != _DEFAULT_RESULTS_DIR:
        return os.path.join(RESULTS_DIR, "shield_state.json")
    brk_dir = os.path.dirname(RISK_BREAKER_FILE)
    if brk_dir and os.path.normcase(os.path.abspath(brk_dir)) != os.path.normcase(os.path.abspath(_DEFAULT_RESULTS_DIR)):
        return os.path.join(brk_dir, "shield_state.json")
    return default_sh


def _resolve_strategy_pod_id(obj: "dict | None", fallback: str = "AI_SETUP") -> str:
    """Canonical per-pod strategy key (prefers exact quant_primary_id, falls back to setup_name)."""
    if isinstance(obj, dict):
        qp = str(obj.get("quant_primary_id") or "").strip()
        if qp and qp.upper() not in ("NONE", "N/A", "NULL"):
            return qp
        sn = str(obj.get("setup_name") or obj.get("strategy_id") or "").strip()
        if sn and sn.upper() not in ("NONE", "N/A", "NULL"):
            return sn
    return str(fallback or "AI_SETUP")


def _check_black_swan_shield_safe(
    cfg: "dict | None" = None,
    bn_client=None,
    allow_network: bool = True,
    notify: bool = True,
) -> dict:
    """Evaluate Real-Time BTC Black-Swan Shock Shield (v7.1) without leaking network calls into offline unit tests."""
    cfg_use = cfg if isinstance(cfg, dict) else _get_config()
    try:
        from risk.shields import evaluate_btc_black_swan_shock, fetch_live_btc_shock_moves

        m15, m1h = None, None
        is_real_bn = bool(
            allow_network
            and bn_client is not None
            and type(bn_client) is BinanceFuturesClient
        )
        if is_real_bn:
            m15, m1h = fetch_live_btc_shock_moves(ttl_sec=45.0)
        res = evaluate_btc_black_swan_shock(
            btc_15m_pct=m15,
            btc_1h_pct=m1h,
            config=cfg_use,
            state_path=_get_shield_state_path(),
            persist=True,
        )
        if notify and res.get("triggered_now"):
            try:
                _sh_cfg = cfg_use.get("institutional_shields") if isinstance(cfg_use.get("institutional_shields"), dict) else {}
                _cd_h = float(_sh_cfg.get("black_swan_cooldown_hours", 4.0) or 4.0)
                send_telegram(
                    f"⚡ <b>[BTC BLACK-SWAN SHOCK SHIELD AKTIF]</b>\n\n"
                    f"🚨 Deteksi: <code>{res.get('reason')}</code>\n"
                    f"📊 BTC Live Move: 15m <b>{res.get('btc_15m_pct', 0.0):+.2f}%</b> | 1H <b>{res.get('btc_1h_pct', 0.0):+.2f}%</b>\n"
                    f"🛡️ Entry baru Engine #1 (CTA) & Engine #2 (ResMom Live) dibekukan <b>{_cd_h:.1f} jam</b>.\n"
                    f"🔒 Hard SL posisi aktif di Binance tetap terpasang penuh."
                )
            except Exception:
                pass
        return res
    except Exception as exc:
        logger.debug("Black-Swan Shock Shield check skipped: %s", exc)
        return {"active": False, "triggered_now": False, "reason": "", "remaining_min": 0.0}
_WS_WAKEUP_EVENT = threading.Event()
_LIVE_MARK_PRICES = {}
_LIVE_MARK_LOCK = threading.Lock()
_WS_WORKER_STARTED = False
_WS_WORKER_LOCK = threading.Lock()

_ERROR_ALERT_LOCK = threading.Lock()
_ERROR_ALERT_TIMESTAMPS = {}

_RUNTIME_HEALTH_LOCK = threading.Lock()
_RUNTIME_HEALTH = {
    "boot_ts": time.time(),
    "last_api_ok_ts": 0.0,
    "last_api_err_ts": 0.0,
    "ws_last_msg_ts": 0.0,
    "last_scan_ts": 0.0,
    "last_monitor_ts": 0.0,
    "last_ws_reconnect_ts": 0.0,
}

_MONITOR_LOCK = threading.RLock()
_MONITOR_AI_LOCK = threading.Lock()
_MONITOR_AI_EXECUTOR = None
_MONITOR_AI_FUTURES = {}
_MONITOR_AI_CACHE = {}

_DECIDE_ENGINE_LOCK = threading.Lock()
_CACHED_DECIDE_ENGINE = None

_TICKERS_24H_CACHE_LOCK = threading.Lock()
_TICKERS_24H_CACHE = {"ts": 0.0, "data": []}
_TICKERS_24H_TTL_SEC = 60.0
_LAST_SHADOW_PROMOTE_TS = 0.0


def _round_price_dyn(px: float, bn_client=None, pair: str = None) -> float:
    """Dynamic tick/magnitude-aware price rounding that never collapses sub-cent (<$0.01) prices."""
    val = float(px or 0.0)
    if val <= 0.0 or not math.isfinite(val):
        return 0.0
    if bn_client is not None and pair and hasattr(bn_client, "format_price"):
        try:
            if not _is_unmocked_bf_method(bn_client, "format_price"):
                fmt_px = float(bn_client.format_price(pair, val) or 0.0)
                if fmt_px > 0.0:
                    return fmt_px
        except Exception:
            pass
    av = abs(val)
    if av < 0.0001:
        return round(val, 10)
    if av < 0.01:
        return round(val, 8)
    return round(val, 6)


def _get_cached_binance_24h_tickers(force_refresh: bool = False) -> list:
    """60-second TTL cached wrapper around get_binance_24h_tickers() to cut API weight by >85%."""
    if hasattr(get_binance_24h_tickers, "assert_called") or hasattr(get_binance_24h_tickers, "return_value"):
        return get_binance_24h_tickers()
    now = time.time()
    with _TICKERS_24H_CACHE_LOCK:
        if (not force_refresh) and _TICKERS_24H_CACHE["data"] and (now - _TICKERS_24H_CACHE["ts"]) < _TICKERS_24H_TTL_SEC:
            return list(_TICKERS_24H_CACHE["data"])
    data = get_binance_24h_tickers()
    if data:
        with _TICKERS_24H_CACHE_LOCK:
            _TICKERS_24H_CACHE["ts"] = now
            _TICKERS_24H_CACHE["data"] = list(data)
    return data or []


def _get_decide_engine():
    """Return a single cached AIDecisionEngine instance (never instantiated inside _MONITOR_LOCK)."""
    global _CACHED_DECIDE_ENGINE
    if _CACHED_DECIDE_ENGINE is None:
        with _DECIDE_ENGINE_LOCK:
            if _CACHED_DECIDE_ENGINE is None:
                from ai.decide import AIDecisionEngine
                _CACHED_DECIDE_ENGINE = AIDecisionEngine()
    return _CACHED_DECIDE_ENGINE


def _canonical_bandit_context(setup_or_strat: str, stat_regime: str) -> tuple:
    """Canonical (setup, stat_regime) key pair shared identically by bandit.update() and bandit.rank_candidates()."""
    s_norm = str(setup_or_strat or "AI_SETUP").strip().upper()
    r_norm = str(stat_regime or "NORMAL").strip().upper()
    return s_norm, r_norm


def _get_monitor_ai_executor() -> ThreadPoolExecutor:
    """Return bounded singleton ThreadPoolExecutor(max_workers=2) for async monitor LLM/news tasks."""
    global _MONITOR_AI_EXECUTOR
    if _MONITOR_AI_EXECUTOR is None:
        with _MONITOR_AI_LOCK:
            if _MONITOR_AI_EXECUTOR is None:
                _MONITOR_AI_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="monitor-ai")
    return _MONITOR_AI_EXECUTOR


def _alert_error_rate_limited(key: str, message: str, cooldown_sec: float = 300.0, level: str = "error") -> bool:
    """Log an operational error cleanly and emit a rate-limited Telegram critical alert."""
    log_fn = getattr(logger, str(level or "error").lower(), logger.error)
    log_fn("[%s] %s", key, message)

    now = time.time()
    should_send = False
    with _ERROR_ALERT_LOCK:
        last_ts = float(_ERROR_ALERT_TIMESTAMPS.get(key, 0.0) or 0.0)
        if last_ts <= 0.0 or now < last_ts or (now - last_ts) >= float(cooldown_sec):
            _ERROR_ALERT_TIMESTAMPS[key] = now
            should_send = True

    if should_send:
        try:
            send_telegram(f"⚠️ <b>[BOT ALERT: {key}]</b>\n{message}")
        except Exception as tg_exc:
            logger.debug("send_telegram failed during _alert_error_rate_limited(%s): %s", key, tg_exc)
    return should_send


def update_runtime_health(**kwargs) -> dict:
    """Update thread-safe runtime telemetry timestamps used by HeartbeatWorker."""
    with _RUNTIME_HEALTH_LOCK:
        for k, v in kwargs.items():
            if v is not None:
                _RUNTIME_HEALTH[k] = v
        return dict(_RUNTIME_HEALTH)


def compute_heartbeat_status(now: float = None, bn_client=None) -> str:
    """Compute honest dynamic heartbeat status (HEALTHY / RATE_LIMITED / DEGRADED_API / MONITOR_STALLED / SCAN_STALLED / PAUSED)."""
    now_ts = float(now if now is not None else time.time())
    with _RUNTIME_HEALTH_LOCK:
        snap = dict(_RUNTIME_HEALTH)

    last_api_ok_ts = float(snap.get("last_api_ok_ts") or 0.0)
    last_api_err_ts = float(snap.get("last_api_err_ts") or 0.0)
    last_scan_ts = float(snap.get("last_scan_ts") or 0.0)
    last_monitor_ts = float(snap.get("last_monitor_ts") or 0.0)

    client = bn_client if bn_client is not None else binance_client
    if client is not None:
        rl_until = float(getattr(client, "_rate_limit_until_ts", 0.0) or 0.0)
        if rl_until > now_ts:
            return "RATE_LIMITED"

    if last_api_err_ts > last_api_ok_ts and (last_api_ok_ts <= 0.0 or (now_ts - last_api_ok_ts) >= 30.0):
        return "DEGRADED_API"

    if last_monitor_ts > 0.0 and (now_ts - last_monitor_ts) > 120.0:
        return "MONITOR_STALLED"

    if not bool(state.get("is_running", True)) or str(state.get("status", "")).upper() == "PAUSED":
        return "PAUSED"

    if not bool(state.get("all_in_monitoring_mode", False)):
        scan_interval = max(60.0, float(state.get("scan_interval_sec", 300) or 300.0))
        if last_scan_ts > 0.0 and (now_ts - last_scan_ts) > max(600.0, scan_interval * 2.0):
            return "SCAN_STALLED"

    return "HEALTHY"


class HeartbeatWorker:
    """Dedicated daemon heartbeat thread writing results/heartbeat.json atomically every 30s."""

    def __init__(
        self,
        interval_sec: float = 30.0,
        heartbeat_path: str = None,
        open_positions_fn=None,
        status_fn=None,
    ):
        self.interval_sec = max(0.02, float(interval_sec or 30.0))
        self.heartbeat_path = heartbeat_path
        self.open_positions_fn = open_positions_fn
        self.status_fn = status_fn
        self._stop_event = threading.Event()
        self._thread = None
        self._lock = threading.Lock()

    def build_payload(self) -> dict:
        now_ts = time.time()
        open_count = 0
        try:
            if self.open_positions_fn is not None:
                open_count = int(self.open_positions_fn() or 0)
            else:
                pos_list = _load_positions_safe(strict=False)
                open_count = len([p for p in pos_list if isinstance(p, dict) and p.get("status") == "OPEN"])
        except Exception as exc:
            logger.debug("HeartbeatWorker open position count fallback: %s", exc)
            open_count = 0

        with _RUNTIME_HEALTH_LOCK:
            snap = dict(_RUNTIME_HEALTH)

        ws_last = float(snap.get("ws_last_msg_ts") or 0.0)
        ws_active = bool(_WS_WORKER_STARTED) or (ws_last > 0.0 and (now_ts - ws_last) < 120.0)
        status_str = (
            self.status_fn(now_ts)
            if self.status_fn is not None
            else compute_heartbeat_status(now=now_ts)
        )
        return {
            "timestamp": now_ts,
            "utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "pid": os.getpid(),
            "boot_ts": float(snap.get("boot_ts") or 0.0),
            "last_api_ok_ts": float(snap.get("last_api_ok_ts") or 0.0),
            "last_api_err_ts": float(snap.get("last_api_err_ts") or 0.0),
            "ws_last_msg_ts": ws_last,
            "last_scan_ts": float(snap.get("last_scan_ts") or 0.0),
            "last_monitor_ts": float(snap.get("last_monitor_ts") or 0.0),
            "open_positions": int(open_count),
            "ws_active": bool(ws_active),
            "status": str(status_str),
        }

    def write_once(self) -> bool:
        try:
            path = self.heartbeat_path or os.path.join(RESULTS_DIR, "heartbeat.json")
            payload = self.build_payload()
            atomic_write_json(path, payload, make_bak=False)
            return True
        except Exception as exc:
            logger.warning("HeartbeatWorker write failed: %s", exc)
            return False

    def _run(self) -> None:
        while not self._stop_event.is_set():
            self.write_once()
            self._stop_event.wait(self.interval_sec)

    def start(self):
        with self._lock:
            if self._thread is not None and self._thread.is_alive():
                return self
            self._stop_event.clear()
            self._thread = threading.Thread(target=self._run, name="heartbeat-worker", daemon=True)
            self._thread.start()
        return self

    def stop(self, timeout: float = 2.0) -> None:
        self._stop_event.set()
        with self._lock:
            t = self._thread
        if t is not None and t.is_alive():
            t.join(timeout=timeout)

    def is_alive(self) -> bool:
        t = self._thread
        return bool(t is not None and t.is_alive())


def _norm_pos_side(item: dict) -> str:
    """Normalize Binance positionSide / direction ('LONG', 'SHORT', or 'BOTH')."""
    if not isinstance(item, dict):
        return "BOTH"
    ps = str(item.get("position_side") or item.get("positionSide") or "").upper().strip()
    if ps in ("LONG", "SHORT"):
        return ps
    # Check explicit direction BEFORE numeric amount: BinanceFuturesClient.get_positions()
    # stores unsigned abs(amt) in `position_amount` alongside `position_side="BOTH"`.
    d = str(item.get("direction") or "").upper().strip()
    if d in ("LONG", "SHORT"):
        return d
    # Fallback for raw Binance /fapi/v2/positionRisk payloads that only have signed `positionAmt`.
    amt_raw = item.get("positionAmt")
    if amt_raw is None:
        amt_raw = item.get("position_amount")
    if amt_raw is not None:
        try:
            amt_f = float(amt_raw)
            if amt_f > 0:
                return "LONG"
            if amt_f < 0:
                return "SHORT"
        except (TypeError, ValueError):
            pass
    return "BOTH"


def _get_open_ws_mark_streams() -> list:
    """Build sorted unique `<pair>@markPrice@1s` WS stream names from current OPEN positions."""
    try:
        cur_p = _load_positions_safe(strict=False)
    except Exception as exc:
        logger.debug("_get_open_ws_mark_streams load failed: %s", exc)
        return []
    streams = []
    seen = set()
    for p in (cur_p or []):
        if not isinstance(p, dict) or p.get("status") != "OPEN":
            continue
        bp = (p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).strip().lower()
        if bp:
            s_name = f"{bp}@markPrice@1s"
            if s_name not in seen:
                seen.add(s_name)
                streams.append(s_name)
    return streams


def _reconcile_after_ws_reconnect(bn_client, reason: str = "WS_RECONNECT") -> dict:
    """Trigger immediate REST position & SL/algo reconcile after WebSocket reconnect or listenKeyExpired."""
    update_runtime_health(last_ws_reconnect_ts=time.time())
    _WS_WAKEUP_EVENT.set()
    try:
        positions = monitor_and_update_positions()
        open_cnt = len([p for p in (positions or []) if isinstance(p, dict) and p.get("status") == "OPEN"])
        logger.info("WS post-reconnect reconcile (%s) completed: open_positions=%d", reason, open_cnt)
        return {"reconciled": True, "reason": str(reason), "open_positions": open_cnt}
    except Exception as exc:
        _alert_error_rate_limited("WS_RECONCILE_ERR", f"WS reconnect reconcile ({reason}) failed: {exc}", cooldown_sec=180.0)
        return {"reconciled": False, "reason": str(reason), "error": str(exc)}


def _get_vault_instance(initial_equity: float = 0.0, cfg: dict = None):
    """Return singleton ProfitRatchetVault respecting patched RESULTS_DIR & trading_config.json vault params."""
    import risk.vault as rv

    cfg_use = cfg if isinstance(cfg, dict) else _get_config()
    pv_cfg = cfg_use.get("profit_vault") if isinstance(cfg_use.get("profit_vault"), dict) else {}
    hwm_step_pct = float(pv_cfg.get("hwm_step_pct", 15.0) or 15.0)
    ratchet_step_frac = max(0.01, hwm_step_pct / 100.0)
    lock_frac = max(0.01, min(0.95, float(pv_cfg.get("lock_fraction", 0.35) or 0.35)))

    default_prod_vault = os.path.normcase(os.path.abspath(os.path.join(BASE_DIR, "results", "vault_state.json")))
    cur_default_vault = os.path.normcase(os.path.abspath(rv.DEFAULT_VAULT_STATE_PATH))
    cur_results_dir = os.path.normcase(os.path.abspath(RESULTS_DIR))
    default_results_dir = os.path.normcase(os.path.abspath(os.path.join(BASE_DIR, "results")))
    state_path = None
    if cur_default_vault == default_prod_vault and cur_results_dir != default_results_dir:
        state_path = os.path.join(RESULTS_DIR, "vault_state.json")
    inst = rv.get_profit_vault(
        initial_equity=float(initial_equity or 0.0),
        state_path=state_path,
        ratchet_step_pct=ratchet_step_frac,
        lock_fraction=lock_frac,
        persist=True,
    )
    inst.ratchet_step_pct = ratchet_step_frac
    inst.lock_fraction = lock_frac
    return inst


def _get_gear_engine_instance(cfg: dict = None):
    """Return AutoGearShiftEngine respecting patched RESULTS_DIR for test isolation."""
    import risk.gears as rg

    cfg_use = cfg if isinstance(cfg, dict) else _get_config()
    cur_results_dir = os.path.normcase(os.path.abspath(RESULTS_DIR))
    default_results_dir = os.path.normcase(os.path.abspath(os.path.join(BASE_DIR, "results")))
    state_path = os.path.join(RESULTS_DIR, "gear_state.json") if cur_results_dir != default_results_dir else rg.DEFAULT_GEAR_STATE_PATH
    return rg.get_gear_engine(config=cfg_use, state_path=state_path, persist=True)


def _get_trade_memory_instance():
    """Return AITradeMemoryEngine respecting patched RESULTS_DIR for test isolation."""
    from ai.trade_memory import get_trade_memory_engine, DEFAULT_AI_MEMORY_PATH

    cur_results_dir = os.path.normcase(os.path.abspath(RESULTS_DIR))
    default_results_dir = os.path.normcase(os.path.abspath(os.path.join(BASE_DIR, "results")))
    mem_path = os.path.join(RESULTS_DIR, "ai_trade_memory.json") if cur_results_dir != default_results_dir else DEFAULT_AI_MEMORY_PATH
    return get_trade_memory_engine(memory_path=mem_path)


def _notify_gear_shift(gear_status: dict) -> None:
    """Send Telegram notification when equity crosses a Gear Shift tier boundary."""
    if not isinstance(gear_status, dict) or not gear_status.get("shifted"):
        return
    arrow = "⬆️ NAIK" if gear_status.get("shift_direction") == "UP" else "⬇️ TURUN"
    sizing_desc = (
        f"ALL-IN {int(round(float(gear_status.get('all_in_balance_fraction', 0.95)) * 100))}%"
        if gear_status.get("sizing_mode") == "ALL_IN"
        else f"RISK FRACTIONAL ({float(gear_status.get('risk_pct', 5.0)):.1f}% risiko/SL)"
    )
    majors_note = "\n• Universe: <b>Top-10 Liquid Majors ONLY</b>" if gear_status.get("majors_only") else ""
    try:
        send_telegram(
            f"⚙️ <b>[SISTEM PINDAH GIGI OTOMATIS — {arrow} KE GIGI {gear_status.get('gear')}]</b>\n"
            f"────────────────────────\n"
            f"🏁 <b>Profil Aktif:</b> <b>{gear_status.get('label', gear_status.get('code'))}</b>\n"
            f"💰 <b>Live Equity:</b> <b>${float(gear_status.get('equity_usdt', 0.0)):,.2f} USDT</b>\n"
            f"⚡ <b>Leverage:</b> <b>{gear_status.get('leverage')}x {gear_status.get('margin_type', 'ISOLATED')}</b>\n"
            f"⚖️ <b>Sizing Mode:</b> <b>{sizing_desc}</b>\n"
            f"🔒 <b>Vault Ratchet:</b> Kunci {int(round(float(gear_status.get('vault_lock_fraction', 0.35)) * 100))}% profit tiap +15% HWM"
            f"{majors_note}\n"
            f"────────────────────────\n"
            f"<i>Ketik <code>/gigi</code> kapan saja untuk cek progres ke gigi berikutnya.</i>"
        )
    except Exception as exc:
        logger.debug("Gear shift Telegram alert skipped: %s", exc)


def load_hard_risk_engine(cfg: dict = None, current_equity: float = None):
    """Load HardRiskEngine + daily trade counter persisted across restarts."""
    from risk.engine import HardRiskEngine

    cfg_raw = dict(cfg or _get_config())
    if "breaker_consecutive_losses" not in cfg_raw and "circuit_breaker_consecutive_losses" in cfg_raw:
        cfg_raw["breaker_consecutive_losses"] = cfg_raw["circuit_breaker_consecutive_losses"]
    vault = _get_vault_instance(initial_equity=float(current_equity or 0.0))
    eng = HardRiskEngine(config=cfg_raw, vault=vault)

    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    daily_trades = 0
    daily_start_ts_ms = 0
    last_loss_ts = 0.0
    with get_file_lock(RISK_BREAKER_FILE):
        try:
            saved = read_json_safe(
                RISK_BREAKER_FILE,
                default=None,
                strict_on_corrupt=True,
                expected_type=dict,
            )
            if isinstance(saved, dict):
                eng.consecutive_losses = int(saved.get("consecutive_losses", 0))
                eng.breaker_until_ts = float(saved.get("breaker_until_ts", 0.0))
                eng.breaker_reason = saved.get("breaker_reason")
                eng.breaker_tripped_by_unrealized = bool(
                    saved.get("breaker_tripped_by_unrealized", str(eng.breaker_reason or "").startswith("UNREALIZED_DRAWDOWN"))
                )
                last_loss_ts = float(saved.get("last_loss_ts", 0.0) or 0.0)
                if saved.get("daily_date") == today_str:
                    daily_trades = int(saved.get("daily_trades_count", 0))
                    eng.daily_start_equity = float(saved.get("daily_start_equity", 0.0))
                    daily_start_ts_ms = int(saved.get("daily_start_ts_ms", 0) or 0)
                eng.current_equity = float(saved.get("current_equity", 0.0))
        except CorruptedStateError as cse:
            print(f"[RISK BREAKER] ❌ {RISK_BREAKER_FILE} corrupt without valid .bak ({cse}) — failing closed.", flush=True)
            eng._corrupt_state = True
            eng.trip_circuit_breaker("RISK_BREAKER_STATE_CORRUPT")

    if current_equity is not None:
        eq_val = max(0.0, float(current_equity))
        if eq_val > 0 and eng.daily_start_equity <= 0:
            eng.daily_start_equity = eq_val
            if daily_start_ts_ms <= 0:
                daily_start_ts_ms = int(time.time() * 1000)
        if eq_val > 0 or eng.daily_start_equity > 0:
            eng.current_equity = eq_val
    eng._daily_date = today_str
    eng._daily_trades_count = daily_trades
    eng._daily_start_ts_ms = daily_start_ts_ms
    eng._last_loss_ts = last_loss_ts
    return eng


def save_hard_risk_engine(eng, daily_trades_delta: int = 0) -> dict:
    """Atomically persist HardRiskEngine circuit breaker + daily trade counter."""
    if getattr(eng, "_corrupt_state", False):
        print(f"[RISK BREAKER] ❌ Refusing to overwrite corrupt {RISK_BREAKER_FILE}.", flush=True)
        return {}
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with get_file_lock(RISK_BREAKER_FILE):
        curr_date = getattr(eng, "_daily_date", today_str)
        cnt = int(getattr(eng, "_daily_trades_count", 0)) if curr_date == today_str else 0
        if daily_trades_delta:
            disk = read_json_safe(RISK_BREAKER_FILE, default=None, strict_on_corrupt=False, expected_type=dict)
            if isinstance(disk, dict):
                if disk.get("daily_date") == today_str:
                    cnt = max(cnt, int(disk.get("daily_trades_count", 0)))
                    disk_dse = float(disk.get("daily_start_equity", 0.0) or 0.0)
                    if disk_dse > 0 and eng.daily_start_equity <= 0:
                        eng.daily_start_equity = disk_dse
                    disk_dts = int(disk.get("daily_start_ts_ms", 0) or 0)
                    if disk_dts > 0 and int(getattr(eng, "_daily_start_ts_ms", 0) or 0) <= 0:
                        eng._daily_start_ts_ms = disk_dts
                # Never let a stale entry-path save clobber a concurrently tripped circuit breaker!
                disk_until = float(disk.get("breaker_until_ts", 0.0) or 0.0)
                if disk_until > float(getattr(eng, "breaker_until_ts", 0.0) or 0.0):
                    eng.breaker_until_ts = disk_until
                    eng.breaker_reason = disk.get("breaker_reason") or eng.breaker_reason
                    eng.consecutive_losses = max(int(eng.consecutive_losses), int(disk.get("consecutive_losses", 0) or 0))
                disk_ll = float(disk.get("last_loss_ts", 0.0) or 0.0)
                if disk_ll > float(getattr(eng, "_last_loss_ts", 0.0) or 0.0):
                    eng._last_loss_ts = disk_ll
        cnt = max(0, cnt + int(daily_trades_delta))
        eng._daily_date = today_str
        eng._daily_trades_count = cnt
        if eng.daily_start_equity > 0 and int(getattr(eng, "_daily_start_ts_ms", 0) or 0) <= 0:
            eng._daily_start_ts_ms = int(time.time() * 1000)

        max_daily = int(_get_config().get("max_daily_trades", 10) or 10)
        daily_dd_pct = 0.0
        if getattr(eng, "daily_start_equity", 0.0) > 0 and (
            getattr(eng, "current_equity", 0.0) > 0
            or str(getattr(eng, "breaker_reason", "") or "").startswith("DAILY_DRAWDOWN")
        ):
            daily_dd_pct = max(0.0, (eng.daily_start_equity - eng.current_equity) / eng.daily_start_equity * 100.0)

        payload = {
            "consecutive_losses": int(eng.consecutive_losses),
            "breaker_consecutive_losses_limit": int(eng.breaker_consecutive_losses),
            "breaker_until_ts": float(eng.breaker_until_ts),
            "breaker_active": bool(eng.is_circuit_breaker_active()),
            "breaker_reason": eng.breaker_reason,
            "breaker_tripped_by_unrealized": bool(getattr(eng, "breaker_tripped_by_unrealized", False)),
            "daily_date": today_str,
            "daily_start_ts_ms": int(getattr(eng, "_daily_start_ts_ms", 0) or 0),
            "last_loss_ts": round(float(getattr(eng, "_last_loss_ts", 0.0) or 0.0), 2),
            "daily_trades_count": cnt,
            "max_daily_trades": max_daily,
            "daily_start_equity": round(float(eng.daily_start_equity), 4),
            "current_equity": round(float(eng.current_equity), 4),
            "daily_dd_pct": round(daily_dd_pct, 2),
            "breaker_daily_dd_limit_pct": float(eng.breaker_daily_dd_pct),
            "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        }
        atomic_write_json(RISK_BREAKER_FILE, payload, make_bak=True)
        return payload


def _start_realtime_ws_worker(bn_client):
    """Start background daemon thread running Binance Futures UserDataStream + markPrice WS via websockets."""
    global _WS_WORKER_STARTED
    if _WS_WORKER_STARTED or bn_client is None:
        return
    with _WS_WORKER_LOCK:
        if _WS_WORKER_STARTED:
            return
        _WS_WORKER_STARTED = True

    def _ws_runner():
        global _WS_WORKER_STARTED
        try:
            try:
                import websockets
                from exec.userstream import UserDataStreamManager
            except Exception as e:
                logger.warning("[WS] websockets/UserDataStreamManager unavailable (%s)", e)
                print(f"[WS] Notice: websockets/UserDataStreamManager unavailable ({e})", flush=True)
                return

            async def _to_thread(fn, *args, **kwargs):
                if hasattr(asyncio, "to_thread"):
                    return await asyncio.to_thread(fn, *args, **kwargs)
                loop_cur = asyncio.get_running_loop()
                return await loop_cur.run_in_executor(None, lambda: fn(*args, **kwargs))

            async def _loop():
                try:
                    mgr = UserDataStreamManager(
                        client=bn_client,
                        reconcile_callback=lambda reason: _reconcile_after_ws_reconnect(bn_client, reason=reason),
                    )
                except TypeError:
                    mgr = UserDataStreamManager(client=bn_client)
                backoff = 2.0
                first_connect_done = False
                while True:
                    try:
                        lk = await _to_thread(mgr.create_listen_key)
                        if not lk:
                            await asyncio.sleep(backoff)
                            backoff = min(30.0, backoff * 1.5)
                            continue

                        subscribed_marks = await _to_thread(_get_open_ws_mark_streams)
                        streams = [lk] + list(subscribed_marks)
                        base_ws = "wss://stream.binancefuture.com" if getattr(bn_client, "testnet", False) else "wss://fstream.binance.com"
                        url = f"{base_ws}/stream?streams=" + "/".join(streams) if len(streams) > 1 else mgr.get_ws_url(testnet=getattr(bn_client, "testnet", False))

                        async with websockets.connect(url, ping_interval=20, ping_timeout=15, open_timeout=10) as ws:
                            backoff = 2.0
                            last_ka = time.time()
                            last_mark_check = time.time()
                            if hasattr(mgr, "reconnect_requested") and mgr.reconnect_requested.is_set():
                                mgr.reconnect_requested.clear()
                                await _to_thread(_reconcile_after_ws_reconnect, bn_client, "WS_LISTEN_KEY_REFRESH")
                            elif first_connect_done:
                                await _to_thread(_reconcile_after_ws_reconnect, bn_client, "WS_RECONNECT")
                            first_connect_done = True

                            while True:
                                if hasattr(mgr, "reconnect_requested") and mgr.reconnect_requested.is_set():
                                    logger.info("[WS] Reconnect requested by UserDataStreamManager")
                                    break

                                now_ws = time.time()
                                if now_ws - last_ka >= 1500.0:
                                    ok_ka = await _to_thread(mgr.keepalive_listen_key)
                                    last_ka = now_ws
                                    if ok_ka is False:
                                        logger.warning("[WS] listenKey keepalive failed — forcing reconnect & REST reconcile")
                                        if hasattr(mgr, "reconnect_requested"):
                                            mgr.reconnect_requested.set()
                                        break

                                if now_ws - last_mark_check >= 15.0:
                                    last_mark_check = now_ws
                                    desired_marks = await _to_thread(_get_open_ws_mark_streams)
                                    if desired_marks != subscribed_marks:
                                        logger.info("[WS] Open positions changed (%s -> %s); resubscribing markPrice streams", subscribed_marks, desired_marks)
                                        break

                                try:
                                    raw = await asyncio.wait_for(ws.recv(), timeout=15.0)
                                except asyncio.TimeoutError:
                                    # Normal idle timeout (e.g. 0 open positions): keep socket open, just check keepalive & subscriptions
                                    now_to = time.time()
                                    if hasattr(mgr, "reconnect_requested") and mgr.reconnect_requested.is_set():
                                        break
                                    if (await _to_thread(_get_open_ws_mark_streams)) != subscribed_marks:
                                        break
                                    if now_to - last_ka >= 1500.0:
                                        ok_ka = await _to_thread(mgr.keepalive_listen_key)
                                        last_ka = now_to
                                        if ok_ka is False:
                                            if hasattr(mgr, "reconnect_requested"):
                                                mgr.reconnect_requested.set()
                                            break
                                    continue

                                update_runtime_health(ws_last_msg_ts=time.time())
                                msg = json.loads(raw)
                                payload = msg.get("data", msg) if isinstance(msg, dict) else {}
                                ev = str(payload.get("e", ""))
                                if ev == "markPriceUpdate":
                                    s_sym = str(payload.get("s", "")).upper()
                                    m_px = float(payload.get("p") or 0.0)
                                    if s_sym and m_px > 0:
                                        with _LIVE_MARK_LOCK:
                                            _LIVE_MARK_PRICES[s_sym] = (m_px, time.time())
                                elif ev == "CONDITIONAL_ORDER_TRIGGER_REJECT":
                                    # Explicit handling: SL/TP conditional trigger rejected by exchange -> warn & reconcile SL immediately!
                                    res = await _to_thread(mgr.handle_event, payload)
                                    _WS_WAKEUP_EVENT.set()
                                    rej_sym = str((res or {}).get("symbol") or (payload.get("or") or {}).get("s") or payload.get("s") or "").upper()
                                    rej_reason = str((payload.get("or") or {}).get("r") or payload.get("r") or "TRIGGER_REJECTED")
                                    logger.warning("[WS] ⚠️ CONDITIONAL_ORDER_TRIGGER_REJECT on %s (%s) — triggering immediate SL reconciliation!", rej_sym, rej_reason)
                                    print(f"[WS REALTIME] 🚨 CONDITIONAL_ORDER_TRIGGER_REJECT: {rej_sym} ({rej_reason}) -> immediate SL reconcile", flush=True)
                                    _alert_error_rate_limited(
                                        f"WS_COND_REJECT_{rej_sym or 'ALL'}",
                                        f"Conditional SL/TP trigger rejected on {rej_sym} ({rej_reason}); triggering immediate SL reconciliation.",
                                        cooldown_sec=60.0,
                                        level="warning",
                                    )
                                    asyncio.create_task(_to_thread(_reconcile_after_ws_reconnect, bn_client, f"CONDITIONAL_TRIGGER_REJECT_{rej_sym}"))
                                elif ev in ("ORDER_TRADE_UPDATE", "ALGO_UPDATE", "ACCOUNT_UPDATE", "ACCOUNT_CONFIG_UPDATE", "listenKeyExpired"):
                                    # Run handle_event off the asyncio event loop so sync REST/reconcile calls never stall WS ping/pong!
                                    res = await _to_thread(mgr.handle_event, payload)
                                    _WS_WAKEUP_EVENT.set()
                                    if ev in ("ORDER_TRADE_UPDATE", "ALGO_UPDATE") and isinstance(res, dict):
                                        st_lbl = res.get("status") or res.get("sub_type") or res.get("algo_status") or ""
                                        print(f"[WS REALTIME] ⚡ {ev}: {res.get('symbol', '')} {st_lbl}", flush=True)
                                    if ev == "listenKeyExpired" or (isinstance(res, dict) and res.get("reconnect_required")):
                                        logger.warning("[WS] %s received — reconnecting stream immediately", ev)
                                        break
                    except Exception as wse:
                        logger.warning("[WS] Stream disconnected (%s) — reconnecting in %.1fs", wse, backoff)
                        await asyncio.sleep(backoff)
                        backoff = min(30.0, backoff * 1.5)

            try:
                asyncio.run(_loop())
            except Exception as e:
                logger.error("[WS] Runner exited unexpectedly: %s", e)
                print(f"[WS] Runner exited: {e}", flush=True)
        finally:
            with _WS_WORKER_LOCK:
                _WS_WORKER_STARTED = False

    t = threading.Thread(target=_ws_runner, name="binance-ws-userstream", daemon=True)
    t.start()
    print("[WS] 🌐 Binance Futures UserDataStream + markPrice@1s daemon active (<50ms wakeup)", flush=True)


_LAST_TRANSFER_SYNC_TS = 0.0
_LAST_STALE_ORDER_SWEEP_TS = 0.0
_SHADOW_LAST_BAR_BUCKET = 0


def _classify_rejection_gate(status: str, reason: str) -> str:
    """Bucket a signal rejection reason into a concise gate tag for /why & Dashboard pills."""
    st = str(status or "").upper()
    rs = str(reason or "").upper()
    if "BREAKER" in st or "CIRCUIT_BREAKER" in rs:
        return "BREAKER_ACTIVE"
    if "COOLDOWN" in st or "POST_SL_COOLDOWN" in rs:
        return "POST_SL_COOLDOWN"
    if "BTC_DUMP" in st or "BTC_PUMP" in st or "BTC GUARD" in rs:
        return "BTC_GUARD"
    if "CONFORMAL" in rs:
        return "CONFORMAL_AMBIGUITY"
    if "OPTIONS DEALER GAMMA" in rs:
        return "OPTIONS_GAMMA"
    if "15M MICRO-TIMING" in rs or "EXHAUSTION CHASE" in rs:
        return "MICRO_TIMING_15M"
    if "NO_CLEAR_SETUP" in st or "NO_CLEAR_SETUP" in rs:
        return "NO_CLEAR_SETUP"
    if "CONFIDENCE" in rs or "S_HYBRID" in rs or "P_MATH" in rs or "PRECISION_GATE" in rs:
        return "LOW_CONFIDENCE"
    if "RISK AUDIT" in rs or "RISK SCORE" in rs or "RRR" in rs or "EV_R" in rs:
        return "RISK_OR_RRR"
    if "ORDERBOOK" in rs or "OFI" in rs or "HAWKES" in rs or "VPIN" in rs or "HMM" in rs:
        return "MICROSTRUCTURE_VETO"
    if "MACRO SHIELD" in rs or "FUNDING" in rs:
        return "MACRO_OR_FUNDING"
    if "SHADOW_ONLY" in st or "DEGRADED" in st:
        return "SHADOW_ONLY_GATE"
    if "DRIFT" in rs or "NOTIONAL" in rs or "VAULT" in rs or "HARD RISK" in rs:
        return "EXEC_RISK_GUARD"
    return "OTHER"


def _record_rejection_telemetry(symbol: str, status: str, reason: str, gate: str = None) -> None:
    """Persist rolling 4-hour rejection gate telemetry in `state['rejection_stats']` for `/why` & ops.js."""
    now = time.time()
    gate_tag = gate or _classify_rejection_gate(status, reason)
    stats = state.get("rejection_stats")
    if not isinstance(stats, dict):
        stats = {"events": [], "counts_4h": {}, "updated_at": ""}
    events = [
        ev for ev in (stats.get("events") or [])
        if isinstance(ev, dict) and (now - float(ev.get("ts") or 0.0)) <= 14400.0
    ]
    events.append({
        "ts": round(now, 1),
        "symbol": str(symbol or ""),
        "gate": gate_tag,
        "status": str(status or "REJECTED"),
        "reason": str(reason or "")[:160],
    })
    events = events[-150:]
    counts = {}
    for ev in events:
        g = ev.get("gate") or "OTHER"
        counts[g] = counts.get(g, 0) + 1
    state["rejection_stats"] = {
        "events": events,
        "counts_4h": dict(sorted(counts.items(), key=lambda kv: kv[1], reverse=True)),
        "total_4h": len(events),
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
    }


def _record_post_sl_symbol_cooldown(pair: str, exit_reason: str, net_usd: float, cfg: dict = None) -> None:
    """
    Persist a per-symbol cooldown after ANY trade close:
    - After SL / losing close: lock symbol for `post_sl_symbol_cooldown_hours` (default 4.0h) to block revenge-trades.
    - After TP / winning close: lock symbol for `post_tp_symbol_cooldown_hours` (default 2.0h) to prevent re-entering
      at the exact exhaustion bottom/top minutes after taking profit (fixes BREV/ATOM/KAVA instant re-entry wipeouts).
    """
    pair_u = str(pair or "").upper().strip()
    if not pair_u:
        return
    reason_u = str(exit_reason or "").upper()
    is_sl_loss = (
        float(net_usd or 0.0) < 0.0
        or any(k in reason_u for k in ("CLOSED_SL", "EARLY_INVALIDATION", "LIQUIDATION", "IMMEDIATE_2021"))
    )
    cfg_c = cfg or _get_config()
    if is_sl_loss:
        hrs = float(cfg_c.get("post_sl_symbol_cooldown_hours", 4.0) or 4.0)
        cd_label = "Post-SL"
    else:
        hrs = float(cfg_c.get("post_tp_symbol_cooldown_hours", 2.0) or 0.0)
        cd_label = "Post-TP"
    if hrs <= 0:
        return
    now = time.time()
    cd_map = state.get("symbol_sl_cooldowns")
    if not isinstance(cd_map, dict):
        cd_map = {}
    # Prune expired entries
    cd_map = {k: float(v) for k, v in cd_map.items() if float(v or 0.0) > now}
    cd_map[pair_u] = round(now + hrs * 3600.0, 1)
    state["symbol_sl_cooldowns"] = cd_map
    try:
        save_state()
    except Exception as exc:
        logger.debug("save_state failed after %s cooldown on %s: %s", cd_label, pair_u, exc)
    print(f"[COOLDOWN] 🧊 {pair_u} masuk {cd_label} Cooldown selama {hrs:.1f} jam (anti revenge/re-entry).", flush=True)


def _sync_external_transfers(bn_client, cfg: dict = None, force: bool = False) -> list:
    """
    Auto-detect Binance Futures external deposits/withdrawals via /fapi/v1/income?incomeType=TRANSFER
    and call HardRiskEngine.record_transfer() so withdrawals don't falsely trip Daily DD or corrupt Vault HWM.
    """
    global _LAST_TRANSFER_SYNC_TS
    if bn_client is None or not hasattr(bn_client, "get_income_history") or _is_unmocked_bf_method(bn_client, "get_income_history"):
        return []
    now = time.time()
    if not force and (now - _LAST_TRANSFER_SYNC_TS) < 60.0:
        return []
    _LAST_TRANSFER_SYNC_TS = now

    try:
        raw = bn_client.get_income_history(income_type="TRANSFER", limit=50)
    except TypeError:
        return []
    except Exception as exc:
        logger.debug("External transfer sync skipped: %s", exc)
        return []

    if not isinstance(raw, list):
        return []

    seen_ids = set(str(x) for x in (state.get("processed_transfer_ids") or []))
    last_sync_ms = int(state.get("last_transfer_sync_ms") or 0)
    bootstrapped = bool(state.get("transfer_sync_bootstrapped", False))

    if not bootstrapped:
        # First-ever run: seed existing historical transfer IDs without retroactively shifting equity
        max_seen_ms = int(now * 1000)
        for it in raw:
            if not isinstance(it, dict):
                continue
            tid = str(it.get("tranId") or f"{it.get('time')}_{it.get('income')}")
            seen_ids.add(tid)
            try:
                max_seen_ms = max(max_seen_ms, int(it.get("time") or 0))
            except (TypeError, ValueError):
                pass
        state["processed_transfer_ids"] = list(seen_ids)[-500:]
        state["last_transfer_sync_ms"] = max_seen_ms
        state["transfer_sync_bootstrapped"] = True
        save_state()
        return []

    applied = []
    cfg_t = cfg or _get_config()
    new_max_ms = last_sync_ms
    for it in raw:
        if not isinstance(it, dict):
            continue
        if str(it.get("incomeType") or "TRANSFER").upper() != "TRANSFER":
            continue
        asset = str(it.get("asset") or "USDT").upper()
        if asset not in ("USDT", "USDC", "FDUSD", "BUSD"):
            continue
        tid = str(it.get("tranId") or f"{it.get('time')}_{it.get('income')}")
        t_ms = int(it.get("time") or 0)
        if tid in seen_ids or (last_sync_ms > 0 and t_ms > 0 and t_ms < last_sync_ms):
            continue
        delta = float(it.get("income") or 0.0)
        if abs(delta) < 1e-6:
            seen_ids.add(tid)
            continue
        try:
            eng = load_hard_risk_engine(cfg_t)
            # CRITICAL FIX: Prior-UTC-day transfers (or transfers before today's daily_start_ts_ms anchor)
            # are ALREADY reflected in today's starting wallet balance! Subtracting yesterday's withdrawal
            # from today's daily_start_equity caused Daily DD to read 0% and disabled the 15% circuit breaker!
            today_00_ms = int(
                datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp() * 1000
            )
            daily_anchor_ms = int(getattr(eng, "_daily_start_ts_ms", 0) or 0)
            within_90d = (t_ms > 0) and (abs(now * 1000.0 - t_ms) <= 90.0 * 86400_000.0)
            is_prior_day_recent = within_90d and (t_ms < today_00_ms)
            is_before_today_anchor = within_90d and (daily_anchor_ms > 0) and (t_ms < daily_anchor_ms - 5000)
            adjust_daily = not (is_prior_day_recent or is_before_today_anchor)
            tr_res = eng.record_transfer(
                delta_usdt=delta,
                note=f"AUTO_BINANCE_TRANSFER_{tid}",
                adjust_daily_start=adjust_daily,
            )
            save_hard_risk_engine(eng)
            seen_ids.add(tid)
            new_max_ms = max(new_max_ms, t_ms)
            applied.append({"tranId": tid, "delta_usdt": delta, "result": tr_res})
            kind = "DEPOSIT" if delta > 0 else "WITHDRAWAL"
            print(f"[TRANSFER SYNC] 💸 Auto-detected Binance {kind}: {delta:+.2f} USDT (tranId={tid}) — Vault & Daily DD adjusted!", flush=True)
            send_telegram(
                f"💸 <b>[AUTO TRANSFER SYNC — {kind}]</b>\n\n"
                f"💰 <b>Nominal:</b> <code>{delta:+.2f} USDT</code>\n"
                f"🛡️ <i>Baseline Daily DD &amp; Profit Vault HWM otomatis disesuaikan agar tidak memicu breaker palsu atau mengunci modal pokok.</i>"
            )
        except Exception as tr_exc:
            logger.warning("Failed applying auto transfer %s (%s): %s", tid, delta, tr_exc)

    if applied or new_max_ms != last_sync_ms:
        state["processed_transfer_ids"] = list(seen_ids)[-500:]
        state["last_transfer_sync_ms"] = new_max_ms
        save_state()
    return applied


def _sweep_stale_orders_on_flat(bn_client, open_pos: list, max_age_sec: float = 300.0) -> list:
    """Cancel orphaned resting LIMIT entry orders (>5m) AND orphaned Algo SL/TP orders on symbols with NO open position."""
    global _LAST_STALE_ORDER_SWEEP_TS
    if bn_client is None or not hasattr(bn_client, "get_open_orders") or _is_unmocked_bf_method(bn_client, "get_open_orders"):
        return []
    now = time.time()
    if (now - _LAST_STALE_ORDER_SWEEP_TS) < 180.0:
        return []
    _LAST_STALE_ORDER_SWEEP_TS = now

    open_pairs = {
        str(p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper()
        for p in (open_pos or [])
        if isinstance(p, dict) and p.get("status") == "OPEN"
    }
    open_pairs |= _get_resmom_live_symbols_safe()
    cancelled = []
    try:
        orders = bn_client.get_open_orders()
        if isinstance(orders, list):
            for o in orders:
                if not isinstance(o, dict):
                    continue
                sym = str(o.get("symbol") or "").upper()
                oid = o.get("orderId")
                otype = str(o.get("type") or "").upper()
                if not sym or oid is None or sym in open_pairs:
                    continue
                if otype != "LIMIT":
                    continue
                o_ms = int(o.get("updateTime") or o.get("time") or 0)
                age_s = (now * 1000.0 - o_ms) / 1000.0 if o_ms > 0 else max_age_sec + 1.0
                if age_s >= max_age_sec:
                    try:
                        bn_client.cancel_order(sym, int(oid))
                        cancelled.append({"symbol": sym, "order_id": oid, "age_sec": round(age_s, 1), "kind": "LIMIT"})
                        print(f"[STALE SWEEP] 🧹 Cancelled stale LIMIT order #{oid} on flat {sym} (age={age_s:.0f}s).", flush=True)
                    except Exception as c_exc:
                        logger.warning("Failed cancelling stale order %s on %s: %s", oid, sym, c_exc)
    except Exception as exc:
        logger.debug("Stale order sweep notice: %s", exc)

    # Also cancel orphaned conditional Algo SL/TP orders sitting on flat symbols with 0 open positions!
    if hasattr(bn_client, "get_open_algo_orders") and hasattr(bn_client, "cancel_algo_order") and not _is_unmocked_bf_method(bn_client, "get_open_algo_orders"):
        try:
            chk_a = bn_client.get_open_algo_orders()
            if isinstance(chk_a, tuple) and len(chk_a) == 2 and chk_a[0] and isinstance(chk_a[1], list):
                for ao in chk_a[1]:
                    if not isinstance(ao, dict):
                        continue
                    asym = str(ao.get("symbol") or "").upper()
                    aid = ao.get("algoId")
                    if not asym or aid is None or asym in open_pairs:
                        continue
                    try:
                        bn_client.cancel_algo_order(asym, int(aid))
                        cancelled.append({"symbol": asym, "algo_id": aid, "kind": "ORPHAN_ALGO"})
                        print(f"[STALE SWEEP] 🧹 Cancelled orphan Algo order #{aid} on flat {asym}.", flush=True)
                    except Exception as ca_exc:
                        logger.warning("Failed cancelling orphan algo order %s on %s: %s", aid, asym, ca_exc)
        except Exception as exc_a:
            logger.debug("Orphan algo sweep notice: %s", exc_a)

    return cancelled

def _is_unmocked_bf_method(bn_client, method_name: str) -> bool:
    """
    Detect test subclasses of BinanceFuturesClient that overrode order/balance methods
    without mocking `method_name` or `_request`/`session`, avoiding unintended live HTTP calls.
    """
    if not isinstance(bn_client, BinanceFuturesClient):
        return False
    cls = type(bn_client)
    if cls is BinanceFuturesClient:
        return False
    cls_m = getattr(cls, method_name, None)
    base_m = getattr(BinanceFuturesClient, method_name, None)
    inst_m = getattr(bn_client, method_name, None)
    if cls_m is base_m and not hasattr(inst_m, "assert_called"):
        sess = getattr(bn_client, "session", None)
        if (
            getattr(cls, "_request", None) is BinanceFuturesClient._request
            and not hasattr(getattr(bn_client, "_request", None), "assert_called")
            and not hasattr(getattr(sess, "get", None), "assert_called")
            and not hasattr(getattr(sess, "post", None), "assert_called")
        ):
            return True
    return False


def _safe_get_positions(bn_client) -> tuple:
    """Safely query live positions from `bn_client`. Returns `(list_or_None, err_or_None)`."""
    if not bn_client or not hasattr(bn_client, "get_positions") or _is_unmocked_bf_method(bn_client, "get_positions"):
        return None, None
    try:
        res = bn_client.get_positions()
    except Exception as exc:
        return None, str(exc)
    if isinstance(res, list):
        return res, None
    if isinstance(res, dict) and res.get("isError"):
        return None, res.get("error", str(res))
    return None, None


def _get_resmom_live_symbols_safe() -> set:
    """Return active LIVE symbols owned by Engine #2 (0-Beta 96H ResMom) so Engine #1 never collides with them."""
    try:
        from strategies.residual_momentum_engine import get_resmom_live_symbols
        return get_resmom_live_symbols(os.path.join(RESULTS_DIR, "resmom_state.json"))
    except Exception:
        return set()


def _get_effective_open_positions(local_positions: list, bn_client) -> tuple:
    """
    Merge live exchange open positions with local OPEN positions (C-12).
    Excludes Engine #2 (0-Beta 96H ResMom) live legs so Engine #1's 6-slot CTA cap stays isolated.
    Returns `(effective_open_list, live_active_or_None, err_or_None)`.
    """
    local_open = [p for p in (local_positions or []) if isinstance(p, dict) and p.get("status") == "OPEN"]
    live_raw, err = _safe_get_positions(bn_client)
    if err:
        return local_open, None, err
    if live_raw is None:
        return local_open, None, None

    resmom_live_syms = _get_resmom_live_symbols_safe()
    merged_by_pair = {}
    live_active = []
    for lp in live_raw:
        if not isinstance(lp, dict):
            continue
        raw_signed = float(lp.get("position_amount", lp.get("positionAmt", 0.0)) or 0.0)
        amt = abs(raw_signed)
        if amt <= 0:
            continue
        sym = str(lp.get("symbol") or "").upper()
        if sym and sym in resmom_live_syms:
            continue
        direction = str(lp.get("direction") or ("LONG" if raw_signed >= 0 else "SHORT")).upper()
        side = _norm_pos_side(lp)
        entry = {
            "symbol": sym,
            "binance_pair": sym,
            "direction": direction,
            "position_side": side,
            "position_amount": amt,
        }
        live_active.append(entry)
        if sym:
            merged_by_pair[(sym, side)] = entry

    for p in local_open:
        bp = str(p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper()
        p_side = _norm_pos_side(p)
        is_bn_p = p.get("exchange") == "BINANCE_FUTURES" or p.get("binance_synced") or (not p.get("exchange"))
        if bp and ((bp, p_side) in merged_by_pair or (bp, "BOTH") in merged_by_pair or (p_side == "BOTH" and any(s == bp for s, _ in merged_by_pair))):
            continue
        if not is_bn_p:
            key = (bp or str(p.get("id") or len(merged_by_pair)), p_side)
            merged_by_pair[key] = p

    return list(merged_by_pair.values()), live_active, None


def _safe_get_funding_info(bn_client, pair: str):
    """Safely fetch `get_funding_info(pair)` if supported and mocked/live."""
    if not bn_client or not hasattr(bn_client, "get_funding_info") or _is_unmocked_bf_method(bn_client, "get_funding_info"):
        return None
    try:
        res = bn_client.get_funding_info(pair)
    except TypeError:
        return None
    except Exception:
        return None
    if isinstance(res, dict) and res.get("ok") is True:
        return res
    return None


def _safe_get_market_price(bn_client, pair: str):
    """Safely fetch live mark price from `bn_client` or WS mark cache."""
    if bn_client and hasattr(bn_client, "get_market_price") and not _is_unmocked_bf_method(bn_client, "get_market_price"):
        try:
            px = bn_client.get_market_price(pair)
            if isinstance(px, (int, float)) and not isinstance(px, bool) and px > 0:
                return float(px)
        except Exception as exc:
            logger.debug("_safe_get_market_price error for %s: %s", pair, exc)
    with _LIVE_MARK_LOCK:
        ws_m = _LIVE_MARK_PRICES.get(str(pair or "").upper())
        if ws_m and (time.time() - ws_m[1] < 10.0) and ws_m[0] > 0:
            return float(ws_m[0])
    return None


def _safe_get_symbol_filters(bn_client, pair: str):
    """Safely fetch concrete exchangeInfo symbol filters if available."""
    if not bn_client or not hasattr(bn_client, "get_symbol_filters") or _is_unmocked_bf_method(bn_client, "get_symbol_filters"):
        return None
    try:
        rules = bn_client.get_symbol_filters(pair)
    except Exception:
        return None
    if isinstance(rules, dict) and not rules.get("isError"):
        mn = rules.get("minNotional", 5.0)
        if isinstance(mn, (int, float)) and not isinstance(mn, bool):
            return rules
    return None


_LAST_RECORD_POSITION_REASON: str = ""


def _auto_shadow_enabled(cfg: dict) -> bool:
    return bool((cfg or {}).get("auto_shadow_on_low_balance", True))


def register_auto_shadow_trade(signal: dict, reason: str = "", cfg: "dict | None" = None) -> "str | None":
    """Paper-trade an approved setup when live balance is zero/insufficient (never touches Binance orders).

    Respects shadow concurrency (max 2 open SHADOW_AUTO, max 1 per direction, 1 per symbol).
    Returns shadow_id, or None if skipped/failed.
    """
    cfg = cfg or _get_config()
    if not _auto_shadow_enabled(cfg):
        return None
    try:
        import journal
        from shadow.engine import ShadowEngine

        direction = str(signal.get("direction", "")).upper().strip()
        pair = str(signal.get("binance_pair") or str(signal.get("symbol", "")).replace("-USD", "USDT")).upper()
        entry = float(signal.get("entry_price") or signal.get("limit_price") or 0.0)
        sl = float(signal.get("stop_loss") or 0.0)
        tp1 = float(signal.get("take_profit_1") or 0.0)
        tp2 = float(signal.get("take_profit_2") or signal.get("take_profit") or tp1 or 0.0)
        if direction not in ("LONG", "SHORT") or min(entry, sl, tp2) <= 0:
            return None
        if tp1 <= 0:
            tp1 = tp2
        max_total = int(cfg.get("max_concurrent_positions", 2) or 2)
        max_same = int(cfg.get("max_same_direction_positions", 1) or 1)
        with journal.get_db() as conn:
            rows = conn.execute(
                "SELECT symbol, direction FROM shadow_trades WHERE status = 'OPEN' AND ai_decision = 'SHADOW_AUTO'"
            ).fetchall()
        if any(str(r["symbol"]).upper().replace("-USD", "USDT") == pair for r in rows):
            return None
        if len(rows) >= max_total or sum(1 for r in rows if str(r["direction"]).upper() == direction) >= max_same:
            return None
        sn = cfg.get("sniper_75_mode") if isinstance(cfg.get("sniper_75_mode"), dict) else {}
        hold_h = float(signal.get("max_hold_hours") or sn.get("stagnant_cut_hours") or 240.0)
        lev = int(float(cfg.get("fixed_leverage", 7) or 7))
        virt_eq = float(cfg.get("shadow_virtual_equity_usdt", 100.0) or 100.0)
        virt_risk_pct = float(cfg.get("risk_pct", 5.0) or 5.0)
        # Mirror the exact active Barbell Auto-Gear profile for `virt_eq` without mutating disk gear state!
        _ag_sh = cfg.get("auto_gear_system") if isinstance(cfg.get("auto_gear_system"), dict) else {}
        if bool(_ag_sh.get("enabled", False)) and isinstance(_ag_sh.get("gears"), list) and _ag_sh["gears"]:
            try:
                from risk.gears import AutoGearShiftEngine as _AGShadow
                _, _sh_gs = _AGShadow(
                    gears=_ag_sh["gears"],
                    downshift_hysteresis_pct=float(_ag_sh.get("downshift_hysteresis_pct", 0.10)),
                    persist=False,
                ).apply_to_config(cfg, virt_eq)
                if _sh_gs.get("risk_pct") is not None:
                    virt_risk_pct = float(_sh_gs["risk_pct"])
                if _sh_gs.get("leverage") is not None:
                    lev = int(_sh_gs["leverage"])
            except Exception:
                pass
        setup = str(signal.get("quant_primary_id") or signal.get("setup_name") or signal.get("setup") or signal.get("strategy_id") or "QUANT_AUTO")
        if setup == "NONE":
            setup = str(signal.get("setup_name") or "QUANT_AUTO")
        sid = ShadowEngine(leverage=lev).register_candidate(
            candidate={
                "symbol": signal.get("symbol") or pair,
                "strategy_id": setup,
                "regime": signal.get("regime") or "UNKNOWN",
                "direction": direction,
                "entry_price": entry,
                "sl_price": sl,
                "tp1_price": tp1,
                "tp2_price": tp2,
                "vertical_barrier_bars": int(hold_h * 4),  # 15m bars
                "sl_lock_r": float(sn.get("sl_lock_after_tp1_r", 0.15) or 0.15),
                "tp1_partial_weight": float(sn.get("tp1_partial_close_pct", 0.0) or 0.0),
            },
            ai_decision="SHADOW_AUTO",
            p_cal=float(signal.get("calibrated_prob") or (float(signal.get("confidence_score") or 50) / 100.0)),
            features={
                "virtual_equity_usdt": virt_eq,
                "virtual_risk_pct": virt_risk_pct,
                "reason": str(reason or "low_balance"),
            },
        )
        signal["_auto_shadow_id"] = sid
        signal["_shadow_registered"] = True
        try:
            _sl_pct_s = abs(entry - sl) / max(entry, 1e-12) * 100.0
            _vr_usd = virt_eq * (virt_risk_pct / 100.0)
            send_telegram(
                "👻 <b>[SHADOW / PAPER MODE]</b> Saldo Binance kurang/kosong — setup disimulasikan tanpa uang asli.\n"
                f"💎 <code>{pair}</code> <b>{direction}</b> | Pod: <code>{setup}</code>\n"
                f"📍 Entry: ${entry:,.4f} | SL: ${sl:,.4f} ({_sl_pct_s:.2f}%) | TP1: ${tp1:,.4f} | TP2: ${tp2:,.4f}\n"
                f"💼 Virtual Paper: ${virt_eq:.0f} (Risk {virt_risk_pct:.1f}% = ${_vr_usd:.2f}/1R | Slot {len(rows)+1}/{max_total})\n"
                f"<i>{reason}</i>"
            )
        except Exception:
            pass
        return sid
    except Exception as exc:
        logger.warning("register_auto_shadow_trade failed: %s", exc)
        return None


def record_position(signal: dict):
    """Record position locally AND execute on Binance Futures"""
    global _LAST_RECORD_POSITION_REASON
    _LAST_RECORD_POSITION_REASON = ""
    cfg = _get_config()
    max_budget = cfg.get("max_budget_idr", 0)   # 0 = no cap, dynamic wallet-based
    max_lev = cfg.get("max_leverage", 20)
    leverage = min(20, max_lev)  # Fixed 20x leverage (user mandate)
    margin_type = signal.get("margin_type") or cfg.get("margin_type", "ISOLATED")

    # 1. SMART EXECUTION DEFAULT (respect config/AI instead of hardcoded MARKET)
    order_type = (signal.get("order_type") or cfg.get("order_type", "MAKER_FIRST_GTX")).upper()
    limit_price = float(signal.get("limit_price") or signal.get("entry_price", 0) or 0)

    tp = float(signal.get("take_profit") or signal.get("take_profit_2") or signal.get("take_profit_1", 0) or 0)
    sl = float(signal.get("stop_loss", 0) or 0)
    dir_init = str(signal.get("direction", "LONG")).upper().strip()
    pair_init = str(signal.get("binance_pair") or signal.get("symbol", "").replace("-USD", "USDT")).upper()

    # 1b. Hard Risk Circuit Breaker, Global Post-Loss Cooldown & Max Daily Trades check
    risk_eng = load_hard_risk_engine(cfg)
    max_daily_trades = int(cfg.get("max_daily_trades", 10) or 10)
    if risk_eng.is_circuit_breaker_active():
        _LAST_RECORD_POSITION_REASON = f"Circuit Breaker aktif ({risk_eng.breaker_reason})"
        print(f"[RISK BREAKER] 🛑 Circuit Breaker active ({risk_eng.breaker_reason}). Entry blocked.", flush=True)
        return None
    _shock_entry = _check_black_swan_shield_safe(cfg, bn_client=get_binance_client(), allow_network=True, notify=True)
    if _shock_entry.get("active"):
        _LAST_RECORD_POSITION_REASON = (
            f"Black-Swan Shock Shield aktif ({_shock_entry.get('reason')}, "
            f"sisa {_shock_entry.get('remaining_min', 0.0):.0f}m)"
        )
        print(f"[BLACK-SWAN SHIELD] ⚡ {_LAST_RECORD_POSITION_REASON}. Entry blocked.", flush=True)
        return None
    _post_loss_min = float(cfg.get("global_post_loss_cooldown_min", 20.0) if cfg.get("global_post_loss_cooldown_min") is not None else 20.0)
    _last_loss_ts_e = float(getattr(risk_eng, "_last_loss_ts", 0.0) or 0.0)
    if _post_loss_min > 0 and _last_loss_ts_e > 0:
        _rem_pl = (_last_loss_ts_e + _post_loss_min * 60.0) - time.time()
        if _rem_pl > 0:
            _LAST_RECORD_POSITION_REASON = f"Global Post-Loss Cooldown aktif ({int((_rem_pl + 59) // 60)}m tersisa)"
            print(f"[RISK BREAKER] 🧊 Global Post-Loss Cooldown active ({_rem_pl / 60.0:.1f}m left). Entry blocked.", flush=True)
            return None
    if getattr(risk_eng, "_daily_trades_count", 0) >= max_daily_trades:
        _LAST_RECORD_POSITION_REASON = f"Batas trading harian tercapai ({risk_eng._daily_trades_count}/{max_daily_trades})"
        print(f"[RISK BREAKER] 🛑 Daily trade limit reached ({risk_eng._daily_trades_count}/{max_daily_trades}). Entry blocked.", flush=True)
        return None

    # 2. LIVE WALLET CHECK (NO hardcoded fake $100/$10 balance fallback! Falls back cleanly to Auto-Shadow on $0/low balance)
    _bn = get_binance_client()
    if not _bn:
        _LAST_RECORD_POSITION_REASON = "Klien Binance Futures tidak aktif"
        _sid_nb = register_auto_shadow_trade(signal, _LAST_RECORD_POSITION_REASON, cfg)
        if _sid_nb:
            _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_nb}"
            print(f"[SHADOW] 👻 Klien Binance tidak aktif: setup dicatat sebagai shadow {_sid_nb}.", flush=True)
        else:
            print("[SIZING] ❌ Binance client not configured — refusing fake balance sizing.", flush=True)
        return None
    avail_usdt = 0.0
    total_wallet_usdt = 0.0
    cross_upnl_usdt = 0.0
    try:
        _bal = _bn.get_balance()
        if not isinstance(_bal, dict) or _bal.get("isError") or "available_balance" not in _bal:
            _LAST_RECORD_POSITION_REASON = f"Endpoint saldo Binance tidak dapat diakses ({_bal})"
            print(f"[SIZING] ❌ Binance balance endpoint unavailable ({_bal}) — entry aborted safely.", flush=True)
            return None
        avail_usdt = float(_bal.get("available_balance", 0.0))
        total_wallet_usdt = float(_bal.get("total_wallet_balance", avail_usdt))
        cross_upnl_usdt = float(_bal.get("cross_unrealized_pnl", 0.0) or 0.0)
    except Exception as e:
        _LAST_RECORD_POSITION_REASON = f"Gagal mengecek saldo Binance ({e})"
        print(f"[SIZING] ❌ Binance balance check failed ({e}) — entry aborted safely.", flush=True)
        return None

    if avail_usdt < 0.30:
        _LAST_RECORD_POSITION_REASON = f"Saldo margin Binance tidak mencukupi (${avail_usdt:.2f} < $0.30)"
        _sid_low = register_auto_shadow_trade(signal, _LAST_RECORD_POSITION_REASON, cfg)
        if _sid_low:
            _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_low}"
            print(f"[SHADOW] 👻 Saldo ${avail_usdt:.2f} < $0.30: setup dicatat sebagai shadow {_sid_low}.", flush=True)
        else:
            print(f"[SIZING] ⚠️ Insufficient Binance available margin (${avail_usdt:.2f} < $0.30). Entry aborted.", flush=True)
        return None

    # Sum live isolated unrealized PnL too (Binance /fapi/v2/balance crossUnPnl is 0.0 for ISOLATED positions!)
    iso_upnl_entry = 0.0
    try:
        _raw_lp_entry, _ = _safe_get_positions(_bn)
        if isinstance(_raw_lp_entry, list):
            for _lp_e in _raw_lp_entry:
                if isinstance(_lp_e, dict) and str(_lp_e.get("margin_type", _lp_e.get("marginType", "ISOLATED"))).upper() == "ISOLATED":
                    iso_upnl_entry += float(_lp_e.get("unrealized_pnl", _lp_e.get("unRealizedProfit", 0.0)) or 0.0)
    except Exception:
        iso_upnl_entry = 0.0

    live_equity_usdt = max(0.0, total_wallet_usdt + cross_upnl_usdt + iso_upnl_entry)

    # 2b. AUTO GEAR-SHIFT COMPOUNDING ENGINE ("Sistem Pindah Gigi" — G1 TURBO / G2 CRUISE / G3 FORTRESS)
    gear_status = {"enabled": False, "gear": 1, "code": "GEAR_1_TURBO", "shifted": False}
    try:
        if live_equity_usdt > 0:
            cfg, gear_status = _get_gear_engine_instance(cfg).apply_to_config(cfg, live_equity_usdt)
            if gear_status.get("enabled"):
                leverage = int(cfg.get("fixed_leverage", leverage) or leverage)
                margin_type = str(cfg.get("margin_type", margin_type) or margin_type).upper()
                state["active_gear"] = gear_status
                if gear_status.get("vault_lock_fraction") is not None:
                    try:
                        _get_vault_instance().lock_fraction = float(gear_status["vault_lock_fraction"])
                    except Exception:
                        pass
                _notify_gear_shift(gear_status)
                print(
                    f"[GEAR ENGINE] ⚙️ {gear_status.get('code')} aktif (Equity=${live_equity_usdt:.2f}) -> "
                    f"{leverage}x {margin_type}, {gear_status.get('sizing_mode')}",
                    flush=True,
                )
    except Exception as _gear_exc:
        logger.debug("AutoGearShift evaluation skipped in record_position: %s", _gear_exc)

    risk_eng = load_hard_risk_engine(cfg, current_equity=live_equity_usdt if (live_equity_usdt > 0 or total_wallet_usdt > 0) else None)
    entry_total_upnl = cross_upnl_usdt + iso_upnl_entry
    dd_eval = risk_eng.check_live_equity_drawdown(
        live_equity=live_equity_usdt,
        realized_equity=total_wallet_usdt,
        unrealized_pnl=entry_total_upnl,
    )
    if dd_eval.get("breaker_active"):
        _LAST_RECORD_POSITION_REASON = f"Live Equity Daily Drawdown breaker aktif ({risk_eng.breaker_reason})"
        if dd_eval.get("tripped_now"):
            save_hard_risk_engine(risk_eng)
            send_telegram(
                f"🛑 <b>[HARD RISK BREAKER TRIPPED — LIVE DAILY DD]</b>\n\n"
                f"⚠️ Drawdown Hari Ini: <b>{dd_eval['daily_dd_pct']:.2f}%</b> "
                f"(Batas: {risk_eng.breaker_daily_dd_pct:.1f}%)\n"
                f"💰 Live Equity: ${live_equity_usdt:.2f} (Start Hari: ${risk_eng.daily_start_equity:.2f})\n"
                f"❄️ Entry baru dikunci selama {cfg.get('breaker_cooldown_hours', 12)} jam."
            )
        print(f"[RISK BREAKER] 🛑 Live equity DD breaker active ({risk_eng.breaker_reason}). Entry blocked.", flush=True)
        return None

    # 3. LOCKED PROFIT VAULT PROTECTION (C-13: zero $1 floor bypass; small-account deadlock guard below min_remaining_futures_usdt)
    sizing_mode = str(cfg.get("sizing_mode", "ALL_IN")).upper()
    raw_all_in_frac = float(cfg.get("all_in_balance_fraction", 0.93))
    all_in_fraction = min(0.93, max(0.0, raw_all_in_frac)) if sizing_mode == "ALL_IN" else raw_all_in_frac
    locked_vault_usdt = 0.0
    try:
        vault_inst = _get_vault_instance(cfg=cfg)
        vdata = read_json_safe(vault_inst.state_path, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(vdata, dict):
            locked_vault_usdt = max(0.0, float(vdata.get("locked_profit_vault_usdt", 0.0)))
        else:
            locked_vault_usdt = max(0.0, float(getattr(vault_inst, "locked_profit_vault_usdt", 0.0)))
    except Exception:
        locked_vault_usdt = 0.0

    pv_cfg_entry = cfg.get("profit_vault") if isinstance(cfg.get("profit_vault"), dict) else {}
    min_rem_entry = max(0.0, float(pv_cfg_entry.get("min_remaining_futures_usdt", 10.0) or 10.0))
    # Prevent small-account virtual vault deadlock: if auto_sweep_to_spot is enabled and equity < min_remaining_futures_usdt ($10),
    # virtual vault cannot sweep and must not lock the account's working capital down to $0.
    effective_locked_vault = locked_vault_usdt
    if pv_cfg_entry and (not bool(pv_cfg_entry.get("enabled", True))):
        effective_locked_vault = 0.0
    elif bool(pv_cfg_entry.get("auto_sweep_to_spot", False)) and min_rem_entry > 0 and avail_usdt < min_rem_entry:
        effective_locked_vault = 0.0

    working_usdt = max(0.0, avail_usdt - effective_locked_vault)
    if working_usdt < 0.30:
        _LAST_RECORD_POSITION_REASON = f"Modal dilindungi Vault (${effective_locked_vault:.2f} terkunci, working balance ${working_usdt:.2f} < $0.30)"
        _sid_vp = register_auto_shadow_trade(signal, _LAST_RECORD_POSITION_REASON, cfg)
        if _sid_vp:
            _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_vp}"
            print(f"[SHADOW] 👻 Working balance ${working_usdt:.2f} < $0.30 (Vault): setup dicatat sebagai shadow {_sid_vp}.", flush=True)
        else:
            print(
                f"[SIZING] 🛡️ REJECTED_VAULT_PROTECTED: Available=${avail_usdt:.2f}, "
                f"LockedVault=${effective_locked_vault:.2f}, Working=${working_usdt:.2f} < $0.30. Entry blocked.",
                flush=True,
            )
        return None

    # 4. LIVE CONCURRENT & DIRECTIONAL POSITION CAP (C-12)
    max_concurrent = int(cfg.get("max_concurrent_positions", 1) or 1)
    try:
        positions = _load_positions_safe(strict=True)
    except CorruptedStateError as cse:
        _LAST_RECORD_POSITION_REASON = f"File active_positions corrupt ({cse})"
        print(f"[POSITION] ❌ POSITIONS_FILE corrupt without valid backup ({cse}) — aborting entry safely without overwriting.", flush=True)
        return None

    effective_open, live_open_list, pos_check_err = _get_effective_open_positions(positions, _bn)
    if pos_check_err:
        _LAST_RECORD_POSITION_REASON = f"Gagal memverifikasi posisi live bursa ({pos_check_err})"
        print(f"[POSITION] ❌ REJECTED_POSITION_CHECK_ERROR ({pos_check_err}) — refusing blind entry.", flush=True)
        return None

    open_count = len(effective_open)
    if open_count >= max_concurrent:
        _LAST_RECORD_POSITION_REASON = f"Batas posisi simultan ({open_count}/{max_concurrent}) tercapai"
        print(f"[POSITION] ⚠️ Max concurrent positions ({open_count}/{max_concurrent}) reached. Skipping.", flush=True)
        return None

    max_same_dir_cfg = cfg.get("max_same_direction_positions", cfg.get("max_directional_positions"))
    if max_same_dir_cfg is not None:
        max_same_dir = int(max_same_dir_cfg)
    elif live_open_list is not None:
        max_same_dir = 1
    else:
        max_same_dir = max_concurrent
    same_dir_count = sum(1 for p in effective_open if str(p.get("direction", "")).upper() == dir_init)
    if same_dir_count >= max_same_dir:
        _LAST_RECORD_POSITION_REASON = f"Batas arah ({dir_init}) tercapai ({same_dir_count}/{max_same_dir})"
        print(
            f"[POSITION] 🛡️ Directional exposure cap reached ({same_dir_count}/{max_same_dir} {dir_init} open). Skipping {pair_init}.",
            flush=True,
        )
        return None

    # 5. FUNDING BOUNDARY GATE (C-9) & LIVE MARK DRIFT CHECK / SAFE RE-ANCHOR (B-10)
    entry_p = float(signal.get("entry_price") or limit_price or 0.0)
    orig_entry_p = entry_p
    sl_pct_raw = (abs(entry_p - sl) / entry_p) if (entry_p > 0 and sl > 0) else 0.008
    tp1_init = float(signal.get("take_profit_1") or 0)
    tp2_init = float(signal.get("take_profit_2") or tp or tp1_init or 0)

    finfo = _safe_get_funding_info(_bn, pair_init)
    funding_rate = 0.0
    minutes_to_funding = 999.0
    live_mark = None
    if finfo is not None:
        funding_rate = float(finfo.get("last_funding_rate", 0.0) or 0.0)
        next_ms = int(finfo.get("next_funding_time_ms", 0) or 0)
        now_ms = int(time.time() * 1000)
        if next_ms >= now_ms and next_ms > 0:
            minutes_to_funding = (next_ms - now_ms) / 60_000.0
        if isinstance(finfo.get("mark_price"), (int, float)) and float(finfo["mark_price"]) > 0:
            live_mark = float(finfo["mark_price"])

    pays_high_funding = (dir_init == "LONG" and funding_rate >= 0.0005) or (
        dir_init == "SHORT" and funding_rate <= -0.0005
    )
    if 0.0 <= minutes_to_funding < 15.0 and pays_high_funding:
        _LAST_RECORD_POSITION_REASON = f"Funding rate tinggi ({funding_rate*100:+.4f}%) mendekati jam funding ({minutes_to_funding:.1f}m)"
        print(
            f"[FUNDING GATE] 🛑 REJECT_FUNDING_BOUNDARY_GUARD: {pair_init} {dir_init} pays "
            f"{funding_rate*100:+.4f}% in {minutes_to_funding:.1f}m (< 15m). Entry blocked.",
            flush=True,
        )
        return None

    if live_mark is None:
        live_mark = _safe_get_market_price(_bn, pair_init)

    if live_mark is not None and live_mark > 0 and entry_p > 0:
        drift_frac = abs(live_mark - entry_p) / entry_p
        drift_tol = max(0.005, 0.6 * sl_pct_raw)
        if drift_frac > drift_tol:
            _LAST_RECORD_POSITION_REASON = f"Entry drift terlalu jauh ({drift_frac*100:.2f}% > tol {drift_tol*100:.2f}%)"
            print(
                f"[ENTRY DRIFT] 🛑 STALE_ENTRY_DRIFT: {pair_init} plan=${entry_p:.4f} vs live=${live_mark:.4f} "
                f"(drift={drift_frac*100:.2f}% > tol={drift_tol*100:.2f}%). Entry rejected.",
                flush=True,
            )
            return None
        if drift_frac > 1e-6:
            d_sign_adj = -1.0 if dir_init == "SHORT" else 1.0
            d_sl_plan = abs(entry_p - sl) / entry_p if sl > 0 else 0.0
            # Cap re-anchored SL strictly inside max_sl_pct so tick rounding NEVER breaches HardRiskEngine!
            max_sl_frac_lim = float(cfg.get("max_sl_pct", 2.25) or 2.25) / 100.0
            if d_sl_plan > max_sl_frac_lim:
                d_sl_plan = max(0.004, max_sl_frac_lim - 0.0002)
            d_tp2_plan = abs(tp2_init - entry_p) / entry_p if tp2_init > 0 else 0.0
            d_tp1_plan = abs(tp1_init - entry_p) / entry_p if tp1_init > 0 else 0.0
            _dec_adj = 8 if live_mark < 0.01 else 6
            entry_p = live_mark
            if d_sl_plan > 0:
                sl = round(entry_p * (1.0 - d_sign_adj * d_sl_plan), _dec_adj)
            if d_tp2_plan > 0:
                tp2_init = round(entry_p * (1.0 + d_sign_adj * d_tp2_plan), _dec_adj)
                tp = tp2_init
            if d_tp1_plan > 0:
                tp1_init = round(entry_p * (1.0 + d_sign_adj * d_tp1_plan), _dec_adj)
            if order_type != "LIMIT" or (orig_entry_p > 0 and abs(limit_price - orig_entry_p) / orig_entry_p < 1e-4):
                limit_price = entry_p

    # 6. HARD RISK ENGINE VALIDATION & SIZING (B-9)
    rules = _safe_get_symbol_filters(_bn, pair_init)
    from market_data import KNOWN_MIN_NOTIONAL

    min_notional_eff = float((rules or {}).get("minNotional") or KNOWN_MIN_NOTIONAL.get(pair_init, 5.0))
    is_mkt_entry = (order_type == "MARKET")
    step_sz_eff = float(
        ((rules or {}).get("marketStepSize") or (rules or {}).get("stepSize") or 0.001)
        if is_mkt_entry
        else ((rules or {}).get("stepSize") or 0.001)
    )
    min_qty_eff = float(
        ((rules or {}).get("marketMinQty") or (rules or {}).get("minQty") or 0.001)
        if is_mkt_entry
        else ((rules or {}).get("minQty") or 0.001)
    )
    qty_prec_eff = int((rules or {}).get("quantityPrecision", 3) if rules else 3)

    cal_p_sig = signal.get("calibrated_prob")
    if cal_p_sig is None:
        cal_p_sig = signal.get("p_cal")
    if cal_p_sig is None:
        conf_val = float(signal.get("confidence_score") or 0)
        cal_p_sig = (conf_val / 100.0) if conf_val > 0 else 0.80
    else:
        cal_p_sig = float(cal_p_sig)
    p_hybrid_sig = float(signal.get("p_hybrid") if signal.get("p_hybrid") is not None else cal_p_sig)
    conf_set_sig = signal.get("conformal_set")
    if conf_set_sig is None:
        conf_set_sig = ["WIN"]

    _sig_qp_id = str(signal.get("quant_primary_id") or "").upper()
    _sn_rec = cfg.get("sniper_75_mode") or {}
    _is_brk_rec = _sig_qp_id in (
        "QUANT_H4_OFI_BREAKOUT",
        "QUANT_H4_SQUEEZE_BREAKOUT",
        "QUANT_H4_BTC_REGIME_CTA30",
        "QUANT_H6_BTC_REGIME_CTA20",
        "QUANT_S5_TURTLE48_BREAKOUT",
        "QUANT_S7_OFI_TAKER_IGNITION",
        "QUANT_S8_CALM_BTC_BREAKOUT",
    )
    _dec_tp2_r = float(_sn_rec.get("s5_tp2_runner_target_r", 4.00) or 4.00) if _is_brk_rec else float(_sn_rec.get("tp2_runner_target_r", 2.50) or 2.50)

    decision_payload = {
        "decision": "TRADE",
        "symbol": pair_init,
        "direction": dir_init,
        "entry_price": entry_p,
        "sl_price": sl,
        "tp_price": tp2_init,
        "target_tp2_r": _dec_tp2_r,
        "p_cal": cal_p_sig,
        "p_hybrid": p_hybrid_sig,
        "conformal_set": conf_set_sig,
    }
    if signal.get("p_tp1") is not None:
        decision_payload["p_tp1"] = float(signal["p_tp1"])
    if signal.get("rrr_net") is not None:
        decision_payload["rrr_net"] = float(signal["rrr_net"])
    if signal.get("ev_r") is not None:
        decision_payload["ev_r"] = float(signal["ev_r"])

    # Symmetric Multi-Slot Beta-Hedged Margin Allocation (e.g. 2-slot Max 1 LONG + 1 SHORT = 46.5% / 47% wallet each!):
    # - When max_concurrent == 1: uses full all_in_fraction (0.93).
    # - When max_concurrent >= 2 & open_count == 0: allocates (all_in_fraction / max_concurrent) per slot,
    #   gracefully falling back to 1-slot (0.93) ONLY if per-slot notional cannot clear Binance min_notional!
    # - When max_concurrent >= 2 & open_count >= 1: working_usdt is the REMAINING free balance (~53% wallet),
    #   so allocate symmetrically up to (total_working_wallet / max_concurrent) capped at 90% of remaining free margin!
    slot_all_in_fraction = all_in_fraction
    if sizing_mode == "ALL_IN" and max_concurrent > 1:
        _per_slot_wallet_frac = all_in_fraction / float(max_concurrent)
        if open_count == 0:
            _slot_notional_est = working_usdt * _per_slot_wallet_frac * float(leverage)
            if _slot_notional_est >= max(5.50, min_notional_eff * 1.05):
                slot_all_in_fraction = round(_per_slot_wallet_frac, 4)
            else:
                slot_all_in_fraction = all_in_fraction
        else:
            _total_working_est = max(working_usdt, max(0.0, total_wallet_usdt - effective_locked_vault))
            _target_slot_usd = _total_working_est * min(0.48, _per_slot_wallet_frac + 0.01)
            _eff_slot_usd = min(working_usdt * 0.90, _target_slot_usd)
            slot_all_in_fraction = round(min(0.90, max(0.05, _eff_slot_usd / max(working_usdt, 1e-9))), 4)

    # 5b. PYROFUEL v7.1 INSTITUTIONAL SHIELDS: CPPI HWM Drawdown Damper + Portfolio Open-Risk Cap
    base_risk_pct_entry = None
    cppi_res = {"active": False, "tier": "NORMAL", "multiplier": 1.0, "effective_risk_pct": None, "dd_from_hwm_pct": 0.0}
    port_cap_res = {"allowed": True, "capped": False, "existing_open_risk_pct": 0.0, "effective_risk_pct": None, "reason": "OK"}
    is_probation = False
    if sizing_mode != "ALL_IN":
        if gear_status.get("enabled") and gear_status.get("risk_pct") is not None:
            is_probation = False
            base_risk_pct_entry = float(gear_status.get("risk_pct", cfg.get("risk_pct", 5.0)))
        else:
            try:
                import journal
                rep = journal.generate_report() if hasattr(journal, "generate_report") else journal.generate_gate_report()
                is_probation = (rep.get("total_trades", 0) < 20) or not rep.get("gate_passed", False)
            except Exception:
                is_probation = True
            base_risk_pct_entry = float(cfg.get("probation_risk_pct", 2.0) if is_probation else cfg.get("risk_pct", 5.0))
        try:
            from risk.shields import evaluate_cppi_drawdown_damper, evaluate_portfolio_open_risk_cap

            _sh_path_entry = _get_shield_state_path()
            _vault_hwm_entry = 0.0
            try:
                _v_inst_sh = _get_vault_instance(cfg=cfg)
                if os.path.normcase(os.path.abspath(os.path.dirname(_v_inst_sh.state_path))) == os.path.normcase(os.path.abspath(os.path.dirname(_sh_path_entry))):
                    _vdata_hwm = read_json_safe(_v_inst_sh.state_path, default=None, strict_on_corrupt=False, expected_type=dict)
                    if isinstance(_vdata_hwm, dict):
                        _vault_hwm_entry = float(_vdata_hwm.get("high_water_mark_usdt", 0.0) or 0.0)
            except Exception:
                _vault_hwm_entry = 0.0

            _eq_ref_shields = max(live_equity_usdt, total_wallet_usdt, working_usdt)
            cppi_res = evaluate_cppi_drawdown_damper(
                live_equity_usdt=live_equity_usdt,
                hwm_equity_usdt=_vault_hwm_entry,
                base_risk_pct=base_risk_pct_entry,
                config=cfg,
                state_path=_sh_path_entry,
                persist=True,
            )
            _eff_risk_cppi = float(cppi_res.get("effective_risk_pct") or base_risk_pct_entry)
            if cppi_res.get("active"):
                print(
                    f"[CPPI DAMPER] 🛡️ {cppi_res.get('tier')} (DD={cppi_res.get('dd_from_hwm_pct', 0.0):.1f}% dari HWM "
                    f"${cppi_res.get('hwm_equity_usdt', 0.0):.2f}): risk {base_risk_pct_entry:.1f}% -> {_eff_risk_cppi:.2f}% "
                    f"({cppi_res.get('multiplier', 1.0):.2f}x)",
                    flush=True,
                )
            port_cap_res = evaluate_portfolio_open_risk_cap(
                open_positions=effective_open,
                total_equity_usdt=_eq_ref_shields,
                proposed_risk_pct=_eff_risk_cppi,
                config=cfg,
            )
            if not port_cap_res.get("allowed", True):
                _LAST_RECORD_POSITION_REASON = str(port_cap_res.get("reason") or "REJECT_MAX_PORTFOLIO_OPEN_RISK")
                print(
                    f"[PORTFOLIO RISK CAP] 🛑 {pair_init} ditolak: {_LAST_RECORD_POSITION_REASON}",
                    flush=True,
                )
                return None
            base_risk_pct_entry = float(port_cap_res.get("effective_risk_pct") or _eff_risk_cppi)
            if port_cap_res.get("capped"):
                print(
                    f"[PORTFOLIO RISK CAP] 🛡️ Open risk {port_cap_res.get('existing_open_risk_pct', 0.0):.1f}%/"
                    f"{port_cap_res.get('max_portfolio_open_risk_pct', 22.0):.0f}% -> risk baru dipangkas jadi {base_risk_pct_entry:.2f}%",
                    flush=True,
                )
        except Exception as _sh_exc:
            logger.debug("CPPI / Portfolio open-risk shield skipped: %s", _sh_exc)

    account_state_payload = {
        "available_balance_usdt": avail_usdt,
        "live_equity": live_equity_usdt,
        "realized_equity": total_wallet_usdt,
        "realized_daily_dd_pct": risk_eng.compute_daily_dd_pct(total_wallet_usdt),
        "unrealized_daily_dd_pct": risk_eng.compute_daily_dd_pct(live_equity_usdt),
        "consecutive_losses": risk_eng.consecutive_losses,
        "daily_dd_pct": risk_eng.compute_daily_dd_pct(total_wallet_usdt),
        "open_positions_count": open_count,
        "same_direction_count": same_dir_count,
        "max_same_direction_positions": max_same_dir,
        "effective_all_in_fraction": slot_all_in_fraction,
    }
    if base_risk_pct_entry is not None:
        account_state_payload["effective_risk_pct"] = base_risk_pct_entry
    market_state_payload = {
        "min_notional": min_notional_eff,
        "step_size": step_sz_eff,
        "min_qty": min_qty_eff,
        "quantity_precision": qty_prec_eff,
        "minutes_to_funding": minutes_to_funding,
        "funding_rate": funding_rate,
    }
    if signal.get("liquidation_price") is not None:
        market_state_payload["liquidation_price"] = float(signal["liquidation_price"])

    risk_val = risk_eng.validate_and_size(
        decision=decision_payload,
        account_state=account_state_payload,
        market_state=market_state_payload,
    )
    if not risk_val.get("allowed"):
        _rr_code = str(risk_val.get("reject_reason") or "")
        _LAST_RECORD_POSITION_REASON = f"HardRiskEngine: {_rr_code}"
        if _rr_code in ("SKIP_MIN_NOTIONAL", "REJECTED_LOW_BALANCE", "REJECTED_VAULT_PROTECTED"):
            _sid_mn = register_auto_shadow_trade(signal, f"Saldo tidak cukup untuk minNotional ({_rr_code}, avail=${avail_usdt:.2f})", cfg)
            if _sid_mn:
                _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_mn}"
                print(f"[SHADOW] 👻 {pair_init} gagal {_rr_code} (saldo ${avail_usdt:.2f}): dicatat sebagai shadow {_sid_mn}.", flush=True)
                return None
        print(
            f"[HARD RISK] 🛑 Entry rejected by HardRiskEngine for {pair_init}: "
            f"{_rr_code} ({risk_val})",
            flush=True,
        )
        return None

    sl_pct = abs(entry_p - sl) / entry_p if (entry_p > 0 and sl > 0) else 0.008
    _fx = get_fx_info()

    if sizing_mode == "ALL_IN":
        calc_margin_usd = float(risk_val.get("margin_usdt") or (working_usdt * slot_all_in_fraction))
        calc_margin_usd = min(calc_margin_usd, working_usdt * 0.93)
        pos_size_usd = round(calc_margin_usd, 4)
        pos_size = int(pos_size_usd * _fx.get("usd_idr", 16500))
        _wallet_risk_frac = pos_size_usd / max(total_wallet_usdt, working_usdt, 1e-9)
        est_sl_loss_pct = round(sl_pct * leverage * _wallet_risk_frac * 100.0, 2)
        _slot_lbl = f"Slot {open_count + 1}/{max_concurrent} Beta-Hedged" if max_concurrent > 1 else "Single-Slot"
        print(
            f"[SIZING] 🔥 Mode ALL_IN [{_slot_lbl}] ({slot_all_in_fraction*100:.1f}% Free / {_wallet_risk_frac*100:.1f}% Wallet): "
            f"Avail=${avail_usdt:.2f} (Vault=${locked_vault_usdt:.2f}), SL={sl_pct*100:.2f}% "
            f"(Risiko Ekuitas=-{est_sl_loss_pct:.1f}%), Margin=${pos_size_usd:.2f} USDT, Notional=${pos_size_usd*leverage:.2f}",
            flush=True,
        )
    else:
        risk_pct = float(
            base_risk_pct_entry
            if base_risk_pct_entry is not None
            else (
                gear_status.get("risk_pct", cfg.get("risk_pct", 5.0))
                if (gear_status.get("enabled") and gear_status.get("risk_pct") is not None)
                else (cfg.get("probation_risk_pct", 2.0) if is_probation else cfg.get("risk_pct", 5.0))
            )
        )
        target_loss_usd = working_usdt * (risk_pct / 100.0)
        calc_margin_usd = min(target_loss_usd / (sl_pct * leverage), working_usdt * all_in_fraction)
        min_margin_for_notional = (min_notional_eff * 1.02) / leverage
        calc_margin_usd = max(calc_margin_usd, min_margin_for_notional)
        if calc_margin_usd > (working_usdt * 0.98) + 1e-6:
            _LAST_RECORD_POSITION_REASON = f"Kebutuhan margin ${calc_margin_usd:.2f} > kapasitas ${working_usdt * 0.98:.2f}"
            _sid_cap = register_auto_shadow_trade(signal, _LAST_RECORD_POSITION_REASON, cfg)
            if _sid_cap:
                _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_cap}"
                print(f"[SHADOW] 👻 Kapasitas margin kurang (${working_usdt:.2f}): setup dicatat sebagai shadow {_sid_cap}.", flush=True)
            else:
                print(
                    f"[SIZING] 🛡️ REJECTED_NOTIONAL_CAPACITY: required margin ${calc_margin_usd:.2f} "
                    f"> working cap ${working_usdt * 0.98:.2f} (Vault=${locked_vault_usdt:.2f}).",
                    flush=True,
                )
            return None
        if max_budget > 0:
            max_budget_usd = max_budget / _fx.get("usd_idr", 16500)
            calc_margin_usd = min(calc_margin_usd, max_budget_usd)
        pos_size_usd = round(calc_margin_usd, 4)
        pos_size = int(pos_size_usd * _fx.get("usd_idr", 16500))
        _shield_suffix = ""
        if cppi_res.get("active"):
            _shield_suffix += f" | CPPI {cppi_res.get('multiplier', 1.0):.2f}x"
        if port_cap_res.get("capped"):
            _shield_suffix += f" | OpenCap {port_cap_res.get('existing_open_risk_pct', 0.0):.1f}%"
        prob_tag = (
            f"{gear_status.get('code', 'GEAR')} ({risk_pct:.1f}% risk{_shield_suffix})"
            if (gear_status.get("enabled") and gear_status.get("risk_pct") is not None)
            else (f"PROBATION ({risk_pct:.1f}% risk{_shield_suffix})" if is_probation else f"STANDARD ({risk_pct:.1f}% risk{_shield_suffix})")
        )
        print(
            f"[SIZING] ⚖️ Mode RISK_FRACTIONAL [{prob_tag}]: Saldo=${avail_usdt:.2f}, SL={sl_pct*100:.2f}%, "
            f"Margin=${pos_size_usd:.2f} USDT (Rp {pos_size:,.0f}), Notional=${pos_size_usd*leverage:.2f}",
            flush=True,
        )

    auto_execute = cfg.get("auto_execute", cfg.get("auto_execute_on_binance", True))

    entry_px_init = float(entry_p or 0)
    d_sign_init = -1.0 if dir_init == "SHORT" else 1.0
    sl_dist_init = abs(entry_px_init - sl) / entry_px_init if (entry_px_init > 0 and sl > 0) else 0.012
    tp1_r_init = float(((cfg.get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 0.90)
    if tp1_init <= 0 and entry_px_init > 0:
        _tp1_dec = 8 if entry_px_init < 0.01 else 6
        tp1_init = round(entry_px_init * (1.0 + d_sign_init * tp1_r_init * sl_dist_init), _tp1_dec)
    tp2_init = float(tp2_init or tp or tp1_init)

    # Stamp 10th SOP check (live exchange risk guard verified!) onto sop_audit before persisting position
    sop_audit_sig = signal.get("sop_audit")
    if isinstance(sop_audit_sig, dict):
        sop_audit_final = dict(sop_audit_sig)
        chk_list = list(sop_audit_sig.get("checks") or [])
        if not any(isinstance(c, dict) and c.get("code") == "SOP_10_EXCHANGE_RISK_GUARD" for c in chk_list):
            chk_list.append({
                "code": "SOP_10_EXCHANGE_RISK_GUARD",
                "status": "PASS",
                "detail": f"HardRisk+Vault+Funding+Drift+Cap OK (avail=${avail_usdt:.2f}, vault=${locked_vault_usdt:.2f})",
            })
        sop_audit_final["checks"] = chk_list
        sop_audit_final["passed_count"] = sum(1 for c in chk_list if isinstance(c, dict) and c.get("status") == "PASS")
        sop_audit_final["total_count"] = len(chk_list)
        sop_audit_final["all_passed"] = (sop_audit_final["passed_count"] == sop_audit_final["total_count"])
    else:
        sop_audit_final = None

    pos = {
        "id": signal.get("id") or f"POS_{signal.get('symbol', 'UNK')}_{int(time.time() * 1000)}_{uuid.uuid4().hex[:6]}",
        "symbol": signal.get("symbol", ""),
        "binance_pair": signal.get("binance_pair", ""),
        "direction": dir_init,
        "entry_price": entry_px_init,
        "entry_price_idr": convert_usd_to_idr(entry_px_init),
        "take_profit": tp2_init,
        "take_profit_1": tp1_init,
        "take_profit_2": tp2_init,
        "stop_loss": sl,
        "init_stop_loss": sl,
        "leverage": leverage,
        "margin_type": margin_type,
        "order_type": order_type,
        "limit_price": limit_price,
        "position_size_idr": pos_size,
        "position_size_usd": pos_size_usd,
        "position_size_usdt": pos_size_usd,  # USDT ≈ USD for execution
        "risk_reward_ratio": signal.get("risk_reward_ratio", "1:2.0"),
        "confidence_score": signal.get("confidence_score", 0),
        "setup_name": signal.get("setup_name", "N/A"),
        "quant_primary_id": signal.get("quant_primary_id", "NONE"),
        "primary_signal_source": signal.get("primary_signal_source", "LLM_DISCRETIONARY"),
        "ws_micro_live": bool(signal.get("ws_micro_live", False)),
        "h4_trend": signal.get("h4_trend", "N/A"),
        "regime": signal.get("regime", "NORMAL"),
        "p_quant_ml": signal.get("p_quant_ml"),
        "p_knn": signal.get("p_knn"),
        "p_llm": signal.get("p_llm"),
        "p_raw": signal.get("p_raw") if signal.get("p_raw") is not None else signal.get("p_uncalibrated", signal.get("raw_confidence")),
        "raw_confidence": signal.get("raw_confidence") if signal.get("raw_confidence") is not None else signal.get("p_raw"),
        "p_uncalibrated": signal.get("p_uncalibrated") if signal.get("p_uncalibrated") is not None else signal.get("p_raw"),
        "calibrated_prob": signal.get("calibrated_prob"),
        "conformal_set": signal.get("conformal_set"),
        "quant_feature_vector": signal.get("quant_feature_vector"),
        "math_proof": signal.get("math_proof"),
        "sop_audit": sop_audit_final,
        "active_gear": gear_status if gear_status.get("enabled") else None,
        "max_hold_hours": float(signal.get("max_hold_hours") or 0.0),
        "estimated_time_horizon": signal.get("estimated_time_horizon", "N/A"),
        "opened_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "opened_ts": time.time(),
        "max_r_reached": 0.0,
        "status": "OPEN",
        "pnl_idr": 0,
        "pnl_usd": 0,
        "pnl_pct": 0.0,
        "exchange": "BINANCE_FUTURES"
    }
    
    # === EXECUTE REAL TRADE (100% BINANCE FUTURES) ===
    if auto_execute:
        bn_client = get_binance_client()
        if bn_client:
            try:
                exec_sig = {
                    "id": pos["id"],
                    "binance_pair": pos["binance_pair"],
                    "symbol": pos["symbol"],
                    "direction": pos["direction"],
                    "leverage": pos["leverage"],
                    "margin_type": pos["margin_type"],
                    "order_type": pos["order_type"],
                    "limit_price": pos["limit_price"],
                    "entry_price": pos["entry_price"],
                    "take_profit": pos["take_profit"],
                    "stop_loss": pos["stop_loss"],
                    "position_size_usdt": pos["position_size_usdt"],
                    "math_proof": signal.get("math_proof") or {},
                }
                if signal.get("client_order_id"):
                    exec_sig["client_order_id"] = signal["client_order_id"]
                execution_result = bn_client.execute_full_trade(signal=exec_sig, config=cfg)

                exec_status = str(execution_result.get("status", "")).upper()
                still_open = bool(execution_result.get("binance_position_still_open", False))
                is_synced = bool(execution_result.get("binance_synced", False))

                pos["binance_execution"] = execution_result
                pos["order_id"] = execution_result.get("order_id")
                pos["routing_used"] = execution_result.get("routing_used", pos["order_type"])

                if (is_synced or still_open) and exec_status != "SKIPPED_ALREADY_OPEN":
                    pos["binance_synced"] = True
                    pos["entry_price"] = float(execution_result.get("entry_price") or pos["entry_price"])
                    pos["entry_price_idr"] = convert_usd_to_idr(pos["entry_price"])
                    if execution_result.get("leverage"):
                        pos["leverage"] = int(execution_result["leverage"])
                    if execution_result.get("margin_type"):
                        pos["margin_type"] = str(execution_result["margin_type"]).upper()
                    if execution_result.get("position_size_usdt") is not None and float(execution_result.get("position_size_usdt") or 0) > 0:
                        pos["position_size_usdt"] = round(float(execution_result["position_size_usdt"]), 4)
                        pos["position_size_usd"] = pos["position_size_usdt"]
                        pos["initial_position_size_usd"] = pos["position_size_usdt"]
                        pos["position_size_idr"] = int(round(pos["position_size_usd"] * _fx.get("usd_idr", 16500)))
                    pos["take_profit"] = execution_result.get("take_profit") or pos["take_profit"]
                    pos["take_profit_2"] = pos["take_profit"]
                    pos["stop_loss"] = execution_result.get("stop_loss") or pos["stop_loss"]
                    pos["init_stop_loss"] = execution_result.get("stop_loss") or pos.get("init_stop_loss") or pos["stop_loss"]
                    pos["sl_algo_id"] = execution_result.get("sl_algo_id")
                    pos["tp_algo_id"] = execution_result.get("tp_algo_id")
                    pos["tp_order_id"] = execution_result.get("tp_order_id")
                    pos["tp_is_maker_limit"] = bool(execution_result.get("tp_is_maker_limit", False))
                    if execution_result.get("fill_execution_type"):
                        pos["fill_execution_type"] = execution_result.get("fill_execution_type")
                    pos["sl_state"] = "UNPROTECTED_RECOVERY" if still_open else execution_result.get("sl_state", "CONFIRMED")
                    pos["sl_verified"] = False if still_open else bool(execution_result.get("sl_verified", pos["sl_state"] == "CONFIRMED"))
                    if execution_result.get("liquidation_price") is not None:
                        pos["liquidation_price"] = float(execution_result["liquidation_price"])
                    pos["quantity"] = execution_result.get("quantity")
                    if execution_result.get("quantity") is not None:
                        pos["initial_quantity"] = float(execution_result["quantity"])
                    if signal.get("signal_id"):
                        pos["signal_id"] = signal["signal_id"]

                    # Sync post-fill re-anchored SL & TP2 from execute_full_trade before re-anchoring TP1
                    if float(execution_result.get("stop_loss") or 0) > 0:
                        pos["stop_loss"] = float(execution_result["stop_loss"])
                        pos["init_stop_loss"] = float(execution_result["stop_loss"])
                    if float(execution_result.get("take_profit") or 0) > 0:
                        pos["take_profit"] = float(execution_result["take_profit"])
                        pos["take_profit_2"] = float(execution_result["take_profit"])

                    # Re-anchor take_profit_1 to actual fill_px right alongside stop_loss & take_profit_2!
                    sniper_open_cfg = cfg.get("sniper_75_mode") or {}
                    _fill_ep = float(pos.get("entry_price") or 0.0)
                    _init_sl_ep = float(pos.get("init_stop_loss") or pos.get("stop_loss") or 0.0)
                    _tp2_ep = float(pos.get("take_profit_2") or pos.get("take_profit") or 0.0)
                    if _fill_ep > 0 and _init_sl_ep > 0:
                        _risk_dist_fill = abs(_fill_ep - _init_sl_ep)
                        _tp1_r_fill = float(sniper_open_cfg.get("tp1_lock_trigger_r") or 1.25)
                        _sgn_fill = 1.0 if pos["direction"] == "LONG" else -1.0
                        _reanchored_tp1 = _round_price_dyn(_fill_ep + _sgn_fill * _tp1_r_fill * _risk_dist_fill, bn_client=bn_client, pair=pos["binance_pair"])
                        if _tp2_ep > 0:
                            if pos["direction"] == "LONG" and _reanchored_tp1 >= _tp2_ep:
                                _reanchored_tp1 = _round_price_dyn(_fill_ep + 0.55 * (_tp2_ep - _fill_ep), bn_client=bn_client, pair=pos["binance_pair"])
                            elif pos["direction"] == "SHORT" and _reanchored_tp1 <= _tp2_ep:
                                _reanchored_tp1 = _round_price_dyn(_fill_ep - 0.55 * (_fill_ep - _tp2_ep), bn_client=bn_client, pair=pos["binance_pair"])
                        if _reanchored_tp1 > 0:
                            pos["take_profit_1"] = _reanchored_tp1

                    # Feature #2: Rest native Post-Only Maker LIMIT TP1 (GTX reduceOnly, pf_tp1_) when SL is confirmed & partial > 0
                    tp1_maker_frac = _get_tp1_partial_frac(cfg, default=0.0)
                    if (
                        not still_open
                        and pos.get("sl_state") == "CONFIRMED"
                        and tp1_maker_frac > 0
                        and float(pos.get("take_profit_1") or 0) > 0
                        and hasattr(bn_client, "place_maker_tp1_order")
                        and not _is_unmocked_bf_method(bn_client, "place_maker_tp1_order")
                    ):
                        try:
                            mk_tp1 = bn_client.place_maker_tp1_order(
                                pos["binance_pair"],
                                pos["direction"],
                                float(pos["take_profit_1"]),
                                fraction=tp1_maker_frac,
                            )
                            if isinstance(mk_tp1, dict) and mk_tp1.get("placed"):
                                pos["tp1_maker_placed"] = True
                                pos["tp1_maker_order_id"] = mk_tp1.get("order_id")
                                pos["tp1_maker_qty"] = mk_tp1.get("partial_qty")
                                if mk_tp1.get("tp2_order_id") is not None:
                                    pos["tp_order_id"] = mk_tp1.get("tp2_order_id")
                                if mk_tp1.get("tp2_algo_id") is not None:
                                    pos["tp_algo_id"] = mk_tp1.get("tp2_algo_id")
                                print(
                                    f"[BINANCE] 🎯 Maker GTX LIMIT TP1 placed @ ${mk_tp1.get('tp1_price')} "
                                    f"(qty={mk_tp1.get('partial_qty')}, Order #{mk_tp1.get('order_id')})",
                                    flush=True,
                                )
                            elif isinstance(mk_tp1, dict) and mk_tp1.get("would_cross"):
                                pos["tp1_maker_placed"] = False
                                pos["tp1_maker_would_cross"] = True
                                print(
                                    f"[BINANCE] ℹ️ Maker GTX TP1 skipped (-5022 post-only would cross @ ${mk_tp1.get('tp1_price')}); "
                                    f"monitor will manage TP1 cleanly without silent taker cross.",
                                    flush=True,
                                )
                        except Exception as mk_exc:
                            logger.debug("Optional Maker LIMIT TP1 placement skipped on %s: %s", pos["binance_pair"], mk_exc)

                    tca_res = execution_result.get("tca") if isinstance(execution_result.get("tca"), dict) else None
                    if tca_res and tca_res.get("fee_usdt") is not None:
                        pos["fee_usd"] = round(float(tca_res["fee_usdt"]), 6)
                    else:
                        pos["fee_usd"] = round(pos["position_size_usd"] * pos["leverage"] * 0.0005, 4)

                    if still_open:
                        pos["emergency_close_failed"] = True
                        send_telegram(
                            f"🚨 <b>[CRITICAL] UNPROTECTED LIVE POSITION {pos['binance_pair']}</b>\n"
                            f"SL & emergency close gagal! Posisi tetap aktif ({pos['direction']} qty={pos.get('quantity')}) dan dicatat untuk recovery segera.\n"
                            f"Detail: <i>{execution_result.get('critical_alert') or execution_result.get('error')}</i>"
                        )
                    elif exec_status == "EXECUTED_RECOVERY_PROTECTED":
                        pos["recovery_protected"] = True
                        send_telegram(
                            f"🛡️ <b>[RECOVERY PROTECTED] {pos['binance_pair']}</b>\n"
                            f"Exception pasca-order terdeteksi; posisi live ({pos['direction']} {pos['leverage']}x qty={pos.get('quantity')}) "
                            f"berhasil diamankan SL (Algo #{pos.get('sl_algo_id')})."
                        )

                    limit_str = f" @ ${limit_price:,.4f}" if order_type in ("LIMIT", "GTX", "MAKER_FIRST_GTX") else ""
                    print(f"[BINANCE] ✅ Real trade executed on Binance Futures: {pos['direction']} {pos['binance_pair']} "
                          f"${pos['position_size_usd']} {pos['leverage']}x {pos['margin_type']} {pos['routing_used']}{limit_str} TP: ${pos['take_profit']} SL: ${pos['stop_loss']} (Order #{pos['order_id']})", flush=True)
                else:
                    pos["binance_synced"] = False
                    _err_ex = str(execution_result.get("error") or "")
                    _LAST_RECORD_POSITION_REASON = f"Bursa menolak order ({exec_status or 'REJECTED'}): {_err_ex}"
                    if ("-2019" in _err_ex) or ("margin is insufficient" in _err_ex.lower()) or ("-4164" in _err_ex) or ("notional" in _err_ex.lower()):
                        _sid_ex = register_auto_shadow_trade(signal, f"Binance margin/notional tidak cukup ({_err_ex[:80]})", cfg)
                        if _sid_ex:
                            _LAST_RECORD_POSITION_REASON += f" → SHADOW trade {_sid_ex}"
                            print(f"[SHADOW] 👻 Binance margin/notional tidak cukup: setup dicatat sebagai shadow {_sid_ex}.", flush=True)
                            return None
                    if exec_status in ("ABORTED_UNPROTECTED_SL", "ABORTED_MODE_MISMATCH", "FAILED_UNKNOWN_POSITION_STATE") or execution_result.get("critical_alert"):
                        send_telegram(
                            f"⚠️ <b>[EXECUTION ABORTED] {pos['binance_pair']} ({exec_status or 'ABORTED'})</b>\n"
                            f"Detail: <i>{execution_result.get('error') or execution_result.get('critical_alert')}</i>\n"
                            f"Emergency flat verified: <b>{execution_result.get('emergency_flat_verified', False)}</b>"
                        )
                    print(f"[BINANCE] ⚠️ Binance execution rejected ({exec_status or 'REJECTED'}): {execution_result.get('error')}", flush=True)
                    return None
            except Exception as e:
                _LAST_RECORD_POSITION_REASON = f"Eksepsi eksekusi Binance: {e}"
                print(f"[BINANCE] ❌ Execution exception: {e}", flush=True)
                return None
        else:
            _LAST_RECORD_POSITION_REASON = "Klien Binance tidak aktif (periksa API key)"
            print("[BINANCE] ⚠️ Binance client not active! Check BINANCE_API_KEY / BINANCE_API_SECRET in .env", flush=True)
            return None

    if not pos.get("binance_synced"):
        _LAST_RECORD_POSITION_REASON = _LAST_RECORD_POSITION_REASON or "Order tidak tersinkronisasi di Binance"
        print(f"[EXECUTION] ⚠️ Order not executed on Binance Futures - skipping recording to prevent fake reports", flush=True)
        return None

    try:
        _save_positions_merged([pos])
    except CorruptedStateError as cse:
        print(f"[POSITION] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing to overwrite.", flush=True)

    try:
        save_hard_risk_engine(risk_eng, daily_trades_delta=1)
    except Exception as exc:
        logger.warning("save_hard_risk_engine failed after record_position: %s", exc)

    # Log new position & TCA execution to SQLite WAL Journal (include sl_plan & tp_plan for exact R-multiple accounting)
    try:
        import journal
        journal.open_trade({
            "id": pos["id"],
            "signal_id": pos.get("signal_id") or pos["id"],
            "symbol": pos["symbol"],
            "direction": pos["direction"],
            "open_ts": pos["opened_at"],
            "entry_fill": pos["entry_price"],
            "qty": pos.get("quantity") or (pos["position_size_usd"] * pos["leverage"] / pos["entry_price"] if pos["entry_price"] else 0),
            "leverage": pos["leverage"],
            "margin_usd": pos["position_size_usd"],
            "fee_usd": pos.get("fee_usd") if pos.get("fee_usd") is not None else round(pos["position_size_usd"] * pos["leverage"] * 0.0005, 4),
            "strategy_id": _resolve_strategy_pod_id(pos, fallback="AI_SETUP"),
            "regime": pos.get("regime", "NORMAL"),
            "cal_p": pos.get("calibrated_prob") or (float(pos.get("confidence_score", 70)) / 100.0),
            "sl_plan": float(pos.get("init_stop_loss") or pos.get("stop_loss") or 0.0),
            "tp_plan": float(pos.get("take_profit") or 0.0),
        })
        tca_payload = (pos.get("binance_execution") or {}).get("tca")
        if isinstance(tca_payload, dict) and tca_payload:
            tca_exec_id = journal.record_tca_execution({**tca_payload, "trade_id": pos["id"]})
            pos["tca_exec_id"] = tca_exec_id
            try:
                _save_positions_merged([pos])
            except CorruptedStateError:
                pass
        print(f"[JOURNAL] 📖 Open trade & TCA recorded in journal: {pos['id']}", flush=True)
    except Exception as je:
        print(f"[JOURNAL] ⚠️ Journal open trade logging error: {je}", flush=True)

    # Continuous AI Learning Memory: snapshot EVERY opened position immediately
    try:
        _get_trade_memory_instance().record_open(pos)
    except Exception as _me:
        logger.debug("AI trade memory record_open skipped for %s: %s", pos.get("id"), _me)

    return pos


PERF_LEDGER_FILE = os.path.join(RESULTS_DIR, "performance_ledger.json")

def _ensure_perf_ledger() -> dict:
    """
    Load or initialize the Persistent Performance Ledger from real verified closed trades (zero fake seed).
    """
    default_ledger = {
        "baseline_wins": 0,
        "baseline_losses": 0,
        "baseline_realized_pnl_idr": 0,
        "baseline_realized_pnl_usd": 0.0,
        "winning_trades": 0,
        "losing_trades": 0,
        "closed_trades": 0,
        "win_rate_pct": 0.0,
        "realized_pnl_idr": 0,
        "realized_pnl_usd": 0.0,
        "recorded_trade_ids": [],
        "learners_pending": [],
        "history": [],
        "updated_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
    }
    with get_file_lock(PERF_LEDGER_FILE):
        data = read_json_safe(
            PERF_LEDGER_FILE,
            default=None,
            strict_on_corrupt=True,
            expected_type=dict,
        )
        if isinstance(data, dict):
            # Strip legacy simulated baseline if no real recorded trades exist yet
            if data.get("baseline_wins") == 15 and not data.get("recorded_trade_ids"):
                data.update(default_ledger)
                atomic_write_json(PERF_LEDGER_FILE, data, make_bak=True)
            elif "learners_pending" not in data:
                data["learners_pending"] = []
            return data
        os.makedirs(RESULTS_DIR, exist_ok=True)
        atomic_write_json(PERF_LEDGER_FILE, default_ledger, make_bak=True)
        return default_ledger


def _update_closed_loop_learners(pos: dict, net_usd: float, exit_price: float, exit_reason: str) -> dict:
    """Run closed-loop online updates on close: HardRiskEngine, Bandit, Degradation, Calibrator, Conformal, ADWIN, 3-Brain.
    Returns a verifiable `learning_audit` receipt proving before/after parameter updates."""
    cfg = _get_config()
    strat_id = str(pos.get("setup_name") or "AI_SETUP")
    regime_str = str(pos.get("regime") or "NORMAL")
    entry_px = float(pos.get("entry_price") or 1.0)
    init_sl = float(pos.get("init_stop_loss") or pos.get("stop_loss") or 0.0)
    lev = float(pos.get("leverage", 20) or 20)
    pos_usd = float(pos.get("position_size_usd") or 1.0)
    sl_dist = max(0.0045, abs(entry_px - init_sl) / entry_px) if (entry_px > 0 and init_sl > 0) else 0.008
    risk_usd = max(0.02, pos_usd * lev * sl_dist)
    r_mult_net = round(float(net_usd) / risk_usd, 4)
    outcome_win = bool(float(net_usd) > 0)

    done_steps = set(pos.get("_completed_learner_steps") or [])
    step_errors = []
    audit_meta = {
        "verified": False,
        "r_multiple_net": r_mult_net,
        "outcome": "WIN" if outcome_win else "LOSS",
        "exit_reason": str(exit_reason or "CLOSED"),
        "brain1_n_updates_before": None,
        "brain1_n_updates_after": None,
        "brain1_bias_after": None,
        "brain2_episodes_after": None,
        "brain3_weights_after": None,
        "calibrator_samples_after": None,
    }

    def _mark_done(step_key: str):
        done_steps.add(step_key)
        pos["_completed_learner_steps"] = sorted(done_steps)

    # 1. HardRiskEngine Circuit Breaker update
    if "risk_engine" not in done_steps:
        try:
            eq_now = state.get("binance_wallet_balance_usdt")
            eq_val = float(eq_now) if eq_now else None
            # Load WITHOUT passing post-loss current_equity so record_trade_result() anchors daily_start_equity to pre-trade equity!
            eng = load_hard_risk_engine(cfg, current_equity=None)
            res_brk = eng.record_trade_result(
                net_pnl_usdt=float(net_usd),
                new_equity=eq_val,
                anchor_pre_trade_equity=True,
                pnl_r=r_mult_net,
            )
            if float(net_usd) < 0.0 and not res_brk.get("is_scratch", False):
                eng._last_loss_ts = time.time()
            elif float(net_usd) > 0.0:
                eng._last_loss_ts = 0.0
            save_hard_risk_engine(eng)
            if res_brk.get("breaker_active"):
                send_telegram(
                    f"🛑 <b>[HARD RISK BREAKER TRIPPED]</b>\n\n"
                    f"⚠️ Alasan: <code>{res_brk.get('breaker_reason')}</code>\n"
                    f"📉 Loss Beruntun: {res_brk.get('consecutive_losses')} | Daily DD: {res_brk.get('daily_dd_pct'):.2f}%\n"
                    f"❄️ Entry baru dikunci otomatis selama {cfg.get('breaker_cooldown_hours', 12)} jam untuk proteksi ekuitas."
                )
            _mark_done("risk_engine")
        except Exception as exc:
            logger.error("Closed-loop HardRiskEngine update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ HardRiskEngine error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("risk_engine", str(exc)))

    # 2. Contextual Thompson Bandit (canonical "{setup}|{stat_regime}" key matching scan query!)
    if "bandit" not in done_steps:
        try:
            from strategies.bandit_allocator import ContextualThompsonBandit
            bandit = ContextualThompsonBandit()
            b_setup, b_reg = _canonical_bandit_context(strat_id, regime_str)
            bandit.update(b_setup, b_reg, r_net=r_mult_net)
            _mark_done("bandit")
        except Exception as exc:
            logger.error("Closed-loop Bandit update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ Bandit error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("bandit", str(exc)))

    # 3. Walk-Forward Strategy Auto-Degradation check (Per-Pod quant_primary_id granularity v7.1)
    if "degradation" not in done_steps:
        try:
            from shadow.promote import evaluate_auto_degradation
            deg_strat_id = _resolve_strategy_pod_id(pos, fallback=strat_id)
            deg = evaluate_auto_degradation(deg_strat_id, window=15, min_trades=15)
            if isinstance(deg, dict):
                with get_file_lock(DEGRADED_STRAT_FILE):
                    degraded_map = read_json_safe(
                        DEGRADED_STRAT_FILE,
                        default={},
                        strict_on_corrupt=False,
                        expected_type=dict,
                    ) or {}
                    if deg.get("degraded"):
                        was_deg = bool((degraded_map.get(deg_strat_id) or {}).get("degraded"))
                        degraded_map[deg_strat_id] = {**deg, "updated_at": time.time()}
                        atomic_write_json(DEGRADED_STRAT_FILE, degraded_map)
                        if not was_deg:
                            send_telegram(f"⚠️ <b>[AUTO-DEGRADATION]</b> Pod strategi <code>{deg_strat_id}</code> turun ke <b>SHADOW_ONLY</b> ({deg.get('reason')}). Pod lain tetap berjalan LIVE.")
                    elif deg_strat_id in degraded_map:
                        degraded_map.pop(deg_strat_id, None)
                        atomic_write_json(DEGRADED_STRAT_FILE, degraded_map)
            _mark_done("degradation")
        except Exception as exc:
            logger.error("Closed-loop Auto-Degradation update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ Auto-Degradation error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("degradation", str(exc)))

    # 4. PAVA Calibrator + Adaptive Conformal Filter (persisted across restarts)
    # Fix double-calibration bug: feed pre-calibration `p_raw` into ProbabilityCalibrator, NOT post-calibration `cal_p`!
    cal_p = float(pos.get("calibrated_prob") or (float(pos.get("confidence_score", 70)) / 100.0))
    _raw_p_cand = pos.get("p_raw")
    if _raw_p_cand is None:
        _raw_p_cand = pos.get("p_uncalibrated")
    if _raw_p_cand is None:
        _raw_p_cand = pos.get("raw_confidence")
    if _raw_p_cand is None:
        _conf_fb = float(pos.get("confidence_score") or 0.0)
        _raw_p_cand = (_conf_fb / 100.0) if _conf_fb > 0 else cal_p
    p_raw_for_cal = max(0.01, min(0.99, float(_raw_p_cand)))
    cal_obj = None
    if "calibrator" not in done_steps:
        try:
            from features.hmm_drift import load_calibrator, save_calibrator
            cal_obj = load_calibrator()
            cal_obj.record_outcome(p_raw_for_cal, outcome_win, strategy_id=strat_id, regime=regime_str)
            save_calibrator(cal_obj)
            try:
                audit_meta["calibrator_samples_after"] = len(getattr(cal_obj, "history_y", []) or [])
            except Exception:
                pass
            _mark_done("calibrator")
        except Exception as exc:
            logger.error("Closed-loop Calibrator update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ Calibrator error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("calibrator", str(exc)))

    if "conformal" not in done_steps:
        try:
            from features.hmm_drift import load_conformal_filter, save_conformal_filter
            sniper_cfg = cfg.get("sniper_75_mode", {})
            c_filt = load_conformal_filter(alpha_target=float(sniper_cfg.get("conformal_alpha_target", 0.18)))
            c_filt.update(cal_p, outcome_win)
            save_conformal_filter(c_filt)
            _mark_done("conformal")
        except Exception as exc:
            logger.error("Closed-loop Conformal update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ Conformal error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("conformal", str(exc)))

    # 5. ADWIN Concept Drift Detector (trims stale pre-drift calibration window safely)
    if "adwin" not in done_steps:
        try:
            from features.hmm_drift import ADWINDetector, save_calibrator
            drift_res = ADWINDetector().update(r_mult_net)
            if drift_res.get("drift_detected"):
                print(f"[ADWIN DRIFT] 🌊 Concept drift detected in recent trade stream (window={drift_res.get('window_len')})", flush=True)
                if cal_obj is not None and len(getattr(cal_obj, "history_y", [])) > 25:
                    cal_obj.fit(cal_obj.history_p_raw[-25:], cal_obj.history_y[-25:])
                    save_calibrator(cal_obj)
            _mark_done("adwin")
        except Exception as exc:
            logger.error("Closed-loop ADWIN update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ ADWIN error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("adwin", str(exc)))

    # 6. Online TabularMetaModel + NeuroSymbolicEnsemble + EpisodicMarketMemory
    # Guarantee 100% learning coverage even for auto-imported / restarted / exchange-closed positions!
    x_vec = pos.get("quant_feature_vector")
    if not (isinstance(x_vec, list) and len(x_vec) >= 10):
        try:
            _mem_l = _get_trade_memory_instance()
            _open_rec = _mem_l.lookup_open_record(
                pos_id=pos.get("id"),
                pair=pos.get("binance_pair") or pos.get("symbol", "").replace("-USD", "USDT"),
            )
            if isinstance(_open_rec, dict) and isinstance(_open_rec.get("quant_feature_vector"), list) and len(_open_rec["quant_feature_vector"]) >= 10:
                x_vec = _open_rec["quant_feature_vector"]
                if not pos.get("setup_name") or pos.get("setup_name") == "N/A":
                    strat_id = str(_open_rec.get("setup_name") or strat_id)
                if not pos.get("regime") or pos.get("regime") == "NORMAL":
                    regime_str = str(_open_rec.get("regime") or regime_str)
        except Exception:
            pass
    if not (isinstance(x_vec, list) and len(x_vec) >= 10) and isinstance(pos.get("math_proof"), dict) and pos.get("math_proof"):
        try:
            from features.hmm_drift import extract_quant_feature_vector
            _pos_dir_fv = str(pos.get("direction") or "LONG").upper()
            try:
                x_vec = extract_quant_feature_vector(pos["math_proof"], pos, direction=_pos_dir_fv)
            except TypeError:
                x_vec = extract_quant_feature_vector(pos["math_proof"], pos)
        except Exception:
            x_vec = None
    if not (isinstance(x_vec, list) and len(x_vec) >= 10):
        try:
            from ai.trade_memory import synthesize_feature_vector_from_pos
            x_vec = synthesize_feature_vector_from_pos(pos)
        except Exception:
            x_vec = None

    if isinstance(x_vec, list) and len(x_vec) >= 10 and "meta_ensemble" not in done_steps:
        try:
            from features.hmm_drift import (
                load_tabular_meta_model,
                save_tabular_meta_model,
                load_ensemble_weights,
                save_ensemble_weights,
                append_episodic_episode,
                DEFAULT_EPISODES_PATH,
            )
            tab_model = load_tabular_meta_model(feature_dim=len(x_vec))
            try:
                audit_meta["brain1_n_updates_before"] = int(getattr(tab_model, "n_updates", 0) or 0)
            except Exception:
                pass
            tab_model.partial_fit(x_vec, 1 if outcome_win else 0)
            save_tabular_meta_model(tab_model)
            try:
                audit_meta["brain1_n_updates_after"] = int(getattr(tab_model, "n_updates", 0) or 0)
                audit_meta["brain1_bias_after"] = round(float(getattr(tab_model, "bias", 0.0) or 0.0), 4)
            except Exception:
                pass

            p_ml = float(pos.get("p_quant_ml") or 0.65)
            p_knn = float(pos.get("p_knn") or 0.65)
            p_llm = float(pos.get("p_llm") or (float(pos.get("confidence_score", 70)) / 100.0))
            ens = load_ensemble_weights()
            ens.update_from_outcome(p_ml, p_knn, p_llm, outcome_tp1_win=outcome_win, feature_vector=None)
            save_ensemble_weights(ens)
            try:
                w_after = getattr(ens, "weights", None)
                if isinstance(w_after, dict):
                    audit_meta["brain3_weights_after"] = {k: round(float(v), 3) for k, v in w_after.items()}
            except Exception:
                pass

            append_episodic_episode(
                feature_vector=x_vec,
                r_multiple_net=r_mult_net,
                outcome_win=outcome_win,
                regime=regime_str,
                strategy_id=strat_id,
                note=f"{pos.get('symbol')} {exit_reason}",
            )
            try:
                ep_rows = read_json_safe(DEFAULT_EPISODES_PATH, default=[], strict_on_corrupt=False, expected_type=list)
                if isinstance(ep_rows, list):
                    audit_meta["brain2_episodes_after"] = len(ep_rows)
            except Exception:
                pass
            _mark_done("meta_ensemble")
        except Exception as exc:
            logger.error("Closed-loop Meta/Ensemble/Episodic update failed for %s: %s", pos.get("id"), exc, exc_info=True)
            print(f"[LEARNERS] ❌ Meta/Ensemble error for {pos.get('id')}: {exc}", flush=True)
            step_errors.append(("meta_ensemble", str(exc)))

    if step_errors:
        raise RuntimeError(f"Closed-loop learner failure(s) for {pos.get('id')}: {step_errors}")

    audit_meta["verified"] = True
    audit_meta["steps_completed"] = sorted(done_steps)
    audit_meta["steps_total"] = len(done_steps)
    audit_meta["learned_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    pos["learning_audit"] = audit_meta
    print(
        f"[AI LEARNING VERIFIED] 🧠 {pos.get('symbol')} ({audit_meta['outcome']} {r_mult_net:+.2f}R) -> "
        f"{audit_meta['steps_total']} modules updated | Brain1 #{audit_meta.get('brain1_n_updates_after')} | "
        f"Brain2 {audit_meta.get('brain2_episodes_after')} ep | Brain3 {audit_meta.get('brain3_weights_after')}",
        flush=True,
    )
    return audit_meta


def _format_learning_receipt_line(pos: dict) -> str:
    """Format a compact verifiable AI learning receipt line for Trade-Closed Telegram notifications."""
    la = pos.get("learning_audit") if isinstance(pos, dict) else None
    if not isinstance(la, dict) or not la.get("verified"):
        return ""
    steps = la.get("steps_completed") or []
    b1 = la.get("brain1_n_updates_after")
    b2 = la.get("brain2_episodes_after")
    w3 = la.get("brain3_weights_after") or {}
    w3_str = (
        f"ML {w3.get('ml', 0)*100:.0f}%/kNN {w3.get('knn', 0)*100:.0f}%/LLM {w3.get('llm', 0)*100:.0f}%"
        if isinstance(w3, dict) and w3
        else "synced"
    )
    lessons = la.get("lessons") or []
    lesson_str = f" | Lesson: <i>{str(lessons[0])[:65]}</i>" if lessons else ""
    return (
        f"\n🧠 <b>AI Learning Verified ({len(steps)} modul):</b> "
        f"Brain1 #{b1 if b1 is not None else '?'} | Brain2 {b2 if b2 is not None else '?'} ep | "
        f"Brain3 ({w3_str}){lesson_str}"
    )


def _build_learner_snapshot(pos: dict) -> dict:
    keys = (
        "id", "symbol", "binance_pair", "direction", "setup_name", "regime",
        "entry_price", "init_stop_loss", "stop_loss", "leverage", "position_size_usd",
        "p_raw", "raw_confidence", "p_uncalibrated",
        "calibrated_prob", "confidence_score", "quant_feature_vector",
        "p_quant_ml", "p_knn", "p_llm",
    )
    return {k: pos.get(k) for k in keys if k in pos}


def _retry_pending_learners(max_attempts: int = 2) -> int:
    """Retry any closed trades in PERF_LEDGER_FILE['learners_pending'] whose learner update failed transiently."""
    retried_ok = 0
    try:
        with get_file_lock(PERF_LEDGER_FILE):
            ledger = _ensure_perf_ledger()
            pending_list = list(ledger.get("learners_pending") or [])
    except CorruptedStateError as cse:
        logger.error("PERF_LEDGER_FILE corrupt during _retry_pending_learners: %s", cse)
        return 0
    except Exception as exc:
        logger.error("Failed reading learners_pending: %s", exc)
        return 0

    if not pending_list:
        return 0

    remaining = []
    changed = False
    for entry in pending_list:
        if not isinstance(entry, dict):
            changed = True
            continue
        attempts = int(entry.get("attempts", 0))
        if attempts >= max_attempts:
            remaining.append(entry)
            continue
        pos_snap = dict(entry.get("pos") or {"id": entry.get("id")})
        if entry.get("completed_steps"):
            pos_snap["_completed_learner_steps"] = list(entry["completed_steps"])
        try:
            _update_closed_loop_learners(
                pos_snap,
                float(entry.get("net_usd", 0.0)),
                float(entry.get("exit_price", 0.0)),
                str(entry.get("exit_reason", "CLOSED")),
            )
            retried_ok += 1
            changed = True
            print(f"[LEARNERS] ✅ Retry succeeded for pending trade {entry.get('id')}", flush=True)
        except Exception as exc:
            changed = True
            updated_entry = dict(entry)
            updated_entry["attempts"] = attempts + 1
            updated_entry["last_error"] = str(exc)
            if pos_snap.get("_completed_learner_steps"):
                updated_entry["completed_steps"] = list(pos_snap["_completed_learner_steps"])
            updated_entry["last_retry_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
            remaining.append(updated_entry)
            logger.error("Pending learner retry failed for %s (attempt %d): %s", entry.get("id"), updated_entry["attempts"], exc)
            print(f"[LEARNERS] ⚠️ Pending retry failed for {entry.get('id')} (attempt {updated_entry['attempts']}): {exc}", flush=True)

    if changed:
        try:
            with get_file_lock(PERF_LEDGER_FILE):
                ledger_now = _ensure_perf_ledger()
                ledger_now["learners_pending"] = remaining
                ledger_now["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                atomic_write_json(PERF_LEDGER_FILE, ledger_now, make_bak=True)
        except Exception as exc:
            logger.error("Failed persisting updated learners_pending: %s", exc)

    return retried_ok


def _record_trade_close_in_journal(
    pos: dict,
    exit_price: float,
    exit_reason: str,
    pnl_usd: float = None,
    fee_usd: float = None,
    funding_usd: float = 0.0,
    gross_pnl_usd: float = None,
):
    """Helper to record closed trades into SQLite WAL journal, TCA markouts, performance_ledger, and online learners."""
    pos_id = pos.get("id")
    if not pos_id:
        return

    lev = int(pos.get("leverage", 20) or 20)
    pos_usd = float(pos.get("position_size_usd") or 1.0)
    entry_px = float(pos.get("entry_price") or 1.0)
    dir_str = str(pos.get("direction", "LONG")).upper()

    if gross_pnl_usd is not None:
        gross_val = float(gross_pnl_usd)
    elif pnl_usd is not None:
        gross_val = float(pnl_usd)
    else:
        if entry_px > 0:
            gross_val = ((exit_price - entry_px) / entry_px * pos_usd * lev) if dir_str == "LONG" else ((entry_px - exit_price) / entry_px * pos_usd * lev)
        else:
            gross_val = 0.0

    actual_fee_usd = round(float(fee_usd), 6) if fee_usd is not None else round(pos_usd * lev * 0.0010, 4)
    actual_funding_usd = round(float(funding_usd or 0.0), 6)
    net_usd = float(gross_val) - actual_fee_usd - actual_funding_usd

    try:
        fx_r = float(get_fx_info().get("usd_idr", 16500) or 16500)
    except Exception as fxe:
        logger.warning("get_fx_info failed during trade close recording (%s); defaulting FX=16500", fxe)
        fx_r = 16500.0
    net_idr = round(net_usd * fx_r)

    try:
        import journal
        close_payload = {
            "close_ts": pos.get("closed_at") or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "exit_fill": exit_price,
            "pnl_usd": round(gross_val, 4),
            "fee_usd": actual_fee_usd,
            "funding_usdt": actual_funding_usd,
            "net_pnl_usdt": round(net_usd, 6),
            "exit_reason": exit_reason,
            "is_estimated": 0,
        }
        j_res = journal.close_trade(pos_id, close_payload)
        if j_res is None:
            # Ensure auto-imported / pre-existing exchange positions exist in journal.db before closing
            journal.open_trade({
                "id": pos_id,
                "signal_id": pos.get("signal_id") or pos_id,
                "symbol": pos.get("symbol", ""),
                "direction": dir_str,
                "open_ts": pos.get("opened_at") or pos.get("opened_ts"),
                "entry_fill": entry_px,
                "qty": pos.get("quantity") or (pos_usd * lev / entry_px if entry_px > 0 else 0.0),
                "leverage": lev,
                "margin_usd": pos_usd,
                "fee_usd": actual_fee_usd,
                "strategy_id": pos.get("setup_name", "AI_SETUP"),
                "regime": pos.get("regime", "NORMAL"),
                "cal_p": pos.get("calibrated_prob") or (float(pos.get("confidence_score", 70)) / 100.0),
                "sl_plan": float(pos.get("init_stop_loss") or pos.get("stop_loss") or 0.0),
                "tp_plan": float(pos.get("take_profit") or 0.0),
            })
            journal.close_trade(pos_id, close_payload)
        try:
            journal.update_tca_markout(pos_id, "close", float(exit_price or 0.0))
        except Exception as m_exc:
            logger.warning("update_tca_markout(close) failed for %s: %s", pos_id, m_exc)
        print(f"[JOURNAL] 📕 Closed trade logged in journal: {pos_id} ({exit_reason}, Net PnL: ${net_usd:+.4f})", flush=True)
    except Exception as je:
        logger.error("Error logging closed trade %s to SQLite journal: %s", pos_id, je, exc_info=True)
        print(f"[JOURNAL] ⚠️ Error recording trade close in journal: {je}", flush=True)

    # Update Persistent Performance Ledger (Zero-Reset across restarts)
    should_run_learners = False
    try:
        with get_file_lock(PERF_LEDGER_FILE):
            ledger = _ensure_perf_ledger()
            rec_ids = list(ledger.get("recorded_trade_ids", []))
            pending_list = [e for e in (ledger.get("learners_pending") or []) if isinstance(e, dict)]
            if pos_id not in rec_ids:
                rec_ids.append(pos_id)
                if net_usd > 0:
                    ledger["winning_trades"] = int(ledger.get("winning_trades", 0)) + 1
                else:
                    ledger["losing_trades"] = int(ledger.get("losing_trades", 0)) + 1
                w = int(ledger["winning_trades"])
                l = int(ledger["losing_trades"])
                ledger["closed_trades"] = w + l
                ledger["win_rate_pct"] = round((w / max(1, w + l)) * 100.0, 2)
                ledger["realized_pnl_idr"] = round(float(ledger.get("realized_pnl_idr", 0)) + net_idr)
                ledger["realized_pnl_usd"] = round(float(ledger.get("realized_pnl_usd", 0.0)) + net_usd, 4)
                ledger["recorded_trade_ids"] = rec_ids[-500:]
                hist = list(ledger.get("history", []))
                hist.insert(0, {
                    "id": pos_id,
                    "symbol": pos.get("symbol"),
                    "direction": dir_str,
                    "entry_price": entry_px,
                    "close_price": exit_price,
                    "pnl_idr": net_idr,
                    "pnl_usd": round(net_usd, 4),
                    "gross_pnl_usd": round(gross_val, 4),
                    "fee_usd": actual_fee_usd,
                    "funding_usd": actual_funding_usd,
                    "exit_reason": exit_reason,
                    "closed_at": pos.get("closed_at") or datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
                })
                ledger["history"] = hist[:200]
                if not any(e.get("id") == pos_id for e in pending_list):
                    pending_list.append({
                        "id": pos_id,
                        "pos": _build_learner_snapshot(pos),
                        "net_usd": round(net_usd, 6),
                        "exit_price": float(exit_price or 0.0),
                        "exit_reason": str(exit_reason),
                        "attempts": 0,
                        "completed_steps": [],
                        "last_error": None,
                    })
                ledger["learners_pending"] = pending_list
                ledger["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                atomic_write_json(PERF_LEDGER_FILE, ledger, make_bak=True)
                should_run_learners = True
    except Exception as le:
        logger.error("Failed updating PERF_LEDGER_FILE for %s: %s", pos_id, le, exc_info=True)
        print(f"[LEDGER] ❌ Failed updating performance ledger for {pos_id}: {le}", flush=True)
        # Still try running learners rather than silently losing breaker/learner updates
        should_run_learners = True

    # Continuous AI Learning Memory: record EVERY closed position + post-mortem lessons immediately (deduplicated)
    mem_close_rec = None
    try:
        mem_close_rec = _get_trade_memory_instance().record_close(
            pos,
            exit_price=float(exit_price or 0.0),
            exit_reason=str(exit_reason or "CLOSED"),
            gross_pnl_usd=float(gross_val),
            fee_usd=float(actual_fee_usd),
            funding_usd=float(actual_funding_usd),
            net_pnl_usd=float(net_usd),
            source=str(pos.get("close_source") or "BOT_CLOSE"),
            binance_order_id=pos.get("close_order_id") or pos.get("order_id"),
        )
    except Exception as _mem_c_exc:
        logger.debug("AI trade memory record_close skipped for %s: %s", pos_id, _mem_c_exc)

    if should_run_learners:
        # Feature #3: Persist per-symbol post-SL cooldown on losing/SL closes (anti revenge-trade)
        try:
            _pair_cd = pos.get("binance_pair") or pos.get("symbol", "").replace("-USD", "USDT")
            _record_post_sl_symbol_cooldown(_pair_cd, exit_reason, net_usd)
        except Exception as cd_exc:
            logger.debug("Post-SL cooldown update skipped: %s", cd_exc)
        pos_copy = dict(pos)
        try:
            audit_res = _update_closed_loop_learners(pos_copy, net_usd, exit_price, exit_reason)
            if isinstance(audit_res, dict):
                steps_full = list(audit_res.get("steps_completed") or [])
                if mem_close_rec is not None and "trade_memory" not in steps_full:
                    steps_full.append("trade_memory")
                    audit_res["steps_completed"] = sorted(steps_full)
                    audit_res["steps_total"] = len(audit_res["steps_completed"])
                if isinstance(mem_close_rec, dict) and mem_close_rec.get("lessons"):
                    audit_res["lessons"] = list(mem_close_rec["lessons"])
                pos["learning_audit"] = audit_res
                try:
                    _get_trade_memory_instance().record_learning_audit(pos_id, audit_res)
                except Exception:
                    pass
            # Clear pending entry & attach learning_audit into performance ledger history once learners complete cleanly
            try:
                with get_file_lock(PERF_LEDGER_FILE):
                    ledger_done = _ensure_perf_ledger()
                    prev_pend = list(ledger_done.get("learners_pending") or [])
                    new_pend = [e for e in prev_pend if not (isinstance(e, dict) and e.get("id") == pos_id)]
                    ledger_changed = len(new_pend) != len(prev_pend)
                    if ledger_changed:
                        ledger_done["learners_pending"] = new_pend
                    if isinstance(pos.get("learning_audit"), dict):
                        for h_it in (ledger_done.get("history") or []):
                            if isinstance(h_it, dict) and h_it.get("id") == pos_id:
                                h_it["learning_audit"] = pos["learning_audit"]
                                ledger_changed = True
                                break
                    if ledger_changed:
                        ledger_done["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                        atomic_write_json(PERF_LEDGER_FILE, ledger_done, make_bak=True)
            except Exception as clr_exc:
                logger.warning("Failed clearing learners_pending for %s: %s", pos_id, clr_exc)
        except Exception as l_exc:
            logger.error("Closed-loop learner execution failed for %s; queued in learners_pending: %s", pos_id, l_exc, exc_info=True)
            print(f"[LEARNERS] ❌ Learner update failed for {pos_id} (queued for retry): {l_exc}", flush=True)
            try:
                with get_file_lock(PERF_LEDGER_FILE):
                    ledger_err = _ensure_perf_ledger()
                    pend_err = [e for e in (ledger_err.get("learners_pending") or []) if isinstance(e, dict)]
                    found = False
                    for e in pend_err:
                        if e.get("id") == pos_id:
                            e["attempts"] = int(e.get("attempts", 0)) + 1
                            e["last_error"] = str(l_exc)
                            if pos_copy.get("_completed_learner_steps"):
                                e["completed_steps"] = list(pos_copy["_completed_learner_steps"])
                            found = True
                            break
                    if not found:
                        pend_err.append({
                            "id": pos_id,
                            "pos": _build_learner_snapshot(pos),
                            "net_usd": round(net_usd, 6),
                            "exit_price": float(exit_price or 0.0),
                            "exit_reason": str(exit_reason),
                            "attempts": 1,
                            "completed_steps": list(pos_copy.get("_completed_learner_steps") or []),
                            "last_error": str(l_exc),
                        })
                    ledger_err["learners_pending"] = pend_err
                    ledger_err["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                    atomic_write_json(PERF_LEDGER_FILE, ledger_err, make_bak=True)
            except Exception as q_exc:
                logger.error("Failed persisting learners_pending failure state for %s: %s", pos_id, q_exc)


def _safe_sl_against_liquidation(entry_px: float, direction: str, sl_px: float, liq_px: float = 0.0, max_sl_pct: float = 2.25) -> float:
    """Ensure Stop Loss is strictly valid and inside liquidation price with >=28% safety margin."""
    if entry_px <= 0:
        return sl_px
    is_long = str(direction).upper() == "LONG"
    cap_dist = entry_px * (max_sl_pct / 100.0)
    if liq_px and liq_px > 0:
        if is_long and liq_px < entry_px:
            cap_dist = min(cap_dist, (entry_px - liq_px) * 0.72)
        elif (not is_long) and liq_px > entry_px:
            cap_dist = min(cap_dist, (liq_px - entry_px) * 0.72)
    cap_dist = max(cap_dist, entry_px * 0.004)
    if sl_px <= 0:
        return _round_price_dyn(entry_px - cap_dist if is_long else entry_px + cap_dist)
    if is_long:
        if sl_px >= entry_px or (liq_px > 0 and sl_px <= liq_px):
            return _round_price_dyn(entry_px - cap_dist)
    else:
        if sl_px <= entry_px or (liq_px > 0 and sl_px >= liq_px):
            return _round_price_dyn(entry_px + cap_dist)
    return _round_price_dyn(sl_px)


def _build_synced_binance_pos(lp: dict, bn_client, fx_rate: float) -> dict:
    """Construct a complete tracked position record from a live Binance Futures position & exchange algo orders."""
    sym = lp.get("symbol", "")
    amt = abs(float(lp.get("position_amount", lp.get("positionAmt", 0)) or 0))
    entry_px = float(lp.get("entry_price", lp.get("entryPrice", 0)) or 0)
    mark_px = float(lp.get("mark_price", lp.get("markPrice", entry_px)) or entry_px)
    liq_px = float(lp.get("liquidation_price", lp.get("liquidationPrice", 0)) or 0)
    lev = int(lp.get("leverage", 20) or 20)
    raw_amt = float(lp.get("position_amount", lp.get("positionAmt", 1 if lp.get("direction") != "SHORT" else -1)) or 1)
    dir_str = str(lp.get("direction") or ("LONG" if raw_amt >= 0 else "SHORT")).upper()
    live_upnl = float(lp.get("unrealized_pnl", lp.get("unRealizedProfit", 0)) or 0)

    tp_px = 0.0
    sl_px = 0.0
    sl_algo_id = None
    tp_algo_id = None
    tp_order_id = None
    tp_is_maker_limit = False
    tp1_maker_order_id = None
    tp1_maker_px = 0.0
    sl_state = "UNKNOWN"
    if bn_client and sym:
        try:
            ok_algo, open_algos = bn_client.get_open_algo_orders(sym)
            if ok_algo and isinstance(open_algos, list):
                sl_state = "MISSING"
                for ao in open_algos:
                    otype = str(ao.get("orderType", ao.get("type", ""))).upper()
                    tpx = float(ao.get("triggerPrice", ao.get("stopPrice", 0)) or 0)
                    if "TAKE_PROFIT" in otype and tpx > 0:
                        tp_px = tpx
                        tp_algo_id = ao.get("algoId")
                    elif "STOP" in otype and tpx > 0:
                        sl_px = tpx
                        sl_algo_id = ao.get("algoId")
                        sl_state = "CONFIRMED"
            else:
                # C-7: API failure during openAlgoOrders lookup MUST preserve UNKNOWN
                sl_state = "UNKNOWN"
        except Exception as exc:
            logger.warning("get_open_algo_orders failed during _build_synced_binance_pos(%s): %s", sym, exc)
            sl_state = "UNKNOWN"
        # Also discover resting standard Maker LIMIT reduceOnly TP1 (pf_tp1_) & TP2 (pf_tp2_) orders
        if hasattr(bn_client, "get_open_orders") and not _is_unmocked_bf_method(bn_client, "get_open_orders"):
            try:
                std_orders = bn_client.get_open_orders(sym)
                if isinstance(std_orders, list):
                    exp_tp_side = "SELL" if dir_str == "LONG" else "BUY"
                    for so in std_orders:
                        if not isinstance(so, dict):
                            continue
                        if str(so.get("type", "")).upper() != "LIMIT" or str(so.get("side", "")).upper() != exp_tp_side:
                            continue
                        cid_so = str(so.get("clientOrderId") or "").lower()
                        is_ro_so = (so.get("reduceOnly") is True) or (str(so.get("reduceOnly", "")).lower() == "true")
                        px_so = float(so.get("price") or 0.0)
                        if px_so <= 0:
                            continue
                        if cid_so.startswith("pf_tp1_"):
                            tp1_maker_order_id = so.get("orderId")
                            tp1_maker_px = px_so
                        elif (cid_so.startswith("pf_tp2_") or is_ro_so) and tp_px <= 0:
                            tp_px = px_so
                            tp_order_id = so.get("orderId")
                            tp_is_maker_limit = True
            except Exception as std_sync_exc:
                logger.debug("Standard openOrders TP discovery failed for %s: %s", sym, std_sync_exc)

    max_sl_cfg = float(_get_config().get("max_sl_pct", 2.25) or 2.25)
    # C-7: Only place SL when exchange confirmed MISSING (or existing confirmed SL violates liquidation).
    # When sl_state == "UNKNOWN", do NOT place a duplicate SL — wait and retry on next tick!
    sl_inside_liq = (
        sl_state == "CONFIRMED"
        and sl_px > 0
        and liq_px > 0
        and ((dir_str == "LONG" and sl_px <= liq_px) or (dir_str == "SHORT" and sl_px >= liq_px))
    )
    if sl_state == "MISSING" or sl_inside_liq:
        sl_px = _safe_sl_against_liquidation(entry_px, dir_str, 0.0, liq_px, max_sl_cfg)
        if bn_client and sym and sl_px > 0:
            try:
                sl_res = bn_client.set_stop_loss(sym, dir_str, sl_px)
                if isinstance(sl_res, dict) and "algoId" in sl_res:
                    sl_algo_id = sl_res["algoId"]
                    sl_state = "CONFIRMED"
                elif isinstance(sl_res, dict) and (sl_res.get("code") == -2021 or sl_res.get("would_immediately_trigger")):
                    sl_state = "UNPROTECTED_RECOVERY"
                else:
                    sl_state = "MISSING"
            except Exception as exc:
                logger.warning("set_stop_loss failed during _build_synced_binance_pos(%s): %s", sym, exc)
                sl_state = "MISSING"

    sl_delta = abs(entry_px - sl_px) if (entry_px > 0 and sl_px > 0) else (entry_px * 0.015)
    sgn = 1.0 if dir_str == "LONG" else -1.0
    _tp1_r_sync = float(((_get_config().get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 1.50)
    _tp2_r_sync = float(((_get_config().get("sniper_75_mode") or {}).get("tp2_runner_target_r")) or 2.50)
    tp1_px = tp1_maker_px if tp1_maker_px > 0 else (_round_price_dyn(entry_px + sgn * _tp1_r_sync * sl_delta, bn_client=bn_client, pair=sym) if entry_px > 0 else 0.0)
    if tp_px <= 0 and entry_px > 0 and sl_state != "UNKNOWN":
        tp_px = _round_price_dyn(entry_px + sgn * _tp2_r_sync * sl_delta, bn_client=bn_client, pair=sym)

    iso_margin = abs(float(lp.get("isolated_margin", lp.get("isolatedMargin", 0)) or ((amt * entry_px / lev) if lev else 0)))
    pnl_pct = round((live_upnl / iso_margin) * 100.0, 2) if iso_margin > 0 else 0.0

    synced_pos = {
        "id": f"POS_BINANCE_{sym}_{int(time.time())}",
        "order_id": f"SYNC_{sym}",
        "symbol": sym.replace("USDT", "-USD"),
        "binance_pair": sym,
        "direction": dir_str,
        "position_side": str(lp.get("position_side") or lp.get("positionSide") or "BOTH").upper(),
        "entry_price": entry_px,
        "entry_price_idr": round(entry_px * fx_rate, 2),
        "current_price": mark_px,
        "current_price_idr": round(mark_px * fx_rate, 2),
        "liquidation_price": liq_px,
        "take_profit": tp_px,
        "take_profit_1": tp1_px,
        "take_profit_2": tp_px,
        "stop_loss": sl_px,
        "init_stop_loss": sl_px,
        "sl_state": sl_state,
        "sl_algo_id": sl_algo_id,
        "tp_algo_id": tp_algo_id,
        "tp_order_id": tp_order_id,
        "tp_is_maker_limit": tp_is_maker_limit,
        "tp1_maker_placed": bool(tp1_maker_order_id),
        "tp1_maker_order_id": tp1_maker_order_id,
        "leverage": lev,
        "margin_type": lp.get("margin_type", "ISOLATED"),
        "order_type": "MARKET",
        "limit_price": entry_px,
        "position_size_usdt": iso_margin,
        "position_size_usd": iso_margin,
        "position_size_idr": round(iso_margin * fx_rate, 2),
        "opened_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "opened_ts": time.time(),
        "status": "OPEN",
        "pnl_pct": pnl_pct,
        "pnl_usd": round(live_upnl, 4),
        "pnl_idr": round(live_upnl * fx_rate, 2),
        "unrealized_pnl": round(live_upnl, 4),
        "exchange": "BINANCE_FUTURES",
        "binance_synced": True,
        "ai_sentinel_status": "ACTIVE_AI_MONITORED",
    }
    # Ensure auto-imported / manual Binance positions are also snapshotted in AI Trade Memory
    try:
        _get_trade_memory_instance().record_open(synced_pos)
    except Exception:
        pass
    return synced_pos


_THESIS_MONITOR = None
_MICRO_STATE_CACHE = {}
_PREV_DEPTH_BOOKS = {}
_SHADOW_LAST_SYNC_TS = 0.0


def _get_thesis_monitor():
    global _THESIS_MONITOR
    if _THESIS_MONITOR is None:
        from exec.thesis_monitor import IntrabarThesisMonitor
        _THESIS_MONITOR = IntrabarThesisMonitor(survival_threshold=0.18, required_consecutive_breaches=3)
    return _THESIS_MONITOR


def _fetch_live_micro_state(pair: str, bn_client=None) -> dict:
    """Compute REAL live OFI_50, TFI (500 aggTrades), VPIN, OI Quadrant, 15m Trend/RSI, spot_perp_div & sigma (20s cache)."""
    now = time.time()
    cached = _MICRO_STATE_CACHE.get(pair)
    if cached and (now - cached[0] < 20.0):
        return cached[1]

    micro = {
        "ofi_20": 0.0,
        "tfi_5m": 0.0,
        "tfi_proxy": 0.0,
        "spot_perp_div": 0.0,
        "vpin": None,
        "vpin_source": "none",
        "oi_quadrant": "UNAVAILABLE",
        "sigma": 0.35,
        "trend_15m": "NEUTRAL",
        "rsi_15m": 50.0,
        "data_live": False,
        "fetched_ts": now,
        "ts": now,
    }
    live_sources = 0

    # Primary sub-second continuous WS L2 + AggTrade + ForceOrder microstructure when stream daemon is live!
    ws_used_depth = False
    ws_used_trades = False
    try:
        from data.stream import get_live_stream_manager
        _ws_mgr_m = get_live_stream_manager()
        if getattr(_ws_mgr_m, "_running", False) or pair.upper() in getattr(_ws_mgr_m, "_buffers", {}):
            _ws_m = _ws_mgr_m.get_live_microstructure(pair, max_age_sec=12.0)
            if isinstance(_ws_m, dict) and _ws_m.get("live"):
                micro["ofi_20"] = float(_ws_m.get("obi_20", 0.0) or 0.0)
                micro["ofi_50"] = micro["ofi_20"]
                micro["ofi_live_10s"] = float(_ws_m.get("ofi_live_10s", 0.0) or 0.0)
                micro["ofi_zscore_live"] = float(_ws_m.get("ofi_zscore_live", 0.0) or 0.0)
                micro["spread_bps"] = float((_ws_m.get("depth20") or {}).get("spread_bps", 0.0) or 0.0)
                micro["long_liq_5m_usd"] = float(_ws_m.get("long_liq_5m_usd", 0.0) or 0.0)
                micro["short_liq_5m_usd"] = float(_ws_m.get("short_liq_5m_usd", 0.0) or 0.0)
                micro["source"] = "WS_L2_LIVE"
                ws_used_depth = True
                live_sources += 1
                if int(_ws_m.get("trade_count_60s", 0) or 0) > 0 or _ws_m.get("vpin_live") is not None:
                    micro["tfi_5m"] = float(_ws_m.get("tfi_5m", 0.0) or 0.0)
                    micro["tfi_proxy"] = round(min(0.99, abs(micro["tfi_5m"])), 4)
                    if _ws_m.get("vpin_live") is not None:
                        micro["vpin"] = float(_ws_m["vpin_live"])
                        micro["vpin_source"] = "WS_VOLUME_CLOCK"
                    ws_used_trades = True
                    live_sources += 1
    except Exception:
        pass

    if not ws_used_depth:
        try:
            book = bn_client.get_order_book(pair, limit=50) if bn_client and hasattr(bn_client, "get_order_book") else {}
            if not book:
                r_bk = _at_pooled_get(f"https://fapi.binance.com/fapi/v1/depth?symbol={pair}&limit=50", timeout=2.5, verify=True)
                if r_bk.status_code == 200:
                    book = r_bk.json()
                elif r_bk.status_code in (418, 429):
                    logger.warning("Microstate depth HTTP %s on %s", r_bk.status_code, pair)
            if book and book.get("bids") and book.get("asks"):
                from features.microstructure import compute_multilevel_ofi
                prev_bk = _PREV_DEPTH_BOOKS.get(pair, book)
                ofi_res = compute_multilevel_ofi(prev_bk, book)
                _PREV_DEPTH_BOOKS[pair] = book
                micro["ofi_20"] = float(ofi_res.get("obi_weighted_20", 0.0) or 0.0)
                micro["ofi_50"] = float(ofi_res.get("obi_depth_100", micro["ofi_20"]) or 0.0)
                live_sources += 1
        except Exception as exc:
            logger.debug("Microstate depth fetch error for %s: %s", pair, exc)

    if not ws_used_trades:
        try:
            r_ag = _at_pooled_get(f"https://fapi.binance.com/fapi/v1/aggTrades?symbol={pair}&limit=500", timeout=2.5, verify=True)
            if r_ag.status_code == 200:
                trades = r_ag.json() or []
                buy_v, sell_v = 0.0, 0.0
                for t in trades:
                    q_usd = float(t.get("p") or 0) * float(t.get("q") or 0)
                    if bool(t.get("m", False)):
                        sell_v += q_usd
                    else:
                        buy_v += q_usd
                tot_v = buy_v + sell_v
                if tot_v > 0:
                    tfi_val = (buy_v - sell_v) / tot_v
                    micro["tfi_5m"] = round(tfi_val, 4)
                    # Keep TFI magnitude explicitly labelled as `tfi_proxy` instead of faking genuine volume-clock VPIN!
                    micro["tfi_proxy"] = round(min(0.99, abs(tfi_val)), 4)
                    if micro.get("vpin") is None:
                        micro["vpin_source"] = "tfi_proxy"
                    live_sources += 1
            elif r_ag.status_code in (418, 429):
                logger.warning("Microstate aggTrades HTTP %s on %s", r_ag.status_code, pair)
        except Exception as exc:
            logger.debug("Microstate aggTrades error for %s: %s", pair, exc)

    try:
        r_pi = _at_pooled_get(f"https://fapi.binance.com/fapi/v1/premiumIndex?symbol={pair}", timeout=2.0, verify=True)
        if r_pi.status_code == 200:
            pi = r_pi.json() or {}
            m_p = float(pi.get("markPrice") or 0.0)
            i_p = float(pi.get("indexPrice") or 0.0)
            if m_p > 0 and i_p > 0:
                raw_basis = (i_p - m_p) / i_p
                micro["spot_perp_div"] = round(max(-2.5, min(2.5, raw_basis / 0.0025)), 4)
                micro["spot_perp_basis_raw"] = round(raw_basis, 6)
                live_sources += 1
        elif r_pi.status_code in (418, 429):
            logger.warning("Microstate premiumIndex HTTP %s on %s", r_pi.status_code, pair)
    except Exception as exc:
        logger.debug("Microstate premiumIndex error for %s: %s", pair, exc)

    kl_15 = []
    px_delta_15 = 0.0
    try:
        r_kl = _at_pooled_get(f"https://fapi.binance.com/fapi/v1/klines?symbol={pair}&interval=15m&limit=48", timeout=2.5, verify=True)
        if r_kl.status_code == 200:
            kl_15 = r_kl.json() or []
            cl = [float(x[4]) for x in kl_15 if len(x) > 4]
            if len(cl) >= 22:
                import numpy as _np
                from market_data import calculate_ema, calculate_rsi
                rets = _np.diff(_np.log(_np.maximum(cl, 1e-8)))
                # Annualized sigma from 15m bars (96 * 365 = 35040 bars/yr)
                sig_ann = float(_np.std(rets)) * (35040.0 ** 0.5) if rets.size > 2 else 0.35
                micro["sigma"] = max(0.15, min(2.5, sig_ann))
                e9_15 = float(calculate_ema(cl, 9))
                e20_15 = float(calculate_ema(cl, 20))
                rsi_15 = float(calculate_rsi(cl, 14))
                micro["rsi_15m"] = round(rsi_15, 2)
                micro["ema9_15m"] = round(e9_15, 6)
                micro["ema20_15m"] = round(e20_15, 6)
                if cl[-1] > e20_15 and e9_15 > e20_15:
                    micro["trend_15m"] = "BULLISH"
                elif cl[-1] < e20_15 and e9_15 < e20_15:
                    micro["trend_15m"] = "BEARISH"
                else:
                    micro["trend_15m"] = "NEUTRAL"
                px_delta_15 = (cl[-1] - cl[-4]) / max(1e-9, cl[-4])
                live_sources += 1
                # Compute genuine volume-clock VPIN from 48x 15m bars (never contaminated by abs(tfi_5m)!)
                try:
                    from features.toxicity import compute_vpin
                    vp_real = compute_vpin(kl_15)
                    if isinstance(vp_real, dict) and vp_real.get("vpin") is not None:
                        micro["vpin"] = round(float(vp_real["vpin"]), 4)
                        micro["vpin_cdf"] = round(float(vp_real.get("vpin_cdf", 0.5)), 4)
                        micro["vpin_source"] = "volume_clock_vpin"
                except Exception:
                    pass
        elif r_kl.status_code in (418, 429):
            logger.warning("Microstate klines HTTP %s on %s", r_kl.status_code, pair)
    except Exception as exc:
        logger.debug("Microstate klines error for %s: %s", pair, exc)

    # Real Open Interest 4-Quadrant Classifier (Q1_NEW_LONGS / Q2_SHORT_COVERING / Q3_NEW_SHORTS / Q4_LONG_LIQ_FLUSH)
    try:
        r_oi = _at_pooled_get(
            f"https://fapi.binance.com/futures/data/openInterestHist?symbol={pair}&period=15m&limit=6",
            timeout=2.0,
            verify=True,
        )
        if r_oi.status_code == 200:
            oi_rows = r_oi.json() or []
            oi_vals = [float(x.get("sumOpenInterestValue") or x.get("sumOpenInterest") or 0.0) for x in oi_rows if isinstance(x, dict)]
            if len(oi_vals) >= 3 and oi_vals[-3] > 0:
                oi_delta = (oi_vals[-1] - oi_vals[-3]) / oi_vals[-3]
                if abs(oi_delta) >= 0.002 and abs(px_delta_15) >= 0.0015:
                    if px_delta_15 > 0 and oi_delta > 0:
                        micro["oi_quadrant"] = "Q1_NEW_LONGS"
                    elif px_delta_15 > 0 and oi_delta < 0:
                        micro["oi_quadrant"] = "Q2_SHORT_COVERING"
                    elif px_delta_15 < 0 and oi_delta > 0:
                        micro["oi_quadrant"] = "Q3_NEW_SHORTS"
                    else:
                        micro["oi_quadrant"] = "Q4_LONG_LIQ_FLUSH"
                else:
                    micro["oi_quadrant"] = "NEUTRAL"
                live_sources += 1
    except Exception as exc:
        logger.debug("Microstate OI quadrant error for %s: %s", pair, exc)

    micro["data_live"] = (live_sources >= 2)
    _MICRO_STATE_CACHE[pair] = (now, micro)
    return micro


def _parse_sentinel_verdict(raw_response: str) -> dict:
    """Parse AI Sentinel JSON verdict safely; falls back cleanly to HOLD on plain text or malformed output."""
    default_out = {"action": "HOLD", "thesis_intact": True, "confidence_pct": 50, "reason": ""}
    if not isinstance(raw_response, str) or not raw_response.strip():
        return default_out
    txt = raw_response.strip()
    clean = txt
    if "```" in clean:
        import re as _re_s
        clean = _re_s.sub(r"```(?:json)?", "", clean).strip()
    parsed = None
    try:
        obj = json.loads(clean)
        if isinstance(obj, dict):
            parsed = obj
    except Exception:
        import re as _re_s
        m = _re_s.search(r"\{[\s\S]*\}", clean)
        if m:
            try:
                obj = json.loads(m.group(0))
                if isinstance(obj, dict):
                    parsed = obj
            except Exception:
                parsed = None
    if not isinstance(parsed, dict):
        return {"action": "HOLD", "thesis_intact": True, "confidence_pct": 50, "reason": txt[:220]}

    act = str(parsed.get("action") or "HOLD").upper().strip()
    if act not in ("HOLD", "TIGHTEN_SL", "TAKE_PARTIAL", "CLOSE_INVALIDATED"):
        act = "HOLD"
    raw_intact = parsed.get("thesis_intact", act == "HOLD")
    if isinstance(raw_intact, bool):
        intact = raw_intact
    elif isinstance(raw_intact, str):
        intact = raw_intact.strip().lower() not in ("false", "0", "no", "tidak", "none", "null", "")
    else:
        intact = bool(raw_intact)
    try:
        conf = max(0, min(100, int(round(float(parsed.get("confidence_pct", 65) or 65)))))
    except Exception:
        conf = 65
    reason = str(parsed.get("reason") or txt[:180]).strip()
    return {"action": act, "thesis_intact": intact, "confidence_pct": conf, "reason": reason}


def _sync_open_shadow_trades(ticker_map: dict):
    """Periodically update counterfactual shadow_trades against live market prices (60s intrabar, 15m bar advance)."""
    global _SHADOW_LAST_SYNC_TS, _SHADOW_LAST_BAR_BUCKET
    now = time.time()
    if not ticker_map or (now - _SHADOW_LAST_SYNC_TS < 60.0):
        return
    _SHADOW_LAST_SYNC_TS = now
    cur_bucket = int(now // 900)  # 15-minute bar boundary (so 16-bar timeout == 4h, not 16min!)
    advance_bar = (_SHADOW_LAST_BAR_BUCKET != 0 and cur_bucket != _SHADOW_LAST_BAR_BUCKET)
    _SHADOW_LAST_BAR_BUCKET = cur_bucket
    try:
        import journal
        from shadow.engine import ShadowEngine
        with journal.get_db() as conn:
            open_syms = [r["symbol"] for r in conn.execute("SELECT DISTINCT symbol FROM shadow_trades WHERE status = 'OPEN'").fetchall()]
        if not open_syms:
            return
        se = ShadowEngine()
        for sym in open_syms:
            pair = sym.replace("-USD", "USDT").upper()
            px = float(ticker_map.get(pair) or 0.0)
            if px > 0:
                resolved_sh = []
                try:
                    resolved_sh = se.update_open_shadows(sym, {"close": px, "high": px, "low": px}, advance_bar=advance_bar)
                except TypeError:
                    if advance_bar:
                        resolved_sh = se.update_open_shadows(sym, {"close": px, "high": px, "low": px})
                for rs in (resolved_sh or []):
                    if str(rs.get("ai_decision")) != "SHADOW_AUTO":
                        continue
                    try:
                        r_net = float(rs.get("r_multiple_net") or 0.0)
                        icon = "✅" if r_net > 0 else "❌"
                        _cfg_sh = _get_config()
                        _veq_sh = float(_cfg_sh.get("shadow_virtual_equity_usdt", 100.0) or 100.0)
                        _vrp_sh = float(_cfg_sh.get("risk_pct", 3.5) or 3.5)
                        _vpnl_sh = r_net * _veq_sh * (_vrp_sh / 100.0)
                        send_telegram(
                            f"👻 <b>[SHADOW CLOSED]</b> {icon} <code>{pair}</code> {rs.get('outcome')}\n"
                            f"📊 Result: <b>{r_net:+.2f}R</b> (Virtual ${_vpnl_sh:+.2f} on ${_veq_sh:.0f} @ {_vrp_sh:.1f}% risk)\n"
                            f"🧩 Pod: <code>{rs.get('strategy_id')}</code> <i>(paper mode — bukan uang asli)</i>"
                        )
                    except Exception:
                        pass
    except Exception as exc:
        logger.debug("_sync_open_shadow_trades error: %s", exc)


_CLOSE_FAIL_ALERT_TS = {}


def _send_close_fail_alert_rate_limited(pos: dict, message: str, cooldown_sec: float = 60.0) -> None:
    key = str(pos.get("id") or pos.get("binance_pair") or pos.get("symbol") or "UNKNOWN")
    now = time.time()
    last_ts = max(float(_CLOSE_FAIL_ALERT_TS.get(key, 0.0)), float(pos.get("_last_close_fail_alert_ts") or 0.0))
    if now - last_ts >= cooldown_sec:
        _CLOSE_FAIL_ALERT_TS[key] = now
        pos["_last_close_fail_alert_ts"] = now
        send_telegram(message)


def _cancel_all_orders_and_verify(bn_client, pair: str) -> dict:
    """Cancel standard and algo orders for `pair` and verify get_open_algo_orders(pair) is empty (C-5)."""
    out = {"cancelled": False, "algo_empty": False, "remaining_algo_ids": [], "error": None}
    if not bn_client or not pair:
        return out
    try:
        res = bn_client.cancel_all_orders(pair)
        out["raw"] = res
        out["cancelled"] = True
    except Exception as exc:
        out["error"] = str(exc)
        logger.error("cancel_all_orders failed for %s: %s", pair, exc)
        print(f"[CLEANUP] ⚠️ cancel_all_orders failed for {pair}: {exc}", flush=True)

    if hasattr(bn_client, "get_open_algo_orders"):
        try:
            chk = bn_client.get_open_algo_orders(pair)
            if isinstance(chk, tuple) and len(chk) == 2:
                ok_algo, open_algos = chk
                if ok_algo and isinstance(open_algos, list):
                    stragglers = [ao for ao in open_algos if isinstance(ao, dict) and ao.get("algoId") is not None]
                    for ao in stragglers:
                        aid = int(ao["algoId"])
                        if hasattr(bn_client, "cancel_algo_order"):
                            try:
                                bn_client.cancel_algo_order(pair, aid)
                            except Exception as ce:
                                logger.warning("cancel_algo_order(%s, %s) failed: %s", pair, aid, ce)
                    if stragglers:
                        chk2 = bn_client.get_open_algo_orders(pair)
                        if isinstance(chk2, tuple) and len(chk2) == 2 and chk2[0] and isinstance(chk2[1], list):
                            out["remaining_algo_ids"] = [
                                int(ao["algoId"]) for ao in chk2[1] if isinstance(ao, dict) and ao.get("algoId") is not None
                            ]
                            out["algo_empty"] = len(out["remaining_algo_ids"]) == 0
                    else:
                        out["algo_empty"] = True
        except Exception as exc:
            logger.warning("get_open_algo_orders verify failed for %s: %s", pair, exc)
    return out


def _parse_opened_ms(pos: dict):
    ts_val = pos.get("opened_ts")
    if ts_val is not None:
        try:
            f = float(ts_val)
            if f > 0:
                return int(f * 1000) if f < 1e11 else int(f)
        except (TypeError, ValueError):
            pass
    open_str = pos.get("opened_at") or pos.get("entry_time") or ""
    if open_str:
        try:
            od = datetime.fromisoformat(str(open_str).replace(" UTC", "+00:00").replace("Z", "+00:00"))
            return int(od.astimezone(timezone.utc).timestamp() * 1000)
        except Exception:
            pass
    return None


def _call_optional_start_time(fn, *args, start_time=None, **kwargs):
    if start_time is not None:
        try:
            return fn(*args, start_time=start_time, **kwargs)
        except TypeError:
            pass
    return fn(*args, **kwargs)


def _select_lifecycle_trades(raw_trades: list, pair: str, direction: str, pos: dict, start_ms):
    """Filter userTrades to only fills belonging to this position lifecycle (C-6)."""
    if not isinstance(raw_trades, list) or not raw_trades:
        return []
    pair_u = str(pair or "").upper()
    entry_side = "BUY" if str(direction).upper() == "LONG" else "SELL"

    # Keep only matching symbol (if present) and >= start_ms (if timestamp present)
    filtered = []
    for t in raw_trades:
        if not isinstance(t, dict):
            continue
        tsym = str(t.get("symbol") or "").upper()
        if tsym and pair_u and tsym != pair_u:
            continue
        t_ms = t.get("time") or t.get("T")
        if start_ms is not None and t_ms is not None:
            try:
                if int(t_ms) < int(start_ms):
                    continue
            except (TypeError, ValueError):
                pass
        filtered.append(t)

    if not filtered:
        return []

    # Sort chronologically when timestamps exist
    if all((t.get("time") is not None or t.get("T") is not None) for t in filtered):
        filtered.sort(key=lambda t: int(t.get("time") or t.get("T") or 0))

    # If exact entry order_id exists in trades, anchor lifecycle there
    pos_oid = pos.get("order_id")
    if pos_oid is not None and str(pos_oid).isdigit():
        oid_str = str(pos_oid)
        for idx, t in enumerate(filtered):
            if str(t.get("orderId") or "") == oid_str:
                return filtered[idx:]

    # If start_ms is known, exclude any stray closing fill that happened strictly before the first opening fill
    if start_ms is not None:
        for idx, t in enumerate(filtered):
            tside = str(t.get("side") or "").upper()
            rpnl = abs(float(t.get("realizedPnl", 0) or 0))
            if rpnl == 0.0 and (not tside or tside == entry_side):
                return filtered[idx:]
        return filtered

    # Fallback when opened_ts/opened_at missing: walk backwards for latest contiguous trade lifecycle
    selected = []
    saw_closing = False
    for t in reversed(filtered):
        tside = str(t.get("side") or "").upper()
        rpnl = abs(float(t.get("realizedPnl", 0) or 0))
        is_opening_fill = (rpnl == 0.0 and tside == entry_side)
        if saw_closing and not is_opening_fill:
            # If we already crossed an opening fill earlier and now see an older closing fill, stop
            if any(
                abs(float(s.get("realizedPnl", 0) or 0)) == 0.0 and str(s.get("side") or "").upper() == entry_side
                for s in selected
            ):
                break
        if rpnl > 0 or (tside and tside != entry_side):
            saw_closing = True
        selected.append(t)
    selected.reverse()
    return selected


def _fetch_exchange_close_metrics(
    pair: str,
    direction: str,
    pos: dict,
    bn_client,
    ticker_map: dict,
    entry_price: float,
    pos_usd: float,
    leverage: float,
    fx_rate: float,
    fallback_price: float,
    fallback_pnl_usd: float = None,
) -> dict:
    """
    Query Binance userTrades & income history scoped to this trade lifecycle,
    converting non-USDT commissions (e.g. BNB/base asset) to USDT and detecting liquidation/ADL (C-6).
    """
    opened_ms = _parse_opened_ms(pos)
    start_ms = max(0, opened_ms - 5000) if opened_ms is not None else None
    asset_px_cache = {}
    base_asset = pair[:-4] if str(pair).upper().endswith("USDT") else ""

    def _convert_to_usdt(amount: float, asset: str, fill_px_hint: float = 0.0):
        a = str(asset or "USDT").upper().strip()
        if a in ("USDT", "USDC", "BUSD", "FDUSD", ""):
            return float(amount)
        if base_asset and a == base_asset and fill_px_hint > 0:
            return float(amount) * float(fill_px_hint)
        if a not in asset_px_cache:
            px_val = 0.0
            q_pair = f"{a}USDT"
            if ticker_map and q_pair in ticker_map:
                try:
                    px_val = float(ticker_map[q_pair] or 0.0)
                except (TypeError, ValueError):
                    px_val = 0.0
            if px_val <= 0 and bn_client and hasattr(bn_client, "get_market_price"):
                try:
                    px_val = float(bn_client.get_market_price(q_pair) or 0.0)
                except Exception:
                    px_val = 0.0
            asset_px_cache[a] = px_val if px_val > 0 else None
        px = asset_px_cache[a]
        return float(amount) * px if px else None

    curr_px = float(fallback_price or ticker_map.get(pair, entry_price) or entry_price or 0.0)
    gross_pnl_from_trades = None
    commission_from_trades = 0.0
    had_unpriced_commission = False
    is_liquidation = False
    is_adl = False
    close_side = "SELL" if str(direction).upper() == "LONG" else "BUY"

    lifecycle_trades = []
    if bn_client and hasattr(bn_client, "get_user_trades"):
        try:
            raw_trades = _call_optional_start_time(bn_client.get_user_trades, pair, limit=100, start_time=start_ms)
            lifecycle_trades = _select_lifecycle_trades(raw_trades, pair, direction, pos, start_ms)
        except Exception as exc:
            logger.warning("get_user_trades failed for %s: %s", pair, exc)
            lifecycle_trades = []

    if lifecycle_trades:
        closing_trades = [t for t in lifecycle_trades if abs(float(t.get("realizedPnl", 0) or 0)) > 0]
        if not closing_trades:
            closing_trades = [t for t in lifecycle_trades if str(t.get("side") or "").upper() == close_side]

        for t in lifecycle_trades:
            c_amt = abs(float(t.get("commission", 0) or 0))
            c_asset = t.get("commissionAsset", "USDT")
            t_px = float(t.get("price") or curr_px or entry_price or 0.0)
            if c_amt > 0:
                c_usdt = _convert_to_usdt(c_amt, c_asset, fill_px_hint=t_px)
                if c_usdt is not None:
                    commission_from_trades += c_usdt
                else:
                    had_unpriced_commission = True
                    q_t = abs(float(t.get("qty", 0) or 0))
                    if q_t > 0 and t_px > 0:
                        commission_from_trades += q_t * t_px * 0.0004
                    logger.warning("Could not convert commissionAsset=%s to USDT for %s", c_asset, pair)

            t_meta = f"{t.get('type', '')} {t.get('orderType', '')} {t.get('info', '')}".upper()
            if t.get("isLiquidation") or "LIQUIDAT" in t_meta:
                is_liquidation = True
            if t.get("isADL") or "ADL" in t_meta:
                is_adl = True

        if closing_trades:
            last_t = closing_trades[-1]
            last_px = float(last_t.get("price") or 0)
            if last_px > 0:
                curr_px = last_px
            gross_pnl_from_trades = sum(float(t.get("realizedPnl", 0) or 0) for t in closing_trades)
            close_order_id_found = last_t.get("orderId") or last_t.get("order_id")
        else:
            close_order_id_found = None
    else:
        close_order_id_found = None

    # Query income history for FUNDING_FEE, liquidation/ADL events, and fallback REALIZED_PNL
    income_items = []
    if bn_client and hasattr(bn_client, "get_income_history"):
        try:
            raw_inc = _call_optional_start_time(bn_client.get_income_history, pair, limit=100, start_time=start_ms)
            if isinstance(raw_inc, list):
                for it in raw_inc:
                    if not isinstance(it, dict):
                        continue
                    isym = str(it.get("symbol") or "").upper()
                    if isym and pair and isym != str(pair).upper():
                        continue
                    it_ms = it.get("time") or it.get("T")
                    if start_ms is not None and it_ms is not None:
                        try:
                            if int(it_ms) < int(start_ms):
                                continue
                        except (TypeError, ValueError):
                            pass
                    income_items.append(it)
        except Exception as exc:
            logger.warning("get_income_history failed for %s: %s", pair, exc)

    funding_income_usd = 0.0
    income_realized_items = []
    income_commission_items = []
    for it in income_items:
        itype = str(it.get("incomeType") or "").upper()
        info_txt = str(it.get("info") or "").upper()
        if itype == "INSURANCE_CLEAR" or "LIQUIDAT" in itype or "LIQUIDAT" in info_txt:
            is_liquidation = True
        if "ADL" in itype or "ADL" in info_txt or "DELEVERAG" in info_txt:
            is_adl = True
        if itype == "FUNDING_FEE":
            val = float(it.get("income", 0) or 0)
            conv = _convert_to_usdt(val, it.get("asset", "USDT"), fill_px_hint=curr_px or entry_price)
            if conv is not None:
                funding_income_usd += conv
        elif itype == "REALIZED_PNL":
            income_realized_items.append(it)
        elif itype == "COMMISSION":
            income_commission_items.append(it)

    funding_cost_usd = -funding_income_usd

    # Optional order history check for liquidation / ADL clientOrderId tags if still unclassified
    if (not is_liquidation and not is_adl) and bn_client and hasattr(bn_client, "get_all_orders"):
        try:
            raw_orders = _call_optional_start_time(bn_client.get_all_orders, pair, limit=20, start_time=start_ms)
            if isinstance(raw_orders, list):
                for ord_it in raw_orders:
                    if not isinstance(ord_it, dict):
                        continue
                    o_ms = ord_it.get("updateTime") or ord_it.get("time")
                    if start_ms is not None and o_ms is not None:
                        try:
                            if int(o_ms) < int(start_ms):
                                continue
                        except (TypeError, ValueError):
                            pass
                    cid = str(ord_it.get("clientOrderId") or "").lower()
                    otype = str(ord_it.get("type") or ord_it.get("origType") or "").upper()
                    ost = str(ord_it.get("status") or "").upper()
                    if ost in ("FILLED", "PARTIALLY_FILLED", ""):
                        if cid.startswith("autoclose-") or "LIQUIDATION" in otype:
                            is_liquidation = True
                        elif "adl" in cid or "ADL" in otype:
                            is_adl = True
        except Exception as exc:
            logger.warning("get_all_orders failed for %s: %s", pair, exc)

    used_exchange_fills = False
    if gross_pnl_from_trades is not None:
        gross_pnl_usd = float(gross_pnl_from_trades)
        commission_usd = float(commission_from_trades)
        used_exchange_fills = True
    elif income_realized_items:
        gross_pnl_usd = 0.0
        for it in income_realized_items:
            conv = _convert_to_usdt(float(it.get("income", 0) or 0), it.get("asset", "USDT"), fill_px_hint=curr_px or entry_price)
            if conv is not None:
                gross_pnl_usd += conv
        commission_usd = 0.0
        for it in income_commission_items:
            conv = _convert_to_usdt(abs(float(it.get("income", 0) or 0)), it.get("asset", "USDT"), fill_px_hint=curr_px or entry_price)
            if conv is not None:
                commission_usd += conv
        if not income_commission_items and commission_from_trades > 0:
            commission_usd = commission_from_trades
        elif not income_commission_items and pos_usd > 0:
            commission_usd = round(pos_usd * leverage * 0.0010, 4)
        used_exchange_fills = True
    else:
        if fallback_pnl_usd is not None:
            gross_pnl_usd = float(fallback_pnl_usd)
        elif entry_price > 0 and curr_px > 0:
            if str(direction).upper() == "LONG":
                gross_pnl_usd = ((curr_px - entry_price) / entry_price) * pos_usd * leverage
            else:
                gross_pnl_usd = ((entry_price - curr_px) / entry_price) * pos_usd * leverage
        else:
            gross_pnl_usd = 0.0
        commission_usd = commission_from_trades if commission_from_trades > 0 else round(pos_usd * leverage * 0.0010, 4)

    net_pnl_usd = float(gross_pnl_usd) - float(commission_usd) - float(funding_cost_usd)
    net_pnl_pct = (net_pnl_usd / pos_usd) * 100.0 if pos_usd > 0 else 0.0
    net_pnl_idr = net_pnl_usd * fx_rate

    return {
        "exit_price": curr_px,
        "gross_pnl_usd": gross_pnl_usd,
        "commission_usd": commission_usd,
        "funding_usd": funding_cost_usd,
        "net_pnl_usd": net_pnl_usd,
        "net_pnl_pct": net_pnl_pct,
        "net_pnl_idr": net_pnl_idr,
        "is_liquidation": is_liquidation,
        "is_adl": is_adl,
        "used_exchange_fills": used_exchange_fills,
        "had_unpriced_commission": had_unpriced_commission,
        "close_order_id": str(close_order_id_found) if close_order_id_found is not None else None,
    }


def _update_vault_on_close(bn_client, bal_info: dict = None) -> None:
    """
    Update High-Water Mark Profit Vault via singleton get_profit_vault(), and when
    `profit_vault.auto_sweep_to_spot` is enabled and account is flat, physically sweep
    accumulated locked USDT profit from Binance Futures -> Spot (`UMFUTURE_MAIN`).
    """
    try:
        bal_now = bal_info
        if bal_now is None and bn_client:
            bal_now = bn_client.get_balance()
        if isinstance(bal_now, dict) and not bal_now.get("isError") and bal_now.get("total_wallet_balance") is not None:
            tot_eq = float(bal_now["total_wallet_balance"])
            avail_eq = float(bal_now.get("available_balance", tot_eq) or tot_eq)
            if tot_eq > 0:
                state["binance_wallet_balance_usdt"] = round(tot_eq, 4)
                if bal_now.get("available_balance") is not None:
                    state["binance_available_balance_usdt"] = round(avail_eq, 4)
                cfg_v = _get_config()
                pv_cfg = cfg_v.get("profit_vault") if isinstance(cfg_v.get("profit_vault"), dict) else {}
                min_sweep = max(1.0, float(pv_cfg.get("min_sweep_usdt", 2.0) or 2.0))
                min_rem = max(0.0, float(pv_cfg.get("min_remaining_futures_usdt", 10.0) or 10.0))
                vault = _get_vault_instance(initial_equity=tot_eq, cfg=cfg_v)
                # Prevent small-account virtual vault deadlock: do NOT ratchet-lock virtual capital
                # while equity is below `min_remaining_futures_usdt` ($10) where physical sweep cannot run!
                if bool(pv_cfg.get("enabled", True)) and (tot_eq >= min_rem or min_rem <= 0.0):
                    upd = vault.update_equity(tot_eq)
                else:
                    upd = {"ratcheted": False, "locked_profit_vault_usdt": vault.locked_profit_vault_usdt}

                # Optional Physical Profit Auto-Sweep (Futures -> Spot) when completely flat
                locked_now = float(upd.get("locked_profit_vault_usdt", vault.locked_profit_vault_usdt) or 0.0)
                if (
                    bool(pv_cfg.get("enabled", True))
                    and bool(pv_cfg.get("auto_sweep_to_spot", False))
                    and bn_client is not None
                    and hasattr(bn_client, "transfer_futures_to_spot")
                    and not _is_unmocked_bf_method(bn_client, "transfer_futures_to_spot")
                    and locked_now >= min_sweep
                    and (avail_eq - min_rem) >= min_sweep
                ):
                    # Safety: ONLY sweep when zero open Futures positions exist
                    live_open = bn_client.get_positions() if hasattr(bn_client, "get_positions") else None
                    if isinstance(live_open, list) and len(live_open) == 0:
                        sweep_amt = round(min(locked_now, max(0.0, avail_eq - min_rem)), 4)
                        if sweep_amt >= min_sweep:
                            sw_res = bn_client.transfer_futures_to_spot(sweep_amt, asset="USDT")
                            if isinstance(sw_res, dict) and sw_res.get("ok"):
                                tid = str(sw_res.get("tranId") or "")
                                eng = load_hard_risk_engine(cfg_v)
                                eng.record_vault_physical_sweep(sweep_amt, tran_id=tid, note="AUTO_PROFIT_VAULT_SWEEP")
                                save_hard_risk_engine(eng)
                                # Register tranId so _sync_external_transfers never double-processes it
                                if tid:
                                    seen_t = list(state.get("processed_transfer_ids") or [])
                                    if tid not in seen_t:
                                        seen_t.append(tid)
                                        state["processed_transfer_ids"] = seen_t[-500:]
                                state["binance_wallet_balance_usdt"] = round(max(0.0, tot_eq - sweep_amt), 4)
                                state["binance_available_balance_usdt"] = round(max(0.0, avail_eq - sweep_amt), 4)
                                save_state()
                                send_telegram(
                                    f"🏦 <b>[PHYSICAL PROFIT VAULT AUTO-SWEEP]</b>\n\n"
                                    f"💸 <b>Dipindah Fisik (Futures ➔ Spot):</b> <b>+${sweep_amt:.2f} USDT</b>\n"
                                    f"🔒 <b>Total Profit Aman di Spot:</b> <code>${vault.swept_to_spot_total_usdt:.2f} USDT</code>\n"
                                    f"🧾 <b>Binance TranID:</b> <code>{tid or 'N/A'}</code>\n"
                                    f"🛡️ <i>Profit terkunci kini fisik keluar dari dompet leverage sehingga 100% kebal drawdown trading!</i>"
                                )
                            elif isinstance(sw_res, dict) and sw_res.get("permission_denied"):
                                now_ts = time.time()
                                last_warn = float(state.get("last_sweep_perm_warn_ts") or 0.0)
                                if (now_ts - last_warn) >= 86400.0:
                                    state["last_sweep_perm_warn_ts"] = now_ts
                                    save_state()
                                    send_telegram(
                                        f"ℹ️ <b>[PROFIT VAULT — VIRTUAL LOCK AKTIF]</b>\n\n"
                                        f"🔒 Profit terkunci <b>${locked_now:.2f} USDT</b> aman di software vault, namun auto-sweep fisik ke Binance Spot butuh izin API <code>Enable Universal Transfer</code>.\n"
                                        f"<i>Centang izin tersebut di API Management Binance jika ingin profit otomatis pindah fisik ke Spot.</i>"
                                    )
    except Exception as exc:
        logger.warning("ProfitVault update on close failed: %s", exc)


def _finalize_exchange_closed_position(
    pos: dict,
    bn_client,
    ticker_map: dict,
    fx_rate: float,
    bal_info: dict = None,
):
    """
    A-4 Canonical Exchange-Side Close Handler (shared by monitor and guard):
    0. Direct single-symbol flat confirmation via get_positions(pair) (prevents false TP/SL & accidental SL cancel)
    1. Realized PnL / commission / funding / liquidation-or-ADL lookup (C-6)
    2. _record_trade_close_in_journal() -> HardRiskEngine + closed-loop learners
    3. ProfitVault.update_equity() via get_profit_vault()
    4. cancel_all_orders (standard + algo verified empty, C-5)
    5. _save_positions_merged([pos])
    6. Telegram notification
    """
    pair = pos.get("binance_pair") or pos.get("symbol", "").replace("-USD", "USDT")
    pair_u = str(pair or "").upper()
    direction = str(pos.get("direction", "LONG")).upper()
    pos_side_u = _norm_pos_side(pos)

    # 0. Defense-in-depth: Re-confirm position is genuinely flat on Binance BEFORE closing,
    # cancelling SL/TP orders, recording losses into HardRiskEngine, or alerting Telegram!
    if bn_client is not None and hasattr(bn_client, "get_positions") and not _is_unmocked_bf_method(bn_client, "get_positions"):
        try:
            try:
                verify_pos = bn_client.get_positions(pair)
            except TypeError:
                verify_pos = bn_client.get_positions()
        except Exception as v_exc:
            verify_pos = {"isError": True, "error": str(v_exc)}

        if not isinstance(verify_pos, list):
            logger.warning(
                "[CLOSE GUARD] Cannot verify flat on Binance for %s (%s) — aborting exchange close & keeping OPEN/SL intact.",
                pair,
                verify_pos,
            )
            print(
                f"[CLOSE GUARD] ⚠️ Cannot verify flat on Binance for {pair} ({verify_pos}) — keeping OPEN & SL intact.",
                flush=True,
            )
            return None

        for vp in verify_pos:
            if not isinstance(vp, dict):
                continue
            vp_sym = str(vp.get("symbol") or pair_u).upper()
            if vp_sym != pair_u:
                continue
            vp_amt = abs(float(vp.get("position_amount", vp.get("positionAmt", 0)) or 0))
            if vp_amt <= 0:
                continue
            vp_side = _norm_pos_side(vp)
            vp_raw_ps = str(vp.get("position_side") or vp.get("positionSide") or "").upper().strip()
            same_leg = (
                vp_side == pos_side_u
                or vp_side == "BOTH"
                or pos_side_u == "BOTH"
                or vp_raw_ps == "BOTH"
            )
            if same_leg:
                logger.warning(
                    "[CLOSE GUARD] FALSE CLOSE PREVENTED for %s (%s): Binance still reports live position qty=%s (side=%s).",
                    pair,
                    direction,
                    vp_amt,
                    vp_side,
                )
                print(
                    f"[CLOSE GUARD] 🛡️ FALSE CLOSE PREVENTED for {pair} ({direction}): Binance still has live qty={vp_amt} — keeping OPEN & SL intact!",
                    flush=True,
                )
                return None

    entry_price = float(pos.get("entry_price", 0) or 0)
    leverage = float(pos.get("leverage", 20) or 20)
    pos_idr = float(pos.get("position_size_idr", 50000) or 50000)
    pos_usd = float(pos.get("position_size_usd", pos_idr / max(1.0, fx_rate)) or 0)
    tp = float(pos.get("take_profit") or pos.get("take_profit_2") or pos.get("take_profit_1", 0) or 0)

    metrics = _fetch_exchange_close_metrics(
        pair=pair,
        direction=direction,
        pos=pos,
        bn_client=bn_client,
        ticker_map=ticker_map or {},
        entry_price=entry_price,
        pos_usd=pos_usd,
        leverage=leverage,
        fx_rate=fx_rate,
        fallback_price=(ticker_map or {}).get(pair, entry_price),
    )
    # Give live Binance matching engine a brief retry window if userTrades hasn't indexed the close fill yet
    if (
        not metrics.get("used_exchange_fills")
        and isinstance(bn_client, BinanceFuturesClient)
        and type(bn_client) is BinanceFuturesClient
    ):
        time.sleep(0.4)
        metrics = _fetch_exchange_close_metrics(
            pair=pair,
            direction=direction,
            pos=pos,
            bn_client=bn_client,
            ticker_map=ticker_map or {},
            entry_price=entry_price,
            pos_usd=pos_usd,
            leverage=leverage,
            fx_rate=fx_rate,
            fallback_price=(ticker_map or {}).get(pair, entry_price),
        )

    curr_px = float(metrics["exit_price"])
    gross_pnl_usd = float(metrics["gross_pnl_usd"])
    commission_usd = float(metrics["commission_usd"])
    funding_usd = float(metrics["funding_usd"])
    final_pnl_usd = float(metrics["net_pnl_usd"])
    final_pnl_pct = float(metrics["net_pnl_pct"])
    final_pnl_idr = float(metrics["net_pnl_idr"])

    if metrics["is_liquidation"]:
        close_status = "CLOSED_LIQUIDATION"
        event_type = "LIQUIDATION"
    elif metrics["is_adl"]:
        close_status = "CLOSED_ADL"
        event_type = "AUTO-DELEVERAGING (ADL)"
    elif final_pnl_usd > 0:
        tp1_locked = bool(pos.get("tp1_profit_lock_set") or pos.get("tp1_profit_locked"))
        close_status = "CLOSED_TP1_PROFIT_LOCK" if (tp1_locked and tp > 0 and abs(curr_px - tp) > max(1e-9, tp * 1e-4)) else "CLOSED_TP"
        event_type = "TAKE PROFIT / PROFIT LOCK"
    else:
        close_status = "CLOSED_SL"
        event_type = "STOP LOSS"

    pos["status"] = close_status
    pos["closed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    pos["close_price"] = curr_px
    pos["pnl_pct"] = round(final_pnl_pct, 2)
    pos["pnl_idr"] = round(final_pnl_idr, 2)
    pos["pnl_usd"] = round(final_pnl_usd, 4)
    pos["gross_pnl_usd"] = round(gross_pnl_usd, 4)
    pos["commission_usd"] = round(commission_usd, 6)
    pos["funding_usd"] = round(funding_usd, 6)
    if metrics.get("close_order_id"):
        pos["close_order_id"] = str(metrics["close_order_id"])
    pos["close_source"] = "EXCHANGE_SYNC"
    pos["pnl_is_estimated"] = not bool(metrics.get("used_exchange_fills"))

    # Refresh post-close wallet balance before HardRiskEngine + ProfitVault updates so neither reads stale cached equity
    fresh_bal = bal_info
    if fresh_bal is None and bn_client and hasattr(bn_client, "get_balance") and not _is_unmocked_bf_method(bn_client, "get_balance"):
        try:
            fresh_bal = bn_client.get_balance()
        except Exception as b_exc:
            logger.warning("Post-close balance refresh failed for %s: %s", pair, b_exc)
            fresh_bal = None
    if isinstance(fresh_bal, dict) and not fresh_bal.get("isError") and fresh_bal.get("total_wallet_balance") is not None:
        tot_eq_now = float(fresh_bal["total_wallet_balance"])
        if tot_eq_now > 0:
            state["binance_wallet_balance_usdt"] = round(tot_eq_now, 4)
            if fresh_bal.get("available_balance") is not None:
                state["binance_available_balance_usdt"] = round(float(fresh_bal["available_balance"]), 4)

    _record_trade_close_in_journal(
        pos,
        curr_px,
        close_status,
        pnl_usd=gross_pnl_usd,
        fee_usd=commission_usd,
        funding_usd=funding_usd,
        gross_pnl_usd=gross_pnl_usd,
    )
    _update_vault_on_close(bn_client, bal_info=fresh_bal)
    _cancel_all_orders_and_verify(bn_client, pair)

    try:
        _save_positions_merged([pos])
    except CorruptedStateError as cse:
        print(f"[CLOSE] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing overwrite.", flush=True)

    est_note = "\nℹ️ <i>Catatan: fill exchange sedang tersinkronisasi (PnL estimasi harga pasar).</i>" if pos.get("pnl_is_estimated") else ""
    learn_note = _format_learning_receipt_line(pos)
    send_telegram(
        f"⚡ <b>[BINANCE LIVE] POSISI {pos.get('symbol')} TELAH DITUTUP!</b>\n\n"
        f"🎯 <b>Status:</b> <b>{event_type} TEREKSEKUSI DI EXCHANGE</b>\n"
        f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction} {leverage}x)\n"
        f"💰 <b>Hasil PnL Net:</b> {final_pnl_pct:+.2f}% ({final_pnl_idr:+,.0f} IDR / ${final_pnl_usd:+.4f} USDT)\n"
        f"📍 <b>Entry:</b> ${entry_price:,.4f} ➔ <b>Exit Fill:</b> ${curr_px:,.4f}{est_note}{learn_note}\n\n"
        f"<i>Margin posisi kini telah kembali utuh ke saldo wallet.</i>"
    )
    return pos


def _execute_verified_bot_close(
    pos: dict,
    close_status: str,
    exit_reason: str,
    current_price: float,
    pnl_usd: float,
    pnl_idr: float,
    pnl_pct: float,
    bn_client,
    ticker_map: dict,
    fx_rate: float,
    is_binance_pos: bool,
    close_reason_detail: str = None,
) -> bool:
    """
    A-3 & C-5 Close-First -> Verify-Flat -> Cancel-Orders -> Mark-Closed -> Journal/Learners/Vault -> Save.
    If close_position fails or position remains open on exchange, keeps SL intact & status OPEN for next tick retry.
    """
    pair = pos.get("binance_pair") or pos.get("symbol", "").replace("-USD", "USDT")
    direction = str(pos.get("direction", "LONG")).upper()
    entry_price = float(pos.get("entry_price", 0) or 0)
    leverage = float(pos.get("leverage", 20) or 20)
    pos_usd = float(pos.get("position_size_usd") or (float(pos.get("position_size_idr", 50000) or 50000) / max(1.0, fx_rate)))

    if is_binance_pos and bn_client:
        # 1) Call close_position FIRST
        try:
            close_res = bn_client.close_position(pair, direction)
        except Exception as ce:
            close_res = {"isError": True, "error": str(ce)}

        close_err = (not isinstance(close_res, dict)) or bool(close_res.get("isError"))
        flat_ok = False
        verify_detail = ""

        # 2) Verify not isError AND position is truly flat via get_positions(pair) (abs(amt) == 0)
        if not close_err:
            try:
                post_pos = bn_client.get_positions(pair)
            except Exception as ge:
                post_pos = {"isError": True, "error": str(ge)}

            if isinstance(post_pos, list):
                still_open_items = [
                    p for p in post_pos
                    if (not p.get("symbol") or str(p.get("symbol")).upper() == str(pair).upper())
                    and abs(float(p.get("position_amount", p.get("positionAmt", 0)) or 0)) > 0
                ]
                if not still_open_items:
                    flat_ok = True
                else:
                    rem_amt = abs(float(still_open_items[0].get("position_amount", still_open_items[0].get("positionAmt", 0)) or 0))
                    verify_detail = f"position still open qty={rem_amt}"
            else:
                verify_detail = f"get_positions error: {post_pos}"
        else:
            verify_detail = f"close_position error: {close_res.get('error') if isinstance(close_res, dict) else close_res}"

        # 4) If close_position failed or position remains open: KEEP SL intact, keep status OPEN, alert (rate-limited)
        if not flat_ok:
            pos["last_close_error"] = verify_detail
            pos["last_close_attempt_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
            logger.error("Close aborted/unverified for %s (%s): %s — keeping status OPEN & SL intact!", pair, exit_reason, verify_detail)
            print(f"[CLOSE RETRY] ⚠️ Close failed/not flat for {pair} ({exit_reason}): {verify_detail} — keeping SL intact & status OPEN!", flush=True)
            _send_close_fail_alert_rate_limited(
                pos,
                f"⚠️ <b>[CLOSE RETRY] Gagal Menutup Posisi {pos.get('symbol')} ({exit_reason})</b>\n"
                f"Detail: <code>{verify_detail}</code>\n"
                f"🛡️ <i>Order SL bursa DIPERTAHANKAN utuh; posisi tetap OPEN dan akan dicoba tutup ulang pada siklus berikutnya.</i>",
            )
            return False

        # 3) ONLY AFTER flat is confirmed: cancel_all_orders (std + algo verified)
        _cancel_all_orders_and_verify(bn_client, pair)

        metrics = _fetch_exchange_close_metrics(
            pair=pair,
            direction=direction,
            pos=pos,
            bn_client=bn_client,
            ticker_map=ticker_map or {},
            entry_price=entry_price,
            pos_usd=pos_usd,
            leverage=leverage,
            fx_rate=fx_rate,
            fallback_price=current_price,
            fallback_pnl_usd=pnl_usd,
        )
        if (
            not metrics.get("used_exchange_fills")
            and isinstance(bn_client, BinanceFuturesClient)
            and type(bn_client) is BinanceFuturesClient
        ):
            time.sleep(0.4)
            metrics = _fetch_exchange_close_metrics(
                pair=pair,
                direction=direction,
                pos=pos,
                bn_client=bn_client,
                ticker_map=ticker_map or {},
                entry_price=entry_price,
                pos_usd=pos_usd,
                leverage=leverage,
                fx_rate=fx_rate,
                fallback_price=current_price,
                fallback_pnl_usd=pnl_usd,
            )
        exit_px = float(metrics["exit_price"] or current_price)
        gross_pnl_usd = float(metrics["gross_pnl_usd"])
        fee_usd = float(metrics["commission_usd"])
        funding_usd = float(metrics["funding_usd"])
        _bot_coid = (
            (close_res.get("orderId") if isinstance(close_res, dict) else None)
            or metrics.get("close_order_id")
        )
        if _bot_coid is not None:
            pos["close_order_id"] = str(_bot_coid)
    else:
        exit_px = float(current_price)
        gross_pnl_usd = float(pnl_usd)
        fee_usd = round(pos_usd * leverage * 0.0010, 4)
        funding_usd = 0.0

    net_pnl_usd = float(gross_pnl_usd) - float(fee_usd) - float(funding_usd)
    net_pnl_idr = round(net_pnl_usd * fx_rate, 2)
    base_margin_usd = float(pos.get("initial_position_size_usd") or pos_usd or 0.0)
    net_pnl_pct = round((net_pnl_usd / base_margin_usd) * 100.0, 2) if base_margin_usd > 0 else round(float(pnl_pct), 2)

    pos["status"] = close_status
    pos["closed_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    pos["close_price"] = exit_px
    pos["pnl_pct"] = net_pnl_pct
    pos["pnl_idr"] = net_pnl_idr
    pos["pnl_usd"] = round(net_pnl_usd, 4)
    pos["gross_pnl_usd"] = round(gross_pnl_usd, 4)
    pos["commission_usd"] = round(fee_usd, 6)
    pos["funding_usd"] = round(funding_usd, 6)
    if close_reason_detail:
        pos["close_reason"] = close_reason_detail

    # Refresh post-close wallet balance BEFORE HardRiskEngine + ProfitVault updates (fixes stale pre-close equity bug)
    fresh_bal_bot = None
    if is_binance_pos and bn_client and hasattr(bn_client, "get_balance") and not _is_unmocked_bf_method(bn_client, "get_balance"):
        try:
            fresh_bal_bot = bn_client.get_balance()
        except Exception as b_exc:
            logger.warning("Post-close balance refresh failed for %s: %s", pair, b_exc)
            fresh_bal_bot = None
    if isinstance(fresh_bal_bot, dict) and not fresh_bal_bot.get("isError") and fresh_bal_bot.get("total_wallet_balance") is not None:
        tot_eq_bot = float(fresh_bal_bot["total_wallet_balance"])
        if tot_eq_bot > 0:
            state["binance_wallet_balance_usdt"] = round(tot_eq_bot, 4)
            if fresh_bal_bot.get("available_balance") is not None:
                state["binance_available_balance_usdt"] = round(float(fresh_bal_bot["available_balance"]), 4)

    _record_trade_close_in_journal(
        pos,
        exit_px,
        exit_reason,
        pnl_usd=gross_pnl_usd,
        fee_usd=fee_usd,
        funding_usd=funding_usd,
        gross_pnl_usd=gross_pnl_usd,
    )
    if is_binance_pos and bn_client:
        _update_vault_on_close(bn_client, bal_info=fresh_bal_bot)

    try:
        _save_positions_merged([pos])
    except CorruptedStateError as cse:
        print(f"[CLOSE] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing overwrite.", flush=True)

    return True


def monitor_and_update_positions():
    """Thread-safe entrypoint for real-time autonomous position monitoring."""
    with _MONITOR_LOCK:
        return _monitor_and_update_positions_impl()


def _monitor_and_update_positions_impl():
    """
    Real-time autonomous position monitor:
    - Runs every 8-10 seconds (or immediately on <50ms WebSocket event wake-up)
    - Syncs live Binance mark price, unrealized PnL, liquidation price & exchange algo SL/TP
    - Evaluates real-time L2 OFI/TFI/Div orderflow with IntrabarThesisMonitor + Early Invalidation
    - Executes partial TP1 close (tp1_partial_close_pct=0.65) + on-exchange SL lock
    """
    update_runtime_health(last_monitor_ts=time.time())
    _retry_pending_learners()

    try:
        positions = _load_positions_safe(strict=True)
    except CorruptedStateError as cse:
        _alert_error_rate_limited("CORRUPT_POSITIONS_MONITOR", f"POSITIONS_FILE corrupt without valid backup ({cse})", cooldown_sec=300.0)
        print(f"[MONITOR] ❌ POSITIONS_FILE corrupt without valid backup ({cse}) — skipping monitor cycle safely.", flush=True)
        return []

    updated = False
    fx_rate = get_fx_info()["usd_idr"]

    # 1. Live synchronization with Binance Futures active positions
    bn_client = get_binance_client()
    bn_live_map = None
    if bn_client:
        try:
            live_list = bn_client.get_positions()
            if isinstance(live_list, list):
                _MONITOR_SYNC_STATE["err_streak"] = 0
                update_runtime_health(last_api_ok_ts=time.time())
                bn_live_map = {}
                for lp in live_list:
                    if not isinstance(lp, dict):
                        continue
                    sym_l = str(lp.get("symbol") or "").upper()
                    side_l = _norm_pos_side(lp)
                    if sym_l:
                        bn_live_map[(sym_l, side_l)] = lp
                # Auto-import untracked live Binance positions (keyed by symbol + positionSide for Hedge-mode safety)
                _resmom_syms_mon = _get_resmom_live_symbols_safe()
                for (sym_l, side_l), lp in bn_live_map.items():
                    if sym_l in _resmom_syms_mon:
                        continue
                    already_tracked = any(
                        p.get("status") == "OPEN"
                        and (p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper() == sym_l
                        and (side_l == "BOTH" or _norm_pos_side(p) in (side_l, "BOTH"))
                        for p in positions
                    )
                    amt = float(lp.get("position_amount", 0))
                    if not already_tracked and abs(amt) > 0:
                        new_pos = _build_synced_binance_pos(lp, bn_client, fx_rate)
                        positions.append(new_pos)
                        updated = True
                        print(f"[MONITOR] 📥 Auto-imported active Binance position: {sym_l} ({new_pos['direction']} {new_pos['leverage']}x, SL State: {new_pos['sl_state']})", flush=True)
            elif isinstance(live_list, dict) and live_list.get("isError"):
                update_runtime_health(last_api_err_ts=time.time())
                err_txt = live_list.get("error") or live_list.get("msg") or str(live_list)
                _MONITOR_SYNC_STATE["err_streak"] = int(_MONITOR_SYNC_STATE.get("err_streak", 0) or 0) + 1
                _streak_ms = _MONITOR_SYNC_STATE["err_streak"]
                _has_open_sync = any(p.get("status") == "OPEN" for p in positions)
                _alert_thr = 2 if _has_open_sync else 3
                if _streak_ms >= _alert_thr:
                    _alert_error_rate_limited(
                        "MONITOR_BINANCE_SYNC",
                        f"Position sync returned error ({_streak_ms}x consecutive): {err_txt}",
                        cooldown_sec=300.0,
                        level="warning",
                    )
                else:
                    print(f"[MONITOR] Transient Binance sync error #{_streak_ms}/{_alert_thr}: {err_txt}", flush=True)
        except Exception as e:
            update_runtime_health(last_api_err_ts=time.time())
            _MONITOR_SYNC_STATE["err_streak"] = int(_MONITOR_SYNC_STATE.get("err_streak", 0) or 0) + 1
            _streak_ms = _MONITOR_SYNC_STATE["err_streak"]
            _has_open_sync = any(p.get("status") == "OPEN" for p in positions)
            _alert_thr = 2 if _has_open_sync else 3
            if _streak_ms >= _alert_thr:
                _alert_error_rate_limited(
                    "MONITOR_BINANCE_SYNC",
                    f"Binance sync warning ({_streak_ms}x consecutive): {e}",
                    cooldown_sec=300.0,
                    level="warning",
                )
            print(f"[MONITOR] Binance sync warning (#{_streak_ms}): {e}", flush=True)

    open_pos = [p for p in positions if p.get("status") == "OPEN"]
    if not open_pos:
        # Skip get_binance_24h_tickers() completely on 8s monitor tick when 0 open positions (saves >85% API weight!)
        # Only run cached 60s ticker lookup if open shadow trades exist AND >=60s since last shadow sync.
        if (time.time() - _SHADOW_LAST_SYNC_TS) >= 60.0:
            try:
                import journal as _j_sh_chk
                with _j_sh_chk.get_db() as _sh_conn:
                    _has_sh = _sh_conn.execute("SELECT 1 FROM shadow_trades WHERE status = 'OPEN' LIMIT 1").fetchone()
                if _has_sh:
                    _sh_tickers = _get_cached_binance_24h_tickers()
                    _sh_tmap = {t["symbol"]: float(t.get("lastPrice", 0)) for t in _sh_tickers if "symbol" in t} if _sh_tickers else {}
                    _sync_open_shadow_trades(_sh_tmap)
            except Exception:
                pass
        if updated:
            try:
                _save_positions_merged(positions)
            except CorruptedStateError as cse:
                _alert_error_rate_limited("CORRUPT_POSITIONS_SAVE", f"POSITIONS_FILE corrupt during merge write ({cse})", cooldown_sec=300.0)
                print(f"[MONITOR] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing overwrite.", flush=True)
        HeartbeatWorker(heartbeat_path=os.path.join(RESULTS_DIR, "heartbeat.json")).write_once()
        return []

    tickers = _get_cached_binance_24h_tickers()
    ticker_map = {t["symbol"]: float(t.get("lastPrice", 0)) for t in tickers if "symbol" in t} if tickers else {}
    _sync_open_shadow_trades(ticker_map)

    cfg_mon = _get_config()
    for pos in open_pos:
        pair = pos.get("binance_pair") or pos.get("symbol", "").replace("-USD", "USDT")
        direction = pos.get("direction", "LONG").upper()
        entry_price = float(pos.get("entry_price", 0))
        leverage = float(pos.get("leverage", 1))
        pos_idr = float(pos.get("position_size_idr", 50000))
        pos_usd = float(pos.get("position_size_usd", pos_idr / fx_rate))
        tp = float(pos.get("take_profit") or pos.get("take_profit_2") or pos.get("take_profit_1", 0))
        sl = float(pos.get("stop_loss", 0))

        # Check if position was executed on Binance Futures
        is_binance_pos = pos.get("exchange") == "BINANCE_FUTURES" or pos.get("binance_synced")

        # If it was open on Binance, check if Binance still has it (matching symbol + positionSide)
        if is_binance_pos and bn_live_map is not None:
            pair_u = str(pair or "").upper()
            pos_side_u = _norm_pos_side(pos)
            live_item = bn_live_map.get((pair_u, pos_side_u)) or bn_live_map.get((pair_u, "BOTH"))
            if live_item is None and pos_side_u == "BOTH":
                for (s_k, _), v_lp in bn_live_map.items():
                    if s_k == pair_u:
                        live_item = v_lp
                        break
            if live_item is None:
                closed_res = _finalize_exchange_closed_position(pos, bn_client=bn_client, ticker_map=ticker_map, fx_rate=fx_rate)
                if closed_res is not None:
                    updated = True
                continue
            else:
                # Still open on Binance — sync official entry, mark price, liquidation price, margin and unrealized PnL
                live_entry = float(live_item.get("entry_price", 0) or 0)
                if live_entry > 0:
                    entry_price = live_entry
                    pos["entry_price"] = entry_price
                    pos["entry_price_idr"] = round(entry_price * fx_rate, 2)
                live_liq = float(live_item.get("liquidation_price", 0) or 0)
                if live_liq > 0:
                    pos["liquidation_price"] = live_liq
                # H1 Fix: Preserve initial_position_size_usd! Binance `isolatedMargin = isolatedWallet + uPnL`
                # fluctuates with PnL and shrinks by 65% after TP1 partial close — overwriting position_size_usd
                # would inflate ROE% and R-multiples by ~2.86x into Bandit/ADWIN/k-NN learners!
                if not pos.get("initial_position_size_usd") and pos_usd > 0:
                    pos["initial_position_size_usd"] = round(pos_usd, 4)
                live_wallet_m = abs(float(live_item.get("isolated_wallet", 0) or 0))
                live_margin = live_wallet_m if live_wallet_m > 0 else abs(float(live_item.get("isolated_margin", 0) or 0))
                if live_margin > 0 and not pos.get("tp1_partial_closed"):
                    # Only backfill margin when initial_position_size_usd wasn't recorded at entry (e.g. manual synced trade)
                    if not pos.get("initial_position_size_usd"):
                        pos_usd = live_margin
                        pos_idr = live_margin * fx_rate
                        pos["initial_position_size_usd"] = round(pos_usd, 4)
                        pos["position_size_usd"] = round(pos_usd, 4)
                        pos["position_size_usdt"] = round(pos_usd, 4)
                        pos["position_size_idr"] = round(pos_idr, 2)
                live_qty_now = abs(float(live_item.get("position_amount", 0) or 0))
                if live_qty_now > 0:
                    if not pos.get("initial_quantity"):
                        pos["initial_quantity"] = live_qty_now
                    pos["quantity"] = live_qty_now
                    # Detect resting Maker LIMIT TP1 fill cleanly for ANY tp1_partial_close_pct (e.g. 35% -> 0.825 threshold)
                    # AND verify quantity strictly dropped by >= 1 stepSize + check tp1_maker_order_id status/absence!
                    init_q = float(pos.get("initial_quantity") or 0)
                    if pos.get("tp1_maker_placed") and not pos.get("tp1_partial_closed") and init_q > 0:
                        _tp1_pct_det = _get_tp1_partial_frac(cfg_mon, default=0.35)
                        _step_sz_det = 1e-8
                        try:
                            _rules_det = _safe_get_symbol_filters(bn_client, pair)
                            if isinstance(_rules_det, dict) and float(_rules_det.get("stepSize") or 0) > 0:
                                _step_sz_det = float(_rules_det["stepSize"])
                        except Exception:
                            _step_sz_det = 1e-8
                        qty_dropped_step = (init_q - live_qty_now) >= max(_step_sz_det * 0.99, 1e-8)
                        qty_ratio_hit = live_qty_now <= init_q * (1.0 - max(0.15, _tp1_pct_det * 0.5))
                        tp1_oid_det = pos.get("tp1_maker_order_id")
                        tp1_order_filled_or_gone = False
                        if qty_dropped_step and tp1_oid_det and bn_client:
                            try:
                                if hasattr(bn_client, "query_order") and not _is_unmocked_bf_method(bn_client, "query_order"):
                                    _qo_tp1 = bn_client.query_order(pair, int(tp1_oid_det))
                                    if isinstance(_qo_tp1, dict) and not _qo_tp1.get("isError"):
                                        _q_st_tp1 = str(_qo_tp1.get("status", "")).upper()
                                        _q_ex_tp1 = float(_qo_tp1.get("executedQty") or 0.0)
                                        if _q_st_tp1 == "FILLED" or _q_ex_tp1 >= max(_step_sz_det * 0.99, 1e-8):
                                            tp1_order_filled_or_gone = True
                                elif hasattr(bn_client, "get_open_orders") and not _is_unmocked_bf_method(bn_client, "get_open_orders"):
                                    _oo_tp1 = bn_client.get_open_orders(pair)
                                    if isinstance(_oo_tp1, list):
                                        still_resting = any(
                                            isinstance(o, dict) and str(o.get("orderId")) == str(tp1_oid_det)
                                            for o in _oo_tp1
                                        )
                                        if not still_resting:
                                            tp1_order_filled_or_gone = True
                            except Exception as tp1_chk_exc:
                                logger.debug("TP1 order status check notice on %s: %s", pair, tp1_chk_exc)
                        if qty_dropped_step and (qty_ratio_hit or tp1_order_filled_or_gone):
                            pos["tp1_partial_closed"] = True
                            pos["tp1_maker_filled"] = True
                            print(f"[TP1 MAKER FILLED] 🎯 Resting Maker TP1 detected filled on {pair}: qty {init_q} -> {live_qty_now}!", flush=True)
                            if hasattr(bn_client, "sync_take_profit_close_position") and tp > 0 and not _is_unmocked_bf_method(bn_client, "sync_take_profit_close_position"):
                                try:
                                    try:
                                        tp_sync = bn_client.sync_take_profit_close_position(
                                            pair,
                                            direction,
                                            tp,
                                            old_tp_algo_id=pos.get("tp_algo_id"),
                                            old_tp_order_id=pos.get("tp_order_id"),
                                        )
                                    except TypeError:
                                        tp_sync = bn_client.sync_take_profit_close_position(
                                            pair,
                                            direction,
                                            tp,
                                            old_tp_algo_id=pos.get("tp_algo_id"),
                                        )
                                    if isinstance(tp_sync, dict):
                                        if tp_sync.get("new_algo_id") is not None:
                                            pos["tp_algo_id"] = tp_sync["new_algo_id"]
                                        if tp_sync.get("new_order_id") is not None:
                                            pos["tp_order_id"] = tp_sync["new_order_id"]
                                            pos["tp_is_maker_limit"] = bool(tp_sync.get("is_maker_limit_tp", True))
                                except Exception as tps_exc:
                                    logger.debug("TP2 closePosition sync skipped on %s: %s", pair, tps_exc)
                if not pos.get("order_id") or str(pos.get("order_id")) == "None":
                    pos["order_id"] = f"SYNC_{pair}"
                current_price = float(live_item.get("mark_price", 0)) or ticker_map.get(pair, entry_price)
                with _LIVE_MARK_LOCK:
                    _ws_m = _LIVE_MARK_PRICES.get(pair)
                    if _ws_m and (time.time() - _ws_m[1] < 3.0) and _ws_m[0] > 0:
                        current_price = float(_ws_m[0])
                live_upnl = float(live_item.get("unrealized_pnl", 0))
                pnl_usd = live_upnl
                pnl_idr = live_upnl * fx_rate
                ref_margin = float(pos.get("initial_position_size_usd") or pos_usd or 0)
                pnl_pct = (live_upnl / ref_margin * 100.0) if ref_margin > 0 else 0.0
                pos["unrealized_pnl"] = round(live_upnl, 4)
        else:
            current_price = ticker_map.get(pair, entry_price)
            if entry_price > 0:
                if direction == "LONG":
                    pnl_pct = ((current_price - entry_price) / entry_price) * leverage * 100.0
                else:
                    pnl_pct = ((entry_price - current_price) / entry_price) * leverage * 100.0
                pnl_idr = (pnl_pct / 100.0) * pos_idr
                pnl_usd = (pnl_pct / 100.0) * pos_usd
            else:
                pnl_pct = pnl_idr = pnl_usd = 0.0

        if not current_price or current_price <= 0:
            continue

        pos["current_price"] = current_price
        pos["current_price_idr"] = round(current_price * fx_rate, 2)
        pos["pnl_pct"] = round(pnl_pct, 2)
        pos["pnl_idr"] = round(pnl_idr, 2)
        pos["pnl_usd"] = round(pnl_usd, 4)
        pos["last_updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        updated = True

        # WP-1 Handoff Priority: UNPROTECTED_RECOVERY / emergency_close_failed must be closed immediately!
        if is_binance_pos and bn_client and (
            str(pos.get("sl_state") or "").upper() == "UNPROTECTED_RECOVERY"
            or pos.get("emergency_close_failed")
        ):
            print(f"[RECOVERY PRIORITY] 🚨 Attempting immediate reduceOnly close for UNPROTECTED_RECOVERY position {pair}...", flush=True)
            closed_rec = _execute_verified_bot_close(
                pos,
                close_status="CLOSED_UNPROTECTED_RECOVERY",
                exit_reason="CLOSED_UNPROTECTED_RECOVERY",
                current_price=current_price,
                pnl_usd=pnl_usd,
                pnl_idr=pnl_idr,
                pnl_pct=pnl_pct,
                bn_client=bn_client,
                ticker_map=ticker_map,
                fx_rate=fx_rate,
                is_binance_pos=True,
                close_reason_detail="WP1_UNPROTECTED_RECOVERY_EMERGENCY_CLOSE",
            )
            if closed_rec:
                send_telegram(
                    f"🛡️ <b>[UNPROTECTED RECOVERY CLOSED] {pos.get('symbol')} Ditutup!</b>\n"
                    f"Posisi live tanpa SL dari kegagalan entry darurat berhasil ditutup reduceOnly &amp; diverifikasi flat."
                )
            continue

        # Pre-Sentinel Live R-Multiple & Microstructure Refresh (never run AI Sentinel on stale/0.0 tick-1 metrics!)
        _pre_init_sl = float(pos.get("init_stop_loss") or sl or 0)
        _pre_sl_dist = abs(entry_price - _pre_init_sl) / entry_price if (entry_price > 0 and _pre_init_sl > 0) else 0.008
        _pre_sl_dist = max(0.0045, min(_pre_sl_dist, 0.025))
        _pre_gain_pct = ((current_price - entry_price) / entry_price) if direction == "LONG" else ((entry_price - current_price) / entry_price)
        _pre_r_curr = _pre_gain_pct / _pre_sl_dist if _pre_sl_dist > 0 else 0.0
        pos["r_multiple_curr"] = round(_pre_r_curr, 3)
        pos["max_r_reached"] = round(max(float(pos.get("max_r_reached") or 0.0), _pre_r_curr), 3)

        micro_state = {}
        try:
            micro_state = _fetch_live_micro_state(pair, bn_client=bn_client) or {}
            if isinstance(micro_state, dict):
                pos["ofi_20_live"] = micro_state.get("ofi_20")
                pos["tfi_5m_live"] = micro_state.get("tfi_5m")
                pos["trend_15m_live"] = micro_state.get("trend_15m", "NEUTRAL")
                pos["rsi_15m_live"] = micro_state.get("rsi_15m", 50.0)
                pos["oi_quadrant_live"] = micro_state.get("oi_quadrant", "NEUTRAL")
        except Exception as _ms_pre_exc:
            logger.debug("Pre-sentinel micro_state refresh skipped on %s: %s", pair, _ms_pre_exc)
            micro_state = {}

        # AI Position Sentinel & Live Evaluation (Non-blocking ThreadPoolExecutor future cache)
        try:
            pos_ai_key = str(pos.get("id") or f"{pair}:{_norm_pos_side(pos)}")
            now_ts = time.time()
            cached_ai = None
            with _MONITOR_AI_LOCK:
                fut_entry = _MONITOR_AI_FUTURES.get(pos_ai_key)
                if fut_entry and fut_entry.get("future") is not None and fut_entry["future"].done():
                    _MONITOR_AI_FUTURES.pop(pos_ai_key, None)
                    try:
                        ai_out = fut_entry["future"].result()
                        if isinstance(ai_out, dict):
                            _MONITOR_AI_CACHE[pos_ai_key] = ai_out
                            updated = True
                    except Exception as ai_f_exc:
                        logger.warning("Async AI sentinel future failed for %s: %s", pos_ai_key, ai_f_exc)
                cached_ai = dict(_MONITOR_AI_CACHE.get(pos_ai_key) or {})
                in_flight = bool(
                    pos_ai_key in _MONITOR_AI_FUTURES
                    and _MONITOR_AI_FUTURES[pos_ai_key].get("future") is not None
                    and not _MONITOR_AI_FUTURES[pos_ai_key]["future"].done()
                )

            if cached_ai.get("news_sentiment"):
                pos["news_sentiment"] = cached_ai["news_sentiment"]
            else:
                pos.setdefault("news_sentiment", "NEUTRAL")
            pos["ai_sentinel_status"] = "ACTIVE_AI_MONITORED"
            pos["last_ai_check"] = cached_ai.get("last_ai_check") or pos.get("last_ai_check") or datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
            if cached_ai.get("ai_evaluation"):
                pos["ai_evaluation"] = cached_ai["ai_evaluation"]
            elif not pos.get("ai_evaluation"):
                pos["ai_evaluation"] = f"AI Sentinel aktif memantau: PnL {pnl_pct:+.2f}%, menjaga Stop Loss."

            b_alert = cached_ai.get("breaking_alert")
            sym_raw = pos.get("symbol", "").split("-")[0].lower()
            if b_alert and sym_raw and sym_raw in str(b_alert).lower() and not pos.get("sentinel_alerted"):
                pos["sentinel_alerted"] = True
                updated = True
                send_telegram(
                    f"⚠️ <b>[AI SENTINEL] PERINGATAN BERITA KRITIS!</b>\n\n"
                    f"💎 <b>Aset Terbuka:</b> <code>{pos.get('symbol')}</code> ({direction})\n"
                    f"🚨 <b>Breaking News:</b> <i>{b_alert}</i>\n"
                    f"📊 <b>Floating PnL Saat Ini:</b> {pnl_pct:.2f}% (Rp {pnl_idr:,.0f})\n"
                    f"🛡️ <i>AI Sentinel memonitor ketat batas Stop Loss (${sl:,.4f}) untuk proteksi modal.</i>"
                )

            need_ai = (now_ts - float(pos.get("last_ai_eval_ts") or 0.0)) >= 300.0
            need_news = (now_ts - float(cached_ai.get("news_ts") or 0.0)) >= 120.0
            if (need_ai or need_news) and not in_flight:
                from news_sentinel import get_news_sentiment_summary as _news_fn
                _ai_fn = call_ai
                if need_ai:
                    pos["last_ai_eval_ts"] = now_ts
                    updated = True

                def _run_ai_sentinel_task(
                    _pair=pair,
                    _dir=direction,
                    _lev=int(leverage or 12),
                    _setup=str(pos.get("setup_name") or "N/A"),
                    _qp_id=str(pos.get("quant_primary_id") or "NONE"),
                    _h4_tr=str(pos.get("h4_trend") or "N/A"),
                    _entry=entry_price,
                    _cur=current_price,
                    _pnl=pnl_pct,
                    _tp1=float(pos.get("take_profit_1") or 0.0),
                    _tp=tp,
                    _sl=sl,
                    _r_now=float(pos.get("r_multiple_curr") or 0.0),
                    _max_r=float(pos.get("max_r_reached") or 0.0),
                    _ofi=float(pos.get("ofi_20_live") or 0.0),
                    _tfi=float(pos.get("tfi_5m_live") or 0.0),
                    _tr15=str(pos.get("trend_15m_live") or "NEUTRAL"),
                    _rsi15=float(pos.get("rsi_15m_live") or 50.0),
                    _oiq=str(pos.get("oi_quadrant_live") or "NEUTRAL"),
                    _psurv=float(pos.get("p_survive_pct") or 70.0),
                    _hrs_o=round(max(0.0, (now_ts - float(pos.get("opened_ts") or now_ts)) / 3600.0), 2),
                    _do_ai=need_ai,
                    _n_fn=_news_fn,
                    _c_fn=_ai_fn,
                    _prev=cached_ai,
                ):
                    out = dict(_prev or {})
                    now_local = time.time()
                    out["last_ai_check"] = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
                    try:
                        ns = _n_fn() or {}
                        if isinstance(ns, dict):
                            out["news_sentiment"] = ns.get("market_sentiment", out.get("news_sentiment", "NEUTRAL"))
                            out["breaking_alert"] = ns.get("breaking_alert")
                            out["news_ts"] = now_local
                    except Exception as n_exc:
                        logger.debug("Async news sentinel fetch error on %s: %s", _pair, n_exc)

                    if _do_ai:
                        try:
                            ai_review = _c_fn(
                                prompt=(
                                    f"Posisi futures {_pair} ({_dir} {_lev}x, Setup={_setup}, QP={_qp_id}, H4={_h4_tr}) aktif {_hrs_o:.1f} jam. "
                                    f"Entry=${_entry:,.4f}, Harga=${_cur:,.4f}, PnL={_pnl:+.2f}% ({_r_now:+.2f}R, MaxR={_max_r:+.2f}R). "
                                    f"TP1=${_tp1:,.4f}, TP2=${_tp:,.4f}, SL=${_sl:,.4f}. "
                                    f"Live 15m: Trend={_tr15}, RSI15m={_rsi15:.1f}, OFI={_ofi:+.2f}, TFI={_tfi:+.2f}, "
                                    f"OI_Quad={_oiq}, P(Survive)={_psurv:.1f}%, News={out.get('news_sentiment','NEUTRAL')}. "
                                    f"Jika tesis masih valid jawab action=HOLD. Jika tesis rusak/berbalik arah pilih TIGHTEN_SL, TAKE_PARTIAL (jika profit), "
                                    f"atau CLOSE_INVALIDATED (hanya jika struktur & orderflow jelas berlawanan). "
                                    f"Balas HANYA JSON: {{\"action\":\"HOLD|TIGHTEN_SL|TAKE_PARTIAL|CLOSE_INVALIDATED\","
                                    f"\"thesis_intact\":true,\"confidence_pct\":80,\"reason\":\"1 kalimat Bahasa Indonesia\"}}"
                                ),
                                system_prompt=(
                                    "You are an institutional 24/7 AI Risk Sentinel with live defensive execution authority on Binance Futures. "
                                    "Never panic on minor noise; recommend CLOSE_INVALIDATED or TIGHTEN_SL only when 15m structure + orderflow clearly flip against the open thesis. Output ONLY valid JSON."
                                ),
                                max_tokens=150,
                                is_json=True,
                            )
                            if ai_review:
                                verd = _parse_sentinel_verdict(ai_review)
                                out["sentinel_verdict"] = verd
                                out["sentinel_verdict_ts"] = now_local
                                out["ai_evaluation"] = f"[{verd['action']}] {verd['reason']}" if verd.get("reason") else str(ai_review)
                                print(
                                    f"[AI SENTINEL] {_pair} ({_dir}): PnL {_pnl:+.2f}% ({_r_now:+.2f}R) -> "
                                    f"{verd['action']} (intact={verd['thesis_intact']}, conf={verd['confidence_pct']}%) — {verd['reason']}",
                                    flush=True,
                                )
                        except Exception as a_exc:
                            logger.debug("Async monitor call_ai fallback on %s: %s", _pair, a_exc)
                            out["ai_evaluation"] = f"AI Sentinel aktif memantau: PnL {_pnl:+.2f}%, menjaga Stop Loss."
                    out["updated_ts"] = now_local
                    return out

                fut = _get_monitor_ai_executor().submit(_run_ai_sentinel_task)
                with _MONITOR_AI_LOCK:
                    _MONITOR_AI_FUTURES[pos_ai_key] = {
                        "future": fut,
                        "submitted_ts": now_ts,
                        "pnl_pct": pnl_pct,
                    }
        except Exception as ai_block_exc:
            logger.warning("Monitor AI Sentinel dispatch error on %s: %s", pair, ai_block_exc)

        # Backfill SL / TP1 / TP2 levels if an imported or manual position lacks them (preserving UNKNOWN on API failure)
        max_sl_cfg = float(_get_config().get("max_sl_pct", 2.25) or 2.25)
        liq_px_curr = float(pos.get("liquidation_price", 0) or 0)
        algo_query_ok = True
        if is_binance_pos and bn_client and (sl <= 0 or tp <= 0):
            try:
                ok_algo, open_algos = bn_client.get_open_algo_orders(pair)
                if ok_algo and isinstance(open_algos, list):
                    for ao in open_algos:
                        otype = str(ao.get("orderType", ao.get("type", ""))).upper()
                        tpx = float(ao.get("triggerPrice", ao.get("stopPrice", 0)) or 0)
                        if "TAKE_PROFIT" in otype and tpx > 0 and tp <= 0:
                            tp = tpx
                            pos["take_profit"] = tp
                            pos["take_profit_2"] = tp
                            pos["tp_algo_id"] = ao.get("algoId")
                        elif "STOP" in otype and tpx > 0 and sl <= 0:
                            sl = tpx
                            pos["stop_loss"] = sl
                            pos["init_stop_loss"] = pos.get("init_stop_loss") or sl
                            pos["sl_algo_id"] = ao.get("algoId")
                            pos["sl_state"] = "CONFIRMED"
                else:
                    algo_query_ok = False
                    if sl <= 0:
                        pos["sl_state"] = "UNKNOWN"
            except Exception as exc:
                logger.warning("get_open_algo_orders backfill error for %s: %s", pair, exc)
                algo_query_ok = False
                if sl <= 0:
                    pos["sl_state"] = "UNKNOWN"
            # Also backfill standard resting Maker LIMIT reduceOnly TP2 orders (pf_tp2_) if tp <= 0
            if tp <= 0 and hasattr(bn_client, "get_open_orders") and not _is_unmocked_bf_method(bn_client, "get_open_orders"):
                try:
                    std_bf = bn_client.get_open_orders(pair)
                    if isinstance(std_bf, list):
                        exp_bf_side = "SELL" if direction == "LONG" else "BUY"
                        for so_bf in std_bf:
                            if not isinstance(so_bf, dict):
                                continue
                            if str(so_bf.get("type", "")).upper() != "LIMIT" or str(so_bf.get("side", "")).upper() != exp_bf_side:
                                continue
                            cid_bf = str(so_bf.get("clientOrderId") or "").lower()
                            is_ro_bf = (so_bf.get("reduceOnly") is True) or (str(so_bf.get("reduceOnly", "")).lower() == "true")
                            px_bf = float(so_bf.get("price") or 0.0)
                            if px_bf > 0 and not cid_bf.startswith("pf_tp1_") and (cid_bf.startswith("pf_tp2_") or is_ro_bf):
                                tp = px_bf
                                pos["take_profit"] = tp
                                pos["take_profit_2"] = tp
                                pos["tp_order_id"] = so_bf.get("orderId")
                                pos["tp_is_maker_limit"] = True
                                break
                except Exception as std_bf_exc:
                    logger.debug("Standard openOrders TP backfill skipped for %s: %s", pair, std_bf_exc)

        if not is_binance_pos or (algo_query_ok and str(pos.get("sl_state") or "").upper() != "UNKNOWN"):
            if sl <= 0 and entry_price > 0:
                sl = _safe_sl_against_liquidation(entry_price, direction, 0.0, liq_px_curr, max_sl_cfg)
                pos["stop_loss"] = sl
                pos["init_stop_loss"] = pos.get("init_stop_loss") or sl
            if entry_price > 0 and sl > 0:
                sl_del = abs(entry_price - sl)
                sgn_d = 1.0 if direction == "LONG" else -1.0
                if tp <= 0:
                    _tp2_r_bf = float(((cfg_mon.get("sniper_75_mode") or {}).get("tp2_runner_target_r")) or 2.50)
                    tp = _round_price_dyn(entry_price + sgn_d * _tp2_r_bf * sl_del, bn_client=bn_client, pair=pair)
                    pos["take_profit"] = tp
                    pos["take_profit_2"] = tp
                if not pos.get("take_profit_1") or abs(float(pos.get("take_profit_1") or 0) - tp) < max(1e-8, entry_price * 0.0015):
                    _tp1_r_bf = float(((cfg_mon.get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 1.50)
                    pos["take_profit_1"] = _round_price_dyn(entry_price + sgn_d * _tp1_r_bf * sl_del, bn_client=bn_client, pair=pair)

        # T0.5 / C-7: Reconcile Guard — Verify exchange SL. Preserve UNKNOWN on API errors; ONLY re-place when MISSING!
        if is_binance_pos and bn_client:
            try:
                expected_sl_side = "SELL" if direction == "LONG" else "BUY"
                verified_state = bn_client.verify_stop_loss_active(
                    pair,
                    expected_side=expected_sl_side,
                    max_wait_sec=0.8,
                    return_tristate=True,
                    known_algo_id=pos.get("sl_algo_id"),
                )
            except Exception as exc:
                logger.warning("verify_stop_loss_active error on %s: %s", pair, exc)
                verified_state = "UNKNOWN"

            if verified_state == "CONFIRMED":
                pos["sl_state"] = "CONFIRMED"
            elif verified_state == "UNKNOWN":
                # C-7: API outage — preserve UNKNOWN, DO NOT place duplicate SL or overwrite existing sl/tp!
                pos["sl_state"] = "UNKNOWN"
                print(f"[RECONCILE GUARD] ⚠️ SL state UNKNOWN on {pair} — waiting for next tick without placing duplicate SL.", flush=True)
            elif verified_state == "MISSING":
                pos["sl_state"] = "MISSING"
                target_sl = sl
                if target_sl <= 0 and entry_price > 0:
                    target_sl = _safe_sl_against_liquidation(entry_price, direction, 0.0, liq_px_curr, max_sl_cfg)
                if target_sl > 0:
                    safe_sl = _safe_sl_against_liquidation(entry_price, direction, target_sl, liq_px_curr, max_sl_cfg)
                    if safe_sl != target_sl:
                        target_sl = safe_sl
                    sl = target_sl
                    pos["stop_loss"] = sl
                    print(f"[RECONCILE GUARD] 🛡️ SL MISSING on {pair}! Re-placing SL at ${sl:,.4f} on exchange...", flush=True)
                    try:
                        sl_res = bn_client.set_stop_loss(pair, direction, sl)
                    except Exception as sl_exc:
                        sl_res = {"isError": True, "error": str(sl_exc)}

                    if isinstance(sl_res, dict) and "algoId" in sl_res:
                        pos["sl_algo_id"] = sl_res["algoId"]
                        pos["sl_state"] = "CONFIRMED"
                    elif isinstance(sl_res, dict) and (sl_res.get("code") == -2021 or sl_res.get("would_immediately_trigger")):
                        print(f"[RECONCILE GUARD] 🚨 SL -2021 immediate trigger on {pair} @ ${sl:,.4f} — closing immediately!", flush=True)
                        closed_2021 = _execute_verified_bot_close(
                            pos,
                            close_status="CLOSED_SL_IMMEDIATE_2021",
                            exit_reason="CLOSED_SL_IMMEDIATE_2021",
                            current_price=current_price,
                            pnl_usd=pnl_usd,
                            pnl_idr=pnl_idr,
                            pnl_pct=pnl_pct,
                            bn_client=bn_client,
                            ticker_map=ticker_map,
                            fx_rate=fx_rate,
                            is_binance_pos=True,
                            close_reason_detail="RECONCILE_SL_2021_IMMEDIATE_TRIGGER",
                        )
                        if closed_2021:
                            send_telegram(
                                f"🚨 <b>[RECONCILE -2021 EMERGENCY CLOSE] {pos.get('symbol')} Ditutup!</b>\n"
                                f"SL ${sl:,.4f} akan langsung ter-trigger di bursa (-2021). Posisi ditutup reduceOnly &amp; order dibersihkan."
                            )
                            continue
                        else:
                            pos["sl_state"] = "UNPROTECTED_RECOVERY"
                            pos["emergency_close_failed"] = True

        # T0.6 & T7.4: HIGH-PRECISION SNIPER TWO-STAGE PROFIT LOCK & ON-EXCHANGE R-BASED TRAILING
        init_sl = float(pos.get("init_stop_loss") or sl or 0)
        sl_dist_pct = abs(entry_price - init_sl) / entry_price if (entry_price > 0 and init_sl > 0) else 0.008
        sl_dist_pct = max(0.0045, min(sl_dist_pct, 0.025))
        price_gain_pct = ((current_price - entry_price) / entry_price) if direction == "LONG" else ((entry_price - current_price) / entry_price)
        r_multiple_curr = price_gain_pct / sl_dist_pct if sl_dist_pct > 0 else 0.0
        pos["r_multiple_curr"] = round(r_multiple_curr, 3)
        pos["max_r_reached"] = round(max(float(pos.get("max_r_reached") or 0.0), r_multiple_curr), 3)

        # Compute elapsed time & record +1m / +5m Post-Trade Markout in SQLite journal
        elapsed_sec = 0.0
        _open_str_m = pos.get("opened_at") or pos.get("entry_time") or ""
        if pos.get("opened_ts"):
            elapsed_sec = max(0.0, time.time() - float(pos["opened_ts"]))
        elif _open_str_m:
            try:
                from datetime import timezone as _tz_m
                _od = datetime.fromisoformat(_open_str_m.replace(" UTC", "+00:00").replace("Z", "+00:00"))
                elapsed_sec = max(0.0, (datetime.now(_tz_m.utc) - _od.astimezone(_tz_m.utc)).total_seconds())
            except Exception as dt_exc:
                logger.debug("opened_at parse fallback for %s: %s", pair, dt_exc)
                elapsed_sec = 0.0
        if pos.get("id"):
            try:
                import journal
                if elapsed_sec >= 60.0 and not pos.get("markout_1m_done"):
                    if journal.update_tca_markout(pos["id"], "1m", current_price):
                        pos["markout_1m_done"] = True
                if elapsed_sec >= 300.0 and not pos.get("markout_5m_done"):
                    if journal.update_tca_markout(pos["id"], "5m", current_price):
                        pos["markout_5m_done"] = True
            except Exception as tca_exc:
                logger.debug("update_tca_markout failed for %s: %s", pos.get("id"), tca_exc)

        sniper_m = cfg_mon.get("sniper_75_mode") or {}
        stage0_be_trig = float(sniper_m.get("stage0_be_trigger_r", 1.50) or 1.50)
        tp1_trig_r = float(sniper_m.get("tp1_lock_trigger_r", 1.50) or 1.50)
        tp1_lock_r = float(sniper_m.get("sl_lock_after_tp1_r", 0.15) if sniper_m.get("sl_lock_after_tp1_r") is not None else 0.15)
        tp1_partial_frac = _get_tp1_partial_frac(cfg_mon, default=0.0)
        early_inv_enabled = bool(sniper_m.get("early_invalidation_enabled", True))
        early_loss_lim = abs(float(sniper_m.get("early_invalidation_max_loss_r", cfg_mon.get("early_invalidation_max_loss_r", 0.75)) or 0.75))

        # Real Orderflow Intrabar First-Passage Survival & Early Invalidation (reuses freshly fetched micro_state & cached AIDecisionEngine)
        try:
            if not micro_state:
                micro_state = _fetch_live_micro_state(pair, bn_client=bn_client) or {}
            tm = _get_thesis_monitor()
            allow_ai_emg = (
                early_inv_enabled
                and r_multiple_curr <= -early_loss_lim
                and (time.time() - float(pos.get("last_ai_emg_ts") or 0.0) >= 90.0)
            )
            decide_eng = None
            if allow_ai_emg:
                try:
                    decide_eng = _get_decide_engine()
                except Exception as ai_d_exc:
                    logger.debug("AIDecisionEngine unavailable during monitor early check: %s", ai_d_exc)
                    decide_eng = None

            _tp_surv_ref = (
                float(pos.get("take_profit_1") or 0.0)
                if (not pos.get("tp1_hit") and float(pos.get("take_profit_1") or 0.0) > 0)
                else (tp if tp > 0 else entry_price * (1.02 if direction == "LONG" else 0.98))
            )
            th_res = tm.evaluate_position(
                symbol=pair,
                direction=direction,
                entry_price=entry_price,
                current_price=current_price,
                sl_price=sl if sl > 0 else init_sl,
                tp_price=_tp_surv_ref,
                elapsed_sec=elapsed_sec,
                micro_state=micro_state,
                sigma=float(micro_state.get("sigma", 0.35)),
                max_r_reached=float(pos.get("max_r_reached") or 0.0),
                decide_engine=decide_eng,
            )
            # Fix key lookup: IntrabarThesisMonitor returns `ai_review` (keep fallback to legacy `ai_emergency_verdict`)
            _ai_emg_verdict = th_res.get("ai_review") if th_res.get("ai_review") is not None else th_res.get("ai_emergency_verdict")
            if allow_ai_emg and (_ai_emg_verdict is not None or int(th_res.get("consecutive_breaches") or 0) >= 3):
                pos["last_ai_emg_ts"] = time.time()
            pos["p_survive_pct"] = round(float(th_res.get("p_survive", 0.78)) * 100.0, 1)
            pos["orderflow_mu_drift"] = th_res.get("mu_drift")
            pos["ofi_20_live"] = micro_state.get("ofi_20")
            pos["tfi_5m_live"] = micro_state.get("tfi_5m")
            pos["trend_15m_live"] = micro_state.get("trend_15m", "NEUTRAL")
            pos["rsi_15m_live"] = micro_state.get("rsi_15m", 50.0)
            pos["oi_quadrant_live"] = micro_state.get("oi_quadrant", "NEUTRAL")

            # Honor early_invalidation_enabled + IntrabarThesisMonitor's own min_elapsed_sec & reversal/AI approval via `should_scratch`
            should_early_exit = (
                early_inv_enabled
                and (r_multiple_curr <= -early_loss_lim)
                and bool(th_res.get("should_scratch"))
            )
            if should_early_exit:
                closed_early = _execute_verified_bot_close(
                    pos,
                    close_status="CLOSED_EARLY_INVALIDATION",
                    exit_reason="CLOSED_EARLY_INVALIDATION",
                    current_price=current_price,
                    pnl_usd=pnl_usd,
                    pnl_idr=pnl_idr,
                    pnl_pct=pnl_pct,
                    bn_client=bn_client,
                    ticker_map=ticker_map,
                    fx_rate=fx_rate,
                    is_binance_pos=is_binance_pos,
                    close_reason_detail=th_res.get("close_reason") or "EARLY_ORDERFLOW_THESIS_INVALIDATION",
                )
                if closed_early:
                    tm.reset_symbol(pair)
                    send_telegram(
                        f"⚡ <b>[EARLY THESIS INVALIDATION] {pos.get('symbol')} Ditutup Dini</b>\n\n"
                        f"📉 R-Multiple: <b>{r_multiple_curr:+.2f}R</b> (Batas Invalidation: -{early_loss_lim:.2f}R)\n"
                        f"🧠 P(Survive): <b>{pos['p_survive_pct']:.1f}%</b> | OFI={micro_state.get('ofi_20', 0):+.2f} | TFI={micro_state.get('tfi_5m', 0):+.2f} | OI={micro_state.get('oi_quadrant', '-')}\n"
                        f"🛡️ Memotong loss lebih awal sebelum menyentuh -1.0R penuh!{_format_learning_receipt_line(pos)}"
                    )
                continue
        except Exception as tm_exc:
            logger.warning("ThesisMonitor evaluation error on %s: %s", pair, tm_exc)
            pos["p_survive_pct"] = pos.get("p_survive_pct", 78.0)

        def _cancel_resting_tp1_maker() -> None:
            """Cancel any resting Maker LIMIT TP1 order BEFORE market partial close so it NEVER double-closes the TP2 runner!"""
            m_oid = pos.get("tp1_maker_order_id")
            if is_binance_pos and bn_client and m_oid and not pos.get("tp1_maker_filled"):
                try:
                    if hasattr(bn_client, "cancel_order") and not _is_unmocked_bf_method(bn_client, "cancel_order"):
                        bn_client.cancel_order(pair, m_oid)
                    pos["tp1_maker_order_id"] = None
                except Exception as cm_exc:
                    logger.debug("Cancel resting TP1 maker order %s skipped on %s: %s", m_oid, pair, cm_exc)

        def _sync_tp2_after_partial() -> None:
            if is_binance_pos and bn_client and tp > 0 and hasattr(bn_client, "sync_take_profit_close_position") and not _is_unmocked_bf_method(bn_client, "sync_take_profit_close_position"):
                try:
                    try:
                        tp_sync = bn_client.sync_take_profit_close_position(
                            pair,
                            direction,
                            tp,
                            old_tp_algo_id=pos.get("tp_algo_id"),
                            old_tp_order_id=pos.get("tp_order_id"),
                        )
                    except TypeError:
                        tp_sync = bn_client.sync_take_profit_close_position(
                            pair,
                            direction,
                            tp,
                            old_tp_algo_id=pos.get("tp_algo_id"),
                        )
                    if isinstance(tp_sync, dict):
                        if tp_sync.get("new_algo_id") is not None:
                            pos["tp_algo_id"] = tp_sync["new_algo_id"]
                        if tp_sync.get("new_order_id") is not None:
                            pos["tp_order_id"] = tp_sync["new_order_id"]
                            pos["tp_is_maker_limit"] = bool(tp_sync.get("is_maker_limit_tp", True))
                except Exception as tps_exc:
                    logger.debug("Post-TP1 TP2 sync skipped on %s: %s", pair, tps_exc)

        def _apply_exchange_sl_lock(new_sl_px: float) -> bool:
            nonlocal sl
            # Anti -2021 Guard: NEVER submit an SL amend on or across live current_price!
            if current_price > 0:
                if direction == "LONG" and new_sl_px >= current_price * 0.9990:
                    logger.debug("Skipping LONG SL lock %.8f too close to/above mark %.8f (anti -2021)", new_sl_px, current_price)
                    return False
                if direction == "SHORT" and new_sl_px <= current_price * 1.0010:
                    logger.debug("Skipping SHORT SL lock %.8f too close to/below mark %.8f (anti -2021)", new_sl_px, current_price)
                    return False
            if is_binance_pos and bn_client:
                try:
                    amend_res = bn_client.amend_stop_loss(pair, direction, new_sl_px, old_algo_id=pos.get("sl_algo_id"))
                except Exception as exc:
                    logger.warning("amend_stop_loss exception on %s: %s", pair, exc)
                    return False
                if isinstance(amend_res, dict) and amend_res.get("status") == "AMENDED":
                    if amend_res.get("new_algo_id") is not None:
                        pos["sl_algo_id"] = amend_res.get("new_algo_id")
                    pos["sl_state"] = "CONFIRMED"
                    pos["stop_loss"] = new_sl_px
                    sl = new_sl_px
                    return True
                logger.warning("amend_stop_loss failed on %s (%s); keeping old SL=%s", pair, amend_res, sl)
                return False
            pos["stop_loss"] = new_sl_px
            sl = new_sl_px
            return True

        allow_sl_amend = (not is_binance_pos) or (str(pos.get("sl_state") or "").upper() != "UNKNOWN")

        # === ACTIVE AI SENTINEL DEFENSIVE EXECUTION (STRICTLY BOUNDED BY SNIPER CONFIG FLOORS) ===
        # Never chokes winners below stage0_be_trigger_r (1.00R), never cuts losers before early_invalidation_max_loss_r (0.75R),
        # never cancels Maker TP1 for Taker partial below tp1_lock_trigger_r (1.25R), and never tightens SL below stage0_be_trigger_r!
        try:
            sentinel_active_enabled = bool(sniper_m.get("ai_sentinel_active_defense", True))
            s_verd = cached_ai.get("sentinel_verdict") if isinstance(cached_ai, dict) else None
            s_verd_ts = float((cached_ai or {}).get("sentinel_verdict_ts") or 0.0) if isinstance(cached_ai, dict) else 0.0
            last_act_ts = float(pos.get("last_sentinel_action_ts") or 0.0)
            if sentinel_active_enabled and isinstance(s_verd, dict) and s_verd_ts > last_act_ts:
                s_act = str(s_verd.get("action") or "HOLD").upper()
                s_conf = int(s_verd.get("confidence_pct") or 0)
                s_intact = bool(s_verd.get("thesis_intact", True))
                s_reason = str(s_verd.get("reason") or "Tesis posisi melemah / berbalik arah")
                ms_live = micro_state if isinstance(micro_state, dict) else {}
                tr15_now = str(ms_live.get("trend_15m") or pos.get("trend_15m_live") or "NEUTRAL").upper()
                ofi_now = float(ms_live.get("ofi_20") if ms_live.get("ofi_20") is not None else (pos.get("ofi_20_live") or 0.0))
                tfi_now = float(ms_live.get("tfi_5m") if ms_live.get("tfi_5m") is not None else (pos.get("tfi_5m_live") or 0.0))
                oiq_now = str(ms_live.get("oi_quadrant") or pos.get("oi_quadrant_live") or "NEUTRAL").upper()

                trend_flipped = (direction == "LONG" and tr15_now == "BEARISH") or (direction == "SHORT" and tr15_now == "BULLISH")
                flow_against = (direction == "LONG" and (ofi_now <= -0.15 or tfi_now <= -0.20 or oiq_now == "Q3_NEW_SHORTS")) or (
                    direction == "SHORT" and (ofi_now >= 0.15 or tfi_now >= 0.20 or oiq_now == "Q1_NEW_LONGS")
                )

                # NEVER let AI Sentinel kill an already TP1-locked winning runner,
                # NEVER close a winning position below stage0_be_trigger_r (1.00R),
                # and NEVER close a losing position before early_invalidation_max_loss_r (0.75R) + verified structural invalidation!
                if s_act == "CLOSE_INVALIDATED" and (not s_intact) and s_conf >= 75 and elapsed_sec >= 300.0 and not pos.get("tp1_profit_lock_set"):
                    if r_multiple_curr > 0.0:
                        # Winning position: strictly BLOCKED below stage0_be_trigger_r (1.00R)
                        corroborated = (r_multiple_curr >= stage0_be_trig) and trend_flipped and flow_against
                    else:
                        # Losing/flat position: strictly BLOCKED until loss >= early_invalidation_max_loss_r (0.75R) + verified structural HTF/15m invalidation
                        corroborated = (r_multiple_curr <= -early_loss_lim) and trend_flipped and flow_against
                    if corroborated:
                        closed_sent = _execute_verified_bot_close(
                            pos,
                            close_status="CLOSED_AI_THESIS_INVALIDATED",
                            exit_reason="AI_THESIS_INVALIDATED_EXIT",
                            current_price=current_price,
                            pnl_usd=pnl_usd,
                            pnl_idr=pnl_idr,
                            pnl_pct=pnl_pct,
                            bn_client=bn_client,
                            ticker_map=ticker_map,
                            fx_rate=fx_rate,
                            is_binance_pos=is_binance_pos,
                            close_reason_detail=f"AI_SENTINEL_CLOSE_INVALIDATED ({s_conf}%): {s_reason}",
                        )
                        if closed_sent:
                            # Stamp action ts ONLY after confirmed close so transient errors retry on next 8s tick!
                            pos["last_sentinel_action_ts"] = s_verd_ts
                            pos["last_sentinel_action"] = "CLOSE_INVALIDATED"
                            send_telegram(
                                f"🛡️ <b>[AI SENTINEL ACTIVE EXIT] TESIS TIDAK LAGI VALID — POSISI DITUTUP!</b>\n\n"
                                f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction} {int(leverage)}x)\n"
                                f"📊 <b>Hasil Exit:</b> {pos.get('pnl_pct', pnl_pct):+.2f}% ({r_multiple_curr:+.2f}R | ${pos.get('pnl_usd', pnl_usd):+.4f} USDT)\n"
                                f"🔎 <b>Konfirmasi Live:</b> 15m={tr15_now}, OFI={ofi_now:+.2f}, TFI={tfi_now:+.2f}, OI={oiq_now}\n"
                                f"🧠 <b>Keputusan AI ({s_conf}%):</b> <i>{s_reason}</i>{_format_learning_receipt_line(pos)}"
                            )
                            continue
                    else:
                        # Consume blocked/uncorroborated verdict immediately so a stale verdict NEVER fires later!
                        pos["last_sentinel_action_ts"] = s_verd_ts
                        pos["last_sentinel_action"] = "HOLD_FLOOR_BLOCKED"
                elif s_act == "TAKE_PARTIAL" and tp1_partial_frac > 0 and r_multiple_curr >= tp1_trig_r and not pos.get("tp1_partial_closed") and is_binance_pos and bn_client:
                    pos["last_sentinel_action_ts"] = s_verd_ts
                    pos["last_sentinel_action"] = "TAKE_PARTIAL"
                    try:
                        _cancel_resting_tp1_maker()
                        pc_sent = bn_client.partial_close_position(pair, direction, fraction=tp1_partial_frac)
                        if isinstance(pc_sent, dict) and pc_sent.get("partial_closed"):
                            pos["tp1_partial_closed"] = True
                            pos["quantity"] = pc_sent.get("remaining_qty", pos.get("quantity"))
                            _sync_tp2_after_partial()
                            be_px_s = _round_price_dyn(
                                entry_price * (1.0 + max(0.0022, tp1_lock_r * sl_dist_pct) if direction == "LONG" else 1.0 - max(0.0022, tp1_lock_r * sl_dist_pct)),
                                bn_client=bn_client,
                                pair=pair,
                            )
                            if allow_sl_amend and ((direction == "LONG" and be_px_s > sl) or (direction == "SHORT" and (sl <= 0 or be_px_s < sl))):
                                _apply_exchange_sl_lock(be_px_s)
                            send_telegram(
                                f"💵 <b>[AI SENTINEL TAKE PARTIAL {int(tp1_partial_frac*100)}%] {pos.get('symbol')}</b>\n\n"
                                f"📈 Floating: +{pnl_pct:.2f}% (+{r_multiple_curr:.2f}R) | SL dikunci @ ${sl:,.4f}\n"
                                f"🧠 <b>Alasan AI ({s_conf}%):</b> <i>{s_reason}</i>"
                            )
                    except Exception as ps_exc:
                        logger.warning("AI Sentinel TAKE_PARTIAL error on %s: %s", pair, ps_exc)
                elif s_act == "TIGHTEN_SL" and allow_sl_amend and r_multiple_curr >= stage0_be_trig and (not s_intact or s_conf >= 70) and sl > 0:
                    pos["last_sentinel_action_ts"] = s_verd_ts
                    pos["last_sentinel_action"] = "TIGHTEN_SL"
                    raw_be = entry_price * (1.0 + max(0.0022, 0.15 * sl_dist_pct) if direction == "LONG" else 1.0 - max(0.0022, 0.15 * sl_dist_pct))
                    tight_sl = _round_price_dyn(
                        min(raw_be, current_price * 0.9965) if direction == "LONG" else max(raw_be, current_price * 1.0035),
                        bn_client=bn_client,
                        pair=pair,
                    )
                    strictly_better = (
                        (direction == "LONG" and tight_sl > sl and tight_sl < current_price * 0.9990)
                        or (direction == "SHORT" and tight_sl < sl and tight_sl > current_price * 1.0010)
                    )
                    if strictly_better and _apply_exchange_sl_lock(tight_sl):
                        send_telegram(
                            f"🔒 <b>[AI SENTINEL TIGHTEN SL] {pos.get('symbol')}</b>\n\n"
                            f"🛡️ SL diperketat di Binance ke <b>${tight_sl:,.4f}</b> (PnL: {pnl_pct:+.2f}% / {r_multiple_curr:+.2f}R)\n"
                            f"🧠 <b>Alasan AI ({s_conf}%):</b> <i>{s_reason}</i>"
                        )
                else:
                    pos["last_sentinel_action_ts"] = s_verd_ts
                    pos["last_sentinel_action"] = "HOLD"
        except Exception as sent_act_exc:
            logger.warning("AI Sentinel defensive execution notice on %s: %s", pair, sent_act_exc)

        # Stage 0 (Fee-Safe Breakeven Guard): waits for stage0_be_trigger_r (1.00R in Sniper config)
        if allow_sl_amend and stage0_be_trig <= r_multiple_curr < tp1_trig_r and not pos.get("stage0_be_guard_set") and not pos.get("tp1_profit_lock_set"):
            be_lock_pct = max(0.0022, 0.15 * sl_dist_pct)  # >= +0.22% guarantees net positive close after roundtrip fee + slippage
            new_sl = _round_price_dyn(entry_price * (1.0 + be_lock_pct if direction == "LONG" else 1.0 - be_lock_pct), bn_client=bn_client, pair=pair)
            better = (direction == "LONG" and new_sl > sl) or (direction == "SHORT" and (sl <= 0 or new_sl < sl))
            if better:
                if _apply_exchange_sl_lock(new_sl):
                    pos["stage0_be_guard_set"] = True
                    pos["breakeven_set"] = True

        # Stage 1 (T7.4 Sniper Mode) & Stage 2 (R-Based Exchange Trailing — dynamically aligned above TP1!)
        s2_t1 = max(1.00, round(tp1_trig_r + 0.35, 2)) if tp1_trig_r > 1.00 else 1.00
        s2_l1 = max(0.65, round(tp1_lock_r + 0.45, 2)) if tp1_trig_r > 1.00 else 0.65
        s2_t2 = max(1.50, round(s2_t1 + 0.45, 2))
        s2_l2 = max(1.10, round(s2_l1 + 0.45, 2))
        s2_t3 = max(2.00, round(s2_t2 + 0.50, 2))
        s2_l3 = max(1.55, round(s2_l2 + 0.45, 2))
        r_trail_stages = [
            (s2_t1, "r_trail_10_set", s2_l1, f"Lock +{s2_l1:.2f}R Profit"),
            (s2_t2, "r_trail_15_set", s2_l2, f"Lock +{s2_l2:.2f}R Profit"),
            (s2_t3, "r_trail_20_set", s2_l3, f"Lock +{s2_l3:.2f}R Profit"),
        ]

        # Determine highest Stage 2 tier reached (respects r_trailing_enabled; defaults True when omitted for legacy tests)
        r_trailing_enabled = bool(sniper_m.get("r_trailing_enabled", True))
        highest_stage2 = None
        if r_trailing_enabled:
            for r_trig, flag_key, r_lock, label in reversed(r_trail_stages):
                if r_multiple_curr >= r_trig and not pos.get(flag_key):
                    highest_stage2 = (r_trig, flag_key, r_lock, label)
                    break

        tp1_hit = bool(r_multiple_curr >= tp1_trig_r or pos.get("tp1_maker_filled") or pos.get("tp1_partial_closed"))
        if allow_sl_amend and tp1_hit and not pos.get("tp1_profit_lock_set"):
            # If price jumped straight to >= Stage 2, perform a single amend to Stage 2 level before marking TP1 flags
            if highest_stage2 is not None:
                _, _, r_lock_s2, label_s2 = highest_stage2
                lock_pct = max(0.004, r_lock_s2 * sl_dist_pct)
                new_sl = _round_price_dyn(entry_price * (1.0 + lock_pct if direction == "LONG" else 1.0 - lock_pct), bn_client=bn_client, pair=pair)
                better = (direction == "LONG" and new_sl > sl) or (direction == "SHORT" and (sl <= 0 or new_sl < sl))
                locked_ok = _apply_exchange_sl_lock(new_sl) if better else True
                if locked_ok:
                    pos["stage0_be_guard_set"] = True
                    pos["tp1_profit_lock_set"] = True
                    pos["breakeven_set"] = True
                    for sub_trig, sub_flag, _, _ in r_trail_stages:
                        if r_multiple_curr >= sub_trig:
                            pos[sub_flag] = True
                    partial_note = ""
                    if pos.get("tp1_maker_filled"):
                        partial_note = f"\n💵 <b>Maker LIMIT TP1 Filled:</b> Sisa {pos.get('quantity')} Runner (0.02% Maker Fee)"
                    elif is_binance_pos and bn_client and tp1_partial_frac > 0 and not pos.get("tp1_partial_closed"):
                        try:
                            _cancel_resting_tp1_maker()
                            pc_res = bn_client.partial_close_position(pair, direction, fraction=tp1_partial_frac)
                            pos["tp1_partial_result"] = pc_res
                            if pc_res.get("partial_closed"):
                                pos["tp1_partial_closed"] = True
                                pos["quantity"] = pc_res.get("remaining_qty", pos.get("quantity"))
                                _sync_tp2_after_partial()
                                partial_note = f"\n💵 <b>Partial Close {int(tp1_partial_frac*100)}%:</b> Realized {pc_res.get('closed_qty')} (Sisa {pc_res.get('remaining_qty')} Runner)"
                            else:
                                partial_note = f"\nℹ️ <b>Partial Close:</b> {pc_res.get('status')} (Full qty kept under +{r_lock_s2}R SL lock)"
                        except Exception as pce:
                            logger.warning("partial_close_position error on %s: %s", pair, pce)
                    send_telegram(
                        f"🎯 <b>[SNIPER 75% PROFIT LOCK] TP1 (+{tp1_trig_r:.2f}R) TERCAPAI — PROFIT DIKUNCI DI BURSA!</b>\n\n"
                        f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction} {int(leverage)}x)\n"
                        f"📈 <b>Floating Profit:</b> +{pnl_pct:.2f}% (+{r_multiple_curr:.2f}R)\n"
                        f"🔒 <b>SL Bursa Di-amend ke:</b> ${sl:,.4f} (+{r_lock_s2:.2f}R Net Profit Terkunci)"
                        f"{partial_note}\n"
                        f"✨ <i>Transaksi ini 100% TERKUNCI MENANG di bursa sambil mengawal Runner ke TP2!</i>"
                    )
                    if better:
                        send_telegram(
                            f"📈 <b>[ON-EXCHANGE R-TRAILING] {label_s2.upper()}</b>\n"
                            f"💎 <code>{pos.get('symbol')}</code> {direction} | +{r_multiple_curr:.2f}R (ROE: +{pnl_pct:.1f}%)\n"
                            f"🔒 SL Bursa Baru: <b>${sl:,.4f}</b>"
                        )
            else:
                lock_pct = max(0.0022, tp1_lock_r * sl_dist_pct)
                new_sl = _round_price_dyn(entry_price * (1.0 + lock_pct if direction == "LONG" else 1.0 - lock_pct), bn_client=bn_client, pair=pair)
                better = (direction == "LONG" and new_sl > sl) or (direction == "SHORT" and (sl <= 0 or new_sl < sl))
                locked_ok = _apply_exchange_sl_lock(new_sl) if better else True
                wick_fallback_used = False
                # Post-TP1 Wick Pullback BE Trap Fix: if TP1 filled on a wick and price pulled back below +0.55R
                # (so +0.55R SL lock failed anti -2021), IMMEDIATELY place protective fallback SL at
                # max(be_price_with_fee, current_price - safe_buf) (capped safely below mark for LONG; mirrored for SHORT)
                # so the 65% runner NEVER remains stuck on the original -1.0R SL!
                if (not locked_ok) and current_price > 0 and entry_price > 0:
                    be_price_with_fee = entry_price * (1.0012 if direction == "LONG" else 0.9988)
                    safe_buf = max(0.0018, 0.15 * sl_dist_pct)
                    if direction == "LONG":
                        safe_cap = current_price * (1.0 - safe_buf)
                        cand_fb = max(be_price_with_fee, safe_cap)
                        fb_sl_px = _round_price_dyn(cand_fb if cand_fb < current_price * 0.9988 else safe_cap, bn_client=bn_client, pair=pair)
                        fb_better = (fb_sl_px > sl and fb_sl_px < current_price * 0.9990)
                    else:
                        safe_floor = current_price * (1.0 + safe_buf)
                        cand_fb = min(be_price_with_fee, safe_floor)
                        fb_sl_px = _round_price_dyn(cand_fb if cand_fb > current_price * 1.0012 else safe_floor, bn_client=bn_client, pair=pair)
                        fb_better = ((sl <= 0 or fb_sl_px < sl) and fb_sl_px > current_price * 1.0010)
                    _fb_already_set = bool(pos.get("tp1_wick_fallback_sl_set"))
                    _fb_cd_ok = (not _fb_already_set) or ((time.time() - float(pos.get("_last_wick_fb_sl_ts") or 0.0)) >= 30.0)
                    _fb_step_ok = (not _fb_already_set) or (abs(fb_sl_px - sl) / max(entry_price, 1e-12) >= 0.0015)
                    if fb_better and _fb_cd_ok and _fb_step_ok and _apply_exchange_sl_lock(fb_sl_px):
                        wick_fallback_used = True
                        pos["stage0_be_guard_set"] = True
                        pos["breakeven_set"] = True
                        pos["tp1_wick_fallback_sl_set"] = True
                        pos["_last_wick_fb_sl_ts"] = time.time()
                        locked_at_or_above_be = (
                            (direction == "LONG" and sl >= be_price_with_fee * 0.9999)
                            or (direction == "SHORT" and sl <= be_price_with_fee * 1.0001)
                        )
                        if locked_at_or_above_be:
                            locked_ok = True
                        print(
                            f"[TP1 WICK FALLBACK] 🛡️ Post-TP1 pullback on {pair} ({r_multiple_curr:+.2f}R < +{tp1_lock_r:.2f}R): "
                            f"protective fallback SL placed @ ${sl:,.4f} (never stranded at -1.0R!)",
                            flush=True,
                        )
                if locked_ok:
                    pos["stage0_be_guard_set"] = True
                    pos["tp1_profit_lock_set"] = True
                    pos["breakeven_set"] = True
                    partial_note = ""
                    if pos.get("tp1_maker_filled"):
                        partial_note = f"\n💵 <b>Maker LIMIT TP1 Filled:</b> Sisa {pos.get('quantity')} Runner (0.02% Maker Fee)"
                    elif is_binance_pos and bn_client and tp1_partial_frac > 0 and not pos.get("tp1_partial_closed"):
                        try:
                            _cancel_resting_tp1_maker()
                            pc_res = bn_client.partial_close_position(pair, direction, fraction=tp1_partial_frac)
                            pos["tp1_partial_result"] = pc_res
                            if pc_res.get("partial_closed"):
                                pos["tp1_partial_closed"] = True
                                pos["quantity"] = pc_res.get("remaining_qty", pos.get("quantity"))
                                _sync_tp2_after_partial()
                                partial_note = f"\n💵 <b>Partial Close {int(tp1_partial_frac*100)}%:</b> Realized {pc_res.get('closed_qty')} (Sisa {pc_res.get('remaining_qty')} Runner)"
                            else:
                                partial_note = f"\nℹ️ <b>Partial Close:</b> {pc_res.get('status')} (Full qty kept under +{tp1_lock_r}R SL lock)"
                        except Exception as pce:
                            logger.warning("partial_close_position error on %s: %s", pair, pce)
                    lock_label = "BE+Fee Fallback" if wick_fallback_used else f"+{tp1_lock_r:.2f}R Net Profit"
                    send_telegram(
                        f"🎯 <b>[SNIPER 75% PROFIT LOCK] TP1 (+{tp1_trig_r:.2f}R) TERCAPAI — PROFIT DIKUNCI DI BURSA!</b>\n\n"
                        f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction} {int(leverage)}x)\n"
                        f"📈 <b>Floating Profit:</b> +{pnl_pct:.2f}% (+{r_multiple_curr:.2f}R)\n"
                        f"🔒 <b>SL Bursa Di-amend ke:</b> ${sl:,.4f} ({lock_label} Terkunci)"
                        f"{partial_note}\n"
                        f"✨ <i>Transaksi ini 100% TERKUNCI MENANG di bursa sambil mengawal Runner ke TP2!</i>"
                    )
        elif allow_sl_amend and highest_stage2 is not None:
            _, _, r_lock, label = highest_stage2
            lock_pct = max(0.004, r_lock * sl_dist_pct)
            new_sl = _round_price_dyn(entry_price * (1.0 + lock_pct if direction == "LONG" else 1.0 - lock_pct), bn_client=bn_client, pair=pair)
            better = (direction == "LONG" and new_sl > sl) or (direction == "SHORT" and (sl <= 0 or new_sl < sl))
            if better:
                if _apply_exchange_sl_lock(new_sl):
                    for sub_trig, sub_flag, _, _ in r_trail_stages:
                        if r_multiple_curr >= sub_trig:
                            pos[sub_flag] = True
                    send_telegram(
                        f"📈 <b>[ON-EXCHANGE R-TRAILING] {label.upper()}</b>\n"
                        f"💎 <code>{pos.get('symbol')}</code> {direction} | +{r_multiple_curr:.2f}R (ROE: +{pnl_pct:.1f}%)\n"
                        f"🔒 SL Bursa Baru: <b>${new_sl:,.4f}</b>"
                    )
            else:
                for sub_trig, sub_flag, _, _ in r_trail_stages:
                    if r_multiple_curr >= sub_trig:
                        pos[sub_flag] = True
        elif allow_sl_amend and pos.get("r_trail_20_set") and r_multiple_curr >= 2.50:
            # Feature #2: Dynamic unbounded Runner Trailing BEYOND +2.0R (+2.5R->+1.95R, +3.0R->+2.45R, +3.5R->+2.95R...)
            dyn_step = math.floor(r_multiple_curr * 2.0) / 2.0
            prev_dyn = float(pos.get("r_trail_dyn_max_r") or 2.0)
            if dyn_step > prev_dyn:
                dyn_lock_r = round(dyn_step - 0.55, 2)
                lock_pct = max(0.004, dyn_lock_r * sl_dist_pct)
                new_sl = _round_price_dyn(entry_price * (1.0 + lock_pct if direction == "LONG" else 1.0 - lock_pct), bn_client=bn_client, pair=pair)
                better = (direction == "LONG" and new_sl > sl) or (direction == "SHORT" and (sl <= 0 or new_sl < sl))
                if better and _apply_exchange_sl_lock(new_sl):
                    pos["r_trail_dyn_max_r"] = dyn_step
                    send_telegram(
                        f"🚀 <b>[RUNNER DYNAMIC TRAIL +{dyn_step:.1f}R] LOCK +{dyn_lock_r:.2f}R</b>\n"
                        f"💎 <code>{pos.get('symbol')}</code> {direction} | +{r_multiple_curr:.2f}R (ROE: +{pnl_pct:.1f}%)\n"
                        f"🔒 SL Bursa Baru: <b>${new_sl:,.4f}</b>"
                    )
                elif not better:
                    pos["r_trail_dyn_max_r"] = dyn_step

        # Retry TP1 partial close on next tick if transient API error occurred previously (never retry SKIPPED_MIN_NOTIONAL)
        if (
            is_binance_pos
            and bn_client
            and pos.get("tp1_profit_lock_set")
            and not pos.get("tp1_partial_closed")
            and not pos.get("tp1_maker_placed")
            and tp1_partial_frac > 0
            and r_multiple_curr >= tp1_trig_r
            and str((pos.get("tp1_partial_result") or {}).get("status") or "") not in ("SKIPPED_MIN_NOTIONAL", "NO_ACTIVE_POSITION")
            and (time.time() - float(pos.get("_last_tp1_partial_retry_ts") or 0.0)) >= 30.0
        ):
            pos["_last_tp1_partial_retry_ts"] = time.time()
            try:
                pc_retry = bn_client.partial_close_position(pair, direction, fraction=tp1_partial_frac)
                pos["tp1_partial_result"] = pc_retry
                if isinstance(pc_retry, dict) and pc_retry.get("partial_closed"):
                    pos["tp1_partial_closed"] = True
                    pos["quantity"] = pc_retry.get("remaining_qty", pos.get("quantity"))
                    _sync_tp2_after_partial()
            except Exception as pc_re_exc:
                logger.debug("TP1 partial close retry notice on %s: %s", pair, pc_re_exc)

        # Blueprint v3 C4: Legacy Flash Crash Exit removed.
        # Native exchange STOP_MARKET orders handle stop-loss protection directly.

        # ══════════════════════════════════════════════════════════════
        # PREDIKSI ROI (%) & PnL (USD / IDR) JIKA SENTUH TP1, TP2, DAN SL
        # ══════════════════════════════════════════════════════════════
        try:
            _margin_usd = float(pos_usd if pos_usd > 0 else 0.0)
            _margin_idr = float(pos_idr if pos_idr > 0 else _margin_usd * fx_rate)
            _lev = float(leverage if leverage > 0 else 20.0)
            _tp2_px = float(pos.get("take_profit_2") or tp or (entry_price * (1.024 if direction == "LONG" else 0.976)))
            _tp1_px = float(pos.get("take_profit_1") or (entry_price + tp1_trig_r * abs(entry_price - init_sl) * (1.0 if direction == "LONG" else -1.0)))
            _sl_px = float(sl if sl > 0 else (init_sl if init_sl > 0 else entry_price * (0.988 if direction == "LONG" else 1.012)))
            _dir_sign = 1.0 if direction == "LONG" else -1.0

            def _calc_target_metrics(target_px: float):
                if entry_price <= 0 or target_px <= 0:
                    return {"price": 0.0, "move_pct": 0.0, "roi_pct": 0.0, "pnl_usd": 0.0, "pnl_idr": 0}
                move_pct = _dir_sign * ((target_px - entry_price) / entry_price) * 100.0
                roi_pct = move_pct * _lev
                t_pnl_usd = (roi_pct / 100.0) * _margin_usd
                t_pnl_idr = round((roi_pct / 100.0) * _margin_idr)
                return {
                    "price": _round_price_dyn(target_px, bn_client=bn_client, pair=pair),
                    "move_pct": round(move_pct, 3),
                    "roi_pct": round(roi_pct, 2),
                    "pnl_usd": round(t_pnl_usd, 2),
                    "pnl_idr": int(t_pnl_idr),
                }

            _tp1_m = _calc_target_metrics(_tp1_px)
            _tp2_m = _calc_target_metrics(_tp2_px)
            _sl_m = _calc_target_metrics(_sl_px)
            _lock_sl_px = _round_price_dyn(entry_price * (1.0 + tp1_lock_r * sl_dist_pct * _dir_sign), bn_client=bn_client, pair=pair)
            _lock_sl_m = _calc_target_metrics(_lock_sl_px)

            pos["take_profit_1"] = _tp1_m["price"]
            pos["take_profit_2"] = _tp2_m["price"]
            pos["tp1_roi_pct"] = _tp1_m["roi_pct"]
            pos["tp1_pnl_usd"] = _tp1_m["pnl_usd"]
            pos["tp1_pnl_idr"] = _tp1_m["pnl_idr"]
            pos["tp2_roi_pct"] = _tp2_m["roi_pct"]
            pos["tp2_pnl_usd"] = _tp2_m["pnl_usd"]
            pos["tp2_pnl_idr"] = _tp2_m["pnl_idr"]
            pos["sl_roi_pct"] = _sl_m["roi_pct"]
            pos["sl_pnl_usd"] = _sl_m["pnl_usd"]
            pos["sl_pnl_idr"] = _sl_m["pnl_idr"]
            pos["is_sl_in_profit"] = bool(_sl_m["roi_pct"] > 0)
            pos["roi_pnl_projection"] = {
                "margin_usd": round(_margin_usd, 2),
                "margin_idr": int(round(_margin_idr)),
                "leverage": int(_lev),
                "notional_usd": round(_margin_usd * _lev, 2),
                "notional_idr": int(round(_margin_idr * _lev)),
                "if_hit_tp1": _tp1_m,
                "if_hit_tp2": _tp2_m,
                "if_hit_sl": _sl_m,
                "after_tp1_locked_sl": _lock_sl_m,
                "is_sl_in_profit": bool(_sl_m["roi_pct"] > 0),
            }
        except Exception as roi_exc:
            logger.debug("roi_pnl_projection calculation skipped on %s: %s", pair, roi_exc)

        # ══════════════════════════════════════════════════════════════
        # TIME-BASED AUTO-CUT (Anti Nyangkut, factoring cumulative funding C-9)
        # ══════════════════════════════════════════════════════════════
        try:
            funding_cost_usd = 0.0
            if is_binance_pos and bn_client:
                now_f_ts = time.time()
                cached_f_ts = float(pos.get("_funding_checked_ts") or 0.0)
                explicit_inc_mock = (
                    hasattr(bn_client, "get_income_history")
                    and not _is_unmocked_bf_method(bn_client, "get_income_history")
                )
                if explicit_inc_mock and (
                    hasattr(getattr(bn_client, "get_income_history", None), "assert_called")
                    or type(bn_client) is not BinanceFuturesClient
                    or (now_f_ts - cached_f_ts) >= 300.0
                ):
                    try:
                        opened_ms_f = _parse_opened_ms(pos)
                        start_ms_f = max(0, opened_ms_f - 5000) if opened_ms_f is not None else None
                        raw_inc_f = _call_optional_start_time(
                            bn_client.get_income_history, pair, limit=100, start_time=start_ms_f
                        )
                        if isinstance(raw_inc_f, list):
                            f_income = 0.0
                            for it in raw_inc_f:
                                if not isinstance(it, dict):
                                    continue
                                isym = str(it.get("symbol") or "").upper()
                                if isym and pair and isym != str(pair).upper():
                                    continue
                                if str(it.get("incomeType") or "").upper() != "FUNDING_FEE":
                                    continue
                                it_ms = it.get("time") or it.get("T")
                                if start_ms_f is not None and it_ms is not None:
                                    try:
                                        if int(it_ms) < int(start_ms_f):
                                            continue
                                    except (TypeError, ValueError):
                                        pass
                                f_income += float(it.get("income", 0.0) or 0.0)
                            funding_cost_usd = -f_income
                            pos["cumulative_funding_usd"] = round(funding_cost_usd, 6)
                            pos["_funding_checked_ts"] = now_f_ts
                            updated = True
                    except Exception:
                        funding_cost_usd = float(pos.get("cumulative_funding_usd") or 0.0)
                else:
                    funding_cost_usd = float(pos.get("cumulative_funding_usd") or 0.0)
            else:
                funding_cost_usd = float(pos.get("cumulative_funding_usd") or 0.0)

            effective_pnl_usd = pnl_usd - funding_cost_usd
            effective_pnl_pct = (effective_pnl_usd / pos_usd * 100.0) if pos_usd > 0 else pnl_pct
            effective_pnl_idr = round(effective_pnl_usd * fx_rate, 2)
            if funding_cost_usd != 0.0:
                pos["net_floating_pnl_usd"] = round(effective_pnl_usd, 4)

            _open_str = pos.get("opened_at") or pos.get("entry_time") or ""
            if _open_str:
                from datetime import timezone as _tz2
                _open_dt = datetime.fromisoformat(_open_str.replace(" UTC", "+00:00").replace("Z", "+00:00"))
                _hrs_open = (datetime.now(_tz2.utc) - _open_dt.astimezone(_tz2.utc)).total_seconds() / 3600

                _tp_progress = 0.0
                if tp > 0 and entry_price > 0 and abs(tp - entry_price) > 0:
                    if direction == "LONG":
                        _tp_progress = (current_price - entry_price) / (tp - entry_price) * 100
                    else:
                        _tp_progress = (entry_price - current_price) / (entry_price - tp) * 100
                _tp_progress = max(_tp_progress, 0.0)

                # 7-Year Verified 4H/6H CTA Horizontal-Barrier Guard (240h for 4H pods, 360h for 6H pod):
                # Do NOT prematurely kill multi-day 4.0R CTA trend runners with legacy 48h/72h intraday timeout cuts!
                _qp_id_m = str(pos.get("quant_primary_id") or "").upper()
                _pos_max_hold_m = float(pos.get("max_hold_hours") or 0.0)
                _is_htf_cta_m = (
                    _qp_id_m in (
                        "QUANT_H4_OFI_BREAKOUT",
                        "QUANT_H4_SQUEEZE_BREAKOUT",
                        "QUANT_H4_BTC_REGIME_CTA30",
                        "QUANT_H6_BTC_REGIME_CTA20",
                    )
                    or _pos_max_hold_m >= 120.0
                )
                if _is_htf_cta_m:
                    _cta_barrier_h = _pos_max_hold_m if _pos_max_hold_m >= 120.0 else (
                        360.0 if _qp_id_m == "QUANT_H6_BTC_REGIME_CTA20" else float((sniper_m or {}).get("stagnant_cut_hours") or 240.0)
                    )
                    if _hrs_open >= _cta_barrier_h:
                        closed_cta_vb = _execute_verified_bot_close(
                            pos,
                            close_status="CLOSED_TIMEOUT_CTA",
                            exit_reason=f"CLOSED_VERTICAL_BARRIER_{int(_cta_barrier_h)}H",
                            current_price=current_price,
                            pnl_usd=pnl_usd,
                            pnl_idr=effective_pnl_idr,
                            pnl_pct=effective_pnl_pct,
                            bn_client=bn_client,
                            ticker_map=ticker_map,
                            fx_rate=fx_rate,
                            is_binance_pos=is_binance_pos,
                            close_reason_detail=(
                                f"CTA_VERTICAL_BARRIER_{int(_cta_barrier_h)}H: {_hrs_open:.0f}h open, "
                                f"Net PnL {effective_pnl_pct:+.1f}% (Funding=${funding_cost_usd:.4f})"
                            ),
                        )
                        if closed_cta_vb:
                            send_telegram(
                                f"⌛ <b>[CTA VERTICAL BARRIER {int(_cta_barrier_h)}H] Posisi Ditutup!</b>\n\n"
                                f"💎 <code>{pos.get('symbol')}</code> {direction} {leverage}x | Pod: <code>{_qp_id_m or 'HTF_CTA'}</code>\n"
                                f"⏱️ Horizon <b>{_hrs_open:.0f} jam</b> tercapai | Net PnL: <b>{effective_pnl_pct:+.2f}%</b>\n"
                                f"🔄 <i>Slot dibebaskan untuk sinyal CTA 4H/6H berikutnya.</i>{_format_learning_receipt_line(pos)}"
                            )
                    continue

                # Rule 1: >48 jam + rugi + progress <10% -> cut
                if _hrs_open > 48 and effective_pnl_pct < -5 and _tp_progress < 10:
                    closed_48 = _execute_verified_bot_close(
                        pos,
                        close_status="CLOSED_TIMEOUT",
                        exit_reason="CLOSED_TIMEOUT_48H",
                        current_price=current_price,
                        pnl_usd=pnl_usd,
                        pnl_idr=effective_pnl_idr,
                        pnl_pct=effective_pnl_pct,
                        bn_client=bn_client,
                        ticker_map=ticker_map,
                        fx_rate=fx_rate,
                        is_binance_pos=is_binance_pos,
                        close_reason_detail=(
                            f"TIMEOUT_48H: {_hrs_open:.0f}h open, {_tp_progress:.1f}% progress, "
                            f"Net PnL {effective_pnl_pct:.1f}% (Funding=${funding_cost_usd:.4f})"
                        ),
                    )
                    if closed_48:
                        send_telegram(
                            f"⏰ <b>[PYROFUEL TIMEOUT CUT] Posisi Nyangkut Ditutup!</b>\n\n"
                            f"💎 <code>{pos.get('symbol')}</code> {direction} 20x\n"
                            f"⏱️ Terbuka selama <b>{_hrs_open:.0f} jam</b>\n"
                            f"📊 Progress ke TP: <b>{_tp_progress:.1f}%</b> (terlalu lambat)\n"
                            f"💸 Net PnL (incl. funding): {effective_pnl_pct:.2f}% → Ditutup untuk lindungi modal\n"
                            f"🔄 <i>Bot akan cari setup baru yang lebih segar</i>"
                        )
                    continue

                # Rule 2: >72 jam + profit tipis (<+10% ROE) -> cut, ambil profit kecil
                elif _hrs_open > 72 and 0 < effective_pnl_pct < 10 and _tp_progress < 50:
                    closed_72 = _execute_verified_bot_close(
                        pos,
                        close_status="CLOSED_TIMEOUT_PROFIT",
                        exit_reason="CLOSED_TIMEOUT_72H",
                        current_price=current_price,
                        pnl_usd=pnl_usd,
                        pnl_idr=effective_pnl_idr,
                        pnl_pct=effective_pnl_pct,
                        bn_client=bn_client,
                        ticker_map=ticker_map,
                        fx_rate=fx_rate,
                        is_binance_pos=is_binance_pos,
                        close_reason_detail=(
                            f"TIMEOUT_72H_PROFIT: {_hrs_open:.0f}h, Net profit {effective_pnl_pct:.1f}% "
                            f"(Funding=${funding_cost_usd:.4f})"
                        ),
                    )
                    if closed_72:
                        send_telegram(
                            f"⌛ <b>[TIMEOUT PROFIT TAKE] Posisi 72h Ditutup Ambil Profit!</b>\n\n"
                            f"💎 <code>{pos.get('symbol')}</code> {direction} 20x\n"
                            f"⏱️ Terbuka <b>{_hrs_open:.0f} jam</b> — kondisi pasar sudah berubah\n"
                            f"💰 Net profit diambil: <b>+{effective_pnl_pct:.2f}%</b> (+Rp {effective_pnl_idr:,.0f})\n"
                            f"🎯 TP masih {_tp_progress:.0f}% perjalanan — lebih baik ambil sekarang\n"
                            f"🔄 <i>Modal bebas untuk cari setup baru</i>"
                        )
                    continue

                # Rule 3 (M15 Fix): >72 jam + stagnant dead zone [-5%, 0%] -> scratch close to stop funding bleed
                elif _hrs_open > 72 and -5.0 <= effective_pnl_pct <= 0.0 and _tp_progress < 50:
                    closed_72s = _execute_verified_bot_close(
                        pos,
                        close_status="CLOSED_TIMEOUT_SCRATCH",
                        exit_reason="CLOSED_TIMEOUT_72H_SCRATCH",
                        current_price=current_price,
                        pnl_usd=pnl_usd,
                        pnl_idr=effective_pnl_idr,
                        pnl_pct=effective_pnl_pct,
                        bn_client=bn_client,
                        ticker_map=ticker_map,
                        fx_rate=fx_rate,
                        is_binance_pos=is_binance_pos,
                        close_reason_detail=(
                            f"TIMEOUT_72H_SCRATCH: {_hrs_open:.0f}h, Net PnL {effective_pnl_pct:.1f}% "
                            f"(Funding=${funding_cost_usd:.4f})"
                        ),
                    )
                    if closed_72s:
                        send_telegram(
                            f"⌛ <b>[TIMEOUT SCRATCH 72H] Posisi Stagnan Ditutup!</b>\n\n"
                            f"💎 <code>{pos.get('symbol')}</code> {direction} 20x\n"
                            f"⏱️ Terbuka <b>{_hrs_open:.0f} jam</b> di zona stagnan ({effective_pnl_pct:+.2f}%)\n"
                            f"🔄 <i>Ditutup agar tidak terus tergerus biaya funding 8-jam.</i>{_format_learning_receipt_line(pos)}"
                        )
                    continue

                # Rule 4 (Anti-Stuck Intraday Guard): per-pod stagnant-cut horizon (48h for S4/S6 reversion, 72h for S5/S7/S8 4.0R breakout/OFI runners)
                _is_s5_pos_m = str(pos.get("quant_primary_id") or "").upper() in (
                    "QUANT_S5_TURTLE48_BREAKOUT",
                    "QUANT_S7_OFI_TAKER_IGNITION",
                    "QUANT_S8_CALM_BTC_BREAKOUT",
                )
                _raw_stag = (sniper_m or {}).get("s5_stagnant_cut_hours") if _is_s5_pos_m else (sniper_m or {}).get("stagnant_cut_hours")
                _stag_hrs = float(_raw_stag) if _raw_stag is not None else (72.0 if _is_s5_pos_m else 12.0)
                if _stag_hrs > 0 and _hrs_open >= _stag_hrs and (-5.0 <= effective_pnl_pct <= 3.0) and _tp_progress < 15.0 and float(pos.get("max_r_reached") or 0.0) < 0.45:
                    # Non-urgent flat exit: attempt a brief Maker GTX reduceOnly close at top-of-book first to save 60% fees!
                    maker_stag_closed = False
                    if (
                        is_binance_pos
                        and bn_client
                        and hasattr(bn_client, "get_order_book")
                        and not _is_unmocked_bf_method(bn_client, "get_order_book")
                        and hasattr(bn_client, "_request")
                        and not _is_unmocked_bf_method(bn_client, "_request")
                    ):
                        try:
                            _stag_bk = bn_client.get_order_book(pair, limit=5) or {}
                            _stag_bids = _stag_bk.get("bids") or []
                            _stag_asks = _stag_bk.get("asks") or []
                            _stag_qty = abs(float(pos.get("quantity") or 0.0))
                            if _stag_bids and _stag_asks and _stag_qty > 0:
                                _mk_close_px = float(_stag_asks[0][0]) if direction == "LONG" else float(_stag_bids[0][0])
                                _mk_close_side = "SELL" if direction == "LONG" else "BUY"
                                _fmt_mk_px = bn_client.format_price(pair, _mk_close_px) if hasattr(bn_client, "format_price") else _round_price_dyn(_mk_close_px)
                                _mk_rules = _safe_get_symbol_filters(bn_client, pair) or {}
                                _mk_prec = int(_mk_rules.get("quantityPrecision", 3))
                                _fmt_mk_q = bn_client._format_qty_compat(pair, _stag_qty, order_type="LIMIT") if hasattr(bn_client, "_format_qty_compat") else _stag_qty
                                if _fmt_mk_px > 0 and _fmt_mk_q > 0:
                                    _mk_params = {
                                        "symbol": pair,
                                        "side": _mk_close_side,
                                        "type": "LIMIT",
                                        "timeInForce": "GTX",
                                        "price": f"{float(_fmt_mk_px):.10f}".rstrip("0").rstrip("."),
                                        "quantity": _fmt_mk_q if _mk_prec > 0 else int(_fmt_mk_q),
                                        "newClientOrderId": f"pf_stag_{pair[:8]}_{int(time.time() * 1000) % 100000000}"[:36],
                                    }
                                    if getattr(bn_client, "dual_side_position", False):
                                        _mk_params["positionSide"] = "LONG" if direction == "LONG" else "SHORT"
                                    else:
                                        _mk_params["reduceOnly"] = "true"
                                    _mk_res = bn_client._request("POST", "/fapi/v1/order", params=_mk_params, signed=True)
                                    _mk_oid = _mk_res.get("orderId") if isinstance(_mk_res, dict) and not _mk_res.get("isError") else None
                                    if _mk_oid:
                                        _mk_st = str(_mk_res.get("status", "")).upper()
                                        if _mk_st != "FILLED" and _mk_st not in ("EXPIRED", "CANCELED", "CANCELLED", "REJECTED"):
                                            for _ in range(2):
                                                time.sleep(0.8)
                                                _qo_mk = bn_client.query_order(pair, int(_mk_oid)) if hasattr(bn_client, "query_order") else {}
                                                _mk_st = str((_qo_mk or {}).get("status", "")).upper()
                                                if _mk_st in ("FILLED", "EXPIRED", "CANCELED", "CANCELLED", "REJECTED"):
                                                    break
                                        if _mk_st == "FILLED":
                                            _post_mk_pos = bn_client.get_positions(pair) if hasattr(bn_client, "get_positions") else []
                                            _still_mk = isinstance(_post_mk_pos, list) and any(
                                                abs(float(p.get("position_amount", 0) or 0)) > 0 for p in _post_mk_pos
                                            )
                                            if not _still_mk:
                                                _finalize_exchange_closed_position(pos, bn_client=bn_client, ticker_map=ticker_map, fx_rate=fx_rate)
                                                pos["status"] = "CLOSED_STAGNANT_12H"
                                                pos["close_reason"] = f"STAGNANT_{int(_stag_hrs)}H_MAKER_GTX"
                                                maker_stag_closed = True
                                        elif _mk_st not in ("EXPIRED", "CANCELED", "CANCELLED", "REJECTED"):
                                            try:
                                                bn_client.cancel_order(pair, int(_mk_oid))
                                            except Exception:
                                                pass
                        except Exception as mk_stag_exc:
                            logger.debug("Stagnant Maker GTX pre-close skipped on %s: %s", pair, mk_stag_exc)

                    if maker_stag_closed:
                        continue
                    closed_stag = _execute_verified_bot_close(
                        pos,
                        close_status="CLOSED_STAGNANT_12H",
                        exit_reason="CLOSED_STAGNANT_12H",
                        current_price=current_price,
                        pnl_usd=pnl_usd,
                        pnl_idr=effective_pnl_idr,
                        pnl_pct=effective_pnl_pct,
                        bn_client=bn_client,
                        ticker_map=ticker_map,
                        fx_rate=fx_rate,
                        is_binance_pos=is_binance_pos,
                        close_reason_detail=(
                            f"STAGNANT_{int(_stag_hrs)}H: {_hrs_open:.1f}h open, progress {_tp_progress:.1f}%, "
                            f"Net PnL {effective_pnl_pct:+.2f}% (anti-nyangkut)"
                        ),
                    )
                    if closed_stag:
                        send_telegram(
                            f"🧹 <b>[ANTI-STUCK {int(_stag_hrs)}H CUT] Posisi Mati/Nyangkut Ditutup!</b>\n\n"
                            f"💎 <code>{pos.get('symbol')}</code> {direction} {int(leverage)}x\n"
                            f"⏱️ Terbuka <b>{_hrs_open:.1f} jam</b> tanpa momentum (progress TP hanya {_tp_progress:.1f}%)\n"
                            f"💵 Net PnL: <b>{effective_pnl_pct:+.2f}%</b> (${effective_pnl_usd:+.4f} USDT)\n"
                            f"🔄 <i>Modal dibebaskan agar tidak nyangkut &amp; kena biaya funding berulang.</i>{_format_learning_receipt_line(pos)}"
                        )
                    continue

        except Exception as _tme:
            logger.warning("Timeout cut check error for %s: %s", pair, _tme)

        # C-7 Fix: Only allow local TP/SL emergency fallback when NOT Binance OR exchange SL is confirmed MISSING/LOCAL.
        # Never trigger local close when sl_state == "UNKNOWN" (API outage) or "CONFIRMED"!
        sl_state_upper = str(pos.get("sl_state") or "").upper()
        allow_local_tp_sl_fallback = (not is_binance_pos) or (sl_state_upper in ("MISSING", "LOCAL_GUARD_MONITORED"))

        tp_hit = allow_local_tp_sl_fallback and ((direction == "LONG" and current_price >= tp > 0) or (direction == "SHORT" and current_price <= tp > 0))
        if tp_hit:
            closed_tp = _execute_verified_bot_close(
                pos,
                close_status="CLOSED_TP",
                exit_reason="CLOSED_TP",
                current_price=current_price,
                pnl_usd=pnl_usd,
                pnl_idr=pnl_idr,
                pnl_pct=pnl_pct,
                bn_client=bn_client,
                ticker_map=ticker_map,
                fx_rate=fx_rate,
                is_binance_pos=is_binance_pos,
            )
            if closed_tp:
                send_telegram(
                    f"🎉 <b>PYROFUEL // TAKE PROFIT TERCAPAI!</b>\n\n"
                    f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction})\n"
                    f"💰 <b>Profit:</b> +{pos.get('pnl_pct', pnl_pct):.2f}% (+Rp {pos.get('pnl_idr', pnl_idr):,.0f} / +${pos.get('pnl_usd', pnl_usd):.2f})\n"
                    f"📍 <b>Entry:</b> ${entry_price:,.4f} ➔ <b>Exit:</b> ${pos.get('close_price', current_price):,.4f}\n"
                    f"🎯 <b>Target TP:</b> ${tp:,.4f}{_format_learning_receipt_line(pos)}\n"
                    f"⚡ Posisi Take Profit berhasil ditutup penuh di Binance Futures!"
                )
            continue

        # Check Stop Loss (Local Emergency Fallback only if exchange SL is MISSING)
        sl_hit = allow_local_tp_sl_fallback and ((direction == "LONG" and current_price <= sl > 0) or (direction == "SHORT" and current_price >= sl > 0))
        if sl_hit:
            closed_sl = _execute_verified_bot_close(
                pos,
                close_status="CLOSED_SL",
                exit_reason="CLOSED_SL",
                current_price=current_price,
                pnl_usd=pnl_usd,
                pnl_idr=pnl_idr,
                pnl_pct=pnl_pct,
                bn_client=bn_client,
                ticker_map=ticker_map,
                fx_rate=fx_rate,
                is_binance_pos=is_binance_pos,
            )
            if closed_sl:
                send_telegram(
                    f"🛑 <b>PYROFUEL // STOP LOSS DITRIGGER (LOCAL FALLBACK)</b>\n\n"
                    f"💎 <b>Aset:</b> <code>{pos.get('symbol')}</code> ({direction})\n"
                    f"📍 <b>Entry:</b> ${entry_price:,.4f} ➔ <b>Exit:</b> ${pos.get('close_price', current_price):,.4f}\n"
                    f"🛑 <b>Level SL:</b> ${sl:,.4f}\n"
                    f"📉 <b>PnL:</b> {pos.get('pnl_pct', pnl_pct):.2f}% (Rp {pos.get('pnl_idr', pnl_idr):,.0f} / ${pos.get('pnl_usd', pnl_usd):.2f}){_format_learning_receipt_line(pos)}\n"
                    f"🛡️ Posisi otomatis di-cut untuk melindungi modal utama."
                )
            continue

    if updated:
        try:
            positions = _save_positions_merged(open_pos)
        except CorruptedStateError as cse:
            _alert_error_rate_limited("CORRUPT_POSITIONS_SAVE", f"POSITIONS_FILE corrupt during merge write ({cse})", cooldown_sec=300.0)
            print(f"[MONITOR] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing overwrite.", flush=True)

    # T9.1 / T9.3 / WP-5: Write heartbeat.json atomically via shared HeartbeatWorker builder
    HeartbeatWorker(heartbeat_path=os.path.join(RESULTS_DIR, "heartbeat.json")).write_once()

    return positions


def check_wallet_and_position_guard():
    """
    Thread-safe entrypoint evaluating whether the trading system should pause scanning
    to dedicate 100% of compute and surveillance to active open position(s).
    """
    with _MONITOR_LOCK:
        return _check_wallet_and_position_guard_impl()


def _check_wallet_and_position_guard_impl():
    _retry_pending_learners()

    try:
        positions = _load_positions_safe(strict=True)
    except CorruptedStateError as cse:
        _alert_error_rate_limited("CORRUPT_POSITIONS_GUARD", f"POSITIONS_FILE corrupt in guard ({cse})", cooldown_sec=300.0)
        print(f"[GUARD] ❌ POSITIONS_FILE corrupt without valid backup ({cse}) — pausing scan safely.", flush=True)
        return {
            "pause_scanning": True,
            "mode": "CORRUPT_STATE_LOCKOUT",
            "reason": f"POSITIONS_FILE corrupt without valid backup: {cse}",
            "open_positions": [],
            "available_usdt": float(state.get("binance_available_balance_usdt", 0.0)),
            "total_usdt": float(state.get("binance_wallet_balance_usdt", 0.0)),
        }

    open_pos = [p for p in positions if p.get("status") == "OPEN"]

    bn_client = get_binance_client()
    avail_usdt = float(state.get("binance_available_balance_usdt", 0.0))
    total_usdt = float(state.get("binance_wallet_balance_usdt", 0.0))
    cross_upnl_usdt = float(state.get("binance_unrealized_pnl_usdt", 0.0) or 0.0)
    isolated_upnl_usdt = 0.0
    bal_fresh_ok = False
    cfg_g = _get_config()

    if bn_client:
        try:
            # Feature #1: Auto-detect Binance external deposit/withdrawal TRANSFER records BEFORE DD eval
            _sync_external_transfers(bn_client, cfg_g)

            bal = bn_client.get_balance()
            if isinstance(bal, dict) and not bal.get("isError") and "total_wallet_balance" in bal:
                update_runtime_health(last_api_ok_ts=time.time())
                avail_usdt = float(bal.get("available_balance", 0))
                total_usdt = float(bal.get("total_wallet_balance", 0))
                cross_upnl_usdt = float(bal.get("cross_unrealized_pnl", 0) or 0)
                bal_fresh_ok = True
                state["binance_wallet_balance_usdt"] = round(total_usdt, 4)
                state["binance_available_balance_usdt"] = round(avail_usdt, 4)
                state["binance_unrealized_pnl_usdt"] = round(cross_upnl_usdt, 4)
                save_state()
            elif isinstance(bal, dict) and bal.get("isError"):
                update_runtime_health(last_api_err_ts=time.time())

            # Live sync active positions directly from Binance Futures (keyed by symbol + positionSide)
            live_pos = bn_client.get_positions()
            if isinstance(live_pos, list):
                update_runtime_health(last_api_ok_ts=time.time())
                live_keys = set()
                for lp in live_pos:
                    amt = abs(float(lp.get("position_amount", lp.get("positionAmt", 0))))
                    if amt > 0:
                        sym_u = str(lp.get("symbol") or "").upper()
                        side_u = _norm_pos_side(lp)
                        if sym_u:
                            live_keys.add((sym_u, side_u))
                        # C7 Fix: Sum ISOLATED margin uPnL (Binance /fapi/v2/balance crossUnPnl is 0 for ISOLATED!)
                        m_type_lp = str(lp.get("margin_type", lp.get("marginType", "ISOLATED")) or "ISOLATED").upper()
                        if m_type_lp == "ISOLATED":
                            isolated_upnl_usdt += float(lp.get("unrealized_pnl", lp.get("unRealizedProfit", 0.0)) or 0.0)

                if bal_fresh_ok and abs(isolated_upnl_usdt) > 0:
                    state["binance_unrealized_pnl_usdt"] = round(cross_upnl_usdt + isolated_upnl_usdt, 4)
                    save_state()

                valid_open_pos = []
                dirty = False
                ticker_map_g = None
                fx_g = None
                for p in positions:
                    if p.get("status") == "OPEN":
                        bp = (p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper()
                        p_side = _norm_pos_side(p)
                        is_bn_p = p.get("exchange") == "BINANCE_FUTURES" or p.get("binance_synced") or (not p.get("exchange"))
                        still_live = (
                            (bp, p_side) in live_keys
                            or (bp, "BOTH") in live_keys
                            or (p_side == "BOTH" and any(s == bp for s, _ in live_keys))
                        )
                        if is_bn_p and not still_live:
                            # A-4 Fix: NEVER silently mark CLOSED_SYNCED! Run full canonical exchange close lifecycle.
                            if ticker_map_g is None:
                                try:
                                    tickers_g = _get_cached_binance_24h_tickers()
                                    ticker_map_g = {t["symbol"]: float(t.get("lastPrice", 0)) for t in tickers_g if "symbol" in t} if tickers_g else {}
                                except Exception as tick_exc:
                                    logger.warning("Guard ticker fallback error: %s", tick_exc)
                                    ticker_map_g = {}
                            if fx_g is None:
                                fx_g = get_fx_info().get("usd_idr", 16500)
                            closed_g = _finalize_exchange_closed_position(
                                p,
                                bn_client=bn_client,
                                ticker_map=ticker_map_g,
                                fx_rate=fx_g,
                                bal_info=bal if isinstance(bal, dict) and not bal.get("isError") else None,
                            )
                            if closed_g is None:
                                valid_open_pos.append(p)
                            else:
                                dirty = True
                        else:
                            valid_open_pos.append(p)

                _resmom_syms_grd = _get_resmom_live_symbols_safe()
                for lp in live_pos:
                    amt = abs(float(lp.get("position_amount", lp.get("positionAmt", 0))))
                    if amt > 0:
                        pair_sym = str(lp.get("symbol") or "").upper()
                        if pair_sym in _resmom_syms_grd:
                            continue
                        lp_side = _norm_pos_side(lp)
                        already_in = any(
                            (p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper() == pair_sym
                            and (lp_side == "BOTH" or _norm_pos_side(p) in (lp_side, "BOTH"))
                            for p in valid_open_pos
                        )
                        if not already_in:
                            if fx_g is None:
                                fx_g = get_fx_info().get("usd_idr", 16500)
                            new_p = _build_synced_binance_pos(lp, bn_client, fx_g)
                            valid_open_pos.append(new_p)
                            positions.append(new_p)
                            dirty = True

                open_pos = valid_open_pos
                if dirty:
                    try:
                        _save_positions_merged(positions)
                    except CorruptedStateError as cse:
                        _alert_error_rate_limited("CORRUPT_POSITIONS_GUARD", f"POSITIONS_FILE corrupt during guard merge write ({cse})", cooldown_sec=300.0)
                        print(f"[GUARD] ❌ POSITIONS_FILE corrupt during merge write ({cse}) — refusing overwrite.", flush=True)
                if not open_pos:
                    _sweep_stale_orders_on_flat(bn_client, open_pos)
        except Exception as e:
            update_runtime_health(last_api_err_ts=time.time())
            _alert_error_rate_limited("GUARD_BINANCE_SYNC", f"Guard Binance sync error: {e}", cooldown_sec=300.0, level="warning")
            print(f"[GUARD] Binance sync notice: {e}", flush=True)

    total_upnl_usdt = cross_upnl_usdt + isolated_upnl_usdt
    live_equity_usdt = max(0.0, total_usdt + total_upnl_usdt)
    locked_vault_g = 0.0
    try:
        v_inst_g = _get_vault_instance(cfg=cfg_g)
        v_disk_g = read_json_safe(v_inst_g.state_path, default=None, strict_on_corrupt=False, expected_type=dict)
        if isinstance(v_disk_g, dict):
            locked_vault_g = max(0.0, float(v_disk_g.get("locked_profit_vault_usdt", 0.0)))
        else:
            locked_vault_g = max(0.0, float(getattr(v_inst_g, "locked_profit_vault_usdt", 0.0)))
    except Exception as vault_exc:
        logger.warning("Guard vault read failed: %s", vault_exc)
        locked_vault_g = 0.0
    pv_cfg_g = cfg_g.get("profit_vault") if isinstance(cfg_g.get("profit_vault"), dict) else {}
    min_rem_g = max(0.0, float(pv_cfg_g.get("min_remaining_futures_usdt", 10.0) or 10.0))
    eff_locked_vault_g = (
        0.0
        if (
            (pv_cfg_g and (not bool(pv_cfg_g.get("enabled", True))))
            or (bool(pv_cfg_g.get("auto_sweep_to_spot", False)) and min_rem_g > 0 and avail_usdt < min_rem_g)
        )
        else locked_vault_g
    )
    working_usdt_g = max(0.0, avail_usdt - eff_locked_vault_g)

    should_pause = False
    reason = ""

    # T7.1: Check Emergency Panic Lock via state_io
    panic_file = os.path.join(RESULTS_DIR, "panic_lock.json")
    p_data = read_json_safe(panic_file, default=None, strict_on_corrupt=False, expected_type=dict)
    if isinstance(p_data, dict) and p_data.get("locked", False):
        should_pause = True
        reason = f"EMERGENCY PANIC LOCK AKTIF: {p_data.get('reason', 'Triggered via /panic')}"

    # T7.5 / B-8: Check HardRiskEngine Circuit Breaker (including live unrealized DD) & Max Daily Trades
    cfg_g = _get_config()

    # Auto Gear-Shift evaluation on live equity + periodic Binance closed-trade AI memory backfill
    active_gear_g = state.get("active_gear")
    if bal_fresh_ok and live_equity_usdt > 0:
        try:
            cfg_g, gear_st_g = _get_gear_engine_instance(cfg_g).apply_to_config(cfg_g, live_equity_usdt)
            if gear_st_g.get("enabled"):
                active_gear_g = gear_st_g
                state["active_gear"] = gear_st_g
                if gear_st_g.get("vault_lock_fraction") is not None:
                    try:
                        _get_vault_instance().lock_fraction = float(gear_st_g["vault_lock_fraction"])
                    except Exception:
                        pass
                _notify_gear_shift(gear_st_g)
        except Exception as _gg_exc:
            logger.debug("Guard gear evaluation skipped: %s", _gg_exc)
    if bn_client and bal_fresh_ok:
        try:
            if (
                not _is_unmocked_bf_method(bn_client, "get_income_history")
                and not _is_unmocked_bf_method(bn_client, "get_user_trades")
            ):
                def _train_learners_from_binance_backfill(pos_synth: dict, close_rec: dict):
                    """Record backfilled Binance closes without poisoning PAVA Calibrator or Brain 1/2
                    with synthetic constant `p_raw=0.70` or all-zero dummy feature vectors!"""
                    p_bf = dict(pos_synth)
                    fv_bf = close_rec.get("quant_feature_vector") if isinstance(close_rec, dict) else None
                    has_real_fv = bool(isinstance(fv_bf, list) and len(fv_bf) >= 14 and any(abs(float(x)) > 1e-6 for x in fv_bf[:14]))
                    has_real_p_raw = any(p_bf.get(k) is not None for k in ("p_raw", "p_uncalibrated", "raw_confidence"))
                    skip_steps = ["risk_engine"]
                    if not has_real_p_raw:
                        skip_steps.extend(["calibrator", "conformal"])
                    if not has_real_fv:
                        skip_steps.append("meta_ensemble")
                    p_bf["_completed_learner_steps"] = skip_steps
                    if has_real_fv:
                        p_bf["quant_feature_vector"] = fv_bf
                    try:
                        la_bf = _update_closed_loop_learners(
                            p_bf,
                            float((close_rec or {}).get("net_pnl_usd", 0.0)),
                            float((close_rec or {}).get("exit_price", 0.0)),
                            str((close_rec or {}).get("exit_reason", "BINANCE_BACKFILL")),
                        )
                        if isinstance(la_bf, dict):
                            if isinstance(close_rec, dict) and close_rec.get("lessons"):
                                la_bf["lessons"] = list(close_rec["lessons"])
                            la_bf["source"] = "BINANCE_BACKFILL"
                            _get_trade_memory_instance().record_learning_audit(p_bf.get("id"), la_bf)
                    except Exception as _bf_exc:
                        logger.debug("Backfill learner training skipped for %s: %s", p_bf.get("id"), _bf_exc)

                _ingested_cnt = _get_trade_memory_instance().sync_binance_closed_history(
                    bn_client,
                    days=14,
                    min_interval_sec=1800.0,
                    on_new_close_callback=_train_learners_from_binance_backfill,
                )
                if _ingested_cnt > 0:
                    print(f"[AI MEMORY] 🧠 Backfilled & trained Brain 1/2/3 on {_ingested_cnt} closed Binance trades.", flush=True)
        except Exception as _ms_exc:
            logger.debug("Guard AI memory Binance history sync skipped: %s", _ms_exc)
    _eff_lev_g = int(
        float(
            ((active_gear_g.get("leverage") if isinstance(active_gear_g, dict) and active_gear_g.get("enabled") else None)
             or cfg_g.get("fixed_leverage", 6)
             or 6)
        )
    )
    _bal_frac_g = float(cfg_g.get("all_in_balance_fraction", 0.93) or 0.93)
    shadow_only_mode = bool(
        _auto_shadow_enabled(cfg_g)
        and len(open_pos) == 0
        and ((not bn_client) or (working_usdt_g * _bal_frac_g * _eff_lev_g < 5.0))
    )

    if not should_pause:
        try:
            today_g = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            existing_brk_disk = read_json_safe(RISK_BREAKER_FILE, default=None, strict_on_corrupt=False, expected_type=dict)
            need_daily_start_persist = (
                not isinstance(existing_brk_disk, dict)
                or existing_brk_disk.get("daily_date") != today_g
                or float(existing_brk_disk.get("daily_start_equity", 0.0) or 0.0) <= 0.0
            )
            # In Auto-Shadow mode on $0/dust wallet (< $1.00), do NOT trip a fake 100% live DD breaker when user withdrew funds!
            eq_arg = live_equity_usdt if (bal_fresh_ok and (live_equity_usdt >= 1.00 or (not shadow_only_mode and (live_equity_usdt > 0 or total_usdt > 0)))) else None
            r_eng = load_hard_risk_engine(cfg_g, current_equity=eq_arg)
            was_tripped = bool(r_eng.breaker_until_ts > 0 or r_eng.breaker_reason)
            max_dt = int(cfg_g.get("max_daily_trades", 10) or 10)

            dd_eval_g = {"tripped_now": False, "daily_dd_pct": 0.0}
            if eq_arg is not None and not getattr(r_eng, "_corrupt_state", False):
                dd_eval_g = r_eng.check_live_equity_drawdown(
                    live_equity=live_equity_usdt,
                    realized_equity=total_usdt,
                    unrealized_pnl=total_upnl_usdt,
                )

            if r_eng.is_circuit_breaker_active():
                if dd_eval_g.get("tripped_now"):
                    save_hard_risk_engine(r_eng)
                    dd_lim_disp = (
                        dd_eval_g.get("unrealized_dd_limit_pct", r_eng.breaker_daily_dd_pct)
                        if dd_eval_g.get("breaker_tripped_by_unrealized")
                        else r_eng.breaker_daily_dd_pct
                    )
                    print(
                        f"[RISK BREAKER] 🛑 Live Daily DD {dd_eval_g['daily_dd_pct']:.2f}% >= {dd_lim_disp}% "
                        f"({r_eng.breaker_reason}) — 12h cooldown tripped!",
                        flush=True,
                    )
                    send_telegram(
                        f"🛑 <b>[HARD RISK BREAKER TRIPPED — LIVE DAILY DD]</b>\n\n"
                        f"⚠️ Drawdown Hari Ini: <b>{dd_eval_g['daily_dd_pct']:.2f}%</b> "
                        f"(Batas: {float(dd_lim_disp):.1f}%)\n"
                        f"💰 Live Equity: ${live_equity_usdt:.2f} (Start Hari: ${r_eng.daily_start_equity:.2f})\n"
                        f"❄️ Entry baru dikunci selama {cfg_g.get('breaker_cooldown_hours', 12)} jam."
                    )
                should_pause = True
                _rem_sec = max(0, int(r_eng.breaker_until_ts - time.time()))
                _rem_h, _rem_m = _rem_sec // 3600, (_rem_sec % 3600) // 60
                reason = f"HARD RISK CIRCUIT BREAKER AKTIF ({r_eng.breaker_reason}) — buka lagi ~{_rem_h}j {_rem_m}m lagi."
            else:
                if was_tripped or (need_daily_start_persist and eq_arg is not None and live_equity_usdt > 0):
                    save_hard_risk_engine(r_eng)
                if was_tripped:
                    print("[RISK BREAKER] Cooldown selesai — loss counter direset 0/2. Scanner siap kembali.", flush=True)
                    send_telegram("✅ <b>[RISK BREAKER COOLDOWN SELESAI]</b>\n\nCooldown 12 jam selesai — loss counter direset <code>0/2</code>. Bot otomatis lanjut mencari setup baru.")
                _post_loss_min_g = float(cfg_g.get("global_post_loss_cooldown_min", 20.0) if cfg_g.get("global_post_loss_cooldown_min") is not None else 20.0)
                _last_loss_ts_g = float(getattr(r_eng, "_last_loss_ts", 0.0) or 0.0)
                if _post_loss_min_g > 0 and _last_loss_ts_g > 0:
                    _rem_pl_g = (_last_loss_ts_g + _post_loss_min_g * 60.0) - time.time()
                    if _rem_pl_g > 0:
                        should_pause = True
                        reason = (
                            f"GLOBAL POST-LOSS COOLDOWN AKTIF ({int((_rem_pl_g + 59) // 60)}m tersisa) — "
                            f"jeda anti-revenge setelah trade rugi agar tidak mengejar ombak lawan arah."
                        )
                if not should_pause and getattr(r_eng, "_daily_trades_count", 0) >= max_dt:
                    should_pause = True
                    reason = f"BATAS TRADE HARIAN TERCAPAI ({r_eng._daily_trades_count}/{max_dt}) — berhenti sampai 00:00 UTC."
        except Exception as exc:
            logger.warning("HardRiskEngine guard check error: %s", exc)

    # Pyrofuel v7.1: Real-Time BTC Black-Swan Shock Shield (freezes new live entries for 4h on violent BTC flash shock)
    if not should_pause:
        _shock_g = _check_black_swan_shield_safe(cfg_g, bn_client=bn_client, allow_network=True, notify=True)
        if _shock_g.get("active"):
            should_pause = True
            reason = (
                f"BLACK-SWAN SHOCK SHIELD AKTIF ({_shock_g.get('reason')}) — "
                f"entry baru dibekukan {_shock_g.get('remaining_min', 0.0):.0f}m lagi."
            )

    # MANDAT USER: JIKA POSISI AKTIF >= max_concurrent -> STOP SCAN TOTAL! 100% FOKUS KAWAL POSISI!
    max_conc_g = int(cfg_g.get("max_concurrent_positions", 1) or 1)
    if not should_pause and len(open_pos) >= max_conc_g:
        should_pause = True
        sym_list = ", ".join([p.get("symbol", "") for p in open_pos])
        reason = (
            f"FOKUS PENUH (100%): Terdapat {len(open_pos)} posisi aktif ({sym_list}). "
            f"Sisa saldo: ${avail_usdt:.2f} USDT (Total: ${total_usdt:.2f} USDT). "
            f"Scanner koin baru DIHENTIKAN TOTAL agar AI 100% fokus mengawal posisi terbuka hingga TP/SL!"
        )
    elif not should_pause and shadow_only_mode:
        try:
            import journal as _j_sh_g
            with _j_sh_g.get_db() as _c_sh_g:
                _sh_open_rows = _c_sh_g.execute(
                    "SELECT symbol, direction FROM shadow_trades WHERE status = 'OPEN' AND ai_decision = 'SHADOW_AUTO'"
                ).fetchall()
            if len(_sh_open_rows) >= max_conc_g:
                should_pause = True
                _sh_syms = ", ".join(f"{r['symbol']}({r['direction']})" for r in _sh_open_rows)
                reason = (
                    f"SHADOW MODE FOKUS: {len(_sh_open_rows)}/{max_conc_g} posisi shadow aktif ({_sh_syms}). "
                    f"Menunggu salah satu shadow trade close di TP/SL sebelum membuka slot baru."
                )
        except Exception:
            pass

    return {
        "pause_scanning": should_pause,
        "mode": "ALL_IN_MONITOR" if should_pause else ("SHADOW_PAPER_SCANNER" if shadow_only_mode else "UNIVERSE_SCANNER"),
        "reason": reason,
        "open_positions": open_pos,
        "available_usdt": avail_usdt,
        "working_usdt": round(working_usdt_g, 4),
        "total_usdt": total_usdt,
        "live_equity": round(live_equity_usdt, 4),
        "active_gear": active_gear_g,
        "shadow_only_mode": shadow_only_mode,
    }


# ===================================================================
# QUICK SCREEN: Technical-only fast scan for alerts
# ===================================================================
def run_quick_screen():
    """
    Fast technical screen of ALL coins — NO AI call.
    Detects: extreme RSI, Bollinger squeeze, huge volume spike.
    Runs every 60 seconds. (Skipped if active position exists)
    """
    load_state()
    guard = check_wallet_and_position_guard()
    if guard.get("pause_scanning"):
        print(f"[QUICK SCREEN] 🛡️ Dihentikan sementara: {guard['reason']}", flush=True)
        return []

    print(f"\n{'='*60}", flush=True)
    print(f"[QUICK SCREEN] {datetime.now(timezone.utc).strftime('%H:%M:%S UTC')} - Screening full universe...", flush=True)
    
    ranked = rank_universe_by_opportunity()
    state["universe_size"] = len(ranked)
    
    alerts = []
    
    # Quick screen top movers using pre-fetched data from rank function
    for coin in ranked[:80]:  # Screen top 80 by opportunity
        try:
            bp = coin["pair"]
            price = coin.get("last_price", 0)
            change = coin.get("price_change_24h_pct", 0)
            vol = coin.get("volume_24h_usd", 0)
            
            alert = None
            
            # Detect extreme 24h moves (>8% either direction)
            if abs(change) > 8:
                direction = "PUMP" if change > 0 else "DUMP"
                alert = {
                    "pair": bp,
                    "type": f"EXTREME_{direction}",
                    "detail": f"{change:+.2f}% in 24h",
                    "price": price,
                    "volume_usd": vol,
                    "time": datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
                }
            
            # Detect very high volume (>$500M daily for non-BTC)
            elif vol > 500_000_000 and bp not in ["BTCUSDT", "ETHUSDT"]:
                alert = {
                    "pair": bp,
                    "type": "VOLUME_SPIKE",
                    "detail": f"Vol ${vol/1e6:,.0f}M (unusual)",
                    "price": price,
                    "change": f"{change:+.2f}%",
                    "time": datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
                }
            
            if alert:
                alerts.append(alert)
                
        except Exception as qs_item_exc:
            logger.debug("Quick screen item skip: %s", qs_item_exc)
            continue
    
    state["quick_alerts"] = alerts[:20]
    state["last_quick_screen_time"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    state["total_quick_screens"] = state.get("total_quick_screens", 0) + 1
    save_state()
    
    # Save quick screen results
    try:
        screen_data = {
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "universe_size": len(ranked),
            "screened": min(len(ranked), 80),
            "alerts_count": len(alerts),
            "alerts": alerts,
            "top_20_movers": [{
                "pair": c["pair"],
                "score": c.get("opportunity_score", 0),
                "change_24h": c.get("price_change_24h_pct", 0),
                "volume_usd": c.get("volume_24h_usd", 0),
                "price": c.get("last_price", 0)
            } for c in ranked[:20]],
            "fx_rate": get_fx_info()
        }
        atomic_write_json(QUICK_SCREEN_FILE, screen_data)
    except Exception as qs_save_exc:
        logger.warning("Failed to save QUICK_SCREEN_FILE: %s", qs_save_exc)
    
    # Quick screen alerts saved to file only — NOT sent to Telegram (too noisy)
    # Data is still available in quick_screen.json for the Bloomberg dashboard
    
    print(f"[QUICK SCREEN] Done: {len(ranked)} pairs, {len(alerts)} alerts", flush=True)
    return alerts


# ===================================================================
# DETEKSI MARKET REGIME (Trending vs Sideways vs Volatile)
# Digunakan untuk memilih strategi yang tepat secara otomatis
# ===================================================================
def detect_market_regime(ranked_coins: list) -> dict:
    """
    Deteksi kondisi pasar saat ini dari data universe:
      TRENDING : BTC/ETH >3% change & volume spike → pakai momentum setup
      SIDEWAYS : >60% koin change <1.5% 24h → pakai range/funding strategies
      VOLATILE : ATR besar tapi arah campur → pakai mean-reversion cautious
    """
    if not ranked_coins:
        return {"regime": "UNKNOWN", "trending_pct": 0, "sideways_pct": 0}

    n = min(len(ranked_coins), 50)
    sample = ranked_coins[:n]
    changes = [abs(c.get("price_change_24h_pct", 0)) for c in sample]

    trending_count = sum(1 for ch in changes if ch > 3.0)
    sideways_count = sum(1 for ch in changes if ch < 1.5)
    volatile_count = sum(1 for ch in changes if ch > 7.0)

    trending_pct = trending_count / n * 100
    sideways_pct = sideways_count / n * 100
    volatile_pct = volatile_count / n * 100

    if volatile_pct > 20:
        regime = "VOLATILE"
    elif trending_pct > 40:
        regime = "TRENDING"
    elif sideways_pct > 55:
        regime = "SIDEWAYS"
    else:
        regime = "MIXED"

    avg_change = sum(changes) / n if n > 0 else 0
    return {
        "regime": regime,
        "trending_pct": round(trending_pct, 1),
        "sideways_pct": round(sideways_pct, 1),
        "volatile_pct": round(volatile_pct, 1),
        "avg_abs_change_24h": round(avg_change, 2),
        "n_sample": n
    }


_TOP_LIQUID_MAJORS = frozenset({
    "BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT",
    "ADAUSDT", "AVAXUSDT", "LINKUSDT", "SUIUSDT", "LTCUSDT",
})
_HIGH_BETA_MEME_BLACKLIST = frozenset({
    "PUMPUSDT", "FARTCOINUSDT", "MOODENGUSDT", "TRUMPUSDT", "MELANIAUSDT",
    "WIFUSDT", "PENGUUSDT", "MEMEUSDT", "BOMEUSDT", "NEIROUSDT", "TURBOUSDT",
    "DOGSUSDT", "HMSTRUSDT", "CATIUSDT", "PNUTUSDT", "ACTUSDT", "GOATUSDT",
    "POPCATUSDT", "BRETTUSDT", "BANUSDT", "HIPPOUSDT", "SPXUSDT", "VINEUSDT",
    "PIPPINUSDT", "BULLAUSDT", "PEPEUSDT", "BONKUSDT", "FLOKIUSDT", "SHIBUSDT",
    "NOTUSDT", "MYROUSDT", "MEWUSDT", "SLERFUSDT", "DEGENUSDT", "CHILLGUYUSDT",
    "AI16ZUSDT", "TRBUSDT", "OMUSDT", "VOXELUSDT", "ALPACAUSDT",
})


def _is_blocked_high_beta_pair(pair_u: str, last_price: float, is_major_liq: bool, eff_lev: float = 20.0) -> bool:
    """Shared high-leverage meme/hype/sub-cent contract shield used by BOTH pre-filter AND sideways scanner."""
    if not pair_u:
        return True
    if pair_u.startswith("1000") or pair_u.startswith("1000000"):
        return True
    if float(eff_lev or 12.0) >= 8.0:
        if pair_u in _HIGH_BETA_MEME_BLACKLIST:
            return True
        if (not is_major_liq) and 0.0 < float(last_price or 0.0) < 0.01:
            return True
    return False


def run_sideways_market_scanner(ranked_coins: list) -> list:
    """
    STRATEGI KHUSUS PASAR SIDEWAYS:
    Dijalankan otomatis ketika regime = SIDEWAYS (>55% koin flat <1.5%).

    Mencari dua setup terbaik di pasar flat:
    1. FUNDING RATE ARBITRAGE: funding rate ekstrem (>0.03%) → SHORT bias
       (orang bayar funding untuk hold LONG → smart money short squeeze)
    2. BOLLINGER SQUEEZE: BB width sempit + akan breakout → entry awal

    Max 5 koin dikembalikan untuk AI pipeline tambahan.
    Enforces identical meme/hype/sub-cent, Gear 3 majors-only, and liquidity floors as `_technical_pre_filter`.
    """
    cfg_sw = _get_config()
    ag_sw = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
    eff_lev_sw = float((ag_sw.get("leverage") if ag_sw.get("enabled") else None) or cfg_sw.get("fixed_leverage", 20) or 20)
    gear_majors_sw = bool(cfg_sw.get("gear_majors_only") or (ag_sw.get("enabled") and ag_sw.get("majors_only")))
    min_vol_sw = max(
        float(cfg_sw.get("min_prefilter_volume_usd", 70_000_000) or 70_000_000),
        float(ag_sw.get("min_prefilter_volume_usd") or 0.0) if ag_sw.get("enabled") else 0.0,
    )
    sideways_opps = []

    for coin in ranked_coins[:100]:
        pair = coin.get("pair", "")
        pair_u = str(pair or "").upper()
        change = abs(float(coin.get("price_change_24h_pct", 0) or 0))
        vol    = float(coin.get("volume_24h_usd", 0) or 0)
        last_px_sw = float(coin.get("last_price", 0) or 0)
        is_major_sw = pair_u in _TOP_LIQUID_MAJORS

        if gear_majors_sw and not is_major_sw:
            continue
        if _is_blocked_high_beta_pair(pair_u, last_px_sw, is_major_sw, eff_lev=eff_lev_sw):
            continue

        # Fokus pada koin yang benar-benar sideways & liquid
        if change > 3.0:
            continue
        if (not is_major_sw) and vol < min_vol_sw:
            continue

        score = 0
        setup_type = []

        # Cek funding rate (normalisasi desimal vs persen ke persen, mis. 0.0003 -> 0.03%)
        raw_fr = coin.get("funding_rate_raw", coin.get("lastFundingRate"))
        if raw_fr is not None and raw_fr != "":
            funding = float(raw_fr or 0.0) * 100.0
        else:
            fr_val = float(coin.get("funding_rate_pct", coin.get("funding_rate", 0)) or 0.0)
            funding = (fr_val * 100.0) if (0.0 < abs(fr_val) < 0.005) else fr_val
        if abs(funding) > 0.025:
            score += 3
            direction = "SHORT" if funding > 0 else "LONG"
            setup_type.append(f"FUNDING_ARB({direction}:{funding:+.3f}%)")

        # Bollinger squeeze proxy: koin yg volume biasa tapi gerakan < 0.5% → squeeze
        if change < 0.8 and vol > 50_000_000:
            score += 2
            setup_type.append("BB_SQUEEZE_CANDIDATE")

        # High volume tapi flat = akumulasi diam-diam
        if change < 1.5 and vol > 100_000_000:
            score += 2
            setup_type.append("ACCUMULATION_ZONE")

        if score >= 3:
            sideways_opps.append({
                **coin,
                "sideways_score": score,
                "sideways_setups": setup_type,
                "scan_mode": "SIDEWAYS_HUNTER"
            })

    sideways_opps.sort(key=lambda x: x["sideways_score"], reverse=True)
    top = sideways_opps[:5]

    if top:
        print(f"[SIDEWAYS HUNTER] 📊 Regime SIDEWAYS — ditemukan {len(top)} setup:", flush=True)
        for c in top:
            print(f"  → {c['pair']}: {c['sideways_setups']} score={c['sideways_score']}", flush=True)
    else:
        print(f"[SIDEWAYS HUNTER] Tidak ada setup sideways yang memenuhi syarat.", flush=True)

    return top



# ===================================================================
# TOKEN BUDGET TRACKER
# ===================================================================
# Groq free tier: ~6000 TPM, ~500K TPD
# Gemini free: 15 RPM, 1500 RPD, ~1M TPM
# OpenRouter free: varies per model
#
# Per coin AI pipeline token cost (SETELAH OPTIMASI):
#   Layer 2 Setup Hunter :  input ~800  + output ~300  =  1100 tok
#   Layer 3 Plan Architect:  input ~400  + output ~250  =   650 tok
#   Layer 4 Risk Officer :   input ~300  + output ~200  =   500 tok
#   Layer 5 Final Judge  :   input ~350  + output ~200  =   550 tok
#   TOTAL per koin       :                             = ~2800 tok
#
# PRE-FILTER GATE (tanpa AI): hanya 5-8 koin lolos dari 60
# 8 koin × 2800 = ~22,400 token per siklus 5 menit = AMAN
# (dahulu: 60 koin × 7060 = 423,600 token — jauh melebihi limit)
# ===================================================================

_TOKEN_TRACKER = {
    "session_tokens_used": 0,
    "cycles_done": 0,
    "last_reset": time.time(),
}
_RECENT_REJECT_TS = {}
_RECENT_REJECT_STREAK = {}
_RECENT_REJECT_COOLDOWN_SEC = 1500.0  # 25-min base cooldown; escalates to 45-min hard rotate after 3 consecutive rejects
_STRICT_NO_TRIGGER_HOUR = {}          # In-memory UTC hour bucket (int(ts // 3600)) per pair for 1H closed-bar strict quant dedup


_MONITOR_SYNC_STATE = {"err_streak": 0}


def _mark_symbol_strict_hour_checked(pair: str, now_ts: float = None) -> None:
    """Mark a pair as already evaluated with NO S4/Wyckoff/S3 trigger on the current closed 1H candle.

    Avoids spamming 12x identical scans on the same closed 1H bar within the same hour AND avoids
    accumulating cross-hour 45-min reject bans that would blind the scanner at the next :00 candle close.
    Skips locking during the first 20 seconds of a new UTC hour so exchange bar finalization never races.
    """
    pair_u = str(pair or "").upper().strip()
    if not pair_u:
        return
    ts = float(time.time() if now_ts is None else now_ts)
    if (ts % 3600.0) < 20.0:
        return
    cur_hr = int(ts // 3600.0)
    # Prune stale previous-hour keys so dict stays bounded and resets immediately at :00
    for k in [p for p, h in list(_STRICT_NO_TRIGGER_HOUR.items()) if h < cur_hr]:
        _STRICT_NO_TRIGGER_HOUR.pop(k, None)
    _STRICT_NO_TRIGGER_HOUR[pair_u] = cur_hr


def _mark_symbol_recent_reject(pair: str) -> None:
    """Persist reject timestamp & streak so rejected/errored/unfilled coins always rotate cleanly."""
    pair_u = str(pair or "").upper().strip()
    if not pair_u:
        return
    now_rj = time.time()
    _RECENT_REJECT_TS[pair_u] = now_rj
    _RECENT_REJECT_STREAK[pair_u] = int(_RECENT_REJECT_STREAK.get(pair_u, 0) or 0) + 1
    if not isinstance(state.get("recent_reject_ts"), dict):
        state["recent_reject_ts"] = {}
    if not isinstance(state.get("recent_reject_streak"), dict):
        state["recent_reject_streak"] = {}
    state["recent_reject_ts"][pair_u] = now_rj
    state["recent_reject_streak"][pair_u] = _RECENT_REJECT_STREAK[pair_u]


def _estimate_tokens_this_cycle(n_coins_ai):
    """Estimasi token yang akan dipakai siklus ini."""
    tokens_per_coin = 2800  # optimized (bukan 7060 lama)
    return n_coins_ai * tokens_per_coin

def _technical_pre_filter(ranked_coins, max_ai_coins=8, available_balance_usdt=None):
    """
    GATE NOL: Filter ketat murni teknikal (TANPA AI) + T0.7 Dynamic MinNotional Filter
    untuk memilih hanya koin yang benar-benar punya edge setup DAN cukup saldo margin
    sebelum memanggil AI.

    Anti-Stuck Guarantee:
    - Screens the ENTIRE ranked universe (never truncates to [:80] before eligibility/volume filtering).
    - Uses active Gear leverage + live cached Binance exchangeInfo filters in filter_eligible_symbols().
    - Separates base quality score from reject-rotation penalty so fresh coins always rotate first
      AND the filter can NEVER stall at 0 coins when all majors are in reject cooldown!
    """
    from market_data import get_market_indicators_fast, CRYPTO_FUTURES_WATCHLIST, filter_eligible_symbols, KNOWN_MIN_NOTIONAL

    cfg = _get_config()
    active_gear_pf = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
    eff_lev = float(
        (active_gear_pf.get("leverage") if active_gear_pf.get("enabled") else None)
        or cfg.get("fixed_leverage", 20)
        or 20
    )
    raw_bal_frac = float(
        (active_gear_pf.get("all_in_balance_fraction") if active_gear_pf.get("enabled") else None)
        or cfg.get("all_in_balance_fraction", 0.93)
        or 0.93
    )
    bal_frac = min(0.93, raw_bal_frac) if str(cfg.get("sizing_mode", "ALL_IN")).upper() == "ALL_IN" else raw_bal_frac

    # Pull live cached exchangeInfo filter map — eagerly populate on cold start so real minNotional works from Scan #1!
    ex_info_map = None
    try:
        bn_pf = get_binance_client()
        if bn_pf is not None:
            sc_map = getattr(bn_pf, "_symbol_cache", None)
            if not (isinstance(sc_map, dict) and len(sc_map) > 0):
                if (
                    hasattr(bn_pf, "get_symbol_filters")
                    and not _is_unmocked_bf_method(bn_pf, "get_symbol_filters")
                    and getattr(bn_pf, "api_key", None)
                ):
                    try:
                        bn_pf.get_symbol_filters("BTCUSDT")
                        sc_map = getattr(bn_pf, "_symbol_cache", None)
                    except Exception:
                        pass
            if isinstance(sc_map, dict) and len(sc_map) > 0:
                ex_info_map = sc_map
    except Exception:
        ex_info_map = None

    # T0.7: Screen FULL ranked universe so liquid majors/mid-caps ranked #81+ are NEVER dropped by meme pumpers
    screen_pool = list(ranked_coins or [])
    if available_balance_usdt is not None and available_balance_usdt > 0:
        eligible_pool, skipped_records = filter_eligible_symbols(
            screen_pool,
            available_balance_usdt=available_balance_usdt,
            leverage=int(eff_lev),
            all_in_fraction=bal_frac,
            exchange_info_map=ex_info_map,
        )
        if eligible_pool or skipped_records:
            if skipped_records:
                print(
                    f"[T0.7 MIN-NOTIONAL FILTER] Saldo ${available_balance_usdt:.2f} USDT "
                    f"(daya beli {int(eff_lev)}x: ${available_balance_usdt * bal_frac * eff_lev:.2f}) → "
                    f"{len(skipped_records)} koin minNotional/status tak layak dilewati otomatis.",
                    flush=True,
                )
            screen_pool = eligible_pool

    # Core 10 liquid majors — restored strong priority (Nov 10-16 80% WR universe: BTC/ETH/BNB/SOL/XRP...)
    core_symbols = {c["symbol"].upper() for c in CRYPTO_FUTURES_WATCHLIST
                    if c.get("tier") in ("CORE", "MAJOR") or
                    c["symbol"].upper() in {"BTC-USD","ETH-USD","BNB-USD","SOL-USD",
                                             "XRP-USD","ADA-USD","AVAX-USD",
                                             "LINK-USD","DOT-USD","UNI-USD","SUI-USD","LTC-USD"}}
    top_liquid_majors = _TOP_LIQUID_MAJORS
    gear_majors_only = bool(cfg.get("gear_majors_only") or (active_gear_pf.get("enabled") and active_gear_pf.get("majors_only")))
    min_vol_floor = max(
        float(cfg.get("min_prefilter_volume_usd", 70_000_000) or 70_000_000),
        float(active_gear_pf.get("min_prefilter_volume_usd") or 0.0) if active_gear_pf.get("enabled") else 0.0,
    )

    # Micro-account hygiene settings (automatically reversible once equity >= micro_account_equity_threshold_usdt)
    micro_eq_thresh = float(cfg.get("micro_account_equity_threshold_usdt", 15.0) or 15.0)
    req_tp1_feasible_micro = bool(cfg.get("require_tp1_notional_feasible_on_micro", True))
    micro_blacklist = {str(s).upper().strip() for s in (cfg.get("micro_symbol_blacklist") or []) if s}
    is_micro_acct = (available_balance_usdt is not None and 0.0 < float(available_balance_usdt) < micro_eq_thresh)
    tp1_frac_pf = _get_tp1_partial_frac(cfg, default=0.0)
    est_notional_micro = (float(available_balance_usdt) * bal_frac * eff_lev) if is_micro_acct else 0.0

    candidates = []
    cooldown_fallback = []
    now_pf = time.time()
    cur_utc_hour = int(now_pf // 3600.0)
    strict_qp_mode = bool(cfg.get("strict_quant_primary_only", False))
    skipped_same_hour_strict = 0
    if strict_qp_mode and _STRICT_NO_TRIGGER_HOUR:
        for _p_old in [p for p, h in list(_STRICT_NO_TRIGGER_HOUR.items()) if h < cur_utc_hour]:
            _STRICT_NO_TRIGGER_HOUR.pop(_p_old, None)
    sl_cooldowns = state.get("symbol_sl_cooldowns") if isinstance(state.get("symbol_sl_cooldowns"), dict) else {}

    for coin in screen_pool:
        pair = coin.get("pair", "")
        pair_u = str(pair or "").upper()
        sym = coin.get("symbol", pair.replace("USDT", "-USD"))

        # Strict Quant 1H Closed-Bar Dedup: skip re-scanning a coin already proven NO_PRIMARY_TRIGGER
        # on THIS exact closed 1H candle (auto-unlocks the instant the next :00 UTC candle closes!)
        if strict_qp_mode and pair_u and _STRICT_NO_TRIGGER_HOUR.get(pair_u) == cur_utc_hour:
            skipped_same_hour_strict += 1
            continue

        # Micro-account blacklist & TP1 partial-close notional feasibility guard
        if is_micro_acct:
            if pair_u in micro_blacklist:
                _record_rejection_telemetry(
                    pair_u or sym,
                    "MICRO_SYMBOL_BLACKLISTED",
                    f"{pair_u} skipped on micro equity ${float(available_balance_usdt):.2f} < ${micro_eq_thresh:.0f}",
                    gate="EXEC_RISK_GUARD",
                )
                continue
            if req_tp1_feasible_micro and est_notional_micro > 0 and 0.0 < tp1_frac_pf < 1.0 and (est_notional_micro * tp1_frac_pf >= 5.0):
                sym_min_n = float(
                    ((ex_info_map or {}).get(pair_u) or {}).get("minNotional")
                    or KNOWN_MIN_NOTIONAL.get(pair_u, 5.0)
                )
                tp1_notional_est = est_notional_micro * tp1_frac_pf
                rem_notional_est = est_notional_micro * (1.0 - tp1_frac_pf)
                if tp1_notional_est < sym_min_n or rem_notional_est < sym_min_n:
                    _record_rejection_telemetry(
                        pair_u or sym,
                        "MICRO_TP1_NOTIONAL_INFEASIBLE",
                        f"{pair_u} TP1 slice ${tp1_notional_est:.2f} / rem ${rem_notional_est:.2f} < minNotional ${sym_min_n:.2f}",
                        gate="EXEC_RISK_GUARD",
                    )
                    continue

        # Feature #3: Persistent Post-SL & Post-TP Symbol Cooldown (prevent revenge-entry & immediate bottom/top re-entry)
        cd_exp = float(sl_cooldowns.get(pair_u) or 0.0)
        if cd_exp > now_pf:
            rem_min = max(1.0, (cd_exp - now_pf) / 60.0)
            _record_rejection_telemetry(
                pair_u or sym,
                "POST_SL_COOLDOWN",
                f"Symbol cooldown active ({rem_min:.0f}m remaining)",
                gate="POST_SL_COOLDOWN",
            )
            continue

        change_24h = abs(float(coin.get("price_change_24h_pct", 0) or 0))
        vol_usd = float(coin.get("volume_24h_usd", 0) or 0)
        opp_score = float(coin.get("opportunity_score", 0) or 0)
        last_px_pf = float(coin.get("last_price", 0) or 0)
        is_major_liq = (pair_u in top_liquid_majors) or (sym.upper() in core_symbols)

        # Block ultra-volatile 1000x/meme/hype/sub-cent contracts on high-leverage (20x ALL-IN)
        if _is_blocked_high_beta_pair(pair_u, last_px_pf, is_major_liq, eff_lev=eff_lev):
            _record_rejection_telemetry(
                pair_u or sym,
                "MEME_HIGH_BETA_BLOCKED",
                f"{pair_u} blocked on {int(eff_lev)}x ALL-IN (meme/hype/sub-cent wick volatility)",
                gate="LIQUIDITY_GUARD",
            )
            continue

        # Gear 3 FORTRESS (>= $6,000): restrict strictly to Top-10 institutional liquid majors
        if gear_majors_only and pair_u not in top_liquid_majors:
            _record_rejection_telemetry(
                pair_u or sym,
                "GEAR_3_MAJORS_ONLY",
                f"Gear 3 Fortress restricts universe to Top-10 liquid majors (skipped {pair_u})",
                gate="GEAR_LIQUIDITY_GUARD",
            )
            continue

        # Hard liquidity floor for non-major alts: blocks thin micro-cap stop-hunt traps (BREV, KAVA, INIT, ORCA, AIGENSYN)
        if not is_major_liq and vol_usd < min_vol_floor:
            _record_rejection_telemetry(
                pair_u or sym,
                "LOW_LIQUIDITY_MICROCAP",
                f"24h vol ${vol_usd/1e6:.1f}M < ${min_vol_floor/1e6:.0f}M floor for 20x",
                gate="LIQUIDITY_GUARD",
            )
            continue

        raw_fr_pf = coin.get("funding_rate_raw", coin.get("lastFundingRate"))
        if raw_fr_pf is not None and raw_fr_pf != "":
            funding_abs = abs(float(raw_fr_pf or 0.0))
        else:
            fr_pf_val = abs(float(coin.get("funding_rate", coin.get("funding_rate_pct", 0)) or 0.0))
            funding_abs = (fr_pf_val / 100.0) if fr_pf_val >= 0.005 else fr_pf_val

        # Quantitative Opportunity Scoring (Major Liquidity + Clean Range + Constructive Momentum)
        base_score = 0.0

        # 1. Liquidity & Depth Proxy (institutional futures volume)
        if vol_usd >= 250_000_000:
            base_score += 2.5
        elif vol_usd >= 100_000_000:
            base_score += 1.8
        elif vol_usd >= 65_000_000:
            base_score += 1.2
        elif vol_usd >= 20_000_000:
            base_score += 0.8

        # 2. Constructive volatility / pullback vs overextended FOMO chase
        # In strict_quant_primary_only mode, quant_primary_engine already enforces Anti-Chase, ATR% <= 3.2%,
        # and |chg24| <= 25%; do NOT starve liquid S4 mean-reversion extremes (8.5%-22% 24h) before evaluation!
        if 1.0 <= change_24h <= 6.0:
            base_score += 2.0
        elif 0.4 <= change_24h < 1.0:
            base_score += 1.2  # Squeeze coiling candidate
        elif change_24h > 8.5:
            if strict_qp_mode and change_24h <= 22.0:
                base_score += 0.0  # Keep clean majors ranked ahead while allowing S4 extreme fades through
            else:
                base_score -= 2.0  # Penalize late vertical exhaustion chase

        # 3. Pre-ranker opportunity composite (supports 0..10 market_data scale or normalized 0..100)
        opp_norm = (opp_score / 10.0) if opp_score > 12.0 else opp_score
        if opp_norm >= 5.8:
            base_score += 2.0
        elif opp_norm >= 4.5:
            base_score += 1.0

        # 3b. Intraday high-low range: reward clean 20x-tradable expansion, penalize extreme wick-trap whipsaw
        hl_range = float(coin.get("high_low_range_pct", 0) or 0)
        if 2.0 <= hl_range <= 11.5:
            base_score += 1.5
        elif 11.5 < hl_range <= 16.0:
            base_score += 0.5
        elif strict_qp_mode and 16.0 < hl_range <= 24.0:
            base_score -= 0.5  # Mild discount for wide-range liquid S4 fades; >24% whipsaws stay hard-penalized
        elif hl_range > 16.0:
            base_score -= 2.5  # Extreme >16% intraday whipsaw blows through 20x 2.25% SL

        # 4. Crowded funding squeeze potential (>= 0.03% per 8h in decimal = 0.0003)
        if funding_abs >= 0.0003:
            base_score += 1.2

        # 5. Strong priority for Top-10 liquid majors (restores Nov 10-16 high-WR institutional universe)
        if pair_u in top_liquid_majors:
            base_score += 2.5
        elif sym.upper() in core_symbols:
            base_score += 1.5

        # 6. Anti-Multiple-Testing Reject Rotation (bounded tie-break penalty so Top-10 liquid majors
        # are NEVER inverted below noisy $70M alts; hard cooldown on 3x consecutive rejects).
        # In strict_quant_primary_only mode, ANY reject from a PREVIOUS UTC hour expires immediately
        # when the new 1H candle closes so fresh :00 triggers on SOL/BNB/ZEC/SUI are NEVER blinded!
        _st_rej_ts = state.get("recent_reject_ts") if isinstance(state.get("recent_reject_ts"), dict) else {}
        _st_rej_sk = state.get("recent_reject_streak") if isinstance(state.get("recent_reject_streak"), dict) else {}
        rej_ts = max(float(_RECENT_REJECT_TS.get(pair_u, 0.0) or 0.0), float(_st_rej_ts.get(pair_u, 0.0) or 0.0))
        rej_streak = max(int(_RECENT_REJECT_STREAK.get(pair_u, 0) or 0), int(_st_rej_sk.get(pair_u, 0) or 0))
        rot_penalty = 0.0
        in_hard_reject_cd = False
        if rej_ts > 0:
            if strict_qp_mode and int(rej_ts // 3600.0) < cur_utc_hour:
                _RECENT_REJECT_TS.pop(pair_u, None)
                _RECENT_REJECT_STREAK.pop(pair_u, None)
                if isinstance(_st_rej_ts, dict):
                    _st_rej_ts.pop(pair_u, None)
                if isinstance(_st_rej_sk, dict):
                    _st_rej_sk.pop(pair_u, None)
                rej_ts = 0.0
                rej_streak = 0
        if rej_ts > 0:
            age_rej = now_pf - rej_ts
            if rej_streak >= 3 and age_rej < 2700.0:
                in_hard_reject_cd = True
                rot_penalty = 12.0
            elif rej_streak == 2 and age_rej < 2100.0:
                # Majors keep structural priority over noisy $70M alts (bounded penalty <= 2.0)
                rot_penalty = 2.0 if pair_u in top_liquid_majors else 3.0
            elif age_rej < _RECENT_REJECT_COOLDOWN_SEC:
                rot_penalty = 1.5
            else:
                _RECENT_REJECT_STREAK.pop(pair_u, None)
                if isinstance(_st_rej_sk, dict):
                    _st_rej_sk.pop(pair_u, None)

        score = base_score - rot_penalty
        min_pf_score = 1.0 if strict_qp_mode else 2.0
        if (not in_hard_reject_cd) and base_score >= min_pf_score and score >= min_pf_score:
            coin["_prefilter_score"] = round(score, 3)
            candidates.append((score, opp_norm, coin))
        elif base_score >= 1.5:
            coin["_prefilter_score"] = round(score, 3)
            cooldown_fallback.append((rej_ts, -base_score, -opp_norm, coin))

    candidates.sort(key=lambda x: (x[0], x[1]), reverse=True)
    final = [c for _, _, c in candidates[:max_ai_coins]]

    # Eliminate multiple-testing (72 forced LLM rolls/hr): disabled by default (`cooldown_fallback_enabled: false`).
    # NO TRADE beats weak setups on 20x ALL_IN!
    cooldown_fallback_enabled = bool(cfg.get("cooldown_fallback_enabled", False))
    if cooldown_fallback_enabled and len(final) < max_ai_coins and cooldown_fallback:
        cooldown_fallback.sort(key=lambda x: (x[0], x[1], x[2]))
        seen_fin = {str(c.get("pair") or "").upper() for c in final}
        needed = max_ai_coins - len(final)
        backfilled = 0
        for _, _, _, fb_coin in cooldown_fallback:
            p_fb = str(fb_coin.get("pair") or "").upper()
            if p_fb and p_fb not in seen_fin:
                final.append(fb_coin)
                seen_fin.add(p_fb)
                backfilled += 1
                if backfilled >= needed:
                    break
        if backfilled > 0:
            print(
                f"[PRE-FILTER FALLBACK] +{backfilled} koin eligible (least-recently-rejected) dirotasi kembali.",
                flush=True,
            )

    if strict_qp_mode and skipped_same_hour_strict > 0 and len(final) == 0:
        _next_hr_wib = (datetime.fromtimestamp((cur_utc_hour + 1) * 3600.0, tz=timezone.utc) + timedelta(hours=7)).strftime("%H:00")
        print(
            f"[STRICT QUANT 1H] Semua {skipped_same_hour_strict} koin likuid sudah dicek pada candle 1H jam ini "
            f"(0 trigger S4/Wyckoff/S3) — menunggu candle 1H baru pukul {_next_hr_wib} WIB (0 token AI terpakai).",
            flush=True,
        )
    print(
        f"[PRE-FILTER] {len(screen_pool)} koin eligible di-screen -> {len(final)} setup berkualitas lolos "
        f"(cooldown_fallback={'ON' if cooldown_fallback_enabled else 'OFF'}"
        f"{f', strict_1h_done={skipped_same_hour_strict}' if skipped_same_hour_strict > 0 else ''}) -> AI pipeline",
        flush=True,
    )
    return final


def _fast_screen_strict_quant_1h(scan_list, cfg, universe_rs_ranks=None):
    """
    Hedge-Fund Ultra-Fast Parallel 1H Closed-Bar Pre-Screen (Breadth x Speed = IR = IC * sqrt(BR)).
    Scans up to 60 clean liquid Binance Futures coins in ~2-4 seconds (1 lightweight closed-1H kline
    fetch per coin, 0 AI tokens, <5% Binance weight), eliminates mathematically non-triggered coins
    via `_mark_symbol_strict_hour_checked()`, and ranks simultaneous real triggers DESCENDING by
    statistical signal strength + liquidity (eliminating alphabetical/arbitrary ordering!).

    Fail-Open Safety: if a coin's fast kline fetch fails or returns <25 bars, it passes through into
    the full 5-Layer Pipeline untouched so transient network glitches never hide a live signal.
    """
    if not scan_list or not bool((cfg or {}).get("strict_quant_primary_only", False)):
        return scan_list

    from concurrent.futures import ThreadPoolExecutor as _TPE_SQ
    from market_data import get_binance_klines
    from strategies.quant_primary_engine import evaluate_quant_primary_signals

    sn_cfg = (cfg or {}).get("sniper_75_mode") or {}
    min_sl = float((cfg or {}).get("min_sl_pct", 1.50) or 1.50)
    max_sl = float((cfg or {}).get("max_sl_pct", 6.00) or 6.00)
    tp1_r = float(sn_cfg.get("tp1_lock_trigger_r", 1.50) or 1.50)
    tp2_r = float(sn_cfg.get("tp2_runner_target_r", 4.00) or 4.00)
    s5_tp2_r = float(sn_cfg.get("s5_tp2_runner_target_r", 4.00) or 4.00)
    h4_hold_h = float(sn_cfg.get("stagnant_cut_hours", 240.0) or 240.0)
    allow_s4 = bool((cfg or {}).get("enable_s4_zscore_primary", True))
    allow_wy = bool((cfg or {}).get("enable_wyckoff_s1_primary", False))
    allow_s3 = bool((cfg or {}).get("enable_s3_momentum_primary", False))
    allow_s5 = bool((cfg or {}).get("enable_s5_turtle48_primary", False))
    allow_s6 = bool((cfg or {}).get("enable_s6_atr_snap_primary", False))
    allow_s7 = bool((cfg or {}).get("enable_s7_ofi_ignition_primary", False))
    allow_s8 = bool((cfg or {}).get("enable_s8_calm_btc_brk_primary", False))
    allow_h4_sqz = bool((cfg or {}).get("enable_h4_squeeze_primary", False))
    allow_h4_ofi = bool((cfg or {}).get("enable_h4_ofi_brk_primary", False))
    allow_h4_btc = bool((cfg or {}).get("enable_h4_btc_cta30_primary", False))
    allow_h6_btc = bool((cfg or {}).get("enable_h6_btc_cta20_primary", False))
    need_1h_fetch = any((allow_s4, allow_wy, allow_s3, allow_s5, allow_s6, allow_s7, allow_s8))
    need_4h_fetch = any((allow_h4_sqz, allow_h4_ofi, allow_h4_btc))
    need_6h_fetch = allow_h6_btc
    rs_map = universe_rs_ranks if isinstance(universe_rs_ranks, dict) else {}

    # Fetch live closed BTC 1H/4H/6H anchors ONCE before the 60-coin thread pool for exact Layer-1 parity
    btc_4h_pct_fs = None
    if allow_s5 or allow_s7 or allow_s8:
        try:
            _bkl_fs = get_binance_klines("BTCUSDT", interval="1h", limit=10, closed_only=True, check_freshness=True)
            _bc_fs = (_bkl_fs or {}).get("closes") or []
            if len(_bc_fs) >= 5 and float(_bc_fs[-5]) > 0:
                btc_4h_pct_fs = (float(_bc_fs[-1]) / float(_bc_fs[-5]) - 1.0) * 100.0
        except Exception:
            btc_4h_pct_fs = None

    btc_4h_above_e200_fs = None
    if allow_h4_btc:
        try:
            _bkl4_fs = get_binance_klines("BTCUSDT", interval="4h", limit=240, closed_only=True, check_freshness=True)
            _bc4_fs = (_bkl4_fs or {}).get("closes") or []
            if len(_bc4_fs) >= 50:
                from market_data import calculate_ema as _calc_ema_fs
                _be200_4 = float(_calc_ema_fs(_bc4_fs, min(200, len(_bc4_fs))))
                btc_4h_above_e200_fs = bool(float(_bc4_fs[-1]) > _be200_4)
        except Exception:
            btc_4h_above_e200_fs = None

    btc_6h_above_e200_fs = None
    if allow_h6_btc:
        try:
            _bkl6_fs = get_binance_klines("BTCUSDT", interval="6h", limit=240, closed_only=True, check_freshness=True)
            _bc6_fs = (_bkl6_fs or {}).get("closes") or []
            if len(_bc6_fs) >= 50:
                from market_data import calculate_ema as _calc_ema_fs6
                _be200_6 = float(_calc_ema_fs6(_bc6_fs, min(200, len(_bc6_fs))))
                btc_6h_above_e200_fs = bool(float(_bc6_fs[-1]) > _be200_6)
        except Exception:
            btc_6h_above_e200_fs = None

    def _kl_to_rows(kl_obj):
        if not isinstance(kl_obj, dict) or len(kl_obj.get("closes") or []) < 25:
            return None
        opens, highs, lows, closes, vols = (
            kl_obj["opens"], kl_obj["highs"], kl_obj["lows"], kl_obj["closes"], kl_obj["volumes"]
        )
        tbs = kl_obj.get("taker_buy_base") or []
        has_tb_kl = (len(tbs) == len(closes))
        return [
            {
                "o": opens[idx], "h": highs[idx], "l": lows[idx],
                "c": closes[idx], "v": vols[idx],
                **({"taker_buy_base": tbs[idx]} if has_tb_kl else {}),
            }
            for idx in range(len(closes))
        ]

    def _eval_one(item):
        pair = str(item.get("pair") or item.get("symbol", "").replace("-USD", "USDT")).upper()
        if not pair:
            return ("KEEP", 0.0, item, None)
        try:
            rows_1h = None
            rows_4h = None
            rows_6h = None
            if need_1h_fetch:
                kl = get_binance_klines(pair, interval="1h", limit=240, closed_only=True, check_freshness=True)
                rows_1h = _kl_to_rows(kl)
                if rows_1h is None and not (need_4h_fetch or need_6h_fetch):
                    return ("FAILOPEN", 0.0, item, None)
            if need_4h_fetch:
                kl4 = get_binance_klines(pair, interval="4h", limit=240, closed_only=True, check_freshness=True)
                rows_4h = _kl_to_rows(kl4)
            if need_6h_fetch:
                kl6 = get_binance_klines(pair, interval="6h", limit=240, closed_only=True, check_freshness=True)
                rows_6h = _kl_to_rows(kl6)
            if rows_1h is None and rows_4h is None and rows_6h is None:
                return ("FAILOPEN", 0.0, item, None)
            rs_pct = rs_map.get(pair)
            chg24 = item.get("price_change_24h_pct")
            # Evaluate BOTH generous HTF bounds (BULLISH & BEARISH) so fast pre-screen has ZERO false negatives
            # relative to full Layer-1 daily/4H/6H evaluation!
            qp_b = evaluate_quant_primary_signals(
                klines_1h=rows_1h, klines_4h=rows_4h, klines_6h=rows_6h, htf_trend="BULLISH", btc_macro_trend="BULLISH",
                orthogonal_score=56.0, obi=0.15, rs_rank_pct=rs_pct, change_24h_pct=chg24,
                min_sl_pct=min_sl, max_sl_pct=max_sl, tp1_r=tp1_r, tp2_r=tp2_r,
                allow_s4_zscore=allow_s4, allow_legacy_wyckoff=allow_wy, allow_s3_momentum=allow_s3,
                allow_s5_turtle48=allow_s5, allow_s6_atr_snap=allow_s6,
                allow_s7_ofi_ignition=allow_s7, allow_s8_calm_btc_brk=allow_s8,
                allow_h4_squeeze=allow_h4_sqz, allow_h4_ofi_brk=allow_h4_ofi, allow_h4_btc_cta30=allow_h4_btc,
                allow_h6_btc_cta20=allow_h6_btc,
                btc_4h_pct=btc_4h_pct_fs, btc_4h_above_ema200=btc_4h_above_e200_fs,
                btc_6h_above_ema200=btc_6h_above_e200_fs,
                s5_tp2_r=s5_tp2_r, h4_tp2_r=tp2_r, h4_max_hold_hours=h4_hold_h,
                h6_tp2_r=tp2_r, h6_max_hold_hours=360.0,
            )
            qp_s = evaluate_quant_primary_signals(
                klines_1h=rows_1h, klines_4h=rows_4h, klines_6h=rows_6h, htf_trend="BEARISH", btc_macro_trend="BEARISH",
                orthogonal_score=44.0, obi=-0.15, rs_rank_pct=rs_pct, change_24h_pct=chg24,
                min_sl_pct=min_sl, max_sl_pct=max_sl, tp1_r=tp1_r, tp2_r=tp2_r,
                allow_s4_zscore=allow_s4, allow_legacy_wyckoff=allow_wy, allow_s3_momentum=allow_s3,
                allow_s5_turtle48=allow_s5, allow_s6_atr_snap=allow_s6,
                allow_s7_ofi_ignition=allow_s7, allow_s8_calm_btc_brk=allow_s8,
                allow_h4_squeeze=allow_h4_sqz, allow_h4_ofi_brk=allow_h4_ofi, allow_h4_btc_cta30=allow_h4_btc,
                allow_h6_btc_cta20=allow_h6_btc,
                btc_4h_pct=btc_4h_pct_fs, btc_4h_above_ema200=btc_4h_above_e200_fs,
                btc_6h_above_ema200=btc_6h_above_e200_fs,
                s5_tp2_r=s5_tp2_r, h4_tp2_r=tp2_r, h4_max_hold_hours=h4_hold_h,
                h6_tp2_r=tp2_r, h6_max_hold_hours=360.0,
            )
            hit = None
            if qp_b.get("triggered") and qp_s.get("triggered"):
                hit = qp_b if float(qp_b.get("signal_strength_score") or 0.0) >= float(qp_s.get("signal_strength_score") or 0.0) else qp_s
            elif qp_b.get("triggered"):
                hit = qp_b
            elif qp_s.get("triggered"):
                hit = qp_s

            if hit is not None:
                vol_usd = max(float(item.get("volume_24h_usd") or 1_000_000.0), 1_000_000.0)
                rank_sc = float(hit.get("signal_strength_score") or 1.0) + 0.4 * math.log10(vol_usd)
                return ("TRIGGERED", rank_sc, item, hit)
            return ("SKIP", 0.0, item, None)
        except Exception:
            return ("FAILOPEN", 0.0, item, None)

    t0_sq = time.time()
    triggered = []
    failopen = []
    skipped_cnt = 0
    max_w = min(6, max(1, len(scan_list)))
    with _TPE_SQ(max_workers=max_w) as ex_sq:
        results = list(ex_sq.map(_eval_one, scan_list))

    for status_sq, sc_sq, item, hit in results:
        pair_sq = str(item.get("pair") or item.get("symbol", "").replace("-USD", "USDT")).upper()
        if status_sq == "TRIGGERED":
            item["_quant_signal_score"] = round(sc_sq, 3)
            item["_quant_horizon"] = (hit or {}).get("s4_trigger_horizon", "NONE")
            item["_quant_direction"] = (hit or {}).get("direction", "NONE")
            triggered.append((sc_sq, item))
        elif status_sq == "SKIP":
            _mark_symbol_strict_hour_checked(pair_sq)
            skipped_cnt += 1
        else:
            failopen.append(item)

    # Smart Signal-Strength Ranking: strongest Z-score + liquidity extreme enters 5-Layer & 9-Agent Committee FIRST!
    triggered.sort(key=lambda x: x[0], reverse=True)
    final_list = [it for _, it in triggered] + failopen
    dt_sq = time.time() - t0_sq
    top_preview = ", ".join(
        f"{it.get('pair')}({it.get('_quant_direction')}/{it.get('_quant_horizon')}, sc={it.get('_quant_signal_score'):.1f})"
        for _, it in triggered[:5]
    )
    _pod_lbl = (
        "4-POD 4H+6H CTA (OFI/SQZ/4H30/6H20)"
        if (need_4h_fetch and need_6h_fetch and not need_1h_fetch)
        else ("3-POD 4H CTA (OFI/SQZ/BTC30)" if (need_4h_fetch and not need_1h_fetch) else "MULTI-POD QUANT")
    )
    print(
        f"[FAST QUANT SCREEN] ⚡ {len(scan_list)} koin likuid disaring dalam {dt_sq:.1f}s "
        f"→ {len(triggered)} TRIGGER {_pod_lbl}, {skipped_cnt} idle (dedup), {len(failopen)} fail-open"
        f"{f' | Top: {top_preview}' if top_preview else ''}",
        flush=True,
    )
    return final_list


# ===================================================================
# FULL AI PIPELINE SCAN CYCLE
# ===================================================================
def run_full_scan_cycle():

    """
    Full 5-Layer AI Pipeline scan on:
    - ALL 10 CORE coins (always)
    - TOP 40 movers from the universe (by opportunity score)
    Total: up to ~50 coins per cycle
    """
    update_runtime_health(last_scan_ts=time.time())
    load_state()
    guard = check_wallet_and_position_guard()
    if guard.get("pause_scanning"):
        print(f"\n{'='*70}", flush=True)
        print(f"[FULL SCAN] 🛡️ SCANNER DILEWATI: {guard['reason']}", flush=True)
        print(f"{'='*70}", flush=True)
        return []

    cfg = _get_config()
    max_budget = cfg.get("max_budget_idr", 0)   # 0 = dynamic wallet-based

    print(f"\n{'='*70}", flush=True)
    print(f"[FULL SCAN] {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}", flush=True)
    sizing_mode = f"Dynamic Wallet-Based" if max_budget == 0 else f"Capped Rp {max_budget:,}"
    print(f"[FULL SCAN] MODE: FULL UNIVERSE | SIZING: {sizing_mode}", flush=True)
    print(f"{'='*70}", flush=True)

    # ─────────────────────────────────────────────────────────────────
    # GATE 0: DETEKSI REGIME + PRE-FILTER
    # ─────────────────────────────────────────────────────────────────
    ranked = rank_universe_by_opportunity()
    state["universe_size"] = len(ranked)

    # Deteksi regime pasar dari universe
    regime_info = detect_market_regime(ranked)
    regime = regime_info["regime"]
    state["market_regime"] = regime_info

    print(f"[MARKET REGIME] 🌡️ Kondisi: {regime} | "
          f"Trending: {regime_info['trending_pct']:.0f}% | "
          f"Sideways: {regime_info['sideways_pct']:.0f}% | "
          f"Avg 24h: {regime_info['avg_abs_change_24h']:.2f}%", flush=True)

    # Hedge-Fund Breadth Expansion (59-coin / 495k-bar proof: PF 1.39, +78.2R, 11/13 months, ~1.0 trade/day):
    # Strict Quant Primary fast-screens up to 60 clean liquid ($20M+) coins in ~2-4s with 0 LLM tokens,
    # sending ONLY mathematically triggered S4(Z20/Z72/4H) extremes to the full 5-Layer + 9-Agent Committee!
    # Legacy discretionary mode keeps max_coins = 6 for token budget control.
    max_coins = 60 if bool(cfg.get("strict_quant_primary_only", False)) else 6

    # Live ranked Binance pairs FIRST so real volume/change/opportunity metrics are preserved!
    seen_pairs_pf = set()
    all_candidates = []
    for coin in ranked:
        p = coin.get("pair")
        if p and p not in seen_pairs_pf:
            seen_pairs_pf.add(p)
            all_candidates.append(coin)
    for c in CRYPTO_FUTURES_WATCHLIST:
        pair_name = c["symbol"].replace("-USD", "USDT")
        if pair_name not in seen_pairs_pf:
            seen_pairs_pf.add(pair_name)
            all_candidates.append({
                "symbol": c["symbol"],
                "pair": pair_name,
                "name": c.get("name", c["symbol"]),
                "tier": c.get("tier", "CORE"),
                "price_change_24h_pct": 0,
                "volume_24h_usd": 0,
                "opportunity_score": 0.0,
            })

    # Gate teknikal + T0.7 minNotional filter -> max N koin untuk AI
    avail_for_scan = guard.get("working_usdt", guard.get("available_usdt"))
    _ag_sc = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
    _lev_sc = float((_ag_sc.get("leverage") if _ag_sc.get("enabled") else None) or cfg.get("fixed_leverage", 6) or 6)
    _frac_sc = float((_ag_sc.get("all_in_balance_fraction") if _ag_sc.get("enabled") else None) or cfg.get("all_in_balance_fraction", 0.93) or 0.93)
    _is_shadow_scan = bool(
        guard.get("shadow_only_mode")
        or (
            _auto_shadow_enabled(cfg)
            and (avail_for_scan is None or (float(avail_for_scan or 0.0) * _frac_sc * _lev_sc < 5.10))
        )
    )
    if _is_shadow_scan:
        # Zero/insufficient balance (< $5 minNotional): keep scanning full liquid universe for Auto-Shadow Trading!
        print(
            f"[SHADOW MODE] 👻 Saldo ${float(avail_for_scan or 0):.2f} belum cukup untuk minNotional $5 ({int(_lev_sc)}x) "
            f"→ scan tetap berjalan di full universe, setup disetujui otomatis masuk Shadow / Paper Trading.",
            flush=True,
        )
        avail_for_scan = None
    scan_list = _technical_pre_filter(
        all_candidates,
        max_ai_coins=max_coins,
        available_balance_usdt=avail_for_scan,
    )
    # C4 Fix: Use exact canonical "{setup}|{stat_regime}" key matching bandit.update() (with safe legacy fallback).
    # Only let ContextualThompsonBandit re-order scan_list once matching arms have >= 5 updates!
    try:
        from strategies.bandit_allocator import ContextualThompsonBandit
        if scan_list:
            bandit = ContextualThompsonBandit()
            trained_obs = 0
            for item_b in scan_list:
                raw_setup_b = str(item_b.get("setup_name") or item_b.get("strategy_id") or f"TIER_{item_b.get('tier', 'CORE')}")
                raw_reg_b = str(item_b.get("statistical_regime") or item_b.get("regime") or regime or "NORMAL")
                b_setup_q, b_reg_q = _canonical_bandit_context(raw_setup_b, raw_reg_b)
                arm_existing = bandit.arms.get(bandit._arm_key(b_setup_q, b_reg_q))
                if not arm_existing:
                    # Safe fallback to legacy non-normalized key if present in persisted bandit_state.json
                    arm_existing = bandit.arms.get(bandit._arm_key(raw_setup_b, raw_reg_b)) or {}
                item_b["strategy_id"] = b_setup_q
                item_b["regime"] = b_reg_q
                trained_obs += int((arm_existing or {}).get("n_updates", 0) or 0)
            if trained_obs >= 5:
                for item_b in scan_list:
                    item_b["rrr_net"] = max(1.0, float(item_b.get("_prefilter_score") or item_b.get("opportunity_score") or 5.0))
                ranked_b = bandit.rank_candidates(scan_list, regime=None, deterministic=True)
                if isinstance(ranked_b, list) and len(ranked_b) == len(scan_list):
                    scan_list = ranked_b
    except Exception as bandit_exc:
        logger.debug("Bandit ranking skipped: %s", bandit_exc)

    # SIDEWAYS BONUS: Jika pasar sideways, tambahkan koin khusus sideways strategy (tetap lewat T0.7 minNotional & cooldown)
    if regime == "SIDEWAYS":
        sideways_coins = run_sideways_market_scanner(ranked)
        if sideways_coins and avail_for_scan is not None and float(avail_for_scan or 0) > 0:
            try:
                from market_data import filter_eligible_symbols
                _ag_sw = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
                _lev_sw = int(float((_ag_sw.get("leverage") if _ag_sw.get("enabled") else None) or cfg.get("fixed_leverage", 20) or 20))
                _frac_sw = min(0.93, float((_ag_sw.get("all_in_balance_fraction") if _ag_sw.get("enabled") else None) or cfg.get("all_in_balance_fraction", 0.93) or 0.93))
                sideways_coins, _ = filter_eligible_symbols(
                    sideways_coins,
                    available_balance_usdt=float(avail_for_scan),
                    leverage=_lev_sw,
                    all_in_fraction=_frac_sw,
                )
            except Exception as sw_filt_exc:
                logger.debug("Sideways minNotional filter skipped: %s", sw_filt_exc)
        sl_cds_sw = state.get("symbol_sl_cooldowns") if isinstance(state.get("symbol_sl_cooldowns"), dict) else {}
        now_sw = time.time()
        _micro_thresh_sw = float(cfg.get("micro_account_equity_threshold_usdt", 15.0) or 15.0)
        _is_micro_sw = (avail_for_scan is not None and 0.0 < float(avail_for_scan) < _micro_thresh_sw)
        _micro_bl_sw = {str(s).upper().strip() for s in (cfg.get("micro_symbol_blacklist") or []) if s}
        _req_tp1_sw = bool(cfg.get("require_tp1_notional_feasible_on_micro", True))
        _tp1_f_sw = _get_tp1_partial_frac(cfg, default=0.0)
        _ag_sw2 = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
        _lev_sw2 = int(float((_ag_sw2.get("leverage") if _ag_sw2.get("enabled") else None) or cfg.get("fixed_leverage", 20) or 20))
        _frac_sw2 = min(0.93, float((_ag_sw2.get("all_in_balance_fraction") if _ag_sw2.get("enabled") else None) or cfg.get("all_in_balance_fraction", 0.93) or 0.93))
        _est_ntl_sw = (float(avail_for_scan) * _frac_sw2 * _lev_sw2) if _is_micro_sw else 0.0
        seen_in_scan = {c.get("pair") for c in scan_list}
        added = 0
        for sc in sideways_coins:
            sc_pair = str(sc.get("pair") or "").upper()
            if _is_micro_sw and sc_pair in _micro_bl_sw:
                continue
            if _is_micro_sw and _req_tp1_sw and (_est_ntl_sw * _tp1_f_sw >= 5.0):
                _sw_min_n = float(KNOWN_MIN_NOTIONAL.get(sc_pair, 5.0))
                if (_est_ntl_sw * _tp1_f_sw < _sw_min_n) or (_est_ntl_sw * (1.0 - _tp1_f_sw) < _sw_min_n):
                    continue
            if sc_pair and float(sl_cds_sw.get(sc_pair) or 0.0) > now_sw:
                continue
            if sc.get("pair") not in seen_in_scan and added < 1:
                scan_list.append(sc)
                seen_in_scan.add(sc.get("pair"))
                added += 1
        if added:
            print(f"[SIDEWAYS BONUS] +{added} koin sideways strategy ditambahkan ke scan list", flush=True)

    estimated_tokens = _estimate_tokens_this_cycle(len(scan_list))
    _TOKEN_TRACKER["cycles_done"] += 1
    _TOKEN_TRACKER["session_tokens_used"] += estimated_tokens

    state["coins_scanned_this_cycle"] = len(scan_list)
    print(f"[TOKEN BUDGET] Siklus #{_TOKEN_TRACKER['cycles_done']}: "
          f"{len(scan_list)} koin | Regime: {regime} → estimasi {estimated_tokens:,} token. "
          f"Total sesi: ~{_TOKEN_TRACKER['session_tokens_used']:,} token.", flush=True)
    print(f"[FULL SCAN] AI Pipeline: {len(scan_list)} koin (dari {len(all_candidates)} universe)", flush=True)


    # Compute cross-sectional relative strength percentile ranks (0..100) across the live liquid universe
    # for Deterministic Quant Primary Engine S3 (Liu-Tsyvinski-Wu 2022) & refresh WS live L2 symbol targets
    _universe_rs_ranks = {}
    try:
        from strategies.quant_primary_engine import compute_universe_rs_ranks
        _rs_valid_cands = [
            c for c in (all_candidates or [])
            if isinstance(c, dict) and float(c.get("volume_24h_usd") or c.get("quoteVolume") or 0.0) > 0.0
        ]
        _universe_rs_ranks = compute_universe_rs_ranks(_rs_valid_cands or all_candidates)
    except Exception:
        _universe_rs_ranks = {}

    # Ultra-fast parallel 1H closed-bar pre-screen when strict_quant_primary_only=True:
    # screens all ~60 liquid candidates in ~2-4s with 0 LLM tokens and ranks triggered extremes by conviction!
    if scan_list and bool(cfg.get("strict_quant_primary_only", False)):
        scan_list = _fast_screen_strict_quant_1h(scan_list, cfg, universe_rs_ranks=_universe_rs_ranks)
        state["coins_scanned_this_cycle"] = len(scan_list)

    try:
        from data.stream import get_live_stream_manager
        _ws_mgr_scan = get_live_stream_manager()
        if getattr(_ws_mgr_scan, "_running", False):
            _open_pos_syms = [
                str(p.get("binance_pair") or "").upper()
                for p in _load_positions_safe(strict=False)
                if str(p.get("status", "")).upper() == "OPEN" and p.get("binance_pair")
            ]
            _top_ws_syms = [str(c.get("pair") or "").upper() for c in scan_list[:8] if c.get("pair")]
            if _open_pos_syms or _top_ws_syms:
                _ws_mgr_scan.set_symbols(_top_ws_syms, active_position_symbols=_open_pos_syms)
    except Exception:
        pass

    approved_signals = []

    def _scan_one(item):
        sym = item.get("symbol", item.get("pair", "").replace("USDT", "-USD"))
        pair = item.get("pair", sym.replace("-USD", "USDT"))
        name = item.get("name", item.get("base_asset", sym))
        tier = item.get("tier", "EXTENDED")
        try:
            positions_now = _load_positions_safe(strict=False)

            # 1 PROSES TERSATUKAN: 5-Layer Pipeline + Deterministic Quant Primary + Langsung Sidang 9-Agent Multi-Committee
            print(f"[SCAN] ▶ Pipeline & Sidang 9-Agent: {sym}...", flush=True)
            _rs_pct = _universe_rs_ranks.get(str(pair).upper())
            try:
                res = run_5_layer_pipeline(sym, active_positions=positions_now, rs_rank_pct=_rs_pct)
            except TypeError:
                res = run_5_layer_pipeline(sym, active_positions=positions_now)
            com_res = res.get("committee") if isinstance(res, dict) else None
            return item, sym, pair, name, tier, res, com_res
        except Exception as e:
            print(f"[ERROR] {sym}: {e}", flush=True)
            return item, sym, pair, name, tier, None, None

    # SEQUENTIAL SCAN — one coin at a time (Layer 1 → 2 → 3 → 4 → 5 → Committee)
    max_concurrent_scan = int(cfg.get("max_concurrent_positions", 1) or 1)
    max_same_dir_scan = int(
        cfg.get("max_same_direction_positions", cfg.get("max_directional_positions", 1)) or 1
    )
    bn_scan = get_binance_client()

    for idx, item in enumerate(scan_list, start=1):
        # Keep scan heartbeat fresh ONLY (never fake `last_monitor_ts` from scan loop so watchdog health stays truthful!)
        update_runtime_health(last_scan_ts=time.time())
        if not sync_control_flags_from_disk():
            print("[FULL SCAN] ⏸️ Paused by user mid-cycle. Halting remaining coin scans immediately.", flush=True)
            break
        eff_open_loop, _, pos_err_loop = _get_effective_open_positions(_load_positions_safe(strict=False), bn_scan)
        if pos_err_loop:
            print(f"[FULL SCAN] ⚠️ Exchange position check failed ({pos_err_loop}); stopping candidate loop safely.", flush=True)
            break
        if len(eff_open_loop) >= max_concurrent_scan:
            print(
                f"[FULL SCAN] 🛡️ Max concurrent positions ({len(eff_open_loop)}/{max_concurrent_scan}) reached. Stopping scan loop.",
                flush=True,
            )
            break
        pair_disp = item.get('pair') or item.get('symbol', '').replace('-USD', 'USDT')
        # Zero-waste Beta-Hedged pre-filter: skip already-open symbols & directions whose directional slot is full BEFORE LLM calls!
        _open_pairs_loop = {
            str(p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper()
            for p in eff_open_loop
        } | _get_resmom_live_symbols_safe()
        if str(pair_disp).upper() in _open_pairs_loop:
            continue
        _pre_dir_item = str(item.get("_quant_direction") or "").upper()
        if _pre_dir_item in ("LONG", "SHORT") and eff_open_loop:
            _same_dir_pre = sum(1 for p in eff_open_loop if str(p.get("direction", "")).upper() == _pre_dir_item)
            if _same_dir_pre >= max_same_dir_scan:
                print(
                    f"[FULL SCAN] 🛡️ Skip {pair_disp} ({_pre_dir_item}): slot arah {_pre_dir_item} sudah penuh ({_same_dir_pre}/{max_same_dir_scan}, mencari hedge lawan arah).",
                    flush=True,
                )
                continue
        print(f"\n[SCAN {idx}/{len(scan_list)}] ▶ Memproses koin: {pair_disp} ({item.get('name', pair_disp)})", flush=True)
        item, sym, pair, name, tier, res, com_res = _scan_one(item)
        if not res or "error" in res:
            _mark_symbol_recent_reject(pair or pair_disp)
            continue

        fc = res.get("layer5_final_call", {})
        status = fc.get("status", "REJECTED")
        conf = fc.get("confidence_score", 0)
        setup = res.get("layer2_setup", {}).get("setup_name", "N/A")
        reject_reason_text = str(fc.get("final_reason") or fc.get("reason") or "")

        # Evaluasi konsensus kolaboratif 9-Agent Committee (FAIL-CLOSED saat committee_enabled=True!)
        com_approved = bool(com_res and com_res.get("approved"))
        com_dir = str(com_res.get("direction", "SKIP")).upper() if isinstance(com_res, dict) else "SKIP"
        com_conf = com_res.get("confidence_pct", 0) if isinstance(com_res, dict) else 0
        l5_dir_chk = str(fc.get("direction", "NONE")).upper()
        committee_required = bool(cfg.get("committee_enabled", False))

        # Cek veto komite: ZERO fail-open bypass ketika committee_enabled=True, dan JANGAN pernah bangkitkan trade REJECTED!
        is_trade_approved = False
        if status == "APPROVED" and com_approved and com_dir in ("LONG", "SHORT") and com_dir == l5_dir_chk and float(com_conf or 0) >= 55.0:
            is_trade_approved = True
            status = "APPROVED_BY_COMMITTEE"
        elif status == "APPROVED" and (not committee_required) and (not com_res or (com_approved and com_dir == l5_dir_chk)):
            is_trade_approved = True
        elif status == "APPROVED" and committee_required and not com_res:
            print(f"[COMMITTEE FAIL-CLOSED] {sym}: committee_enabled=True tetapi hasil sidang tidak tersedia -> DIBLOKIR!", flush=True)
            status = "REJECTED_COMMITTEE_ERROR"
            reject_reason_text = "Committee fail-closed: missing 9-agent verdict"
        elif status == "APPROVED" and com_res and (not com_approved or com_dir != l5_dir_chk or float(com_conf or 0) < 55.0):
            pm_dec = (com_res.get("portfolio_manager", {}) or {}).get("decision", "Risk veto")
            print(f"[COMMITTEE VETO] {sym}: Pipeline lolos tapi 9-Agent Committee mem-veto: {pm_dec}", flush=True)
            status = "REJECTED_BY_COMMITTEE"
            reject_reason_text = f"Committee veto: {pm_dec}"

        # ZERO-BYPASS STRICT SOP CHECKLIST GATE (FAIL-CLOSED on exception; runs BEFORE any real Binance execution!)
        sop_audit_res = None
        if is_trade_approved:
            try:
                from pipeline import evaluate_strict_sop_checklist
                sop_audit_res = evaluate_strict_sop_checklist(res, cfg=cfg)
                if not sop_audit_res.get("all_passed", False):
                    failed_sop = ", ".join(sop_audit_res.get("failed_codes") or ["SOP_FAILED"])
                    is_trade_approved = False
                    status = "REJECTED_SOP_VIOLATION"
                    reject_reason_text = f"SOP Checklist failed: {failed_sop}"
                    print(f"[SOP ENFORCER] 🛑 {sym} diblokir sebelum eksekusi ({failed_sop})", flush=True)
            except Exception as sop_exc:
                is_trade_approved = False
                status = "REJECTED_SOP_ERROR"
                reject_reason_text = f"SOP Checklist error (fail-closed): {sop_exc}"
                logger.warning("Strict SOP checklist evaluation error for %s (fail-closed): %s", sym, sop_exc)

        # Strategy Auto-Degradation Gate (Per-Pod v7.1): checks exact quant_primary_id first, then setup_name
        _mp_deg = (
            res.get("math_proof")
            or (res.get("layer1_scanning") or {}).get("math_proof")
            or (res.get("layer1_scan") or {}).get("math_proof")
            or {}
        )
        _pod_id_scan = _resolve_strategy_pod_id(
            {
                "quant_primary_id": fc.get("quant_primary_id") or ((_mp_deg.get("quant_primary") or {}).get("setup_id") if isinstance(_mp_deg, dict) else None),
                "setup_name": setup,
            },
            fallback=setup,
        )
        if is_trade_approved and os.path.exists(DEGRADED_STRAT_FILE):
            try:
                with open(DEGRADED_STRAT_FILE, "r", encoding="utf-8") as df:
                    deg_map = json.load(df) or {}
                _deg_hit_key = None
                if bool((deg_map.get(_pod_id_scan) or {}).get("degraded")):
                    _deg_hit_key = _pod_id_scan
                elif bool((deg_map.get(setup) or {}).get("degraded")):
                    _deg_hit_key = setup
                if _deg_hit_key is not None:
                    is_trade_approved = False
                    status = "STRATEGY_DEMOTED_SHADOW_ONLY"
                    reject_reason_text = f"Auto-degraded pod '{_deg_hit_key}' to SHADOW_ONLY: {deg_map[_deg_hit_key].get('reason')}"
                    print(f"[AUTO-DEGRADATION] 🛡️ {sym} pod '{_deg_hit_key}' sedang SHADOW_ONLY ({deg_map[_deg_hit_key].get('reason')}) -> diarahkan ke Shadow proof trade", flush=True)
            except Exception as deg_exc:
                logger.warning("Failed reading DEGRADED_STRAT_FILE for %s: %s", sym, deg_exc)

        # WP-6 Strategy Gate Hook (Decision 2.B: Advisory by default, Enforced when enforce_backtest_gate=True)
        if is_trade_approved:
            try:
                from shadow.promote import check_strategy_gate
                gate_res = check_strategy_gate(setup, config=cfg)
                if gate_res.get("advisory_warning"):
                    logger.warning("[STRATEGY GATE ADVISORY] %s: %s", sym, gate_res["advisory_warning"])
                if not gate_res.get("allowed_live", True):
                    is_trade_approved = False
                    status = "STRATEGY_GATE_SHADOW_ONLY"
                    reject_reason_text = f"Strategy gate SHADOW_ONLY: {gate_res.get('reason')}"
                    print(f"[STRATEGY GATE] 🛡️ {sym} setup '{setup}' diblokir ke SHADOW_ONLY ({gate_res.get('reason')})", flush=True)
            except Exception as gate_exc:
                logger.warning("Failed evaluating strategy gate for %s: %s", sym, gate_exc)

        # BIDIRECTIONAL MULTI-HORIZON BTC GUARD (Blueprint T3.1 + Intraday Reversal Shield):
        # 1. Batalkan sinyal LONG altcoin jika BTC sedang dump intraday (1H/4H/12H/EMA/RSI)
        # 2. Batalkan sinyal SHORT altcoin jika BTC sedang bull rally/reversal intraday (anti short-squeeze!)
        # 3. 1-Jalur Reversion Parity: verified S4/Wyckoff reversion setups intentionally fade routine +/-1%
        #    BTC swings (240D proof: PF 1.46 / +49.5R vs PF 1.04 / +2.9R!), so only veto them on violent
        #    active BTC crashes/rockets (|1H| >= 1.25% or |4H| >= 2.50%) — exact parity with pipeline Gate 12d #4!
        candidate_dir = com_dir if com_dir in ("LONG", "SHORT") else fc.get("direction", "NONE")
        _mp_at_btc = (
            res.get("math_proof")
            or (res.get("layer1_scanning") or {}).get("math_proof")
            or (res.get("layer1_scan") or {}).get("math_proof")
            or {}
        )
        _qp_at = _mp_at_btc.get("quant_primary") or {}
        _qp_id_at = str(fc.get("quant_primary_id") or _qp_at.get("setup_id") or "").upper()
        _qp_rev_at = bool(
            (
                _qp_at.get("triggered")
                and _qp_at.get("is_reversion_setup")
                and str(_qp_at.get("direction") or "").upper() == str(candidate_dir).upper()
            )
            or _qp_id_at in ("QUANT_S4_MTF_ZSCORE_DIP", "QUANT_S1_WYCKOFF_SPRING_UPTHRUST", "QUANT_S1_LIQ_WICK_SWEEP")
        )
        _qp_h4h6_at = _qp_id_at in (
            "QUANT_H4_OFI_BREAKOUT",
            "QUANT_H4_SQUEEZE_BREAKOUT",
            "QUANT_H4_BTC_REGIME_CTA30",
            "QUANT_H6_BTC_REGIME_CTA20",
        )
        if is_trade_approved and candidate_dir in ("LONG", "SHORT") and sym not in ("BTC-USD", "BTCUSDT"):
            try:
                from market_data import get_market_indicators_fast
                btc_data = get_market_indicators_fast("BTCUSDT")
                if isinstance(btc_data, dict):
                    btc_rsi = float(btc_data.get("rsi_14") if btc_data.get("rsi_14") is not None else 50.0)
                    btc_p = float(btc_data.get("current_price") or 0.0)
                    btc_e20 = float(btc_data.get("ema_20") or 0.0)
                    btc_e9 = float(btc_data.get("ema_9") or 0.0)
                    btc_chg1h = float(btc_data.get("change_1h_pct") or 0.0)
                    btc_chg4h = float(btc_data.get("change_4h_pct") or 0.0)
                    btc_chg12h = float(btc_data.get("change_12h_pct") or 0.0)
                    btc_ema_bear = (btc_p > 0 and btc_e20 > 0 and btc_p < btc_e20 and btc_e9 < btc_e20)
                    btc_ema_bull = (btc_p > 0 and btc_e20 > 0 and btc_p > btc_e20 and btc_e9 > btc_e20)
                    _veto_long_btc = (
                        (btc_chg1h <= -1.50 or btc_chg4h <= -3.00)
                        if _qp_h4h6_at
                        else (
                            (btc_chg1h <= -1.25 or btc_chg4h <= -2.50)
                            if _qp_rev_at
                            else (
                                btc_rsi < 40.0
                                or btc_chg1h <= -0.75
                                or btc_chg4h <= -1.0
                                or (btc_ema_bear and (btc_chg12h <= -2.0 or btc_chg4h <= -0.60))
                            )
                        )
                    )
                    _veto_short_btc = (
                        (btc_chg1h >= 1.50 or btc_chg4h >= 3.00)
                        if _qp_h4h6_at
                        else (
                            (btc_chg1h >= 1.25 or btc_chg4h >= 2.50)
                            if _qp_rev_at
                            else (
                                btc_rsi > 60.0
                                or btc_chg1h >= 0.75
                                or btc_chg4h >= 1.0
                                or (btc_ema_bull and (btc_chg12h >= 2.0 or btc_chg4h >= 0.60))
                            )
                        )
                    )
                    if candidate_dir == "LONG" and _veto_long_btc:
                        is_trade_approved = False
                        status = "REJECTED_BTC_DUMP"
                        reject_reason_text = f"BTC Guard LONG veto (RSI={btc_rsi:.1f}, 1h={btc_chg1h:+.2f}%, 4h={btc_chg4h:+.2f}%, 12h={btc_chg12h:+.2f}%)"
                        print(f"[BTC GUARD] 🛡️ Altcoin LONG di {sym} DIBATALKAN: BTC sedang dump (RSI: {btc_rsi:.1f}, 1h: {btc_chg1h:+.2f}%, 4h: {btc_chg4h:+.2f}%, 12h: {btc_chg12h:+.2f}%)", flush=True)
                    elif candidate_dir == "SHORT" and _veto_short_btc:
                        is_trade_approved = False
                        status = "REJECTED_BTC_PUMP"
                        reject_reason_text = f"BTC Guard SHORT veto (RSI={btc_rsi:.1f}, 1h={btc_chg1h:+.2f}%, 4h={btc_chg4h:+.2f}%, 12h={btc_chg12h:+.2f}%)"
                        print(f"[BTC GUARD] 🛡️ Altcoin SHORT di {sym} DIBATALKAN: BTC sedang rally/reversal (RSI: {btc_rsi:.1f}, 1h: {btc_chg1h:+.2f}%, 4h: {btc_chg4h:+.2f}%, 12h: {btc_chg12h:+.2f}%)", flush=True)
            except Exception as btc_err:
                print(f"[BTC GUARD] ⚠️ Error evaluating BTC trend: {btc_err}", flush=True)

        # Conformal Prediction Empty-Set Guard: `None` means conformal disabled; `[]` when enabled means UNCERTAIN / OOD -> REJECT!
        _cset_raw = fc.get("conformal_set")
        _conf_enabled_cfg = bool((cfg.get("sniper_75_mode") or {}).get("conformal_enabled", False))
        if is_trade_approved and _conf_enabled_cfg and _cset_raw is not None and isinstance(_cset_raw, (list, tuple, set)) and len(_cset_raw) == 0:
            is_trade_approved = False
            status = "REJECTED_CONFORMAL_UNCERTAIN"
            reject_reason_text = "Conformal prediction set empty ([]) — out-of-distribution / uncertain setup"
            print(f"[CONFORMAL GATE] 🛑 {sym} diblokir: conformal_set kosong [] (uncertain / OOD)", flush=True)

        _plan_sig = (res.get("layer3_plan") or {}) if isinstance(res, dict) else {}
        _entry_sig = float(fc.get("entry_price") or _plan_sig.get("entry_price") or 0)
        _sl_sig = float(fc.get("stop_loss") or _plan_sig.get("stop_loss") or 0)
        _tp1_sig = float(fc.get("take_profit_1") or _plan_sig.get("take_profit_1") or 0)
        _tp2_sig = float(fc.get("take_profit_2") or fc.get("take_profit") or _plan_sig.get("take_profit_2") or _plan_sig.get("take_profit") or _tp1_sig or 0)
        _failed_gate = "" if is_trade_approved else _classify_rejection_gate(status, reject_reason_text)

        sig_entry = {
            "symbol": sym,
            "binance_pair": pair,
            "name": name,
            "tier": tier,
            "signal_id": res.get("pipeline_id", ""),
            "status": "APPROVED" if is_trade_approved else status,
            "confidence": max(conf, com_conf),
            "confidence_pct": max(conf, com_conf),
            "direction": com_dir if com_dir in ("LONG", "SHORT") else fc.get("direction", "NONE"),
            "setup": setup,
            "setup_name": setup,
            "entry_price": _entry_sig,
            "stop_loss": _sl_sig,
            "take_profit": _tp2_sig,
            "take_profit_1": _tp1_sig,
            "take_profit_2": _tp2_sig,
            "committee_approved": com_approved,
            "reject_reason": "" if is_trade_approved else reject_reason_text[:180],
            "failed_gate": _failed_gate,
            "time": datetime.now(timezone.utc).strftime("%H:%M:%S UTC"),
            "timestamp": datetime.now(timezone.utc).strftime("%H:%M:%S UTC"),
            "opportunity_score": item.get("opportunity_score", 0)
        }

        state["recent_signals"] = [sig_entry] + state["recent_signals"][:49]

        if is_trade_approved:
            state["signals_approved_count"] += 1
            final_dir = com_dir if com_dir in ("LONG", "SHORT") else fc.get("direction", "LONG")
            trade_params = (com_res.get("trade_params") or {}) if com_res else {}
            
            # Leverage mengikuti Sistem Gigi aktif (G1 20x / G2 12x / G3 8x)
            budget_allocated = trade_params.get("position_size_idr") or trade_params.get("budget_idr") or fc.get("position_size_idr", 0)
            if max_budget > 0 and budget_allocated > 0:
                budget_allocated = min(budget_allocated, max_budget)
            _active_gear_scan = state.get("active_gear") if isinstance(state.get("active_gear"), dict) else {}
            leverage_allocated = int(
                (_active_gear_scan.get("leverage") if _active_gear_scan.get("enabled") else None)
                or cfg.get("fixed_leverage", 20)
                or 20
            )

            _ns_meta = fc.get("neuro_symbolic_3brain") or (res.get("neuro_symbolic_3brain") if isinstance(res, dict) else {}) or {}
            _mp_meta = (res.get("math_proof") if isinstance(res, dict) else None) or {}
            _order_type_exec = (fc.get("order_type") or _plan_sig.get("order_type") or cfg.get("order_type", "MAKER_FIRST_GTX")).upper()
            # Upgrade raw MARKET entries to MAKER_FIRST_GTX (0.02% maker fee vs 0.05% taker fee, auto-fallback to IOC/MARKET)
            if bool(cfg.get("prefer_maker_entries", True)) and _order_type_exec == "MARKET":
                _order_type_exec = "MAKER_FIRST_GTX"

            _conf_score = max(conf, com_conf)
            _conf_ratio = round(_conf_score / 100.0, 4) if _conf_score > 0 else 0.80

            # Respect true calibrated probability from pipeline.py (ZERO `_conf_floor` re-inflation!)
            _cal_p_raw = fc.get("calibrated_prob")
            if _cal_p_raw is None and isinstance(_ns_meta, dict):
                _cal_p_raw = _ns_meta.get("calibrated_pava_prob")
            _cal_p_eff = float(_cal_p_raw) if _cal_p_raw is not None else _conf_ratio
            _p_tp1_eff = float(fc.get("p_tp1")) if fc.get("p_tp1") is not None else _cal_p_eff

            # Preserve true pre-calibration `p_raw` for closed-loop ProbabilityCalibrator (prevents double-calibration!)
            _p_raw_val = fc.get("p_raw")
            if _p_raw_val is None:
                _p_raw_val = fc.get("p_uncalibrated")
            if _p_raw_val is None:
                _p_raw_val = fc.get("raw_confidence")
            if _p_raw_val is None and isinstance(_ns_meta, dict):
                _p_raw_val = _ns_meta.get("hybrid_bayesian_prob")
            if _p_raw_val is None:
                _p_raw_val = _conf_ratio
            _p_raw_eff = float(_p_raw_val)

            # Extract direction-aware quant feature vector if not already attached
            _qvec_exec = fc.get("_quant_feature_vector")
            if _qvec_exec is None and isinstance(_mp_meta, dict) and _mp_meta:
                try:
                    from features.hmm_drift import extract_quant_feature_vector
                    _scan_snap = (res.get("layer1_scanning") or res.get("layer1_scan") or {}) if isinstance(res, dict) else {}
                    try:
                        _qvec_exec = extract_quant_feature_vector(_mp_meta, _scan_snap, direction=final_dir)
                    except TypeError:
                        _qvec_exec = extract_quant_feature_vector(_mp_meta, _scan_snap)
                except Exception:
                    _qvec_exec = None

            # Strict Veto-Only Committee Contract: ALWAYS prefer Layer 3/5 validated `fc` levels over Committee `trade_params`!
            _ep_exec_raw = fc.get("entry_price") or trade_params.get("entry_price")
            _tp1_exec_raw = fc.get("take_profit_1") or trade_params.get("tp1_price")
            _tp2_exec_raw = fc.get("take_profit_2") or fc.get("take_profit") or trade_params.get("tp2_price")
            _tp_exec_raw = _tp2_exec_raw
            _sl_exec_raw = fc.get("stop_loss") or trade_params.get("sl_price")
            _scan_meta_ep = (res.get("layer1_scanning") or res.get("layer1_scan") or {}) if isinstance(res, dict) else {}

            exec_plan = {
                "symbol": sym,
                "binance_pair": pair,
                "signal_id": res.get("pipeline_id", ""),
                "direction": final_dir,
                "action": final_dir,
                "confidence_score": _conf_score,
                "setup_name": setup,
                "quant_primary_id": fc.get("quant_primary_id", "NONE"),
                "max_hold_hours": float(fc.get("max_hold_hours") or 0.0),
                "primary_signal_source": fc.get("primary_signal_source", "LLM_DISCRETIONARY"),
                "ws_micro_live": bool(fc.get("ws_micro_live", False)),
                "risk_reward_ratio": fc.get("risk_reward_ratio") or f"1:{trade_params.get('actual_rrr', 2.0)}",
                "h4_trend": _scan_meta_ep.get("h4_trend") or ((_mp_meta.get("quant_primary") or {}).get("h4_trend_computed") if isinstance(_mp_meta, dict) else None) or "N/A",
                "regime": (_mp_meta.get("statistical_regime") if isinstance(_mp_meta, dict) else None) or regime,
                "entry_price": _round_price_dyn(_ep_exec_raw, bn_client=bn_scan, pair=pair) if _ep_exec_raw else _ep_exec_raw,
                "position_size_idr": budget_allocated,
                "leverage": leverage_allocated,
                "take_profit_1": _round_price_dyn(_tp1_exec_raw, bn_client=bn_scan, pair=pair) if _tp1_exec_raw else _tp1_exec_raw,
                "take_profit_2": _round_price_dyn(_tp2_exec_raw, bn_client=bn_scan, pair=pair) if _tp2_exec_raw else _tp2_exec_raw,
                "take_profit": _round_price_dyn(_tp_exec_raw, bn_client=bn_scan, pair=pair) if _tp_exec_raw else _tp_exec_raw,
                "stop_loss": _round_price_dyn(_sl_exec_raw, bn_client=bn_scan, pair=pair) if _sl_exec_raw else _sl_exec_raw,
                "margin_type": "ISOLATED",
                "order_type": _order_type_exec,
                "math_proof": _mp_meta,
                "sop_audit": sop_audit_res or res.get("sop_audit") or fc.get("sop_audit"),
                "p_quant_ml": _ns_meta.get("brain1_tabular_ml_prob"),
                "p_knn": _ns_meta.get("brain2_episodic_knn_prob"),
                "p_llm": _ns_meta.get("brain3_llm_meta_prob"),
                "p_raw": _p_raw_eff,
                "raw_confidence": _p_raw_eff,
                "p_uncalibrated": _p_raw_eff,
                "calibrated_prob": _cal_p_eff,
                "p_tp1": _p_tp1_eff,
                "p_hybrid": float(fc.get("p_hybrid")) if fc.get("p_hybrid") is not None else _conf_ratio,
                "conformal_set": (list(_cset_raw) if _cset_raw is not None else ["WIN"]),
                "quant_feature_vector": _qvec_exec,
                "estimated_time_horizon": (
                    trade_params.get("estimated_time_horizon")
                    or (com_res.get("estimated_time_horizon") if com_res else None)
                    or fc.get("estimated_time_horizon", "N/A")
                )
            }

            # Inject TP time prediction from pipeline result
            _tp_pred = None
            if isinstance(res, dict):
                _plan = res.get("layer3_plan") or {}
                _tp_pred = _plan.get("tp_time_prediction")
            if _tp_pred and _tp_pred.get("eta_label") not in (None, "N/A"):
                exec_plan["tp_time_prediction"] = _tp_pred
                exec_plan["estimated_time_horizon"] = _tp_pred.get("eta_label", "N/A")
            else:
                # Compute on-the-fly if not in plan (H10 Fix: support layer1_scanning key)
                try:
                    from pipeline import predict_tp_time
                    _entry = exec_plan.get("entry_price") or 0
                    _tp    = exec_plan.get("take_profit") or 0
                    _sl    = exec_plan.get("stop_loss") or 0
                    if _entry and _tp:
                        _scan = (res.get("layer1_scanning") or res.get("layer1_scan") or {}) if isinstance(res, dict) else {}
                        _mkt  = res.get("market_data") or {} if isinstance(res, dict) else {}
                        _tp_pred = predict_tp_time(_entry, _tp, _sl, setup, _scan, _mkt)
                        exec_plan["tp_time_prediction"] = _tp_pred
                        exec_plan["estimated_time_horizon"] = _tp_pred.get("eta_label", "N/A")
                except Exception as tp_pred_exc:
                    logger.debug("predict_tp_time skipped for %s: %s", sym, tp_pred_exc)

            # C-12: Re-check live concurrent & directional exposure cap before candidate execution
            eff_open_exec, _, pos_err_exec = _get_effective_open_positions(_load_positions_safe(strict=False), bn_scan)
            if pos_err_exec:
                print(f"[EXEC SKIP] {sym}: Exchange position check error ({pos_err_exec}); stopping candidate execution.", flush=True)
                break
            if len(eff_open_exec) >= max_concurrent_scan:
                print(f"[CONCURRENT CAP] 🛡️ Max concurrent ({len(eff_open_exec)}/{max_concurrent_scan}) reached before executing {sym}. Stopping loop.", flush=True)
                break
            same_dir_exec = sum(1 for p in eff_open_exec if str(p.get("direction", "")).upper() == str(final_dir).upper())
            if same_dir_exec >= max_same_dir_scan:
                print(
                    f"[DIRECTIONAL CAP] 🛡️ {sym} ({final_dir}) skipped: already {same_dir_exec}/{max_same_dir_scan} open in {final_dir}.",
                    flush=True,
                )
                state["signals_rejected_count"] += 1
                _record_rejection_telemetry(pair, "DIRECTIONAL_CAP", f"Max same-direction ({same_dir_exec}/{max_same_dir_scan}) reached", gate="EXEC_RISK_GUARD")
                continue

            print(f"🔥 KONSENSUS MULTI-AGENT APPROVED! {sym} ({final_dir}) Keyakinan: {exec_plan['confidence_score']}%", flush=True)
            pos = record_position(exec_plan)

            # ONLY broadcast "TRADE EXECUTED" when Binance has verified order execution
            if pos and pos.get("binance_synced"):
                _pair_ok_u = str(pair or "").upper()
                _RECENT_REJECT_TS.pop(_pair_ok_u, None)
                _RECENT_REJECT_STREAK.pop(_pair_ok_u, None)
                if isinstance(state.get("recent_reject_ts"), dict):
                    state["recent_reject_ts"].pop(_pair_ok_u, None)
                if isinstance(state.get("recent_reject_streak"), dict):
                    state["recent_reject_streak"].pop(_pair_ok_u, None)
                approved_signals.append({"symbol": sym, "pos": pos, "fc": exec_plan, "name": name})
                order_id_str = f" (Order #{pos.get('order_id')})" if pos.get('order_id') else ""
                exchange_status = f"✅ EXECUTED ON BINANCE FUTURES{order_id_str}"

                pos_idr = pos.get('position_size_idr', budget_allocated)
                pos_usd = pos.get('position_size_usd', round(pos_idr / 16500.0, 2))
                tp1_val = float(exec_plan.get("take_profit_1") or pos.get("take_profit_1") or 0)
                tp_val = float(exec_plan.get("take_profit_2") or exec_plan.get("take_profit") or tp1_val or 0)
                sl_val = float(exec_plan.get("stop_loss") or pos.get("stop_loss") or 0)
                ent_val = float(pos.get("entry_price") or exec_plan.get("entry_price") or 0)
                lev_val = int(pos.get("leverage") or leverage_allocated or 20)
                _tp1_r_msg = float(((cfg.get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 0.90)
                d_s = -1.0 if final_dir == "SHORT" else 1.0
                tp1_roi = round(d_s * ((tp1_val - ent_val) / ent_val) * lev_val * 100.0, 2) if (ent_val > 0 and tp1_val > 0) else 13.2
                tp2_roi = round(d_s * ((tp_val - ent_val) / ent_val) * lev_val * 100.0, 2) if (ent_val > 0 and tp_val > 0) else 48.0
                sl_roi = round(d_s * ((sl_val - ent_val) / ent_val) * lev_val * 100.0, 2) if (ent_val > 0 and sl_val > 0) else -24.0
                tp1_pnl_idr = int(round((tp1_roi / 100.0) * pos_idr))
                tp2_pnl_idr = int(round((tp2_roi / 100.0) * pos_idr))
                sl_pnl_idr = int(round((sl_roi / 100.0) * pos_idr))

                bull_note = com_res.get("bull_researcher", {}).get("argument", "")[:120] if com_res else ""
                bear_note = com_res.get("bear_researcher", {}).get("argument", "")[:120] if com_res else ""

                # Build ETA section
                _tp_p = exec_plan.get("tp_time_prediction") or {}
                _eta_label   = _tp_p.get("eta_label") or exec_plan.get("estimated_time_horizon", "N/A")
                _eta_detail  = _tp_p.get("eta_detail", "")
                _eta_conf    = _tp_p.get("confidence_pct", 0)
                _eta_model   = _tp_p.get("model_note", "")
                _tp_dist     = _tp_p.get("tp_distance_pct", 0)
                _velocity    = _tp_p.get("effective_velocity_pct_per_hour", 0)
                _eta_best    = _tp_p.get("eta_hours_optimistic", 0)
                _eta_worst   = _tp_p.get("eta_hours_pessimistic", 0)

                def _fmt_h(h):
                    if not h: return "N/A"
                    if h < 1:   return f"{int(h*60)} menit"
                    elif h < 24: return f"{h:.0f} jam"
                    else:        return f"{h/24:.1f} hari"

                eta_section = (
                    f"⏱️ <b>Prediksi Waktu TP:</b> <b>{_eta_label}</b>\n"
                    f"   ├ Best case : {_fmt_h(_eta_best)}\n"
                    f"   ├ Realistis : {_eta_detail.split(',')[0].replace('Realistis ~','') if _eta_detail else _eta_label}\n"
                    f"   └ Worst case: {_fmt_h(_eta_worst)}\n"
                    f"   📐 TP jarak {_tp_dist:.2f}% | Velocity ~{_velocity:.3f}%/jam\n"
                    f"   🎯 Kepercayaan prediksi: {_eta_conf}%"
                ) if _tp_p else f"⏱️ <b>Est. Waktu TP:</b> {_eta_label}"

                _sop_pos = pos.get("sop_audit") if isinstance(pos.get("sop_audit"), dict) else (sop_audit_res or {})
                _sop_pts = int((_mp_meta.get("data_audit") or {}).get("total_raw_data_points", 0) or _sop_pos.get("data_points", 0) or 0)
                _sop_p = int(_sop_pos.get("passed_count", 0) or 0)
                _sop_t = int(_sop_pos.get("total_count", 0) or 0)
                sop_line = (
                    f"✅ <b>Audit SOP Ketat:</b> <b>{_sop_p}/{_sop_t} PASS</b> | "
                    f"Data Teknikal: <b>{_sop_pts:,} titik</b> (15m+1H+4H+1D+Ticks+OB+OI)\n"
                ) if _sop_t > 0 else ""

                msg = (
                    f"🚨 <b>PYROFUEL // SNIPER HYBRID MATH+AI TRADE EXECUTED!</b>\n\n"
                    f"💎 <b>Aset:</b> <code>{pair}</code> ({name})\n"
                    f"🎯 <b>Arah:</b> <b>{final_dir}</b> (Hybrid Confidence: <b>{exec_plan['confidence_score']}%</b>)\n"
                    f"{sop_line}"
                    f"────────────────────────\n"
                    f"⚙️ <b>Parameters & Prediksi ROI/PnL:</b>\n"
                    f"   📊 Leverage: <b>{lev_val}x ISOLATED (Fixed)</b>\n"
                    f"   💰 Modal Margin: <b>${pos_usd:.2f} USDT</b> (~Rp {pos_idr:,})\n"
                    f"   📍 Entry: ${ent_val:,.4f}\n"
                    f"   🎯 Hit TP1 Lock (+{_tp1_r_msg:.2f}R @ ${tp1_val:,.4f}): <b>+{tp1_roi:.1f}% ROI (+Rp {tp1_pnl_idr:,})</b>\n"
                    f"   🚀 Hit Full TP2 (@ ${tp_val:,.4f}): <b>+{tp2_roi:.1f}% ROI (+Rp {tp2_pnl_idr:,})</b>\n"
                    f"   🛑 Hit Stop Loss (@ ${sl_val:,.4f}): <b>{sl_roi:.1f}% ROI (-Rp {abs(sl_pnl_idr):,})</b>\n"
                    f"────────────────────────\n"
                    f"{eta_section}\n"
                    f"────────────────────────\n"
                    f"🏛️ <b>Kolaborasi Matematika + Multi-Agent AI:</b>\n"
                    f"   🟢 <i>Bull Case:</i> {bull_note}\n"
                    f"   🔴 <i>Bear Risk:</i> {bear_note}\n"
                    f"   👑 <i>Konsensus:</i> {com_res.get('portfolio_manager',{}).get('decision','') if com_res else 'Approved'}\n"
                    f"────────────────────────\n"
                    f"🏦 <b>Status Bursa:</b> {exchange_status}\n"
                    f"⚡ <b>100% TERKONFIRMASI: Order #{pos.get('order_id')} terpasang di Binance Futures!</b>"
                )
                send_telegram(msg)
                if max_concurrent_scan <= 1:
                    print(f"[AUTO-TRADER] 🛡️ MANDAT FOKUS 100%: Posisi telah terbuka untuk {pair}! Pemindaian koin lain dihentikan seketika agar sistem fokus mengawal posisi aktif!", flush=True)
                    break
                eff_post_exec, _, _ = _get_effective_open_positions(_load_positions_safe(strict=False), bn_scan)
                if len(eff_post_exec) >= max_concurrent_scan:
                    print(f"[AUTO-TRADER] 🛡️ Max concurrent positions ({len(eff_post_exec)}/{max_concurrent_scan}) filled after {pair}! Stopping remaining scans.", flush=True)
                    break
            elif exec_plan.get("_auto_shadow_id"):
                _sh_sid = exec_plan["_auto_shadow_id"]
                _pair_sh_u = str(pair or "").upper()
                _RECENT_REJECT_TS.pop(_pair_sh_u, None)
                _RECENT_REJECT_STREAK.pop(_pair_sh_u, None)
                approved_signals.append({"symbol": sym, "pos": {"shadow_id": _sh_sid, "shadow_only": True}, "fc": exec_plan, "name": name})
                print(
                    f"[SHADOW EXECUTED] 👻 {pair} ({final_dir}) tercatat sebagai Shadow Trade #{_sh_sid} "
                    f"(saldo tidak cukup untuk live Binance — 0 order uang asli dikirim).",
                    flush=True,
                )
                try:
                    import journal as _j_sh_post
                    with _j_sh_post.get_db() as _c_sh_post:
                        _cnt_sh_post = _c_sh_post.execute(
                            "SELECT COUNT(*) FROM shadow_trades WHERE status = 'OPEN' AND ai_decision = 'SHADOW_AUTO'"
                        ).fetchone()[0]
                    if int(_cnt_sh_post or 0) >= max_concurrent_scan:
                        print(f"[SHADOW CAP] 🛡️ Max concurrent shadow positions ({_cnt_sh_post}/{max_concurrent_scan}) filled. Stopping remaining scans.", flush=True)
                        break
                except Exception:
                    pass
            else:
                # Setup passed 5 layers and committee, but could not be filled on Binance (e.g. margin/notional cap)
                _mark_symbol_recent_reject(pair)
                fail_detail = _LAST_RECORD_POSITION_REASON or "Saldo margin tidak mencukupi atau bursa menolak order."
                print(f"[EXEC NOT FILLED] {sym}: Konsensus lolos tapi order tidak masuk Binance Futures ({fail_detail}). Tidak tercatat di portofolio.", flush=True)
                state["signals_rejected_count"] += 1
                _record_rejection_telemetry(pair, "EXEC_NOT_FILLED", f"Approved setup failed exchange execution: {fail_detail}", gate="EXEC_RISK_GUARD")
                send_telegram(
                    f"⚠️ <b>KONSENSUS APPROVED TAPI TIDAK DAPAT MASUK BINANCE</b>\n\n"
                    f"💎 <b>Aset:</b> <code>{pair}</code> ({final_dir} {leverage_allocated}x)\n"
                    f"🛡️ <b>Keterangan:</b> {fail_detail}\n"
                    f"ℹ️ <b>Status:</b> Posisi <b>TIDAK DIBUKA</b> dan <b>TIDAK TERCATAT</b> di portofolio. Modal 100% aman dalam cash USDT."
                )
        else:
            reason_full = reject_reason_text or (com_res.get("portfolio_manager", {}).get("decision") if com_res else fc.get("final_reason", "")) or status
            _is_strict_no_trig = (
                bool(cfg.get("strict_quant_primary_only", False))
                and (
                    "Strict Quant Primary Meta-Labeling" in str(reason_full)
                    or (
                        str(setup).upper() == "NO_CLEAR_SETUP"
                        and str(fc.get("setup_name") or "").upper() == "QUANT_OBSERVATION_MODE"
                    )
                )
            )
            if _is_strict_no_trig:
                _mark_symbol_strict_hour_checked(pair)
            else:
                _mark_symbol_recent_reject(pair)
            reason_short = str(reason_full)[:70]
            print(f"REJECTED {sym}: {reason_short}...", flush=True)
            state["signals_rejected_count"] += 1
            _record_rejection_telemetry(pair or sym, status, reason_full, gate=_failed_gate or None)
            if not fc.get("_shadow_registered") and _entry_sig > 0 and _sl_sig > 0 and _tp2_sig > 0 and fc.get("direction") in ("LONG", "SHORT"):
                try:
                    from shadow.engine import ShadowEngine
                    _p_cal_sh = float(fc.get("calibrated_prob") or (float(conf or 50) / 100.0))
                    _mp_sh = (res.get("math_proof") if isinstance(res, dict) else None) or fc.get("math_proof") or {}
                    _reg_sh = (_mp_sh.get("statistical_regime") if isinstance(_mp_sh, dict) else None) or regime
                    ShadowEngine().register_candidate(
                        candidate={
                            "symbol": sym,
                            "strategy_id": _pod_id_scan,
                            "regime": _reg_sh,
                            "direction": fc.get("direction"),
                            "entry_price": _entry_sig,
                            "sl_price": _sl_sig,
                            "tp1_price": _tp1_sig,
                            "tp2_price": _tp2_sig,
                        },
                        ai_decision="SHADOW_DEMOTED" if status == "STRATEGY_DEMOTED_SHADOW_ONLY" else "SKIP",
                        p_cal=_p_cal_sh,
                    )
                except Exception as sh_exc:
                    logger.debug("ShadowEngine skipped record failed for %s: %s", sym, sh_exc)

    update_runtime_health(last_scan_ts=time.time())
    state["total_scans_done"] += 1
    state["last_scan_time"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    save_state()
    
    # Save universe state
    try:
        universe_data = {
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "universe_size": len(ranked),
            "scanned_this_cycle": len(scan_list),
            "approved_count": len(approved_signals),
            "approved_symbols": [s["symbol"] for s in approved_signals],
            "fx_rate": get_fx_info(),
            "config": cfg
        }
        atomic_write_json(UNIVERSE_FILE, universe_data)
    except Exception as uni_exc:
        logger.warning("Failed writing UNIVERSE_FILE: %s", uni_exc)
    
    # Feature #5: Stop spamming Telegram every 5 min with empty 0-approved cycles.
    # Send Telegram cycle summary only when at least 1 trade executed (empty cycles are inspectable via /why & Dashboard).
    if approved_signals:
        summary_msg = (
            f"📊 <b>PYROFUEL SCAN CYCLE #{state['total_scans_done']} COMPLETE</b>\n\n"
            f"🌐 Universe: {len(ranked)} pairs total (Binance Futures)\n"
            f"🔍 Scanned: {len(scan_list)} top actionable coins\n"
            f"✅ Executed: {len(approved_signals)}\n"
            f"❌ Filtered: {max(0, len(scan_list) - len(approved_signals))}\n"
            f"⚡ Leverage: FIXED 20x ISOLATED"
        )
        send_telegram(summary_msg)
    
    print(f"\n[FULL SCAN] Cycle complete. {len(approved_signals)} approved out of {len(scan_list)} scanned.", flush=True)
    print(f"[FULL SCAN] Next cycle in {state['scan_interval_sec']} seconds...", flush=True)


def _run_periodic_shadow_promotion(min_interval_sec: float = 3600.0) -> None:
    """Hourly maintenance: allow demoted SHADOW_ONLY strategies to graduate back to LIVE once statistical proof holds."""
    global _LAST_SHADOW_PROMOTE_TS
    now_p = time.time()
    if (now_p - _LAST_SHADOW_PROMOTE_TS) < float(min_interval_sec):
        return
    _LAST_SHADOW_PROMOTE_TS = now_p
    try:
        import shadow.promote as sp
        if hasattr(sp, "check_and_promote_shadow_strategies"):
            prom_res = sp.check_and_promote_shadow_strategies(results_dir=RESULTS_DIR, config=_get_config())
            if isinstance(prom_res, dict) and prom_res.get("promoted"):
                prom_strats = ", ".join(str(s) for s in prom_res["promoted"])
                print(f"[SHADOW PROMOTION] 🎓 Graduated strategy(ies) back to LIVE: {prom_strats}", flush=True)
                send_telegram(f"🎓 <b>[SHADOW PROMOTION]</b> Strategi <code>{prom_strats}</code> lulus bukti statistik dan kembali ke mode <b>LIVE</b>!")
            return
        # Graceful fallback when check_and_promote_shadow_strategies is not yet available
        if not os.path.exists(DEGRADED_STRAT_FILE) or not hasattr(sp, "evaluate_shadow_promotion"):
            return
        with get_file_lock(DEGRADED_STRAT_FILE):
            deg_map = read_json_safe(DEGRADED_STRAT_FILE, default={}, strict_on_corrupt=False, expected_type=dict) or {}
            promoted_list = []
            for sid, info in list(deg_map.items()):
                if not isinstance(info, dict) or not info.get("degraded"):
                    continue
                ev_p = sp.evaluate_shadow_promotion(sid)
                if isinstance(ev_p, dict) and ev_p.get("promote_to_live"):
                    deg_map.pop(sid, None)
                    promoted_list.append(sid)
            if promoted_list:
                atomic_write_json(DEGRADED_STRAT_FILE, deg_map)
                prom_strats = ", ".join(promoted_list)
                print(f"[SHADOW PROMOTION] 🎓 Graduated strategy(ies) back to LIVE: {prom_strats}", flush=True)
                send_telegram(f"🎓 <b>[SHADOW PROMOTION]</b> Strategi <code>{prom_strats}</code> lulus bukti statistik dan kembali ke mode <b>LIVE</b>!")
    except (ImportError, AttributeError):
        pass
    except Exception as sp_exc:
        logger.debug("Periodic shadow promotion check skipped: %s", sp_exc)


_LAST_RESMOM_CHECK_TS = 0.0


def _run_periodic_residual_momentum(
    guard: "dict | None" = None,
    bn_client=None,
    min_check_sec: float = 900.0,
    force: bool = False,
) -> "dict | None":
    """
    Engine #2 Scheduler (0-Beta 96H Residual Cross-Sectional Momentum, 7Y SR=+1.48 Maker / Combined +2.09).
    Throttled check every 15m; executes strictly 1x per 24h UTC rebalance:
      - Shadow Paper ($100 virtual) automatically when live equity < $60 (Rp 1jt) or panic/breaker active.
      - Live Binance Maker-First GTX + 15% emergency SL automatically once live equity >= $60 (Rp 1jt).
    """
    global _LAST_RESMOM_CHECK_TS
    now = time.time()
    if (not force) and (now - _LAST_RESMOM_CHECK_TS < min_check_sec):
        return None
    _LAST_RESMOM_CHECK_TS = now
    try:
        cfg = _get_config()
        rm_cfg = cfg.get("residual_momentum_engine") if isinstance(cfg.get("residual_momentum_engine"), dict) else {}
        if not bool(rm_cfg.get("enabled", False)):
            return None
        from strategies.residual_momentum_engine import ResidualMomentumManager

        state_p = os.path.join(RESULTS_DIR, "resmom_state.json")
        mgr = ResidualMomentumManager(config=cfg, state_path=state_p, persist=True)
        if (not force) and (not mgr.is_rebalance_due(now)):
            return None

        # Gather Engine #1 active CTA pairs so Engine #2 never collides on the same symbol
        cta_open = [
            str(p.get("binance_pair") or p.get("symbol", "").replace("-USD", "USDT")).upper()
            for p in _load_positions_safe(strict=False)
            if isinstance(p, dict) and str(p.get("status", "")).upper() == "OPEN"
        ]
        live_eq = float((guard or {}).get("live_equity", 0.0) or 0.0)
        work_eq = float((guard or {}).get("working_usdt", live_eq) or 0.0)
        panic_file = os.path.join(RESULTS_DIR, "panic_lock.json")
        p_data = read_json_safe(panic_file, default=None, strict_on_corrupt=False, expected_type=dict)
        panic_on = bool(isinstance(p_data, dict) and p_data.get("locked", False))
        brk_on = False
        try:
            brk_on = bool(load_hard_risk_engine(cfg).is_circuit_breaker_active(now))
        except Exception:
            brk_on = False
        shock_on = bool(
            _check_black_swan_shield_safe(
                cfg,
                bn_client=bn_client or get_binance_client(),
                allow_network=True,
                notify=True,
            ).get("active")
        )

        res = mgr.run_rebalance_cycle(
            live_equity_usdt=live_eq,
            working_equity_usdt=work_eq,
            exclude_symbols=cta_open,
            bn_client=bn_client or get_binance_client(),
            auto_execute_live=bool(cfg.get("auto_execute_on_binance", cfg.get("auto_execute", True))),
            panic_or_breaker_active=(panic_on or brk_on or shock_on),
            force=force,
            now_ts=now,
            notify_fn=send_telegram,
        )
        if isinstance(res, dict) and res.get("ran"):
            sh_r = res.get("shadow") or {}
            print(
                f"[ENGINE #2 RESMOM] ✅ Rebalance #{res.get('rebalance_count')} [{res.get('mode')}] | "
                f"L={len((res.get('target') or {}).get('longs') or [])} S={len((res.get('target') or {}).get('shorts') or [])} | "
                f"Shadow=${sh_r.get('new_equity_usdt', 100.0):.2f} ({sh_r.get('period_ret_pct', 0.0):+.2f}%)",
                flush=True,
            )
        return res
    except Exception as rm_exc:
        logger.warning("Engine #2 Residual Momentum rebalance skipped: %s", rm_exc)
        return None


def _ensure_numpy_available() -> bool:
    """Self-heal missing numpy on Termux (auto-fix broken mirror -> prebuilt python-numpy) or pip wheel."""
    try:
        import numpy  # noqa: F401
        return True
    except ImportError:
        pass
    import importlib
    import shutil
    import subprocess
    print("[BOOT] ⚠️ NumPy belum terinstall — mencoba auto-install prebuilt...", flush=True)
    prefix = os.environ.get("PREFIX", "")
    if "com.termux" in prefix and shutil.which("apt-get"):
        sources_list = os.path.join(prefix, "etc", "apt", "sources.list")
        chosen_dir = os.path.join(prefix, "etc", "termux", "chosen_mirrors")
        env_apt = dict(os.environ)
        env_apt["DEBIAN_FRONTEND"] = "noninteractive"
        for mirror in (
            "https://packages-cf.termux.dev/apt/termux-main",
            "https://grimler.se/termux/termux-main",
            "https://packages.termux.dev/apt/termux-main",
        ):
            try:
                with open(sources_list, "w", encoding="utf-8") as sf:
                    sf.write(f"deb {mirror} stable main\n")
                shutil.rmtree(chosen_dir, ignore_errors=True)
                upd = subprocess.run(["apt-get", "-o", "Acquire::ForceIPv4=true", "update", "-y"], env=env_apt, check=False, timeout=90)
                if upd.returncode != 0:
                    continue
                subprocess.run(
                    [
                        "apt-get", "-o", "Acquire::ForceIPv4=true", "install", "-y",
                        "-o", "Dpkg::Options::=--force-confdef", "-o", "Dpkg::Options::=--force-confold",
                        "python", "libopenblas", "python-numpy",
                    ],
                    env=env_apt,
                    check=False,
                    timeout=180,
                )
                importlib.invalidate_caches()
                import numpy  # noqa: F401
                print(f"[BOOT] ✅ NumPy {numpy.__version__} berhasil diinstall otomatis via {mirror}!", flush=True)
                return True
            except Exception:
                continue
        print("[BOOT] ❌ Gagal auto-install python-numpy dari mirror Termux (cek koneksi internet).", flush=True)
        return False

    try:
        subprocess.run([sys.executable, "-m", "pip", "install", "--only-binary=:all:", "-q", "numpy"], check=False, timeout=120)
        importlib.invalidate_caches()
        import numpy  # noqa: F401
        print(f"[BOOT] ✅ NumPy {numpy.__version__} berhasil diinstall otomatis!", flush=True)
        return True
    except Exception:
        print("[BOOT] ❌ Auto-install NumPy gagal.", flush=True)
        return False


def start_loop():
    """
    Main loop with two-tier scanning:
    1. Quick Screen every 60 seconds (technical only, no AI)
    2. Full AI Pipeline every 5 minutes (top 50 coins)
    3. Binance Futures execution on APPROVED signals
    """
    _ensure_numpy_available()
    # Single-instance OS process lock (prevents duplicate auto_trader.py daemons fighting over Binance orders!)
    _proc_lock_handle = None
    try:
        import state_io as _sio_lock
        if hasattr(_sio_lock, "acquire_process_lock"):
            _lock_path = os.path.join(RESULTS_DIR, "auto_trader.lock")
            _proc_lock_handle = _sio_lock.acquire_process_lock(_lock_path)
            if _proc_lock_handle is False or _proc_lock_handle is None:
                print(f"[LOCK] ⚠️ Another auto_trader.py instance already holds {_lock_path}. Exiting cleanly.", flush=True)
                return
    except Exception as _lock_exc:
        logger.warning("Single-instance process lock error (%s); aborting startup safely.", _lock_exc)
        print(f"[LOCK] ❌ Failed acquiring single-instance lock: {_lock_exc}", flush=True)
        return

    update_runtime_health(boot_ts=time.time())
    cfg = _get_config()
    auto_exec = cfg.get('auto_execute', cfg.get('auto_execute_on_binance', True))
    
    print(f"{'='*70}", flush=True)
    print(f"[*] PYROFUEL AUTONOMOUS CRYPTO FUTURES TRADER v3.0", flush=True)
    print(f"[*] 100% BINANCE FUTURES EXECUTION ENGINE", flush=True)
    print(f"[*] Margin: {cfg.get('margin_type', 'ISOLATED')} | Order: {cfg.get('order_type', 'MARKET')}", flush=True)
    print(f"[*] Leverage: {cfg.get('fixed_leverage', 12)}x {cfg.get('margin_type', 'ISOLATED')} (Turbo Kelly Auto-Gear) | Max SL: {cfg.get('max_sl_pct', 1.50)}%", flush=True)
    print(f"[*] Auto Execute: {auto_exec}", flush=True)
    # Start lightweight Termux-safe Continuous WS L2 + AggTrade + ForceOrder microstructure stream
    try:
        from data.stream import ensure_live_stream_started
        _boot_open = [
            str(p.get("binance_pair") or "").upper()
            for p in _load_positions_safe(strict=False)
            if str(p.get("status", "")).upper() == "OPEN" and p.get("binance_pair")
        ]
        ensure_live_stream_started(
            symbols=["BTCUSDT", "SOLUSDT", "SUIUSDT", "LTCUSDT", "LINKUSDT", "BNBUSDT"],
            active_position_symbols=_boot_open,
        )
        print("[WS-MICRO] 📡 Continuous L2 Orderbook + AggTrade + ForceOrder stream started (500ms Termux-safe).", flush=True)
    except Exception as _ws_boot_exc:
        logger.debug("WS microstructure daemon boot skipped: %s", _ws_boot_exc)
    print(f"[*] Quick Screen: Every 60 sec | Full AI: Every 5 min", flush=True)
    print(f"{'='*70}", flush=True)
    
    load_state()
    # Warm cached AIDecisionEngine outside _MONITOR_LOCK at startup
    try:
        _get_decide_engine()
    except Exception as _de_exc:
        logger.debug("Startup AIDecisionEngine warm-up skipped: %s", _de_exc)

    bn_client = get_binance_client()
    if bn_client:
        if hasattr(bn_client, "set_alert_callback"):
            bn_client.set_alert_callback(lambda key, msg: _alert_error_rate_limited(key, msg, cooldown_sec=300.0, level="warning"))
        # Eagerly populate exchangeInfo symbol filters before Scan #1 so real minNotional filtering is active immediately
        try:
            bn_client.get_symbol_filters("BTCUSDT")
        except Exception as _ex_warm_exc:
            logger.debug("Startup exchangeInfo warm-up skipped: %s", _ex_warm_exc)
        try:
            _start_realtime_ws_worker(bn_client)
        except Exception as ws_start_exc:
            logger.warning("Failed starting realtime WS worker: %s", ws_start_exc)
        try:
            bal = bn_client.get_balance()
            if isinstance(bal, dict) and not bal.get("isError") and "total_wallet_balance" in bal:
                update_runtime_health(last_api_ok_ts=time.time())
                usdt_bal = float(bal.get("total_wallet_balance", 0))
                avail_bal = float(bal.get("available_balance", usdt_bal))
                state["binance_wallet_balance_usdt"] = round(usdt_bal, 4)
                state["binance_available_balance_usdt"] = round(avail_bal, 4)
                save_state()
                print(f"[*] ✅ Binance Futures Engine LIVE! Wallet balance: ${usdt_bal:.2f} USDT (Available: ${avail_bal:.2f})", flush=True)
            else:
                if isinstance(bal, dict) and bal.get("isError"):
                    update_runtime_health(last_api_err_ts=time.time())
                usdt_bal = float(state.get("binance_wallet_balance_usdt", 0.0))
                print(f"[*] ✅ Binance Futures Engine Initialized (Cached Wallet: ${usdt_bal:.2f} USDT)", flush=True)
        except Exception as e:
            update_runtime_health(last_api_err_ts=time.time())
            logger.warning("Binance Futures startup check warning: %s", e)
            print(f"[*] ⚠️ Binance Futures check warning: {e}", flush=True)
    else:
        print(f"[*] ⚠️ Binance Futures not configured in .env", flush=True)

    hb_worker = HeartbeatWorker(interval_sec=30.0)
    hb_worker.start()

    last_full_scan = 0
    last_quick_scan = 0
    last_pause_monitor_ts = 0
    was_in_all_in_mode = False
    was_paused_by_user = not sync_control_flags_from_disk()
    if was_paused_by_user:
        print("[*] Autonomous trader is currently PAUSED (waiting for resume signal)...", flush=True)

    try:
        while True:
            try:
                is_active = sync_control_flags_from_disk()
                if not is_active:
                    if not was_paused_by_user:
                        was_paused_by_user = True
                        state["status"] = "PAUSED"
                        save_state()
                        print("[*] Autonomous trader PAUSED by user (active position SL supervision continues).", flush=True)
                    now_pause = time.time()
                    if now_pause - last_pause_monitor_ts >= 8:
                        last_pause_monitor_ts = now_pause
                        try:
                            guard = check_wallet_and_position_guard()
                            monitor_and_update_positions()
                            state["all_in_monitoring_mode"] = bool(guard.get("pause_scanning"))
                            state["all_in_focus_positions"] = [p.get("symbol") for p in guard.get("open_positions", [])]
                            save_state()
                        except Exception as pe:
                            _alert_error_rate_limited("PAUSE_MONITOR_ERR", f"Pause monitor error: {pe}", cooldown_sec=300.0, level="warning")
                            print(f"[PAUSE MONITOR NOTICE] {pe}", flush=True)
                    time.sleep(2)
                    continue
                elif was_paused_by_user:
                    was_paused_by_user = False
                    state["status"] = "RUNNING"
                    print("[*] Autonomous trader RESUMED by user! Triggering immediate scan cycle...", flush=True)
                    last_full_scan = 0
                    last_quick_scan = 0

                now = time.time()
                guard = check_wallet_and_position_guard()

                # Autonomous real-time position monitor (TP/SL/Trailing stop)
                try:
                    monitor_and_update_positions()
                except Exception as e:
                    _alert_error_rate_limited("MONITOR_LOOP_ERR", f"Position monitor error: {e}", cooldown_sec=180.0)
                    print(f"[-] Position monitor error: {e}", flush=True)

                # Feature #6a: Automated 00:00 WIB (17:00 UTC) Daily Performance & TCA Digest
                try:
                    now_wib = datetime.now(timezone.utc) + timedelta(hours=7)
                    wib_date_str = now_wib.strftime("%Y-%m-%d")
                    if now_wib.hour == 0 and now_wib.minute < 15 and state.get("last_daily_digest_wib_date") != wib_date_str:
                        import journal as _j_digest
                        rep_d = _j_digest.generate_daily_observability_report(window_hours=24)
                        txt_d = _j_digest.format_daily_telegram_report(rep_d)
                        if txt_d:
                            send_telegram(txt_d)
                        state["last_daily_digest_wib_date"] = wib_date_str
                        save_state()
                except Exception as dig_exc:
                    logger.debug("Daily WIB digest skipped: %s", dig_exc)

                # Hourly Shadow Strategy Graduation check (promotes eligible degraded strategies back to LIVE)
                _run_periodic_shadow_promotion(min_interval_sec=3600.0)

                # Engine #2 (0-Beta 96H Residual Cross-Sectional Momentum): 24H rebalance (Shadow <$60 -> Live >=$60)
                _run_periodic_residual_momentum(guard=guard, bn_client=bn_client, min_check_sec=900.0)

                # Feature #6b: Open-Position Latency / WS+REST Staleness Watchdog (>60s blackout while 20x open)
                if guard.get("open_positions"):
                    with _RUNTIME_HEALTH_LOCK:
                        h_snap = dict(_RUNTIME_HEALTH)
                    now_wd = time.time()
                    boot_age = now_wd - float(h_snap.get("boot_ts") or now_wd)
                    ws_age = now_wd - float(h_snap.get("ws_last_msg_ts") or 0.0)
                    api_age = now_wd - float(h_snap.get("last_api_ok_ts") or 0.0)
                    if boot_age > 90.0 and ws_age > 60.0 and api_age > 60.0:
                        open_syms_wd = ", ".join(str(p.get("symbol", "")) for p in guard.get("open_positions", []))
                        _alert_error_rate_limited(
                            "OPEN_POS_DATA_STALE",
                            f"WS ({ws_age:.0f}s) & Binance REST ({api_age:.0f}s) stale while 20x position open ({open_syms_wd})!",
                            cooldown_sec=180.0,
                            level="error",
                        )

                if guard["pause_scanning"]:
                    # === ALL-IN POSITION MONITORING ACTIVE ===
                    state["all_in_monitoring_mode"] = True
                    state["all_in_focus_positions"] = [p.get("symbol") for p in guard["open_positions"]]
                    state["all_in_reason"] = guard["reason"]
                    save_state()

                    if not was_in_all_in_mode:
                        was_in_all_in_mode = True
                        if guard.get("open_positions"):
                            syms = ", ".join([f"<code>{p.get('symbol')}</code>" for p in guard["open_positions"]])
                            send_telegram(
                                f"🛡️ <b>[AI SENTINEL] MODE ALL-IN MONITOR POSITION AKTIF!</b>\n\n"
                                f"💰 <b>Saldo Terpakai:</b> Saldo telah dialokasikan penuh ke posisi aktif (Sisa: ${guard['available_usdt']:.2f} USDT).\n"
                                f"💎 <b>Posisi Dikawal:</b> {syms}\n\n"
                                f"⏸️ <b>Scanner 524 Koin & 9 Agent Committee:</b> <b>DIHENTIKAN SEMENTARA</b>\n"
                                f"🎯 <i>Semua sumber daya AI kini 100% all-in mengawal posisi aktif secara real-time hingga Take Profit / Stop Loss tercapai!</i>"
                            )
                        print(f"\n[SENTINEL GUARD] 🛡️ {guard['reason']}", flush=True)

                    # In all-in mode, skip scanning! Focus 100% on the open position with <50ms WS wake-up.
                    _WS_WAKEUP_EVENT.wait(timeout=8)
                    _WS_WAKEUP_EVENT.clear()
                    continue

                else:
                    # === NORMAL SCANNING ACTIVE ===
                    if was_in_all_in_mode:
                        was_in_all_in_mode = False
                        state["all_in_monitoring_mode"] = False
                        state["all_in_focus_positions"] = []
                        save_state()
                        send_telegram(
                            f"🚀 <b>SCANNER AKTIF KEMBALI!</b>\n\n"
                            f"✅ Tidak ada posisi terbuka & seluruh Risk Guard aman.\n"
                            f"💰 <b>Saldo Tersedia:</b> ${guard['available_usdt']:.2f} USDT.\n\n"
                            f"🔄 <b>Scanner & Pipeline AI:</b> <b>KEMBALI AKTIF!</b>\n"
                            f"<i>Memulai pemindaian radar penuh untuk mencari setup peluang terbaik berikutnya...</i>"
                        )
                        print(f"\n[SENTINEL RESUME] 🚀 Guard bebas / posisi selesai. Melanjutkan full scan...", flush=True)
                        # Trigger scan immediately!
                        last_full_scan = 0
                        last_quick_scan = 0

                    # Quick screen every 60 seconds (or configured interval) — M16 Fix: timestamp AFTER completion
                    if time.time() - last_quick_scan >= state.get("quick_screen_interval_sec", 60):
                        try:
                            run_quick_screen()
                        except Exception as e:
                            _alert_error_rate_limited("QUICK_SCREEN_ERR", f"Quick screen error: {e}", cooldown_sec=300.0, level="warning")
                            print(f"[-] Quick screen error: {e}", flush=True)
                        last_quick_scan = time.time()

                    # Full AI scan every 5 minutes — M16 Fix: timestamp AFTER completion so long scans don't loop back-to-back
                    if time.time() - last_full_scan >= state.get("scan_interval_sec", 300):
                        try:
                            run_full_scan_cycle()
                        except Exception as e:
                            _alert_error_rate_limited("FULL_SCAN_ERR", f"Full scan error: {e}", cooldown_sec=300.0)
                            print(f"[-] Full scan error: {e}", flush=True)
                        last_full_scan = time.time()

                    _WS_WAKEUP_EVENT.wait(timeout=10)  # Wakes immediately on UserDataStream WS fill/algo event
                    _WS_WAKEUP_EVENT.clear()

            except KeyboardInterrupt:
                print("[*] Autonomous trader stopped by user.", flush=True)
                break
            except Exception as e:
                _alert_error_rate_limited("MAIN_LOOP_ERR", f"Main loop exception: {e}", cooldown_sec=300.0)
                print(f"[-] Main loop exception: {e}", flush=True)
                time.sleep(30)
    finally:
        hb_worker.stop(timeout=2.0)
        if _proc_lock_handle is not None:
            try:
                import state_io as _sio_rel
                if hasattr(_sio_rel, "release_process_lock"):
                    _sio_rel.release_process_lock(_proc_lock_handle)
                elif hasattr(_proc_lock_handle, "release"):
                    _proc_lock_handle.release()
                elif hasattr(_proc_lock_handle, "close"):
                    _proc_lock_handle.close()
            except Exception:
                pass

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--once":
        run_full_scan_cycle()
    elif len(sys.argv) > 1 and sys.argv[1] == "--quick":
        run_quick_screen()
    elif len(sys.argv) > 1 and sys.argv[1] == "--universe":
        summary = get_universe_summary()
        print(json.dumps(summary, indent=2, ensure_ascii=False))
    else:
        start_loop()
