"""
===========================================================================
PYROFUEL AI GATEWAY v3.0 — TOKEN-AWARE MULTI-PROVIDER ROUTER (T2.1 & T2.2)
===========================================================================
Institutional Token-Aware AI Gateway:
- Multi-Provider Pool:
  * Groq (multi-key pool, dynamic model discovery via GET /openai/v1/models
    with mandatory User-Agent: PyrofuelQuantBot/3.0 to bypass Cloudflare 1010)
  * Google Gemini (gemini-2.5-flash, gemini-2.5-pro with native responseSchema)
  * Cerebras, Mistral, OpenRouter (:free), NVIDIA NIM
- Token Budget Ledger (results/ai_budget_ledger.json):
  * Tracks x-ratelimit-remaining-tokens, x-ratelimit-remaining-requests,
    x-ratelimit-reset-tokens, and daily 200,000 TPD per (provider, model, key_hash)
  * Classifies 429 TPD (exhausted until UTC reset) vs 429 RPM (short cooldown)
    vs 401/402/403 (invalid/unpaid key)
- Per-Candle Prompt Hash Cache:
  * Keyed on (symbol, tf, closed_bar_ts, strategy_id, stage)
  * Guarantees at most 1 AI call per setup per closed candle
- Enforced JSON Schema & Reasoning Sanitizer:
  * Strips <think>...</think> and markdown code fences
  * Strictly validates PRIMARY, AUDITOR, and EMERGENCY schemas
  * Performs 1x automatic repair retry on schema/parse errors
===========================================================================
"""
from __future__ import annotations

import hashlib
import json
import logging
import os
import re
import threading
import time
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional, Tuple

import requests
from state_io import atomic_write_json, read_json_safe

logger = logging.getLogger(__name__)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_LEDGER_PATH = os.path.join(BASE_DIR, "results", "ai_budget_ledger.json")
LEDGER_SCHEMA_VERSION = 2

MANDATORY_USER_AGENT = "PyrofuelQuantBot/3.0"
DEFAULT_GROQ_TPD_LIMIT = 200_000
DEFAULT_OVERALL_TIMEOUT_SEC = 45.0
DEFAULT_REQUEST_TIMEOUT_SEC = 15.0


def _utc_today_str(now_ts: Optional[float] = None) -> str:
    ts = now_ts if now_ts is not None else time.time()
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")


def _next_utc_midnight_ts(now_ts: Optional[float] = None) -> float:
    ts = now_ts if now_ts is not None else time.time()
    dt = datetime.fromtimestamp(ts, tz=timezone.utc)
    midnight = dt.replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight.timestamp() + 86400.0


def _hash_key(api_key: str) -> str:
    if not api_key:
        return "nokey"
    return hashlib.sha256(api_key.encode("utf-8")).hexdigest()[:10]


def _parse_reset_duration_sec(val: Optional[str], default_sec: float = 60.0) -> float:
    """
    Parse rate-limit reset strings like '12m34.5s', '2h10m', '45s', '1500ms', or numeric seconds.
    """
    if not val:
        return default_sec
    s = str(val).strip().lower()
    try:
        return max(1.0, float(s))
    except ValueError:
        pass

    if s.endswith("ms"):
        try:
            return max(0.5, float(s[:-2]) / 1000.0)
        except ValueError:
            return default_sec

    total = 0.0
    matched = False
    for num, unit in re.findall(r"(\d+(?:\.\d+)?)\s*([hms])", s):
        matched = True
        v = float(num)
        if unit == "h":
            total += v * 3600.0
        elif unit == "m":
            total += v * 60.0
        elif unit == "s":
            total += v
    return max(1.0, total) if matched else default_sec


def strip_reasoning_tags(raw_text: str) -> str:
    """
    Strip <think>...</think>, <reasoning>...</reasoning>, and markdown fences
    before JSON parsing. Handles both closed and truncated <think> blocks.
    """
    if not raw_text:
        return ""
    text = str(raw_text)
    # Remove closed <think>...</think> and <reasoning>...</reasoning>
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL | re.IGNORECASE)
    text = re.sub(r"<reasoning>.*?</reasoning>", "", text, flags=re.DOTALL | re.IGNORECASE)
    # If an unclosed <think> precedes a JSON object, strip up to the first '{' after it
    if re.search(r"<think>", text, flags=re.IGNORECASE):
        parts = re.split(r"<think>", text, flags=re.IGNORECASE)
        tail = parts[-1]
        brace_idx = tail.find("{")
        if brace_idx != -1:
            text = parts[0] + tail[brace_idx:]
        else:
            text = parts[0]

    # Strip markdown code blocks ```json ... ``` or ``` ... ```
    text = re.sub(r"```(?:json)?\s*(.*?)\s*```", r"\1", text, flags=re.DOTALL | re.IGNORECASE)
    text = text.strip()

    # Extract balanced outermost JSON object if extra prose wraps it
    start_idx = text.find("{")
    end_idx = text.rfind("}")
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        return text[start_idx : end_idx + 1].strip()
    return text


