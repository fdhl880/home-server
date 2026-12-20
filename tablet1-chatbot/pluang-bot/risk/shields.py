"""
===========================================================================
PYROFUEL INSTITUTIONAL SHIELDS v7.1 (ANTI-DECAY, CPPI & BLACK-SWAN DEFENSE)
===========================================================================
Provides 3 deterministic, zero-lookahead institutional risk shields:
  1. CPPI High-Water-Mark Drawdown Risk Damper (Ed Thorp / Ray Dalio):
       - DD < 15% from HWM  -> 1.00x risk (full Barbell sprint speed!)
       - DD >= 15% from HWM -> 0.50x risk (auto-halved during choppy streaks)
       - DD >= 30% from HWM -> 0.35x risk (survival gear)
       - Hysteresis: stays damped at Tier-1 until DD recovers < 10%.
  2. Portfolio Simultaneous Open-Risk Cap (default <= 22.0% total equity):
       - Sums remaining SL risk across all open Engine #1 CTA positions.
       - Positions whose SL is already locked at/above breakeven contribute 0%
         risk (automatically freeing portfolio budget for new winners!).
       - Caps new trade risk to remaining budget or rejects if budget < 1.0%,
         preventing a correlated 6-slot flash-crash wipeout.
  3. Real-Time BTC Black-Swan Shock Shield:
       - Freezes ALL new live entries (Engine #1 CTA + Engine #2 ResMom) for
         4 hours if BTC moves >= 3.0% in 15m OR >= 4.5% in 1h (including live
         forming flash candles), while keeping existing Binance hard SLs intact.
===========================================================================
"""
from __future__ import annotations

import logging
import math
import os
import time
from typing import Any, Dict, Iterable, Optional, Tuple

from state_io import atomic_write_json, get_file_lock, read_json_safe

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SHIELD_STATE_PATH = os.path.join(BASE_DIR, "results", "shield_state.json")

DEFAULT_SHIELD_CONFIG: Dict[str, Any] = {
    "enabled": True,
    "cppi_damper_enabled": True,
    "cppi_tier1_dd_pct": 15.0,
    "cppi_tier1_mult": 0.50,
    "cppi_tier2_dd_pct": 30.0,
    "cppi_tier2_mult": 0.35,
    "cppi_recovery_dd_pct": 10.0,
    "cppi_min_risk_pct": 1.0,
    "max_portfolio_open_risk_pct": 22.0,
    "black_swan_shield_enabled": True,
    "black_swan_btc_15m_pct": 3.0,
    "black_swan_btc_1h_pct": 4.5,
    "black_swan_cooldown_hours": 4.0,
}