def validate_decision_schema(
    payload: Any, schema_type: str = "PRIMARY"
) -> Tuple[bool, str, Dict[str, Any]]:
    """
    Strictly validate and normalize structured AI JSON output.
    Supported schema_type:
      - "PRIMARY": Meta-labeling primary decision schema (T5.1)
      - "AUDITOR": Cross-model Red-Team risk auditor schema (T5.1)
      - "EMERGENCY": Intrabar thesis invalidation emergency review schema (T6.3)
    Returns (is_valid, error_msg, normalized_dict).
    """
    if not isinstance(payload, dict):
        return False, "Payload is not a JSON object (dict)", {}

    stype = schema_type.upper()

    if stype == "PRIMARY":
        required_keys = [
            "decision",
            "selected_strategy_id",
            "direction",
            "execution_style",
            "entry_price",
            "sl_price",
            "tp_price",
            "p_win_raw",
            "key_confluences",
            "primary_failure_mode",
            "reasoning_id",
        ]
        for k in required_keys:
            if k not in payload:
                return False, f"Missing required key: '{k}'", {}

        decision = str(payload.get("decision", "")).upper().strip()
        if decision not in ("TRADE", "SKIP"):
            return False, f"Invalid decision '{decision}', must be TRADE or SKIP", {}

        direction = str(payload.get("direction", "")).upper().strip()
        if direction not in ("LONG", "SHORT", "NONE"):
            return False, f"Invalid direction '{direction}', must be LONG, SHORT, or NONE", {}

        if decision == "TRADE" and direction not in ("LONG", "SHORT"):
            return False, "TRADE decision requires direction to be LONG or SHORT", {}

        exec_style = str(payload.get("execution_style", "MAKER_FIRST_GTX")).upper().strip()
        if exec_style not in ("MAKER_FIRST_GTX", "IMMEDIATE_IOC"):
            return False, f"Invalid execution_style '{exec_style}'", {}

        try:
            entry_price = float(payload["entry_price"])
            sl_price = float(payload["sl_price"])
            tp_price = float(payload["tp_price"])
            p_win_raw = float(payload["p_win_raw"])
        except (TypeError, ValueError) as exc:
            return False, f"Numeric conversion error: {exc}", {}

        # Normalize percentage if model output 0..100 instead of 0..1, or reject out-of-range
        if not (0.0 <= p_win_raw <= 1.0):
            return False, f"p_win_raw={p_win_raw} out of [0.0, 1.0] range", {}

        if decision == "TRADE":
            if entry_price <= 0 or sl_price <= 0 or tp_price <= 0:
                return False, "TRADE decision requires positive entry_price, sl_price, and tp_price", {}
            if direction == "LONG" and not (sl_price < entry_price < tp_price):
                return False, f"Invalid LONG price ordering: SL({sl_price}) < Entry({entry_price}) < TP({tp_price}) required", {}
            if direction == "SHORT" and not (tp_price < entry_price < sl_price):
                return False, f"Invalid SHORT price ordering: TP({tp_price}) < Entry({entry_price}) < SL({sl_price}) required", {}

        confluences = payload.get("key_confluences")
        if not isinstance(confluences, list):
            return False, "key_confluences must be a JSON array of strings", {}

        reasoning_id = str(payload.get("reasoning_id", "")).strip()
        if not reasoning_id:
            return False, "reasoning_id cannot be empty", {}

        normalized = {
            "decision": decision,
            "selected_strategy_id": str(payload.get("selected_strategy_id", "")).strip(),
            "direction": direction,
            "execution_style": exec_style,
            "entry_price": entry_price,
            "sl_price": sl_price,
            "tp_price": tp_price,
            "p_win_raw": p_win_raw,
            "key_confluences": [str(x) for x in confluences],
            "primary_failure_mode": str(payload.get("primary_failure_mode", "")).strip(),
            "reasoning_id": reasoning_id,
        }
        return True, "", normalized

    elif stype == "AUDITOR":
        for k in ("verdict", "p_win_audit", "fatal_flaws", "audit_reasoning_id"):
            if k not in payload:
                return False, f"Missing required AUDITOR key: '{k}'", {}
        verdict = str(payload.get("verdict", "")).upper().strip()
        if verdict not in ("APPROVE", "VETO"):
            return False, f"Invalid auditor verdict '{verdict}', must be APPROVE or VETO", {}
        try:
            p_win_audit = float(payload["p_win_audit"])
        except (TypeError, ValueError) as exc:
            return False, f"Invalid p_win_audit: {exc}", {}
        if not (0.0 <= p_win_audit <= 1.0):
            return False, f"p_win_audit={p_win_audit} out of [0.0, 1.0]", {}
        flaws = payload.get("fatal_flaws")
        if not isinstance(flaws, list):
            return False, "fatal_flaws must be a list", {}
        normalized = {
            "verdict": verdict,
            "p_win_audit": p_win_audit,
            "fatal_flaws": [str(x) for x in flaws],
            "audit_reasoning_id": str(payload.get("audit_reasoning_id", "")).strip(),
        }
        return True, "", normalized

    elif stype == "EMERGENCY":
        for k in ("action", "p_survive_ai", "reasoning_id"):
            if k not in payload:
                return False, f"Missing required EMERGENCY key: '{k}'", {}
        action = str(payload.get("action", "")).upper().strip()
        if action not in ("ABORT_THESIS_SCRATCH", "HOLD_POSITION"):
            return False, f"Invalid emergency action '{action}'", {}
        try:
            p_survive_ai = float(payload["p_survive_ai"])
        except (TypeError, ValueError) as exc:
            return False, f"Invalid p_survive_ai: {exc}", {}
        if not (0.0 <= p_survive_ai <= 1.0):
            return False, f"p_survive_ai={p_survive_ai} out of [0.0, 1.0]", {}
        normalized = {
            "action": action,
            "p_survive_ai": p_survive_ai,
            "reasoning_id": str(payload.get("reasoning_id", "")).strip(),
        }
        return True, "", normalized

    return False, f"Unknown schema_type '{schema_type}'", {}


def classify_http_error(
    status_code: int, body_text: str, headers: Optional[Dict[str, str]] = None
) -> Tuple[str, float]:
    """
    Classify provider HTTP errors into:
      - ("EXHAUSTED_TPD", reset_epoch_ts)
      - ("COOLDOWN_RPM", cooldown_until_ts)
      - ("INVALID_OR_UNPAID", cooldown_until_ts)
      - ("TRANSIENT_ERROR", cooldown_until_ts)
    """
    now = time.time()
    hdrs = {k.lower(): v for k, v in (headers or {}).items()}
    low_body = (body_text or "").lower()

    if status_code in (401, 402):
        return "INVALID_OR_UNPAID", now + 86400.0

    if status_code == 403:
        # H8 Fix: Distinguish permanent auth/billing/region 403 from transient Cloudflare/WAF 403
        perm_403_markers = ("invalid api key", "unauthorized", "billing", "payment", "deactivated", "suspended", "permission denied")
        if any(m in low_body for m in perm_403_markers):
            return "INVALID_OR_UNPAID", now + 86400.0
        return "TRANSIENT_ERROR", now + 300.0

    if status_code == 404:
        return "MODEL_NOT_FOUND", now + 1800.0

    if status_code == 400:
        return "BAD_REQUEST_COOLDOWN", now + 600.0

    if status_code == 429:
        # Check if TPD (Tokens Per Day) or daily quota exhausted
        is_tpd = any(
            marker in low_body
            for marker in (
                "tokens per day",
                "(tpd)",
                "tpd",
                "daily limit",
                "requests per day",
                "(rpd)",
                "quota exceeded for the day",
                "per day",
            )
        )
        if is_tpd:
            reset_tok = hdrs.get("x-ratelimit-reset-tokens") or hdrs.get("x-ratelimit-reset-requests")
            if reset_tok:
                dur = _parse_reset_duration_sec(reset_tok, default_sec=_next_utc_midnight_ts(now) - now)
                # Ensure TPD lock lasts at least 5 minutes or until UTC midnight
                return "EXHAUSTED_TPD", max(now + dur, _next_utc_midnight_ts(now))
            return "EXHAUSTED_TPD", _next_utc_midnight_ts(now)

        # Otherwise 429 RPM / TPM short cooldown
        retry_after = (
            hdrs.get("retry-after")
            or hdrs.get("x-ratelimit-reset-requests")
            or hdrs.get("x-ratelimit-reset-tokens")
        )
        wait_sec = _parse_reset_duration_sec(retry_after, default_sec=30.0)
        return "COOLDOWN_RPM", now + min(wait_sec, 300.0)

    return "TRANSIENT_ERROR", now + 15.0


def _infer_model_family(model_name: str) -> str:
    m = (model_name or "").lower()
    if "qwen" in m:
        return "qwen"
    if "llama" in m:
        return "llama"
    if "deepseek" in m:
        return "deepseek"
    if "gemini" in m:
        return "gemini"
    if "mistral" in m or "mixtral" in m:
        return "mistral"
    if "gemma" in m:
        return "gemma"
    return m.split("/")[0] if "/" in m else m


class AIGateway:
    """
    Multi-Provider Token-Aware AI Gateway (T2.1 & T2.2).
    """

    PROVIDER_CONFIGS = {
        "groq": {
            "chat_url": "https://api.groq.com/openai/v1/chat/completions",
            "models_url": "https://api.groq.com/openai/v1/models",
            "default_models": [
                "llama-3.3-70b-versatile",
                "meta-llama/llama-4-scout-17b-16e-instruct",
                "qwen/qwen3-32b",
                "openai/gpt-oss-120b",
            ],
            "tpd_limit": DEFAULT_GROQ_TPD_LIMIT,
            "env_keys": ("GROQ_API_KEYS", "GROQ_API_KEY"),
        },
        "gemini": {
            "chat_url_template": "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            "default_models": ["gemini-2.5-flash", "gemini-2.0-flash"],
            "tpd_limit": 1_000_000,
            "env_keys": ("GEMINI_API_KEYS", "GEMINI_API_KEY", "GOOGLE_API_KEY"),
        },
        "deepseek": {
            "chat_url": "https://api.deepseek.com/chat/completions",
            "default_models": ["deepseek-chat"],
            "tpd_limit": 500_000,
            "env_keys": ("DEEPSEEK_API_KEYS", "DEEPSEEK_API_KEY"),
        },
        "cerebras": {
            "chat_url": "https://api.cerebras.ai/v1/chat/completions",
            "default_models": ["llama-3.3-70b", "qwen-3-32b"],
            "tpd_limit": 500_000,
            "env_keys": ("CEREBRAS_API_KEYS", "CEREBRAS_API_KEY"),
        },
        "mistral": {
            "chat_url": "https://api.mistral.ai/v1/chat/completions",
            "default_models": ["mistral-small-latest"],
            "tpd_limit": 500_000,
            "env_keys": ("MISTRAL_API_KEYS", "MISTRAL_API_KEY"),
        },
        "openrouter": {
            "chat_url": "https://openrouter.ai/api/v1/chat/completions",
            "models_url": "https://openrouter.ai/api/v1/models",
            "default_models": [
                "meta-llama/llama-3.3-70b-instruct:free",
                "qwen/qwen3-235b-a22b:free",
                "deepseek/deepseek-r1-0528:free",
                "google/gemma-3-27b-it:free",
                "mistralai/mistral-small-3.1-24b-instruct:free",
            ],
            "tpd_limit": 300_000,
            "env_keys": ("OPENROUTER_API_KEYS", "OPENROUTER_API_KEY"),
        },
        "nvidia": {
            "chat_url": "https://integrate.api.nvidia.com/v1/chat/completions",
            "default_models": ["meta/llama-3.3-70b-instruct"],
            "tpd_limit": 500_000,
            "env_keys": ("NVIDIA_API_KEYS", "NVIDIA_API_KEY"),
        },
    }

    def __init__(
        self,
        ledger_path: Optional[str] = None,
        provider_keys: Optional[Dict[str, List[str]]] = None,
        http_client: Optional[Any] = None,
        discover_groq_models: bool = False,
        persist_ledger: bool = True,
    ):
        self.ledger_path = ledger_path or DEFAULT_LEDGER_PATH
        self.persist_ledger = persist_ledger
        self._lock = threading.RLock()
        self.session = http_client or requests.Session()
        if hasattr(self.session, "headers") and isinstance(self.session.headers, dict):
            self.session.headers.update({"User-Agent": MANDATORY_USER_AGENT})

        self._explicit_keys = provider_keys
        self._env_path = os.path.join(BASE_DIR, ".env")
        self._env_mtime = 0.0
        self._discover_groq_models = bool(discover_groq_models)
        if self._explicit_keys is None:
            self._sync_env_file_into_os()

        self.provider_keys: Dict[str, List[str]] = self._load_provider_keys(self._explicit_keys)
        self.provider_models: Dict[str, List[str]] = {
            p: list(cfg["default_models"]) for p, cfg in self.PROVIDER_CONFIGS.items()
        }

        self.ledger: Dict[str, Any] = {
            "schema_version": LEDGER_SCHEMA_VERSION,
            "utc_date": _utc_today_str(),
            "buckets": {},
            "total_calls_today": 0,
            "total_tokens_today": 0,
        }
        self._load_ledger()

        # Per-candle prompt cache: (symbol, tf, closed_bar_ts, strategy_id, stage) -> response dict
        self._candle_cache: Dict[Tuple[str, ...], Dict[str, Any]] = {}

        self._or_models_discovered_ts: float = 0.0
        if discover_groq_models and self.provider_keys.get("groq"):
            self.discover_groq_models()
        if discover_groq_models and self.provider_keys.get("openrouter"):
            self.discover_openrouter_free_models()

    def _sync_env_file_into_os(self) -> bool:
        """Reload pluang-bot/.env if its mtime advanced (supports runtime +ADD API KEY hot-reload)."""
        if self._explicit_keys is not None or not os.path.exists(self._env_path):
            return False
        try:
            mt = os.path.getmtime(self._env_path)
            if mt <= self._env_mtime:
                return False
            with open(self._env_path, "r", encoding="utf-8") as f:
                for line in f:
                    s = line.strip()
                    if s and not s.startswith("#") and "=" in s:
                        k, v = s.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip('"').strip("'")
                        if k:
                            os.environ[k] = v
            self._env_mtime = mt
            return True
        except Exception:
            return False

    def refresh_keys_if_env_changed(self) -> None:
        if self._explicit_keys is not None:
            return
        with self._lock:
            if self._sync_env_file_into_os():
                prev_groq = len(self.provider_keys.get("groq", []))
                self.provider_keys = self._load_provider_keys(None)
                if self._discover_groq_models and len(self.provider_keys.get("groq", [])) > prev_groq:
                    try:
                        self.discover_groq_models()
                    except Exception:
                        pass

    def _load_provider_keys(
        self, explicit_keys: Optional[Dict[str, List[str]]] = None
    ) -> Dict[str, List[str]]:
        pool: Dict[str, List[str]] = {p: [] for p in self.PROVIDER_CONFIGS}
        if explicit_keys is not None:
            for p, keys in explicit_keys.items():
                if p in pool and keys:
                    pool[p].extend([k.strip() for k in keys if k and k.strip()])
            return pool

        def _append_key(target_provider: str, raw_key: str) -> None:
            clean = raw_key.strip().strip('"').strip("'")
            if not clean:
                return
            # Auto-rescue misfiled provider keys written by legacy callers
            if clean.startswith("AQ."):
                return
            if clean.startswith("AIza"):
                dest = "gemini"
            elif clean.startswith("sk-or-"):
                dest = "openrouter"
            elif clean.startswith("gsk_"):
                dest = "groq"
            else:
                dest = target_provider
            if dest in pool and clean not in pool[dest]:
                pool[dest].append(clean)

        for p, cfg in self.PROVIDER_CONFIGS.items():
            for env_name in cfg["env_keys"]:
                raw = os.environ.get(env_name, "")
                if raw:
                    for part in raw.split(","):
                        _append_key(p, part)
            # Also check numbered keys like GROQ_API_KEY_1, GROQ_API_KEY_2, etc.
            base_env = cfg["env_keys"][-1]
            for idx in range(1, 10):
                numbered = os.environ.get(f"{base_env}_{idx}", "")
                if numbered:
                    _append_key(p, numbered)
        return pool

    def _bucket_id(self, provider: str, model: str, api_key: str) -> str:
        return f"{provider}:{model}:{_hash_key(api_key)}"

    def _ensure_utc_day_current(self, now_ts: Optional[float] = None) -> None:
        today = _utc_today_str(now_ts)
        if self.ledger.get("utc_date") != today:
            self.ledger = {
                "schema_version": LEDGER_SCHEMA_VERSION,
                "utc_date": today,
                "buckets": {},
                "total_calls_today": 0,
                "total_tokens_today": 0,
            }
            self._save_ledger()

    def _load_ledger(self) -> None:
        if not self.persist_ledger or not self.ledger_path:
            return
        try:
            data = read_json_safe(
                self.ledger_path,
                default=None,
                strict_on_corrupt=False,
                expected_type=dict,
            )
            if isinstance(data, dict) and data.get("utc_date") == _utc_today_str():
                schema_ver = int(data.get("schema_version") or 1)
                if schema_ver < LEDGER_SCHEMA_VERSION:
                    # Auto-clear stale error cooldowns from older AI gateway builds on upgrade
                    for _bid, b in (data.get("buckets") or {}).items():
                        if isinstance(b, dict) and b.get("status") != "EXHAUSTED_TPD":
                            b["status"] = "ACTIVE"
                            b["cooldown_until"] = 0.0
                            b["last_error"] = None
                    data["schema_version"] = LEDGER_SCHEMA_VERSION
                    self.ledger = data
                    self._save_ledger()
                else:
                    self.ledger = data
        except Exception as exc:
            logger.warning("Failed to load AI budget ledger %s: %s", self.ledger_path, exc)

    def _save_ledger(self) -> None:
        if not self.persist_ledger or not self.ledger_path:
            return
        try:
            if not atomic_write_json(self.ledger_path, self.ledger, make_bak=True):
                logger.warning("Failed to persist AI budget ledger atomically to %s", self.ledger_path)
        except Exception as exc:
            logger.warning("Error persisting AI budget ledger %s: %s", self.ledger_path, exc)

    def _get_bucket(self, provider: str, model: str, api_key: str) -> Dict[str, Any]:
        bid = self._bucket_id(provider, model, api_key)
        buckets = self.ledger.setdefault("buckets", {})
        if bid not in buckets:
            tpd_limit = self.PROVIDER_CONFIGS.get(provider, {}).get("tpd_limit", DEFAULT_GROQ_TPD_LIMIT)
            buckets[bid] = {
                "provider": provider,
                "model": model,
                "key_hash": _hash_key(api_key),
                "status": "ACTIVE",
                "tokens_used_today": 0,
                "tpd_limit": tpd_limit,
                "remaining_tokens_header": None,
                "remaining_requests_header": None,
                "cooldown_until": 0.0,
                "calls_today": 0,
                "last_error": None,
            }
        return buckets[bid]

    def is_bucket_available(
        self, provider: str, model: str, api_key: str, estimated_tokens: int = 1200, now_ts: Optional[float] = None
    ) -> bool:
        now = now_ts if now_ts is not None else time.time()
        with self._lock:
            self._ensure_utc_day_current(now)
            b = self._get_bucket(provider, model, api_key)
            status = b.get("status", "ACTIVE")
            cooldown_until = float(b.get("cooldown_until", 0.0))

            if status == "INVALID_OR_UNPAID":
                if cooldown_until <= 0.0 or cooldown_until > now:
                    return False
                b["status"] = "ACTIVE"
                b["cooldown_until"] = 0.0

            if cooldown_until > now:
                return False
            elif status in ("EXHAUSTED_TPD", "COOLDOWN_RPM", "TRANSIENT_ERROR", "MODEL_NOT_FOUND", "BAD_REQUEST_COOLDOWN") and cooldown_until <= now:
                # Cooldown expired
                b["status"] = "ACTIVE"
                b["cooldown_until"] = 0.0

            # Check TPD ledger limit
            used = int(b.get("tokens_used_today", 0))
            tpd_limit = int(b.get("tpd_limit", DEFAULT_GROQ_TPD_LIMIT))
            if used + estimated_tokens > tpd_limit:
                b["status"] = "EXHAUSTED_TPD"
                b["cooldown_until"] = _next_utc_midnight_ts(now)
                self._save_ledger()
                return False

            return True

    def update_from_headers_and_usage(
        self,
        provider: str,
        model: str,
        api_key: str,
        headers: Optional[Dict[str, str]],
        tokens_used: int,
        now_ts: Optional[float] = None,
    ) -> None:
        now = now_ts if now_ts is not None else time.time()
        hdrs = {k.lower(): v for k, v in (headers or {}).items()}
        with self._lock:
            self._ensure_utc_day_current(now)
            b = self._get_bucket(provider, model, api_key)
            b["tokens_used_today"] = int(b.get("tokens_used_today", 0)) + int(tokens_used)
            b["calls_today"] = int(b.get("calls_today", 0)) + 1
            self.ledger["total_tokens_today"] = int(self.ledger.get("total_tokens_today", 0)) + int(tokens_used)
            self.ledger["total_calls_today"] = int(self.ledger.get("total_calls_today", 0)) + 1

            rem_tok = hdrs.get("x-ratelimit-remaining-tokens")
            if rem_tok is not None:
                try:
                    rem_tok_int = int(float(rem_tok))
                    b["remaining_tokens_header"] = rem_tok_int
                    if rem_tok_int < 500:
                        reset_str = hdrs.get("x-ratelimit-reset-tokens")
                        dur = _parse_reset_duration_sec(reset_str, default_sec=30.0)
                        b["status"] = "COOLDOWN_RPM"
                        b["cooldown_until"] = now + dur
                except ValueError:
                    pass

            rem_req = hdrs.get("x-ratelimit-remaining-requests")
            if rem_req is not None:
                try:
                    rem_req_int = int(float(rem_req))
                    b["remaining_requests_header"] = rem_req_int
                    if rem_req_int <= 0:
                        reset_str = hdrs.get("x-ratelimit-reset-requests")
                        dur = _parse_reset_duration_sec(reset_str, default_sec=60.0)
                        b["status"] = "COOLDOWN_RPM"
                        b["cooldown_until"] = now + dur
                except ValueError:
                    pass

            if b["tokens_used_today"] >= int(b.get("tpd_limit", DEFAULT_GROQ_TPD_LIMIT)):
                b["status"] = "EXHAUSTED_TPD"
                b["cooldown_until"] = _next_utc_midnight_ts(now)

            self._save_ledger()

    def mark_bucket_error(
        self,
        provider: str,
        model: str,
        api_key: str,
        status_code: int,
        body_text: str,
        headers: Optional[Dict[str, str]] = None,
        now_ts: Optional[float] = None,
    ) -> str:
        now = now_ts if now_ts is not None else time.time()
        err_class, until_ts = classify_http_error(status_code, body_text, headers)
        with self._lock:
            self._ensure_utc_day_current(now)
            b = self._get_bucket(provider, model, api_key)
            b["status"] = err_class
            b["cooldown_until"] = until_ts
            b["last_error"] = f"HTTP {status_code}: {body_text[:200]}"
            self._save_ledger()
        return err_class

    def discover_groq_models(self) -> List[str]:
        """
        Discover active Groq models via GET https://api.groq.com/openai/v1/models
        with mandatory User-Agent: PyrofuelQuantBot/3.0 (prevents Cloudflare 1010).
        Iterates across all configured Groq API keys if an earlier key fails.
        """
        keys = self.provider_keys.get("groq", [])
        if not keys:
            return self.provider_models["groq"]

        allow_tags = ("llama-3.3", "llama-4", "qwen", "gpt-oss", "deepseek", "llama-3.1", "gemma")
        excl_tags = (
            "whisper", "guard", "safeguard", "tts", "orpheus",
            "playai", "allam", "compound", "prompt-guard", "vision-preview",
        )

        last_err = None
        for idx, api_key in enumerate(keys):
            key_tag = _hash_key(api_key)
            headers = {
                "Authorization": f"Bearer {api_key}",
                "User-Agent": MANDATORY_USER_AGENT,
                "Accept": "application/json",
            }
            try:
                resp = self.session.get(
                    self.PROVIDER_CONFIGS["groq"]["models_url"],
                    headers=headers,
                    timeout=6.0,
                )
                if resp.status_code == 200:
                    data = resp.json()
                    models_raw = [m.get("id", "") for m in data.get("data", []) if m.get("id")]
                    preferred = [
                        m
                        for m in self.PROVIDER_CONFIGS["groq"]["default_models"]
                        if m in models_raw
                    ]
                    for m in models_raw:
                        ml = m.lower()
                        if m not in preferred and any(tag in ml for tag in allow_tags):
                            if not any(bad in ml for bad in excl_tags):
                                preferred.append(m)
                    if preferred:
                        self.provider_models["groq"] = preferred
                        return self.provider_models["groq"]
                    last_err = f"No eligible chat models returned for key#{idx + 1} ({key_tag})"
                    logger.warning("Groq model discovery returned no eligible models for key %s", key_tag)
                else:
                    last_err = f"HTTP {resp.status_code} on key#{idx + 1} ({key_tag})"
                    logger.warning(
                        "Groq model discovery failed on key %s (HTTP %s); trying next key.",
                        key_tag,
                        resp.status_code,
                    )
            except Exception as exc:
                last_err = f"{type(exc).__name__}: {exc}"
                logger.warning(
                    "Groq model discovery error on key %s (%s); trying next key.",
                    key_tag,
                    exc,
                )

        if last_err:
            logger.warning(
                "Groq model discovery exhausted all %d key(s) (%s); keeping default models %s.",
                len(keys),
                last_err,
                self.provider_models["groq"],
            )
        return self.provider_models["groq"]

    def discover_openrouter_free_models(self, max_models: int = 6) -> List[str]:
        """Discover live OpenRouter ':free' models (cached 6h) so deprecated slugs never cause 404."""
        now = time.time()
        if self._or_models_discovered_ts > 0 and (now - self._or_models_discovered_ts) < 6 * 3600:
            return self.provider_models["openrouter"]
        try:
            resp = self.session.get(
                self.PROVIDER_CONFIGS["openrouter"]["models_url"],
                headers={"User-Agent": MANDATORY_USER_AGENT, "Accept": "application/json"},
                timeout=8.0,
            )
            if resp.status_code == 200:
                data = resp.json()
                pref_order = (
                    "llama-3.3-70b", "qwen3-235b", "qwen3", "deepseek-r1", "deepseek-chat",
                    "deepseek", "gemma-3-27b", "mistral-small", "gpt-oss-120b",
                    "llama-4", "gemma", "mistral", "llama",
                )
                excl = (
                    "safety", "guard", "code", "embed", "whisper", "tts",
                    "1.7b", "flint", "note-preview", "allam",
                )
                ids = [
                    str(m.get("id", ""))
                    for m in (data.get("data") or [])
                    if str(m.get("id", "")).endswith(":free")
                    and not any(x in str(m.get("id", "")).lower() for x in excl)
                ]
                def _or_rank(mid: str) -> int:
                    ml = mid.lower()
                    for idx, tag in enumerate(pref_order):
                        if tag in ml:
                            return idx
                    return len(pref_order)
                ids.sort(key=_or_rank)
                if ids:
                    self.provider_models["openrouter"] = ids[:max_models]
                    self._or_models_discovered_ts = now
            else:
                logger.warning("OpenRouter model discovery returned HTTP %s; keeping defaults.", resp.status_code)
        except Exception as exc:
            logger.warning("OpenRouter model discovery failed (%s); keeping defaults.", exc)
        return self.provider_models["openrouter"]

    def _build_candidate_routes(
        self,
        exclude_provider: Optional[str] = None,
        exclude_model_family: Optional[str] = None,
        estimated_tokens: int = 1200,
    ) -> List[Tuple[str, str, str]]:
        """
        Return ordered list of available (provider, model, api_key) routes.
        If exclude_provider / exclude_model_family are set (e.g. for Cross-Model Red-Team Auditor),
        prioritizes routes from a different model family/provider first.
        """
        self.refresh_keys_if_env_changed()
        primary_routes: List[Tuple[str, str, str]] = []
        fallback_routes: List[Tuple[str, str, str]] = []

        for provider in ("groq", "gemini", "deepseek", "cerebras", "mistral", "openrouter", "nvidia"):
            keys = self.provider_keys.get(provider, [])
            models = self.provider_models.get(provider, [])
            for model in models:
                family = _infer_model_family(model)
                for key in keys:
                    if not self.is_bucket_available(provider, model, key, estimated_tokens=estimated_tokens):
                        continue
                    # H8 Fix: Honor exclude_provider independently of exclude_model_family
                    is_excluded = bool(
                        (exclude_provider and provider == exclude_provider)
                        or (exclude_model_family and family == exclude_model_family)
                    )
                    if is_excluded:
                        fallback_routes.append((provider, model, key))
                    else:
                        primary_routes.append((provider, model, key))

        return primary_routes + fallback_routes

    def _invoke_provider_http(
        self,
        provider: str,
        model: str,
        api_key: str,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.1,
        max_tokens: int = 900,
        use_json_format: bool = True,
        request_timeout_sec: float = DEFAULT_REQUEST_TIMEOUT_SEC,
    ) -> Tuple[int, str, Dict[str, str], int]:
        """
        Execute single HTTP request against the selected provider.
        Returns (status_code, raw_content_or_err, headers_dict, total_tokens_used).
        """
        eff_timeout = max(1.0, float(request_timeout_sec or DEFAULT_REQUEST_TIMEOUT_SEC))
        # Ensure the word 'json' is always present in the system prompt for OpenAI json_object mode
        if use_json_format and "json" not in system_prompt.lower():
            system_prompt = f"{system_prompt}\nRespond strictly in valid JSON format."

        if provider == "gemini":
            url = self.PROVIDER_CONFIGS["gemini"]["chat_url_template"].format(model=model)
            headers = {
                "Content-Type": "application/json",
                "User-Agent": MANDATORY_USER_AGENT,
                "x-goog-api-key": api_key,
            }
            gen_cfg: Dict[str, Any] = {
                "temperature": temperature,
                "maxOutputTokens": max_tokens,
            }
            # HIGH-5 Fix: Gemini 2.5 thinking tokens consume maxOutputTokens; disable thinking on short JSON/verdict routes
            if "gemini-2.5" in str(model).lower() and (use_json_format or max_tokens <= 1024):
                gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
            if use_json_format:
                gen_cfg["responseMimeType"] = "application/json"
            payload = {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": gen_cfg,
            }
            resp = self.session.post(url, headers=headers, json=payload, timeout=eff_timeout)
            resp_headers = dict(getattr(resp, "headers", {}) or {})
            if resp.status_code >= 400:
                return resp.status_code, resp.text, resp_headers, 0
            data = resp.json()
            candidates = data.get("candidates", [])
            content = ""
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                content = "".join(p.get("text", "") for p in parts if isinstance(p, dict) and not p.get("thought"))
            usage = data.get("usageMetadata", {})
            tokens = int(usage.get("totalTokenCount", 0)) or (
                (len(system_prompt) + len(user_prompt) + len(content)) // 4
            )
            return 200, content, resp_headers, tokens

        else:
            url = self.PROVIDER_CONFIGS[provider]["chat_url"]
            headers = {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": MANDATORY_USER_AGENT,
            }
            if provider == "openrouter":
                headers["HTTP-Referer"] = "https://pyrofuel.app"
                headers["X-Title"] = "PYROFUEL"

            m_low = str(model or "").lower()
            is_reasoning_model = any(
                tag in m_low for tag in ("deepseek-r1", "qwen3", "gpt-oss", "reasoner", "thinking", "nemotron")
            )
            is_reasoning_or_free = (":free" in m_low) or (provider == "openrouter") or is_reasoning_model
            eff_max_tokens = max(int(max_tokens or 900), 1500) if is_reasoning_or_free else int(max_tokens or 900)

            payload = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": temperature,
                "max_tokens": eff_max_tokens,
            }
            if provider == "groq":
                if "qwen3" in m_low:
                    payload["reasoning_effort"] = "none"
                elif "gpt-oss" in m_low:
                    payload["reasoning_effort"] = "low"
            if use_json_format and not is_reasoning_or_free:
                payload["response_format"] = {"type": "json_object"}
            resp = self.session.post(url, headers=headers, json=payload, timeout=eff_timeout)
            resp_headers = dict(getattr(resp, "headers", {}) or {})
            if resp.status_code >= 400:
                return resp.status_code, resp.text, resp_headers, 0
            data = resp.json()
            choices = data.get("choices", [])
            msg_obj = (choices[0].get("message") or {}) if choices else {}
            raw_content = str(msg_obj.get("content") or "").strip()
            reasoning_trace = str(msg_obj.get("reasoning_content") or msg_obj.get("reasoning") or "").strip()

            if raw_content:
                content = raw_content
            elif reasoning_trace:
                # Never leak raw chain-of-thought reasoning prose as a valid answer.
                # Only salvage if JSON was requested AND the trace actually contains a valid JSON object/array.
                content = ""
                if use_json_format:
                    candidate_json = strip_reasoning_tags(reasoning_trace)
                    if candidate_json:
                        try:
                            parsed_salvage = json.loads(candidate_json)
                            if isinstance(parsed_salvage, (dict, list)):
                                content = candidate_json
                        except Exception:
                            content = ""
                if not content:
                    logger.warning(
                        "Rejected reasoning-only response without valid content from %s/%s (%d chars trace)",
                        provider,
                        model,
                        len(reasoning_trace),
                    )
            else:
                content = ""

            usage = data.get("usage", {})
            tokens = int(usage.get("total_tokens", 0)) or (
                (len(system_prompt) + len(user_prompt) + len(content)) // 4
            )
            return 200, content, resp_headers, tokens

    def call_structured(
        self,
        user_prompt: str,
        system_prompt: str,
        schema_type: str = "PRIMARY",
        cache_key: Optional[Tuple[Any, ...]] = None,
        exclude_provider: Optional[str] = None,
        exclude_model_family: Optional[str] = None,
        max_repair_retries: int = 1,
        estimated_tokens: int = 1200,
        overall_timeout_sec: float = DEFAULT_OVERALL_TIMEOUT_SEC,
    ) -> Dict[str, Any]:
        """
        Execute a token-aware structured JSON AI call with:
          1. Per-candle prompt hash cache check
          2. Automatic multi-key / multi-model / multi-provider failover on 429 TPD/RPM & 401/402
          3. Bounded overall wall-clock deadline (`overall_timeout_sec`, default 45s)
          4. <think>...</think> tag stripping
          5. Strict schema validation + 1x repair retry on malformed JSON
        """
        norm_cache_key: Optional[Tuple[str, ...]] = None
        if cache_key is not None:
            norm_cache_key = tuple(str(x) for x in cache_key) + (schema_type.upper(),)
            with self._lock:
                if norm_cache_key in self._candle_cache:
                    cached = dict(self._candle_cache[norm_cache_key])
                    cached["cache_hit"] = True
                    cached["tokens_used"] = 0
                    return cached

        routes = self._build_candidate_routes(
            exclude_provider=exclude_provider,
            exclude_model_family=exclude_model_family,
            estimated_tokens=estimated_tokens,
        )
        if not routes:
            return {
                "ok": False,
                "error": "SKIP_AI_UNAVAILABLE",
                "error_detail": "All AI providers/keys are exhausted or unconfigured",
                "data": None,
                "provider": None,
                "model": None,
                "tokens_used": 0,
                "cache_hit": False,
            }

        t0 = time.time()
        eff_overall = max(1.0, float(overall_timeout_sec or DEFAULT_OVERALL_TIMEOUT_SEC))
        deadline = time.monotonic() + eff_overall
        total_tokens_consumed = 0
        last_err_detail = "No route succeeded"
        timed_out = False

        for provider, model, api_key in routes:
            remaining = deadline - time.monotonic()
            if remaining <= 0.25:
                last_err_detail = f"Overall AI timeout ({eff_overall:.1f}s) exceeded"
                timed_out = True
                break

            if not self.is_bucket_available(provider, model, api_key, estimated_tokens=estimated_tokens):
                continue

            current_user_prompt = user_prompt
            for attempt in range(max_repair_retries + 1):
                remaining = deadline - time.monotonic()
                if remaining <= 0.25:
                    last_err_detail = f"Overall AI timeout ({eff_overall:.1f}s) exceeded"
                    timed_out = True
                    break
                req_timeout = max(1.0, min(DEFAULT_REQUEST_TIMEOUT_SEC, remaining))

                try:
                    status_code, raw_text, resp_headers, tokens_used = self._invoke_provider_http(
                        provider=provider,
                        model=model,
                        api_key=api_key,
                        system_prompt=system_prompt,
                        user_prompt=current_user_prompt,
                        request_timeout_sec=req_timeout,
                    )
                except Exception as exc:
                    self.mark_bucket_error(provider, model, api_key, 503, str(exc))
                    last_err_detail = f"Network error on {provider}/{model}: {exc}"
                    break  # Move to next route

                if status_code >= 400:
                    err_class = self.mark_bucket_error(
                        provider, model, api_key, status_code, raw_text, resp_headers
                    )
                    last_err_detail = f"{err_class} ({status_code}) on {provider}/{model}"
                    break  # Rotate to next key/model/provider

                total_tokens_consumed += tokens_used
                self.update_from_headers_and_usage(
                    provider, model, api_key, resp_headers, tokens_used
                )

                cleaned = strip_reasoning_tags(raw_text)
                try:
                    parsed = json.loads(cleaned)
                except Exception as parse_exc:
                    last_err_detail = f"JSONDecodeError: {parse_exc}"
                    if attempt < max_repair_retries:
                        current_user_prompt = (
                            f"{user_prompt}\n\n"
                            f"[REPAIR INSTRUCTION]: Your previous output was not valid JSON ({parse_exc}). "
                            f"Return ONLY a single valid JSON object matching the required {schema_type} schema."
                        )
                        continue
                    break

                valid, val_err, normalized = validate_decision_schema(parsed, schema_type=schema_type)
                if not valid:
                    last_err_detail = f"SchemaValidationError: {val_err}"
                    if attempt < max_repair_retries:
                        current_user_prompt = (
                            f"{user_prompt}\n\n"
                            f"[REPAIR INSTRUCTION]: Your previous JSON failed schema validation: {val_err}. "
                            f"Fix the field values/types and return ONLY the corrected JSON object."
                        )
                        continue
                    break

                result = {
                    "ok": True,
                    "error": None,
                    "data": normalized,
                    "provider": provider,
                    "model": model,
                    "model_family": _infer_model_family(model),
                    "tokens_used": total_tokens_consumed,
                    "latency_ms": int((time.time() - t0) * 1000),
                    "cache_hit": False,
                }
                if norm_cache_key is not None:
                    with self._lock:
                        self._candle_cache[norm_cache_key] = dict(result)
                return result

            if timed_out:
                break

        return {
            "ok": False,
            "error": "SKIP_AI_UNAVAILABLE",
            "error_detail": last_err_detail,
            "data": None,
            "provider": None,
            "model": None,
            "tokens_used": total_tokens_consumed,
            "latency_ms": int((time.time() - t0) * 1000),
            "cache_hit": False,
        }

    def get_budget_summary(self) -> Dict[str, Any]:
        with self._lock:
            self._ensure_utc_day_current()
            return json.loads(json.dumps(self.ledger))

    def call_text(
        self,
        prompt: str,
        system_prompt: str = "",
        max_tokens: int = 1200,
        temperature: float = 0.1,
        is_json: bool = True,
        overall_timeout_sec: float = DEFAULT_OVERALL_TIMEOUT_SEC,
    ) -> str:
        """
        General-purpose multi-key token-aware AI call for pipeline.py & multi_agent_committee.py.
        Enforces overall failover deadline, validates JSON when `is_json=True`, prevents
        reasoning-trace leaks, and rotates cleanly across all configured keys/models.
        """
        routes = self._build_candidate_routes(estimated_tokens=max(400, min(max_tokens, 1500)))
        if not routes:
            raise RuntimeError("ALL_AI_FAILED:0:No active AI routes available in AIGateway")

        eff_sys = system_prompt or "You are an institutional quantitative trading strategist."
        if is_json and "json" not in (eff_sys.lower() + (prompt or "").lower()):
            eff_sys = f"{eff_sys}\nRespond strictly in valid JSON format."

        eff_overall = max(1.0, float(overall_timeout_sec or DEFAULT_OVERALL_TIMEOUT_SEC))
        deadline = time.monotonic() + eff_overall
        last_err = "No route succeeded"
        tried: List[str] = []
        for provider, model, api_key in routes:
            remaining = deadline - time.monotonic()
            if remaining <= 0.25:
                last_err = f"Overall AI timeout ({eff_overall:.1f}s) exceeded"
                logger.warning("call_text hit overall deadline %.1fs after %d attempt(s)", eff_overall, len(tried))
                break

            if not self.is_bucket_available(provider, model, api_key, estimated_tokens=600):
                continue

            req_timeout = max(1.0, min(DEFAULT_REQUEST_TIMEOUT_SEC, remaining))
            tried.append(f"{provider}/{model}")
            try:
                status_code, raw_text, resp_headers, tokens_used = self._invoke_provider_http(
                    provider=provider,
                    model=model,
                    api_key=api_key,
                    system_prompt=eff_sys,
                    user_prompt=prompt,
                    temperature=temperature,
                    max_tokens=max_tokens,
                    use_json_format=is_json,
                    request_timeout_sec=req_timeout,
                )
            except Exception as exc:
                self.mark_bucket_error(provider, model, api_key, 503, str(exc))
                last_err = f"{provider}/{model}: {exc}"
                continue

            if status_code >= 400:
                err_class = self.mark_bucket_error(provider, model, api_key, status_code, raw_text, resp_headers)
                last_err = f"{err_class} ({status_code}) on {provider}/{model}"
                continue

            self.update_from_headers_and_usage(provider, model, api_key, resp_headers, tokens_used)
            if is_json:
                out = strip_reasoning_tags(raw_text)
                if not out:
                    last_err = f"Empty or reasoning-only JSON output from {provider}/{model}"
                    logger.warning("AI gateway failover: %s", last_err)
                    continue
                try:
                    json.loads(out)
                except Exception as parse_exc:
                    last_err = f"Malformed non-JSON output from {provider}/{model}: {parse_exc}"
                    logger.warning("AI gateway failover: %s", last_err)
                    continue
                print(f"[AI GATEWAY OK] {provider}/{model} ({tokens_used} tok) ✅", flush=True)
                return out

            # Plain text mode: strip closed and unclosed reasoning blocks
            cleaned_txt = re.sub(
                r"<(?:think|reasoning)>.*?</(?:think|reasoning)>",
                "",
                str(raw_text or ""),
                flags=re.DOTALL | re.IGNORECASE,
            )
            cleaned_txt = re.sub(
                r"<(?:think|reasoning)>.*$",
                "",
                cleaned_txt,
                flags=re.DOTALL | re.IGNORECASE,
            ).strip()
            if cleaned_txt:
                print(f"[AI GATEWAY OK] {provider}/{model} ({tokens_used} tok) ✅", flush=True)
                return cleaned_txt
            last_err = f"Empty or reasoning-only output from {provider}/{model}"
            logger.warning("AI gateway failover: %s", last_err)

        raise RuntimeError(f"ALL_AI_FAILED:{len(tried)}:{' > '.join(tried)}:LAST_ERROR:{last_err[:200]}")