def _extract_shield_cfg(config: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    out = dict(DEFAULT_SHIELD_CONFIG)
    if isinstance(config, dict):
        src = config.get("institutional_shields") if isinstance(config.get("institutional_shields"), dict) else config
        for k in out:
            if k in src and src[k] is not None:
                out[k] = src[k]
    return out


def _load_shield_state(state_path: Optional[str] = None) -> Dict[str, Any]:
    path = state_path or DEFAULT_SHIELD_STATE_PATH
    base = {
        "hwm_equity_usdt": 0.0,
        "cppi_damped_active": False,
        "cppi_tier": "NORMAL",
        "shock_until_ts": 0.0,
        "shock_reason": "",
        "shock_triggered_ts": 0.0,
        "updated_at": 0,
    }
    if not path or not os.path.exists(path):
        return base
    data = read_json_safe(path, default=None, strict_on_corrupt=False, expected_type=dict)
    if isinstance(data, dict):
        base.update(data)
    return base


def _save_shield_state(data: Dict[str, Any], state_path: Optional[str] = None) -> None:
    path = state_path or DEFAULT_SHIELD_STATE_PATH
    if not path:
        return
    payload = dict(data)
    payload["updated_at"] = int(time.time())
    with get_file_lock(path):
        atomic_write_json(path, payload, make_bak=True)


def evaluate_cppi_drawdown_damper(
    live_equity_usdt: float,
    hwm_equity_usdt: float,
    base_risk_pct: float,
    *,
    config: Optional[Dict[str, Any]] = None,
    state_path: Optional[str] = None,
    persist: bool = True,
) -> Dict[str, Any]:
    """
    CPPI High-Water-Mark Drawdown Risk Damper with recovery hysteresis.
    Preserves 100% sprint velocity when healthy (DD < 15%) and automatically cuts risk
    to 0.50x at -15% DD and 0.35x at -30% DD to crush Barbell ruin probability.
    """
    scfg = _extract_shield_cfg(config)
    base_r = max(0.25, float(base_risk_pct or 3.0))
    eq = max(0.0, float(live_equity_usdt or 0.0))

    if not (bool(scfg.get("enabled", True)) and bool(scfg.get("cppi_damper_enabled", True))) or eq <= 0.0:
        return {
            "active": False,
            "tier": "NORMAL",
            "multiplier": 1.0,
            "base_risk_pct": round(base_r, 3),
            "effective_risk_pct": round(base_r, 3),
            "dd_from_hwm_pct": 0.0,
            "hwm_equity_usdt": round(max(eq, float(hwm_equity_usdt or 0.0)), 4),
        }

    st = _load_shield_state(state_path) if persist else {
        "hwm_equity_usdt": 0.0,
        "cppi_damped_active": False,
        "cppi_tier": "NORMAL",
    }
    hwm = max(eq, float(hwm_equity_usdt or 0.0), float(st.get("hwm_equity_usdt") or 0.0))
    dd_pct = max(0.0, (hwm - eq) / max(hwm, 1e-9) * 100.0) if hwm > 0 else 0.0

    t1_dd = float(scfg["cppi_tier1_dd_pct"])
    t1_mult = float(scfg["cppi_tier1_mult"])
    t2_dd = float(scfg["cppi_tier2_dd_pct"])
    t2_mult = float(scfg["cppi_tier2_mult"])
    rec_dd = min(t1_dd, float(scfg["cppi_recovery_dd_pct"]))
    min_r = float(scfg["cppi_min_risk_pct"])
    prev_damped = bool(st.get("cppi_damped_active", False))

    if dd_pct >= t2_dd:
        tier, mult, damped = "TIER_2_SURVIVAL", t2_mult, True
    elif dd_pct >= t1_dd:
        tier, mult, damped = "TIER_1_HALF_RISK", t1_mult, True
    elif prev_damped and dd_pct >= rec_dd:
        tier, mult, damped = "TIER_1_RECOVERY_HOLD", t1_mult, True
    else:
        tier, mult, damped = "NORMAL", 1.0, False

    eff_r = round(max(min(base_r, min_r), base_r * mult), 3) if damped else round(base_r, 3)

    if persist and state_path is not None:
        st["hwm_equity_usdt"] = round(hwm, 4)
        st["cppi_damped_active"] = damped
        st["cppi_tier"] = tier
        _save_shield_state(st, state_path)
    elif persist:
        st["hwm_equity_usdt"] = round(hwm, 4)
        st["cppi_damped_active"] = damped
        st["cppi_tier"] = tier
        _save_shield_state(st, DEFAULT_SHIELD_STATE_PATH)

    return {
        "active": damped,
        "tier": tier,
        "multiplier": mult,
        "base_risk_pct": round(base_r, 3),
        "effective_risk_pct": eff_r,
        "dd_from_hwm_pct": round(dd_pct, 2),
        "hwm_equity_usdt": round(hwm, 4),
    }


def evaluate_portfolio_open_risk_cap(
    open_positions: Iterable[Dict[str, Any]],
    total_equity_usdt: float,
    proposed_risk_pct: float,
    *,
    config: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Cap total simultaneous open SL risk across all open Engine #1 CTA positions.
    Positions whose SL is already locked at/above breakeven contribute 0.0% open risk,
    freeing portfolio risk budget organically as winners advance past +1.5R!
    """
    scfg = _extract_shield_cfg(config)
    prop_r = max(0.25, float(proposed_risk_pct or 3.0))
    max_cap = float(scfg.get("max_portfolio_open_risk_pct", 22.0))
    eq = float(total_equity_usdt or 0.0)

    if not bool(scfg.get("enabled", True)) or max_cap <= 0.0 or eq <= 0.0:
        return {
            "allowed": True,
            "capped": False,
            "existing_open_risk_pct": 0.0,
            "remaining_budget_pct": max_cap,
            "effective_risk_pct": round(prop_r, 3),
            "max_portfolio_open_risk_pct": max_cap,
            "reason": "OK",
        }

    existing_risk_usd = 0.0
    for pos in (open_positions or ()):
        if not isinstance(pos, dict):
            continue
        direction = str(pos.get("direction", "")).upper().strip()
        entry = float(pos.get("entry_price") or 0.0)
        sl = float(pos.get("stop_loss") or pos.get("init_stop_loss") or 0.0)
        if entry <= 0.0 or sl <= 0.0 or direction not in ("LONG", "SHORT"):
            # Conservative fallback if live exchange summary lacks SL price: assume 3.5% SL on notional
            qty_fb = abs(float(pos.get("quantity") or pos.get("position_amount") or 0.0))
            ntl_fb = qty_fb * entry if (qty_fb > 0 and entry > 0) else (
                float(pos.get("position_size_usd") or pos.get("position_size_usdt") or 0.0)
                * float(pos.get("leverage") or 6.0)
            )
            if ntl_fb > 0:
                existing_risk_usd += ntl_fb * 0.035
            continue

        # Free-roll breakeven protection: if SL is already locked in profit/BE, remaining downside risk is 0!
        if (direction == "LONG" and sl >= entry) or (direction == "SHORT" and sl <= entry):
            continue

        qty = abs(float(pos.get("quantity") or pos.get("position_amount") or 0.0))
        if qty > 0:
            notional = qty * entry
        else:
            notional = float(pos.get("position_size_usd") or pos.get("position_size_usdt") or 0.0) * float(pos.get("leverage") or 6.0)
        if notional <= 0.0:
            continue
        sl_dist = abs(entry - sl) / entry
        existing_risk_usd += notional * sl_dist

    existing_risk_pct = (existing_risk_usd / eq) * 100.0
    remaining_pct = max(0.0, max_cap - existing_risk_pct)

    if remaining_pct < 1.0:
        return {
            "allowed": False,
            "capped": True,
            "existing_open_risk_pct": round(existing_risk_pct, 2),
            "remaining_budget_pct": round(remaining_pct, 2),
            "effective_risk_pct": 0.0,
            "max_portfolio_open_risk_pct": max_cap,
            "reason": f"REJECT_MAX_PORTFOLIO_OPEN_RISK ({existing_risk_pct:.1f}%/{max_cap:.0f}% terpakai)",
        }

    eff_r = round(min(prop_r, remaining_pct), 3)
    return {
        "allowed": True,
        "capped": eff_r < prop_r - 1e-6,
        "existing_open_risk_pct": round(existing_risk_pct, 2),
        "remaining_budget_pct": round(remaining_pct, 2),
        "effective_risk_pct": eff_r,
        "max_portfolio_open_risk_pct": max_cap,
        "reason": "CAPPED_TO_PORTFOLIO_BUDGET" if eff_r < prop_r - 1e-6 else "OK",
    }


def evaluate_btc_black_swan_shock(
    btc_15m_pct: Optional[float] = None,
    btc_1h_pct: Optional[float] = None,
    *,
    config: Optional[Dict[str, Any]] = None,
    state_path: Optional[str] = None,
    now_ts: Optional[float] = None,
    persist: bool = True,
) -> Dict[str, Any]:
    """
    Real-Time BTC Black-Swan Shock Shield.
    Freezes new live entries for `black_swan_cooldown_hours` (default 4h) if BTC
    suffers an instantaneous shock spike/crash (|15m| >= 3.0% or |1h| >= 4.5%).
    """
    scfg = _extract_shield_cfg(config)
    now = float(now_ts if now_ts is not None else time.time())
    if not (bool(scfg.get("enabled", True)) and bool(scfg.get("black_swan_shield_enabled", True))):
        return {"active": False, "triggered_now": False, "reason": "", "remaining_min": 0.0}

    st = _load_shield_state(state_path) if persist else {"shock_until_ts": 0.0, "shock_reason": ""}
    thr_15m = float(scfg["black_swan_btc_15m_pct"])
    thr_1h = float(scfg["black_swan_btc_1h_pct"])
    cd_sec = max(300.0, float(scfg["black_swan_cooldown_hours"]) * 3600.0)

    m15 = float(btc_15m_pct) if (btc_15m_pct is not None and math.isfinite(float(btc_15m_pct))) else 0.0
    m1h = float(btc_1h_pct) if (btc_1h_pct is not None and math.isfinite(float(btc_1h_pct))) else 0.0

    shock_reason = ""
    if abs(m15) >= thr_15m:
        shock_reason = f"BTC 15m flash-shock {m15:+.2f}% (batas ±{thr_15m:.1f}%)"
    elif abs(m1h) >= thr_1h:
        shock_reason = f"BTC 1h black-swan shock {m1h:+.2f}% (batas ±{thr_1h:.1f}%)"

    was_active = float(st.get("shock_until_ts") or 0.0) > now
    triggered_now = False
    if shock_reason:
        st["shock_until_ts"] = now + cd_sec
        st["shock_reason"] = shock_reason
        st["shock_triggered_ts"] = now
        triggered_now = not was_active
        if persist:
            _save_shield_state(st, state_path or DEFAULT_SHIELD_STATE_PATH)
    elif float(st.get("shock_until_ts") or 0.0) > 0.0 and float(st.get("shock_until_ts") or 0.0) <= now:
        st["shock_until_ts"] = 0.0
        st["shock_reason"] = ""
        if persist:
            _save_shield_state(st, state_path or DEFAULT_SHIELD_STATE_PATH)

    until_ts = float(st.get("shock_until_ts") or 0.0)
    active = until_ts > now
    rem_min = round(max(0.0, (until_ts - now) / 60.0), 1) if active else 0.0
    return {
        "active": active,
        "triggered_now": triggered_now,
        "reason": str(st.get("shock_reason") or "") if active else "",
        "remaining_min": rem_min,
        "shock_until_ts": until_ts,
        "btc_15m_pct": round(m15, 2),
        "btc_1h_pct": round(m1h, 2),
    }


_BTC_SHOCK_FETCH_CACHE: Dict[str, Any] = {"ts": 0.0, "m15": None, "m1h": None}


def fetch_live_btc_shock_moves(ttl_sec: float = 45.0) -> Tuple[Optional[float], Optional[float]]:
    """
    Fetch live BTCUSDT 15m and 1h intra-candle shock moves (including the LIVE forming
    candle so sudden flash crashes trigger immediately before candle close!).
    """
    now = time.time()
    if (now - float(_BTC_SHOCK_FETCH_CACHE.get("ts") or 0.0)) < ttl_sec and _BTC_SHOCK_FETCH_CACHE.get("m15") is not None:
        return _BTC_SHOCK_FETCH_CACHE["m15"], _BTC_SHOCK_FETCH_CACHE["m1h"]

    try:
        from market_data import get_binance_klines

        kl = get_binance_klines("BTCUSDT", interval="15m", limit=6, closed_only=False, check_freshness=False)
        if isinstance(kl, dict) and len(kl.get("closes") or []) >= 5:
            opens = kl.get("opens") or []
            closes = kl.get("closes") or []
            highs = kl.get("highs") or closes
            lows = kl.get("lows") or closes
            cur = float(closes[-1])
            o_15 = float(opens[-1]) if opens else float(closes[-2])
            c_1h = float(closes[-5])
            if cur > 0 and o_15 > 0 and c_1h > 0:
                # Use worst intra-bar shock excursion on current 15m bar vs open, preserving sign
                hi_ex = (float(highs[-1]) - o_15) / o_15 * 100.0
                lo_ex = (float(lows[-1]) - o_15) / o_15 * 100.0
                m15 = lo_ex if abs(lo_ex) >= abs(hi_ex) else hi_ex
                m1h = (cur - c_1h) / c_1h * 100.0
                _BTC_SHOCK_FETCH_CACHE.update({"ts": now, "m15": m15, "m1h": m1h})
                return m15, m1h
    except Exception as exc:
        logger.debug("fetch_live_btc_shock_moves skipped: %s", exc)
    return _BTC_SHOCK_FETCH_CACHE.get("m15"), _BTC_SHOCK_FETCH_CACHE.get("m1h")