_GLOBAL_GATEWAY: Optional[AIGateway] = None
_GLOBAL_LOCK = threading.RLock()


def get_global_gateway() -> AIGateway:
    global _GLOBAL_GATEWAY
    with _GLOBAL_LOCK:
        if _GLOBAL_GATEWAY is None:
            _GLOBAL_GATEWAY = AIGateway(discover_groq_models=True, persist_ledger=True)
        return _GLOBAL_GATEWAY


def call_ai(
    prompt: str,
    system_prompt: str = "",
    max_tokens: int = 1500,
    temperature: float = 0.1,
    is_json: bool = True,
    overall_timeout_sec: float = DEFAULT_OVERALL_TIMEOUT_SEC,
) -> str:
    """
    Module-level AI caller exported for pipeline.py & multi_agent_committee.py.
    """
    gw = get_global_gateway()
    return gw.call_text(
        prompt=prompt,
        system_prompt=system_prompt,
        max_tokens=max_tokens,
        temperature=temperature,
        is_json=is_json,
        overall_timeout_sec=overall_timeout_sec,
    )


def get_gateway_status() -> Dict[str, Any]:
    """
    Return live telemetry of all configured API keys, models, and remaining token budgets.
    """
    gw = get_global_gateway()
    summary = gw.get_budget_summary()
    routes = gw._build_candidate_routes(estimated_tokens=600)
    key_counts = {p: len(k) for p, k in gw.provider_keys.items() if k}
    return {
        "utc_date": summary.get("utc_date"),
        "total_calls_today": summary.get("total_calls_today", 0),
        "total_tokens_today": summary.get("total_tokens_today", 0),
        "active_routes_count": len(routes),
        "configured_keys_per_provider": key_counts,
        "models_per_provider": {p: gw.provider_models.get(p, []) for p in key_counts},
        "buckets": summary.get("buckets", {}),
    }

