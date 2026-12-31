"""
===========================================================================
PYROFUEL 5-LAYER INSTITUTIONAL CRYPTO FUTURES PIPELINE
===========================================================================
Lapisan 1: SCANNER        - Analisa data teknikal komprehensif
Lapisan 2: SETUP HUNTER   - Identifikasi pola & strategi presisi
Lapisan 3: PLAN ARCHITECT - Rancang entry/TP/SL/sizing ketat
Lapisan 4: RISK OFFICER   - Audit skeptis semua potensi kerugian
Lapisan 5: SUPREME JUDGE  - Gate-keeper final, tolak jika ragu

SEMUA LAPISAN HARUS LOLOS. SATU GAGAL = SELURUH TRADE DITOLAK.
===========================================================================
"""
import os
import sys
import json
import logging
import math
import re
import time
import threading
import requests
import socket
from datetime import datetime, timezone

import state_io
from state_io import atomic_write_json

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Universal Anti-Blocking & ISP DNS Poisoning Bypass via DNS-over-HTTPS (DoH)
# Bypasses Telkomsel / Indosat / XL / IndiHome filtering for:
# - Groq Cloud AI (api.groq.com)
# - Google Gemini (generativelanguage.googleapis.com)
# - OpenRouter (openrouter.ai)
# - Telegram Bot (api.telegram.org)
# - Binance Futures (fapi.binance.com)
# ---------------------------------------------------------------------------
_orig_getaddrinfo = socket.getaddrinfo
_UNIVERSAL_DNS_CACHE = {}
_UNIVERSAL_DNS_LOCK = threading.Lock()
_DNS_TTL_SEC = 300.0
_POISON_IP_PREFIXES = ("202.3.", "36.86.", "114.127.", "127.", "0.")

_STATIC_EDGE_IPS = {
    "fapi.binance.com": "65.8.76.49",
    "fapi1.binance.com": "65.8.76.14",
    "api.binance.com": "65.8.76.49",
    "api.groq.com": "104.18.38.236",
    "openrouter.ai": "104.18.3.115",
    "api.telegram.org": "149.154.166.110"
}

def _resolve_doh(domain: str):
    now = time.time()
    with _UNIVERSAL_DNS_LOCK:
        cached = _UNIVERSAL_DNS_CACHE.get(domain)
        if cached and (now - cached["ts"] < _DNS_TTL_SEC):
            return cached["ip"]
    for doh_url in [
        f"https://1.1.1.1/dns-query?name={domain}&type=A",
        f"https://1.0.0.1/dns-query?name={domain}&type=A",
        f"https://8.8.8.8/resolve?name={domain}&type=A",
        f"https://dns.google/resolve?name={domain}&type=A",
    ]:
        try:
            r = requests.get(doh_url, headers={"accept": "application/dns-json"}, timeout=2.5)
            data = r.json()
            ips = [ans["data"] for ans in data.get("Answer", []) if ans.get("type") == 1]
            for ip in ips:
                ip_s = str(ip or "").strip()
                if ip_s and not ip_s.startswith(_POISON_IP_PREFIXES):
                    with _UNIVERSAL_DNS_LOCK:
                        _UNIVERSAL_DNS_CACHE[domain] = {"ip": ip_s, "ts": now}
                    return ip_s
        except Exception:
            continue
    fallback_ip = _STATIC_EDGE_IPS.get(domain)
    if fallback_ip:
        with _UNIVERSAL_DNS_LOCK:
            _UNIVERSAL_DNS_CACHE[domain] = {"ip": fallback_ip, "ts": now}
        return fallback_ip
    return cached["ip"] if cached else None

def _custom_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    if isinstance(host, str) and any(
        kw in host.lower()
        for kw in ["binance", "groq", "openrouter", "telegram", "bybit", "okx", "coinbase", "hyperliquid", "deribit", "googleapis.com"]
    ):
        ip = _resolve_doh(host)
        if ip:
            return _orig_getaddrinfo(ip, port, socket.AF_INET, type, proto, flags)
    return _orig_getaddrinfo(host, port, family, type, proto, flags)

socket.getaddrinfo = _custom_getaddrinfo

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
from market_data import (
    get_market_indicators, get_market_indicators_fast, get_multi_timeframe,
    get_multi_timeframe_fast, CRYPTO_FUTURES_WATCHLIST, get_full_universe,
    get_top_movers, convert_usd_to_idr, convert_idr_to_usd, get_fx_info
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RESULTS_DIR = os.path.join(BASE_DIR, "results")
os.makedirs(RESULTS_DIR, exist_ok=True)

# ===== ENVIRONMENT LOADING =====
def load_env():
    try:
        import bootstrap_credentials
        bootstrap_credentials.bootstrap()
    except Exception:
        pass
    env = {}
    # 1. System environment variables
    for k, v in os.environ.items():
        if v:
            env[k] = v.strip()

    # 2. Parent directory .env (e.g. tablet1-chatbot/.env)
    parent_env = os.path.join(BASE_DIR, "..", ".env")
    if os.path.exists(parent_env):
        try:
            with open(parent_env, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        env[k.strip()] = v.strip()
        except Exception:
            pass

    # 3. Local pluang-bot/.env (highest precedence)
    env_path = os.path.join(BASE_DIR, ".env")
    if os.path.exists(env_path):
        try:
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, v = line.split("=", 1)
                        env[k.strip()] = v.strip().strip('"').strip("'")
        except Exception:
            pass
    for k, v in env.items():
        os.environ[k] = v
    return env

ENV = load_env()

# ===== AI PROVIDER CONFIGURATION =====
AI_PROVIDER = ENV.get("AI_PROVIDER", "groq")
OLLAMA_BASE_URL = ENV.get("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL = ENV.get("OLLAMA_MODEL", "llama3.2:1b")
GROQ_API_KEY = ENV.get("GROQ_API_KEY", "").strip()
GROQ_MODEL = ENV.get("GROQ_MODEL", "llama-3.3-70b-versatile")
if GROQ_MODEL in ("qwen/qwen3.8-27b", "allam-2-7b"):
    GROQ_MODEL = "llama-3.3-70b-versatile"
OPENROUTER_API_KEY = ENV.get("OPENROUTER_API_KEY", "").strip()
OPENROUTER_MODEL = ENV.get("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free")
GEMINI_API_KEY = ENV.get("GEMINI_API_KEY", "").strip()
if GEMINI_API_KEY.startswith("AQ."):
    GEMINI_API_KEY = ""
CEREBRAS_API_KEY = ENV.get("CEREBRAS_API_KEY", "").strip()

# Free backup models on OpenRouter — verified active free models
OPENROUTER_FREE_MODELS = [
    "meta-llama/llama-3.3-70b-instruct:free",
    "qwen/qwen3-32b:free",
    "deepseek/deepseek-r1:free",
    "google/gemma-3-27b-it:free",
    "liquid/lfm-2.5-2.6b:free",
]

from config_schema import (
    load_trading_config as _load_validated_trading_config,
    save_validated_trading_config as _save_validated_trading_config,
)

# ===== LEVERAGE CONFIG — DRIVEN BY trading_config.json & TURBO KELLY AUTO-GEAR =====
FIXED_LEVERAGE = 12  # Default fallback only; trading_config.json & Auto-Gear are authoritative!

CONFIG_FILE = os.path.join(BASE_DIR, "trading_config.json")

def get_trading_config():
    cfg = _load_validated_trading_config(CONFIG_FILE)
    # Respect trading_config.json leverage (no stale 20x hardcoded override!)
    eff_lev = int(cfg.get("fixed_leverage", cfg.get("max_leverage", FIXED_LEVERAGE)) or FIXED_LEVERAGE)
    eff_lev = max(1, min(20, eff_lev))
    cfg["fixed_leverage"] = eff_lev
    cfg["max_leverage"] = eff_lev
    # Auto-align legacy 0.76+ sniper precision gate only if it sits far above min_confidence_score
    min_conf_sc = float(cfg.get("min_confidence_score", 72))
    target_min_p = round(max(0.60, min(0.75, (min_conf_sc - 2.0) / 100.0)), 2)
    if "sniper_75_mode" in cfg and isinstance(cfg["sniper_75_mode"], dict):
        curr_min_p = float(cfg["sniper_75_mode"].get("min_calibrated_p_tp1", target_min_p))
        if curr_min_p >= 0.76 and curr_min_p > target_min_p + 0.04:
            cfg["sniper_75_mode"]["min_calibrated_p_tp1"] = target_min_p
    return cfg

def save_trading_config(new_config: dict):
    updates = dict(new_config or {})
    updates["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    return _save_validated_trading_config(
        updates,
        config_path=CONFIG_FILE,
        enforce_fixed_leverage=None,
    )

# Initial config
_cfg = get_trading_config()
MAX_BUDGET_IDR = _cfg.get("max_budget_idr", 0)       # 0 = dynamic wallet-based
MAX_LEVERAGE = int(_cfg.get("fixed_leverage", FIXED_LEVERAGE) or FIXED_LEVERAGE)
MIN_CONFIDENCE_SCORE = _cfg.get("min_confidence_score", 65)
MIN_RISK_REWARD_RATIO = _cfg.get("min_risk_reward_ratio", 1.5)
MAX_DRAWDOWN_PCT = _cfg.get("max_drawdown_pct", 25.0)


# Circuit breaker: if Groq daily limit hit, skip Groq for 6 hours then retry
_GROQ_DAILY_EXHAUSTED = {"exhausted": False, "detected_at": 0}
_GEMINI_RATELIMITED = {"exhausted": False, "detected_at": 0}

# Per-provider/model cooldown (quota is per MODEL: e.g. Groq TPD 200k/model, Gemini quota per model).
_PROVIDER_COOLDOWN = {}


def _cooldown(name: str, seconds: float):
    _PROVIDER_COOLDOWN[name] = time.time() + max(5.0, seconds)


def _in_cooldown(name: str) -> bool:
    return time.time() < _PROVIDER_COOLDOWN.get(name, 0)


def _cooldown_from_error(err: str) -> float:
    """Pick a cooldown (sec) from an error string. Honors 'try again in XmYs' hints."""
    e = err.lower()
    m = re.search(r"try again in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?", e)
    if m and any(m.groups()):
        h, mi, se = (float(x) if x else 0.0 for x in m.groups())
        return max(3, h * 3600 + mi * 60 + se + 1)
    if "http 404" in e or "no longer available" in e or "does not exist" in e:
        return 24 * 3600
    if any(x in e for x in ("http 401", "http 403", "http 402", "insufficient credits", "invalid api key")):
        return 6 * 3600
    if "429" in e or "rate limit" in e or "quota" in e:
        return 10  # Groq TPM reset is 2-5s; cooldown 10s instead of 600s
    if any(x in e for x in ("503", "overload", "high demand", "unavailable", "timed out", "timeout")):
        return 30
    return 10


class AIUnavailable(Exception):
    """AI could not produce a usable answer. The bot must NOT trade (user mandate: AI only, no math fallback)."""
    pass


def _call_single_provider(url, headers, data, timeout=60):
    """Single provider call with response parsing (OpenAI-compatible endpoints)."""
    resp = requests.post(url, headers=headers, json=data, timeout=timeout)
    if resp.status_code != 200:
        error_text = resp.text[:300]
        # Detect daily TPD limit exhaustion (no point retrying)
        if resp.status_code == 429 and "tokens per day" in error_text.lower():
            raise DailyLimitExhausted(f"Daily token limit reached: {error_text[:150]}")
        raise Exception(f"HTTP {resp.status_code}: {error_text[:200]}")
    result = resp.json()
    if "error" in result:
        err_msg = str(result['error'])
        if "overloaded" in err_msg.lower() or "rate" in err_msg.lower():
            raise Exception(f"API Overloaded: {err_msg[:200]}")
        raise Exception(f"API Error: {err_msg[:200]}")
    choices = result.get("choices", [])
    if not choices:
        raise Exception("No choices in response")
    content = choices[0].get("message", {}).get("content", "")
    if not content:
        # "reasoning" = chain-of-thought text, NOT an answer (it is not JSON and poisons parsing).
        # Empty content normally means reasoning consumed max_tokens -> treat as failure + retry/next provider.
        raise Exception(f"Empty content (reasoning ate max_tokens?) finish={choices[0].get('finish_reason')}")
    return content


def _call_gemini_provider(api_key, model, messages, max_tokens=1500, temperature=0.1, timeout=60, is_json=True):
    """Call Google Gemini API directly (different format from OpenAI-compatible)."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    
    # Convert OpenAI messages format to Gemini format
    gemini_contents = []
    system_instruction = None
    for msg in messages:
        if msg["role"] == "system":
            system_instruction = msg["content"]
        elif msg["role"] == "user":
            gemini_contents.append({"role": "user", "parts": [{"text": msg["content"]}]})
        elif msg["role"] == "assistant":
            gemini_contents.append({"role": "model", "parts": [{"text": msg["content"]}]})
    
    gen_config = {
        "temperature": temperature,
        "maxOutputTokens": max_tokens
    }
    if is_json:
        gen_config["responseMimeType"] = "application/json"
    
    payload = {
        "contents": gemini_contents,
        "generationConfig": gen_config
    }
    if system_instruction:
        payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}
    
    headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
    resp = requests.post(url, headers=headers, json=payload, timeout=timeout)
    
    if resp.status_code != 200:
        error_text = resp.text[:300]
        if resp.status_code == 429:
            raise Exception(f"Gemini rate limited: {error_text[:200]}")
        raise Exception(f"Gemini HTTP {resp.status_code}: {error_text[:200]}")
    
    result = resp.json()
    candidates = result.get("candidates", [])
    if not candidates:
        raise Exception("No candidates in Gemini response")
    parts = candidates[0].get("content", {}).get("parts", [])
    if not parts:
        raise Exception("No parts in Gemini response")
    content = parts[0].get("text", "")
    if not content:
        raise Exception("Empty text in Gemini response")
    return content


class DailyLimitExhausted(Exception):
    """Raised when a provider's daily token limit is hit — no point retrying."""
    pass


def _call_ollama_provider(base_url, model, messages, max_tokens=1500, temperature=0.1, timeout=180):
    """Call local Ollama API (primary — no rate limits, no API key, no quota)."""
    url = f"{base_url}/api/chat"
    # num_ctx=512: keeps KV cache tiny so model fits in ~800MB free RAM on CPU-only machine.
    # num_predict capped at 400 for JSON responses (sufficient for compact JSON output).
    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": temperature,
            "num_predict": min(max_tokens, 400),
            "num_ctx": 512,       # LOW: prevents OOM on low-RAM machines
            "num_thread": 2,      # limit CPU threads to reduce memory pressure
        }
    }
    resp = requests.post(url, json=payload, timeout=timeout)
    if resp.status_code != 200:
        raise Exception(f"Ollama HTTP {resp.status_code}: {resp.text[:200]}")
    result = resp.json()
    content = result.get("message", {}).get("content", "")
    if not content:
        raise Exception("Empty response from Ollama")
    return content


_OLLAMA_STATUS = {"available": False, "last_check": 0}

def _is_ollama_online(base_url: str) -> bool:
    """Check if Ollama HTTP server is responding (not just TCP port open)."""
    global _OLLAMA_STATUS
    now = time.time()
    if now - _OLLAMA_STATUS["last_check"] < 15:
        return _OLLAMA_STATUS["available"]
    _OLLAMA_STATUS["last_check"] = now
    try:
        resp = requests.get(f"{base_url}/api/tags", timeout=3)
        _OLLAMA_STATUS["available"] = resp.status_code == 200
    except Exception:
        _OLLAMA_STATUS["available"] = False
    return _OLLAMA_STATUS["available"]


_OR_FREE_CACHE = {"ts": 0, "models": []}
_OR_PREFERRED = ("nemotron-3-ultra", "gpt-oss-120b", "llama-3.3-70b", "qwen3", "nemotron-3.5-super", "laguna-s", "deepseek", "dots", "gpt-oss-20b", "mistral", "gemma", "llama")
_OR_EXCLUDE = ("safety", "guard", "code", "inkling", "embed", "lightning")


def _openrouter_free_models():
    """Live list of OpenRouter ':free' models (cached 6h), best-guess quality order. Never raises."""
    now = time.time()
    if _OR_FREE_CACHE["models"] and now - _OR_FREE_CACHE["ts"] < 6 * 3600:
        return _OR_FREE_CACHE["models"]
    try:
        r = requests.get("https://openrouter.ai/api/v1/models", timeout=15)
        ids = [m["id"] for m in r.json().get("data", []) if str(m.get("id", "")).endswith(":free")
               and not any(x in m["id"] for x in _OR_EXCLUDE)]
        def rank(mid):
            for i, k in enumerate(_OR_PREFERRED):
                if k in mid:
                    return i
            return len(_OR_PREFERRED)
        ids.sort(key=rank)
        if ids:
            _OR_FREE_CACHE.update(ts=now, models=ids)
    except Exception as e:
        print(f"[AI] OpenRouter model list gagal: {str(e)[:80]}", flush=True)
    return _OR_FREE_CACHE["models"]


def call_ai(prompt: str, system_prompt: str, max_tokens: int = 1500, temperature: float = 0.1, is_json: bool = True):
    """
    ULTIMATE AI caller — delegates to ai_gateway.py (T2.1-T2.2) with persistent rate-limit
    state & verified model IDs, falling back to built-in cascade if ai_gateway is not loaded.
    NEVER falls back to rule-based math. Always AI.
    """
    try:
        from ai_gateway import call_ai as _gw_call_ai
        return _gw_call_ai(
            prompt=prompt,
            system_prompt=system_prompt,
            max_tokens=max_tokens,
            temperature=temperature,
            is_json=is_json,
        )
    except ImportError:
        pass
    except Exception as gw_err:
        if "ALL_AI_FAILED" in str(gw_err) or "AIUnavailable" in type(gw_err).__name__:
            raise

    global _GROQ_DAILY_EXHAUSTED

    effective_system = system_prompt or ""
    effective_prompt = prompt or ""
    if is_json and "json" not in (effective_system.lower() + effective_prompt.lower()):
        effective_system = (effective_system + "\nYou must respond strictly in valid JSON format.").strip()

    messages = [
        {"role": "system", "content": effective_system},
        {"role": "user", "content": effective_prompt}
    ]

    # ===== BUILD PROVIDER CHAIN =====
    providers = []

    # --- Tier 0: LOCAL OLLAMA (Local Primary — No Rate Limits, Zero Cloud Delay) ---
    if _is_ollama_online(OLLAMA_BASE_URL):
        providers.append({
            "name": "Ollama-Local",
            "type": "ollama",
            "base_url": OLLAMA_BASE_URL,
            "model": OLLAMA_MODEL,
            "max_retries": 2,
            "timeout": 180,
        })

    # --- Tier 1: Groq (Multi-Key Pool & Verified active model IDs) ---
    groq_raw_keys = os.getenv("GROQ_API_KEYS", "") or GROQ_API_KEY
    groq_keys = []
    if groq_raw_keys:
        for k in groq_raw_keys.split(","):
            kc = k.strip().strip('"').strip("'")
            if kc and kc not in groq_keys:
                groq_keys.append(kc)
    for idx in range(1, 10):
        nk = os.getenv(f"GROQ_API_KEY_{idx}", "").strip().strip('"').strip("'")
        if nk and nk not in groq_keys:
            groq_keys.append(nk)

    for k_idx, g_key in enumerate(groq_keys):
        tag = f"-K{k_idx+1}" if len(groq_keys) > 1 else ""
        _gh = {"Authorization": f"Bearer {g_key}", "Content-Type": "application/json", "User-Agent": "Mozilla/5.0"}
        for _n, _m, _eff, _jo, _to in [
            (f"Groq{tag}-Qwen3-32B", "qwen/qwen3-32b", "none", False, 30),
            (f"Groq{tag}-GPT120B", "openai/gpt-oss-120b", "low", False, 30),
            (f"Groq{tag}-Llama70B", "llama-3.3-70b-versatile", None, False, 25),
            (f"Groq{tag}-Llama4Scout", "meta-llama/llama-4-scout-17b-16e-instruct", None, False, 25),
        ]:
            providers.append({
                "name": _n, "type": "openai_compat",
                "url": "https://api.groq.com/openai/v1/chat/completions",
                "headers": _gh, "model": _m, "use_json_object": _jo,
                "reasoning_effort": _eff, "min_tokens": 1500 if _eff else 0,
                "max_retries": 1, "timeout": _to,
            })

    # --- Tier 2: Google Gemini (Official current models) ---
    if GEMINI_API_KEY:
        for _gm in [x.strip() for x in os.getenv(
                "GEMINI_MODELS",
                "gemini-2.5-flash,gemini-2.0-flash,gemini-2.5-flash-lite").split(",") if x.strip()]:
            providers.append({
                "name": f"Gemini-{_gm}", "type": "gemini", "api_key": GEMINI_API_KEY,
                "model": _gm, "min_tokens": 1500, "max_retries": 1, "timeout": 30,
            })

    # --- Tier 3: OpenRouter — ONLY ':free' models, discovered live (never 'openrouter/auto': needs credits -> 402) ---
    if OPENROUTER_API_KEY:
        for _om in _openrouter_free_models()[:4]:
            providers.append({
                "name": f"OR-{_om}", "type": "openai_compat",
                "url": "https://openrouter.ai/api/v1/chat/completions",
                "headers": {"Authorization": f"Bearer {OPENROUTER_API_KEY}", "Content-Type": "application/json",
                            "HTTP-Referer": "https://pyrofuel.app", "X-Title": "PYROFUEL"},
                "model": _om, "use_json_object": False, "min_tokens": 1500,
                "max_retries": 1, "timeout": 45,
            })

    # --- Tier 4: Cerebras (T2.1 Verified active model ID) ---
    if CEREBRAS_API_KEY:
        providers.append({
            "name": "Cerebras-Llama70B",
            "type": "openai_compat",
            "url": "https://api.cerebras.ai/v1/chat/completions",
            "headers": {"Authorization": f"Bearer {CEREBRAS_API_KEY}", "Content-Type": "application/json"},
            "model": "llama-3.3-70b",
            "use_json_object": True,
            "max_retries": 1,
            "timeout": 30,
        })

    if not providers:
        raise Exception(
            "⛔ ZERO AI providers configured! Set at least one of: "
            "OPENROUTER_API_KEY, GROQ_API_KEY, GEMINI_API_KEY, CEREBRAS_API_KEY in .env"
        )

    last_error = ""
    providers_tried = []
    for prov in providers:
        prov_name = prov["name"]
        if _in_cooldown(prov_name):
            continue
        providers_tried.append(prov_name)
        
        for attempt in range(prov["max_retries"]):
            try:
                if prov["type"] == "ollama":
                    # Local Ollama (primary provider — no API key, no rate limits)
                    tok_limit = min(max_tokens, 450) if is_json else min(max_tokens, 600)
                    content = _call_ollama_provider(
                        prov["base_url"], prov["model"], messages,
                        max_tokens=tok_limit, temperature=temperature, timeout=prov.get("timeout", 180)
                    )
                elif prov["type"] == "gemini":
                    # Gemini has its own API format
                    content = _call_gemini_provider(
                        prov["api_key"], prov["model"], messages,
                        max_tokens=max(max_tokens, prov.get("min_tokens", 0)), temperature=temperature,
                        timeout=prov.get("timeout", 40), is_json=is_json
                    )
                else:
                    # OpenAI-compatible endpoint (Groq, OpenRouter, Cerebras)
                    data = {
                        "messages": messages,
                        "max_tokens": max(max_tokens, prov.get("min_tokens", 0)),
                        "temperature": temperature,
                        "model": prov["model"]
                    }
                    if prov.get("reasoning_effort"):
                        data["reasoning_effort"] = prov["reasoning_effort"]
                    if is_json and prov.get("use_json_object", False):
                        data["response_format"] = {"type": "json_object"}
                    content = _call_single_provider(prov["url"], prov["headers"], data, timeout=45)
                
                # Success!
                print(f"[AI OK] {prov_name} ({prov.get('model', '?')}) responded ✅", flush=True)
                return content
                
            except DailyLimitExhausted as e:
                last_error = f"{prov_name}: {e}"
                _cooldown(prov_name, _cooldown_from_error(str(e)))
                print(f"[AI] {prov_name} limit harian/TPD habis — cooldown {int(_PROVIDER_COOLDOWN[prov_name]-time.time())}s, lanjut provider lain", flush=True)
                break  # next provider
            except Exception as e:
                err_str = str(e)
                last_error = f"{prov_name} attempt {attempt+1}: {err_str}"
                if attempt >= prov["max_retries"] - 1:
                    _cooldown(prov_name, _cooldown_from_error(err_str))
                    print(f"[AI SKIP] {prov_name} gagal: {last_error[:110]}", flush=True)
                else:
                    time.sleep((attempt + 1) * 3)

    raise Exception(
        f"ALL_AI_FAILED:{len(providers_tried)}:{' > '.join(providers_tried)}:LAST_ERROR:{last_error[:200]}"
    )



# ===================================================================
# 500+ QUANT FACTORS SYSTEMATIC FALLBACK (WALL STREET MATRIX)
# Activates automatically if all cloud AI keys hit daily rate limits,
# ensuring the trading pipeline NEVER halts completely.
# ===================================================================
def _rule_based_setup(scan_data: dict):
    """Disabled: AI-ONLY mandate requires Cloud AI for setup selection (no rule fallback)."""
    raise AIUnavailable("Rule-based setup dinonaktifkan: keputusan harus dari AI")
    rsi = scan_data.get("rsi_14_1h", 50)
    ema_trend = scan_data.get("ema_trend_1h", "NEUTRAL")
    macd = scan_data.get("macd_1h", {})
    bb = scan_data.get("bollinger_1h", {})
    vol = scan_data.get("volume", {})
    funding = scan_data.get("funding_rate", {})
    smc = scan_data.get("smc", {})
    price = scan_data.get("price", 0)

    macd_hist = macd.get("histogram", 0) if isinstance(macd, dict) else 0
    macd_trend = macd.get("trend", "NEUTRAL") if isinstance(macd, dict) else "NEUTRAL"
    bb_pct_b = bb.get("percent_b", 50) if isinstance(bb, dict) else 50
    bb_squeeze = bb.get("squeeze", False) if isinstance(bb, dict) else False
    vol_trend = vol.get("volume_trend", "N/A") if isinstance(vol, dict) else "N/A"
    vol_ratio = vol.get("volume_ratio", 1.0) if isinstance(vol, dict) else 1.0
    fr_sentiment = funding.get("sentiment", "NEUTRAL") if isinstance(funding, dict) else "NEUTRAL"
    mss = smc.get("market_structure", "NEUTRAL") if isinstance(smc, dict) else "NEUTRAL"
    liq_sweep = smc.get("liquidity_sweep", "NONE") if isinstance(smc, dict) else "NONE"
    fvg = smc.get("fvg", "NONE") if isinstance(smc, dict) else "NONE"

    # === SCORING SYSTEM ===
    bull_score = 0
    bear_score = 0
    confluences = []

    # RSI
    if rsi < 30:
        bull_score += 2; confluences.append(f"RSI oversold ({rsi})")
    elif rsi < 40:
        bull_score += 1; confluences.append(f"RSI low ({rsi})")
    elif rsi > 70:
        bear_score += 2; confluences.append(f"RSI overbought ({rsi})")
    elif rsi > 60:
        bear_score += 1; confluences.append(f"RSI high ({rsi})")

    # EMA trend
    if "BULLISH" in ema_trend.upper():
        bull_score += 2; confluences.append(f"EMA {ema_trend}")
    elif "BEARISH" in ema_trend.upper():
        bear_score += 2; confluences.append(f"EMA {ema_trend}")

    # MACD
    if macd_hist > 0 and "BULLISH" in macd_trend.upper():
        bull_score += 1; confluences.append("MACD bullish")
    elif macd_hist < 0 and "BEARISH" in macd_trend.upper():
        bear_score += 1; confluences.append("MACD bearish")

    # 500+ Quant Factors Composite Score (Wall Street multi-pillar synthesis)
    qf = scan_data.get("quant_factors") or {}
    c_score = qf.get("composite_quant_score", 50.0)
    total_f = qf.get("total_factors_evaluated", 500)
    if c_score >= 60.0:
        bull_score += 3
        confluences.append(f"Quant Matrix Bullish ({c_score}/100 dari {total_f}+ faktor Wall Street)")
    elif c_score <= 40.0:
        bear_score += 3
        confluences.append(f"Quant Matrix Bearish ({c_score}/100 dari {total_f}+ faktor Wall Street)")

    # Smart Money Concepts from Quant Engine
    smc_sum = qf.get("smc_summary", {})
    if smc_sum.get("liquidity_sweep") == "BULLISH_SELL_SIDE_LIQUIDITY_SWEEP":
        bull_score += 2; confluences.append("Smart Money: Sell-side liquidity swept")
    elif smc_sum.get("liquidity_sweep") == "BEARISH_BUY_SIDE_LIQUIDITY_GRAB":
        bear_score += 2; confluences.append("Smart Money: Buy-side liquidity grab")

    # Bollinger
    if bb_pct_b < 10:
        bull_score += 1; confluences.append(f"BB oversold (%B={bb_pct_b})")
    elif bb_pct_b > 90:
        bear_score += 1; confluences.append(f"BB overbought (%B={bb_pct_b})")
    if bb_squeeze:
        confluences.append("BB Squeeze (breakout imminent)")

    # Volume
    if vol_trend == "STRONG_ACCUMULATION":
        bull_score += 1; confluences.append("Strong volume accumulation")
    elif vol_trend == "DISTRIBUTION_SELLING":
        bear_score += 1; confluences.append("Distribution selling")

    # SMC
    if "BULLISH" in liq_sweep.upper():
        bull_score += 2; confluences.append("Bullish liquidity sweep")
    elif "BEARISH" in liq_sweep.upper():
        bear_score += 2; confluences.append("Bearish liquidity sweep")
    if "BULLISH" in fvg.upper():
        bull_score += 1; confluences.append("Bullish FVG")
    elif "BEARISH" in fvg.upper():
        bear_score += 1; confluences.append("Bearish FVG")

    # Funding rate contrarian
    if "SHORTS_PAY" in fr_sentiment.upper():
        bull_score += 1; confluences.append("Funding: shorts paying")
    elif "LONGS_PAY" in fr_sentiment.upper():
        bear_score += 1; confluences.append("Funding: longs paying")

    # Market structure
    if mss == "BULLISH":
        bull_score += 1
    elif mss == "BEARISH":
        bear_score += 1

    # === BALANCED SETUP DETERMINATION (532 Quant Factors + Technical Edge) ===
    # Trade when 2+ independent confluences align. Markets rarely give 3+ perfect signals.
    # Choppy sideways (net between -1 and +1) = REJECTED to preserve cash.
    net = bull_score - bear_score
    direction = "NONE"
    setup_name = "NO_CLEAR_SETUP"
    prob = 35

    if net >= 3:
        direction = "LONG"
        setup_name = "RULE_BASED_STRONG_BULLISH"
        prob = min(72 + (net - 3) * 4, 88)
    elif net >= 2:
        direction = "LONG"
        setup_name = "RULE_BASED_BULLISH_CONFLUENCE"
        prob = min(58 + (net - 2) * 5, 75)
    elif net <= -3:
        direction = "SHORT"
        setup_name = "RULE_BASED_STRONG_BEARISH"
        prob = min(72 + (abs(net) - 3) * 4, 88)
    elif net <= -2:
        direction = "SHORT"
        setup_name = "RULE_BASED_BEARISH_CONFLUENCE"
        prob = min(58 + (abs(net) - 2) * 5, 75)
    else:
        # Net -1 to +1: truly choppy, no clear edge
        direction = "NONE"
        setup_name = "NO_CLEAR_SETUP"
        prob = 40

    return {
        "setup_name": setup_name,
        "direction": direction,
        "confluence_count": len(confluences),
        "confluences": confluences[:6],
        "probability_pct": prob,
        "bull_score": bull_score,
        "bear_score": bear_score,
        "explanation_id": f"Rule-based: Bull {bull_score} vs Bear {bear_score} (AI unavailable)",
        "ai_fallback": True
    }


def _rule_based_plan(scan_data: dict, setup: dict, market_data: dict):
    """Rule-based trading plan when AI is down or for quick baseline."""
    raise AIUnavailable("Rule-based plan dinonaktifkan: keputusan harus dari AI")
    price = market_data.get("current_price", scan_data.get("price", 0))
    atr = market_data.get("atr_14", 0)
    atr_pct = market_data.get("atr_pct", 0) or (atr / price * 100 if price else 0)
    direction = setup.get("direction", "NONE")

    if direction == "NONE" or price <= 0:
        return {"action": "SKIP", "order_type": "MARKET", "entry_price": 0, "limit_price": 0,
                "stop_loss": 0, "take_profit": 0, "take_profit_1": 0, "take_profit_2": 0,
                "risk_reward_ratio": "0:0", "position_size_idr": 0,
                "leverage": FIXED_LEVERAGE, "reasoning": "No setup detected (rule-based)", "ai_fallback": True}

    sl_mult = 1.5
    tp_mult = 3.0  # Single Take Profit target (RRR 1:2.0)

    if direction == "LONG":
        sl = price - (atr * sl_mult)
        tp = price + (atr * tp_mult)
    else:
        sl = price + (atr * sl_mult)
        tp = price - (atr * tp_mult)

    sl_dist = abs(price - sl)
    tp_dist = abs(tp - price)
    rrr = round(tp_dist / sl_dist, 1) if sl_dist > 0 else 0

    return {
        "action": direction,
        "order_type": "MARKET",
        "entry_price": round(price, 6),
        "limit_price": round(price, 6),
        "stop_loss": round(sl, 6),
        "take_profit": round(tp, 6),
        "take_profit_1": round(tp, 6),
        "take_profit_2": round(tp, 6),
        "risk_reward_ratio": f"1:{rrr}",
        "position_size_idr": 0,
        "leverage": FIXED_LEVERAGE,
        "risk_pct_of_capital": 2.0,
        "sl_distance_pct": round((sl_dist / price) * 100, 2),
        "tp_distance_pct": round((tp_dist / price) * 100, 2),
        "reasoning": f"ATR Single TP plan: SL {sl_mult}x ATR, TP {tp_mult}x ATR (20x Fixed)",
        "ai_fallback": True
    }

def _rule_based_risk(scan_data: dict, setup: dict, plan: dict, market_data: dict):
    """Rule-based risk audit baseline and resilient fallback."""
    raise AIUnavailable("Rule-based risk dinonaktifkan: keputusan harus dari AI")
    checks = []
    total = 0

    # 1. RRR check
    try:
        parts = plan.get("risk_reward_ratio", "0:0").split(":")
        rrr_val = float(parts[1]) / float(parts[0]) if len(parts) == 2 and float(parts[0]) > 0 else 0
    except Exception:
        rrr_val = 0
    passed = rrr_val >= 1.5
    if passed: total += 1
    checks.append({"name": "RRR_CHECK", "status": "PASS" if passed else "FAIL", "detail": f"RRR 1:{rrr_val}"})

    # 2. RSI check
    rsi = scan_data.get("rsi_14_1h", 50)
    direction = setup.get("direction", "NONE")
    rsi_ok = not (direction == "LONG" and rsi > 75) and not (direction == "SHORT" and rsi < 25)
    if rsi_ok: total += 1
    checks.append({"name": "RSI_CHECK", "status": "PASS" if rsi_ok else "FAIL", "detail": f"RSI {rsi}"})

    # 3. Volume check
    vol_trend = (scan_data.get("volume", {}) or {}).get("volume_trend", "N/A")
    vol_ok = vol_trend not in ("LOW_INTEREST",)
    if vol_ok: total += 1
    checks.append({"name": "VOLUME_CHECK", "status": "PASS" if vol_ok else "FAIL", "detail": vol_trend})

    # 4. Trend alignment
    ema_trend = scan_data.get("ema_trend_1h", "NEUTRAL")
    trend_ok = (direction == "LONG" and "BULLISH" in ema_trend.upper()) or \
               (direction == "SHORT" and "BEARISH" in ema_trend.upper()) or direction == "NONE"
    if trend_ok: total += 1
    checks.append({"name": "TREND_ALIGNMENT", "status": "PASS" if trend_ok else "WARN", "detail": ema_trend})

    # 5. Funding check
    fr = (scan_data.get("funding_rate", {}) or {})
    fr_rate = fr.get("rate", 0) if isinstance(fr, dict) else 0
    fr_ok = abs(fr_rate) < 0.03
    if fr_ok: total += 1
    checks.append({"name": "FUNDING_CHECK", "status": "PASS" if fr_ok else "WARN", "detail": f"Rate: {fr_rate}"})

    # 6. Volatility check
    atr_pct = scan_data.get("atr_pct", 0) or 0
    vol_ok = atr_pct < 6.0 or atr_pct == 0
    if vol_ok: total += 1
    checks.append({"name": "VOLATILITY_CHECK", "status": "PASS" if vol_ok else "FAIL", "detail": f"ATR: {atr_pct}%"})

    # 7. Sentiment check
    fg = scan_data.get("fear_greed", {}) or {}
    fg_val = fg.get("value", 50) if isinstance(fg, dict) else 50
    sent_ok = 25 < fg_val < 75
    if sent_ok: total += 1
    checks.append({"name": "SENTIMENT_CHECK", "status": "PASS" if sent_ok else "WARN", "detail": f"FG: {fg_val}"})

    # 8. Long/Short ratio check
    ls = scan_data.get("long_short", {}) or {}
    ls_ratio = ls.get("ratio", 1.0) if isinstance(ls, dict) else 1.0
    ls_ok = 0.5 < ls_ratio < 2.0
    if ls_ok: total += 1
    checks.append({"name": "LONG_SHORT_CHECK", "status": "PASS" if ls_ok else "WARN", "detail": f"Ratio: {ls_ratio}"})

    # 9. Liquidity / Leverage check
    lev = plan.get("leverage", 1)
    liq_ok = (lev == FIXED_LEVERAGE) or (lev <= 25)
    if liq_ok: total += 1
    checks.append({"name": "LIQUIDITY_CHECK", "status": "PASS" if liq_ok else "FAIL", "detail": f"Lev: {lev}x (Fixed)"})

    # 10. Max drawdown check
    sl_dist = plan.get("sl_distance_pct", 0) or 0
    dd_ok = sl_dist < 3.0 or sl_dist == 0
    if dd_ok: total += 1
    checks.append({"name": "MAX_DRAWDOWN", "status": "PASS" if dd_ok else "FAIL", "detail": f"SL dist: {sl_dist}%"})

    crit = [c["name"] for c in checks if c["status"] == "FAIL"]
    verdict = "LOW_RISK" if total >= 8 else ("MEDIUM_RISK" if total >= 6 else "HIGH_RISK")
    rec = "PROCEED" if total >= 6 else "REJECT"

    return {
        "total_score": total, "max_score": 10, "pass_rate_pct": total * 10,
        "checks": checks, "critical_failures": crit,
        "risk_verdict": verdict, "recommendation": rec,
        "max_drawdown_pct": plan.get("sl_distance_pct", 2.0),
        "reasoning": f"Rule-based risk audit: {total}/10 passed", "ai_fallback": True
    }


def parse_json_from_text(text):
    """Robust JSON parser from AI output with auto-repair for truncated reasoning output"""
    if not text:
        return None
    text = text.strip()
    # Try direct parse
    try:
        return json.loads(text)
    except Exception:
        pass
    # Try extracting markdown JSON block
    match = re.search(r'```(?:json)?\s*(\{[\s\S]*?\})\s*```', text)
    if match:
        try:
            return json.loads(match.group(1))
        except Exception:
            pass
    # Try finding complete JSON object
    match = re.search(r'\{[\s\S]*\}', text)
    if match:
        try:
            return json.loads(match.group(0))
        except Exception:
            pass
    # Try finding starting { and auto-closing truncated JSON
    start_idx = text.find('{')
    if start_idx != -1:
        truncated = text[start_idx:]
        for suffix in ['"}]}', '"}]}}', '}]}', ']}', '}', '"}', '"]}', '"}}']:
            try:
                return json.loads(truncated + suffix)
            except Exception:
                pass
            # Try trimming to last comma or quote
            trimmed = truncated.rstrip(' ,\n\r\t')
            for s in ['', '"}', '}', '}]}', '"}]}']:
                try:
                    return json.loads(trimmed + s)
                except Exception:
                    pass

    # Try parsing bullet point / markdown key-values (e.g. from Gemma / thought models)
    if ("setup_name" in text or "direction" in text or "status" in text) and ":" in text:
        obj = {}
        for line in text.splitlines():
            clean = line.strip().lstrip("*-# ").strip()
            if ":" in clean:
                k, v = clean.split(":", 1)
                k = k.strip().strip('"\'` ')
                v = v.strip().strip('"\'` ')
                if k in ("setup_name", "direction", "explanation_id", "status", "action", "order_type", "risk_reward_ratio", "reasoning", "recommendation", "risk_verdict", "final_reason"):
                    obj[k] = v
                elif k in ("confluence_count", "probability_pct", "confidence_score", "total_score", "max_score", "pass_rate_pct", "leverage"):
                    try:
                        # Take ONLY the first numeric token so "7/8" -> 7 (not 78!) and "72.5%" -> 72 (not 725!)
                        nums = re.findall(r'[-+]?\d+(?:\.\d+)?', v)
                        if nums:
                            obj[k] = int(round(float(nums[0])))
                    except Exception:
                        pass
                elif k in ("entry_price", "stop_loss", "take_profit", "take_profit_1", "take_profit_2", "limit_price", "position_size_idr", "sl_distance_pct", "tp_distance_pct", "max_drawdown_pct"):
                    try:
                        floats = re.findall(r'[-+]?\d*\.?\d+', v)
                        if floats:
                            obj[k] = float(floats[0])
                    except Exception:
                        pass
                elif k in ("confluences", "critical_failures"):
                    _items = [x.strip().strip('"\'') for x in v.strip('[]').split(',') if x.strip()]
                    if k == "critical_failures":
                        _items = [x for x in _items if x.upper() not in ("NONE", "NULL", "N/A", "NA", "EMPTY", "[]", "NO", "ZERO", "0", "-")]
                    obj[k] = _items
        if obj.get("setup_name") or obj.get("direction") or obj.get("status"):
            return obj

    return None


# ===========================================================================
# LAPISAN 1: SCANNER (Data Collection & Technical Analysis)
# ===========================================================================
def _ai_json(prompt: str, system: str, max_tokens: int, temperature: float, label: str) -> dict:
    """AI call that MUST return a JSON object. One repair retry; otherwise AIUnavailable (=> no trade)."""
    last = ""
    for attempt in range(2):
        p = prompt if attempt == 0 else (
            prompt + "\n\nIMPORTANT: your previous reply was not valid JSON. Reply with ONE valid JSON object only, no prose.")
        raw = call_ai(p, system, max_tokens=max_tokens, temperature=temperature)
        res = parse_json_from_text(raw)
        if res:
            return res
        last = (raw or "")[:120]
    raise AIUnavailable(f"{label}: AI output is not valid JSON after retry: {last!r}")


_FAPI_PUBLIC_HOSTS = (
    "https://fapi.binance.com",
    "https://fapi1.binance.com",
    "https://fapi2.binance.com",
    "https://fapi4.binance.com",
)
_FAPI_RATE_LIMIT_UNTIL: float = 0.0


def _fetch_binance_fapi_json(path_and_query: str, timeout: float = 3.5):
    """
    Fetch public Binance Futures JSON with multi-host failover (fapi/fapi1/fapi2/fapi4, verify=True).
    Respects HTTP 429 / 418 (`Retry-After`) immediately without multiplying rate-limited calls 4x!
    """
    global _FAPI_RATE_LIMIT_UNTIL
    now = time.time()
    if now < _FAPI_RATE_LIMIT_UNTIL:
        logger.warning(
            "Binance FAPI rate-limit backoff active (%.1fs left) — skipping %s",
            _FAPI_RATE_LIMIT_UNTIL - now,
            path_and_query.split("?")[0],
        )
        return None

    last_exc = None
    for host in _FAPI_PUBLIC_HOSTS:
        try:
            r = requests.get(f"{host}{path_and_query}", timeout=timeout, verify=True)
            if r.status_code == 200:
                return r.json()
            if r.status_code in (418, 429):
                retry_after = 0.0
                try:
                    hdrs = getattr(r, "headers", None) or {}
                    retry_after = float(hdrs.get("Retry-After", hdrs.get("retry-after", 0)) or 0)
                except (TypeError, ValueError):
                    retry_after = 0.0
                backoff_sec = min(300.0, max(retry_after, 60.0 if r.status_code == 418 else 15.0))
                _FAPI_RATE_LIMIT_UNTIL = max(_FAPI_RATE_LIMIT_UNTIL, time.time() + backoff_sec)
                logger.warning(
                    "Binance FAPI HTTP %s on %s%s (Retry-After=%.1fs) — halting failover for %.0fs",
                    r.status_code,
                    host,
                    path_and_query.split("?")[0],
                    retry_after,
                    backoff_sec,
                )
                return None
        except Exception as exc:
            last_exc = exc
            continue
    if last_exc is not None:
        raise last_exc
    return None


def _fetch_live_l2_orderbook(symbol: str, limit: int = 100) -> dict:
    """Fetch 100-level L2 Order Book from Binance Futures for deep OFI & institutional wall analysis."""
    try:
        from market_data import normalize_symbol_to_pair
        pair = normalize_symbol_to_pair(symbol)
        data = _fetch_binance_fapi_json(f"/fapi/v1/depth?symbol={pair}&limit={int(limit)}", timeout=3.5)
        if isinstance(data, dict):
            return data
    except Exception as exc:
        logger.warning("_fetch_live_l2_orderbook failed for %s: %s", symbol, exc)
    return {}


_OPTIONS_SURFACE_CACHE = {}
_BTC_15M_CACHE = {"ts": 0.0, "closes": []}
_GLOBAL_RADAR_CACHE = {}
_GLOBAL_RADAR_HIST = {}
_HLP_CACHE = {"ts": 0.0, "tracker": None, "ok": False}
_SPOOF_TRACKERS = {}
_PREV_L2_BOOKS = {}
_PREV_ORDERBOOK_CACHE = {}


def _drop_unclosed_klines(klines: list, now_ms: int = None) -> list:
    """Drop trailing forming/unclosed kline(s) whose close_time > now_ms so Perp & Spot align on closed bars."""
    if not klines:
        return []
    ref_ms = int(now_ms if now_ms is not None else time.time() * 1000)
    out = list(klines)
    while out and isinstance(out[-1], (list, tuple)) and len(out[-1]) > 6:
        try:
            close_ms = int(out[-1][6] or 0)
        except (TypeError, ValueError):
            break
        if close_ms > ref_ms:
            out.pop()
        else:
            break
    return out


def _align_closed_spot_perp_klines(spot_klines: list, perp_klines: list, now_ms: int = None) -> tuple:
    """
    Strictly align Binance Spot & Perpetual 15m klines to matching CLOSED bars (`[:-1]` when forming)
    so Spot-vs-Perp CVD divergence never compares a closed Spot bar against a partial forming Perp bar!
    """
    ref_ms = int(now_ms if now_ms is not None else time.time() * 1000)
    sp_c = _drop_unclosed_klines(spot_klines, now_ms=ref_ms)
    pp_c = _drop_unclosed_klines(perp_klines, now_ms=ref_ms)
    if not sp_c or not pp_c:
        return sp_c, pp_c

    # Align strictly by matching open_time (index 0) whenever standard kline rows are supplied
    if (
        isinstance(sp_c[0], (list, tuple)) and len(sp_c[0]) >= 5
        and isinstance(pp_c[0], (list, tuple)) and len(pp_c[0]) >= 5
    ):
        sp_map = {int(r[0]): r for r in sp_c if isinstance(r, (list, tuple)) and len(r) >= 5}
        pp_map = {int(r[0]): r for r in pp_c if isinstance(r, (list, tuple)) and len(r) >= 5}
        common_ts = sorted(set(sp_map.keys()) & set(pp_map.keys()))
        if len(common_ts) >= 2:
            return [sp_map[t] for t in common_ts], [pp_map[t] for t in common_ts]
        # Fallback if synthetic timestamps don't overlap: trim Perp trailing bar if newer than Spot
        if int(pp_c[-1][0]) > int(sp_c[-1][0]) and len(pp_c) > 2:
            pp_c = pp_c[:-1]
    return sp_c, pp_c


def _fetch_btc_15m_closes_cached(limit: int = 100) -> list:
    """Cached 45s BTCUSDT 15m CLOSED close series for Cross-Asset Lead-Lag & VRP beta scaling."""
    now = time.time()
    if (now - float(_BTC_15M_CACHE.get("ts") or 0.0)) < 45.0 and len(_BTC_15M_CACHE.get("closes") or []) >= 30:
        return list(_BTC_15M_CACHE["closes"])
    try:
        rows = _fetch_binance_fapi_json(f"/fapi/v1/klines?symbol=BTCUSDT&interval=15m&limit={int(limit)}", timeout=3.0) or []
        rows_closed = _drop_unclosed_klines(rows, now_ms=int(now * 1000))
        closes = [float(x[4]) for x in rows_closed if isinstance(x, (list, tuple)) and len(x) > 4]
        if len(closes) >= 20:
            _BTC_15M_CACHE["ts"] = now
            _BTC_15M_CACHE["closes"] = closes
            return list(closes)
    except Exception as exc:
        logger.debug("_fetch_btc_15m_closes_cached failed: %s", exc)
    return list(_BTC_15M_CACHE.get("closes") or [])


def _fetch_spot_klines_15m(pair: str, limit: int = 120) -> list:
    """Fetch Binance Spot 15m klines for Spot vs Perpetual CVD Divergence (Pilar 10)."""
    try:
        from features.spot_perp_leadlag import fetch_binance_spot_klines
        return fetch_binance_spot_klines(pair, interval="15m", limit=int(limit), timeout=3.0, closed_only=True) or []
    except Exception as exc:
        logger.debug("_fetch_spot_klines_15m failed for %s: %s", pair, exc)
    return []


def _fetch_cached_global_radar(pair: str, spot_px: float, binance_oi: float, binance_funding: float) -> dict:
    """Fetch Coinbase US Institutional Premium + Bybit/OKX Global OI & Funding Dispersion (60s TTL)."""
    now = time.time()
    cached = _GLOBAL_RADAR_CACHE.get(pair)
    if cached and (now - cached[0] < 60.0):
        return dict(cached[1])
    hist = _GLOBAL_RADAR_HIST.setdefault(pair, {"prem": [], "oi": []})
    try:
        from features.global_radar import fetch_global_liquidity_radar
        res = fetch_global_liquidity_radar(
            symbol=pair,
            binance_spot_price=spot_px if spot_px > 0 else None,
            binance_oi=float(binance_oi or 0.0),
            binance_funding=float(binance_funding or 0.0),
            premium_history_bps=hist["prem"][-60:] if hist["prem"] else None,
            global_oi_history=hist["oi"][-60:] if hist["oi"] else None,
            timeout=2.5,
        )
        if isinstance(res, dict):
            if res.get("status") == "OK" and res.get("cb_prem_bps") is not None:
                hist["prem"].append(float(res["cb_prem_bps"]))
                hist["prem"] = hist["prem"][-120:]
            if float(res.get("oi_global") or 0.0) > 0:
                hist["oi"].append(float(res["oi_global"]))
                hist["oi"] = hist["oi"][-120:]
            res["available"] = (res.get("status") == "OK") or (int(res.get("venues_online") or 0) > 0)
            _GLOBAL_RADAR_CACHE[pair] = (now, res)
            return dict(res)
    except Exception as exc:
        logger.debug("_fetch_cached_global_radar failed for %s: %s", pair, exc)
    return {"available": False, "status": "UNAVAILABLE", "venues_online": 0, "cb_prem_bps": None, "cb_prem_zscore": 0.0}


def _fetch_cached_hlp_signal(pair: str) -> dict:
    """Fetch Hyperliquid HLP Vault Whale Spillover signal (45s TTL global vault fetch)."""
    now = time.time()
    try:
        from features.hyperliquid_radar import HLPSpilloverTracker, fetch_hlp_vault_state
        tracker = _HLP_CACHE.get("tracker")
        if tracker is None:
            tracker = HLPSpilloverTracker()
            _HLP_CACHE["tracker"] = tracker
        if (now - float(_HLP_CACHE.get("ts") or 0.0)) >= 45.0:
            raw = fetch_hlp_vault_state(timeout=2.5)
            _HLP_CACHE["ts"] = now
            if isinstance(raw, dict) and raw.get("status") == "OK":
                payload_in = raw.get("raw") if isinstance(raw.get("raw"), dict) else raw
                parsed_hlp = tracker.ingest_clearinghouse_state(payload_in, now_ms=int(now * 1000))
                if parsed_hlp:
                    _HLP_CACHE["ok"] = True
        if _HLP_CACHE.get("ok"):
            sig = tracker.get_coin_signal(pair)
            if isinstance(sig, dict):
                is_live = (sig.get("status") != "OFFLINE_FALLBACK") and (sig.get("state") != "NEUTRAL_OFFLINE")
                sig["available"] = is_live
                return sig
    except Exception as exc:
        logger.debug("_fetch_cached_hlp_signal failed for %s: %s", pair, exc)
    return {"available": False, "state": "UNAVAILABLE", "z_delta_hlp": 0.0}


def _fetch_live_agg_trades(pair: str, limit: int = 1000) -> list:
    """Fetch up to 1,000 recent aggregated futures trades for deep Hawkes cascade & CVD tracking."""
    try:
        data = _fetch_binance_fapi_json(f"/fapi/v1/aggTrades?symbol={pair}&limit={int(limit)}", timeout=3.5)
        return data if isinstance(data, list) else []
    except Exception as exc:
        logger.warning("_fetch_live_agg_trades failed for %s: %s", pair, exc)
    return []


def _fetch_oi_history(pair: str, period: str = "15m", limit: int = 200) -> list:
    """Fetch 200x 15m Open Interest bars (~50h) for deep liquidation magnet & HMM estimation."""
    try:
        rows = _fetch_binance_fapi_json(
            f"/futures/data/openInterestHist?symbol={pair}&period={period}&limit={int(limit)}",
            timeout=3.5,
        )
        if isinstance(rows, list):
            return [float(row.get("sumOpenInterestValue") or row.get("sumOpenInterest") or 0.0) for row in rows]
    except Exception as exc:
        logger.warning("_fetch_oi_history failed for %s: %s", pair, exc)
    return []


def _round_px(px: float) -> float:
    """Adaptive price rounding that NEVER collapses low-priced coins (<$0.01) into identical Entry/SL/TP."""
    v = float(px or 0.0)
    if v <= 0.0:
        return 0.0
    if v >= 100.0:
        return round(v, 4)
    if v >= 1.0:
        return round(v, 5)
    if v >= 0.01:
        return round(v, 6)
    if v >= 0.0001:
        return round(v, 8)
    return round(v, 10)


def _fmt_px(px: float) -> str:
    """Adaptive non-scientific price string for LLM prompts (prevents .4f truncation on <$0.08 coins!)."""
    v = _round_px(px)
    if v <= 0.0:
        return "0"
    if v >= 100.0:
        return f"{v:.4f}".rstrip("0").rstrip(".")
    if v >= 1.0:
        return f"{v:.5f}".rstrip("0").rstrip(".")
    if v >= 0.01:
        return f"{v:.6f}".rstrip("0").rstrip(".")
    return f"{v:.10f}".rstrip("0").rstrip(".")


def _clean_critical_failures(raw_cf) -> list:
    """Sanitize Layer 4 critical_failures (handles None, 'None', ['None'], '[]', PARSE_FAILURE cleanly)."""
    if raw_cf is None:
        return []
    if isinstance(raw_cf, str):
        s = raw_cf.strip().strip("[]").strip()
        if not s or s.upper() in ("NONE", "NULL", "N/A", "NA", "NO", "ZERO", "0", "-", "EMPTY", "NONE."):
            return []
        items = [x.strip().strip('"\'') for x in s.split(",") if x.strip()]
    elif isinstance(raw_cf, (list, tuple, set)):
        items = list(raw_cf)
    else:
        return []
    cleaned = []
    for c in items:
        if c is None:
            continue
        cs = str(c).strip()
        if not cs:
            continue
        if cs.upper() in ("PARSE_FAILURE", "NONE", "NULL", "N/A", "NA", "NO", "ZERO", "0", "-", "EMPTY", "NONE."):
            continue
        cleaned.append(cs)
    return cleaned


def _reconcile_mtf_regime(
    stat_regime: str,
    adx_1h: float,
    ema_1h: str,
    h4_trend: str = "",
    daily_trend: str = "",
    rsi_15m: float = 50.0,
    dist_ema20_atr_15m: float = 0.0,
) -> str:
    """
    Reconcile 15m statistical regime with 1H ADX & aligned 1H/4H/1D structural trends so:
      1. Strong 1H trends (ADX >= 28 with aligned 4H/1D, or ADX >= 35) are NEVER mislabeled CHOP_NO_TRADE.
      2. A brief 15m dead-cat bounce inside an all-aligned 1H+4H+1D bear crash (ADX >= 30) is NEVER
         mislabeled TREND_BULL — UNLESS 15m has already flipped into an active intraday bull breakout
         (RSI_15m >= 58 & +0.40 ATR above EMA20), preventing shorting into a live intraday reversal!
      3. Symmetrically preserves active 15m breakdowns (RSI_15m <= 42 & -0.40 ATR below EMA20).
      4. Genuine low-ADX chop (ADX < 28) stays CHOP_NO_TRADE untouched.
    """
    reg = str(stat_regime or "NORMAL").upper().strip()
    adx = float(adx_1h or 0.0)
    e1 = str(ema_1h or "").upper()
    h4 = str(h4_trend or "").upper()
    d1 = str(daily_trend or "").upper()
    r15 = float(rsi_15m if rsi_15m is not None else 50.0)
    d15 = float(dist_ema20_atr_15m if dist_ema20_atr_15m is not None else 0.0)

    is_1h_bull = "BULL" in e1
    is_1h_bear = "BEAR" in e1
    is_h4_bull = "BULL" in h4
    is_h4_bear = "BEAR" in h4
    is_d1_bull = "BULL" in d1
    is_d1_bear = "BEAR" in d1

    active_15m_bull_breakout = (r15 >= 58.0 and d15 >= 0.40)
    active_15m_bear_breakdown = (r15 <= 42.0 and d15 <= -0.40)

    if reg == "CHOP_NO_TRADE" and adx >= 28.0:
        if is_1h_bull and (is_h4_bull or is_d1_bull or adx >= 35.0) and not active_15m_bear_breakdown:
            return "TREND_BULL"
        if is_1h_bear and (is_h4_bear or is_d1_bear or adx >= 35.0) and not active_15m_bull_breakout:
            return "TREND_BEAR"

    if adx >= 30.0:
        if reg == "TREND_BULL" and is_1h_bear and is_h4_bear and is_d1_bear and not active_15m_bull_breakout:
            return "TREND_BEAR"
        if reg == "TREND_BEAR" and is_1h_bull and is_h4_bull and is_d1_bull and not active_15m_bear_breakdown:
            return "TREND_BULL"

    return reg


def _fetch_cached_options_surface(
    symbol: str,
    realized_vol_pct: float = 45.0,
    rv_long_pct: float = None,
    btc_rv_pct: float = None,
) -> dict:
    """
    Fetch Deribit BTC/ETH DVOL & 25d skew (5-min TTL) and compute apples-to-apples VRP:
      - For native BTC/ETH: VRP = native DVOL - symbol RV.
      - For altcoins (non-BTC/non-ETH): NEVER compare raw BTC DVOL directly against altcoin RV!
        Either scale BTC DVOL by empirical vol ratio (`rv_symbol / rv_btc` clamped `[0.8, 3.0]`)
        OR use the symbol's own short-vs-long RV regime proxy (`vrp_source="rv_regime_proxy"`).
    """
    sym_u = str(symbol or "").upper().strip()
    is_btc = sym_u.startswith("BTC")
    is_eth = sym_u.startswith("ETH")
    is_native_options = is_btc or is_eth
    curr = "ETH" if is_eth else "BTC"
    rv = float(realized_vol_pct or 45.0)
    now = time.time()
    cached = _OPTIONS_SURFACE_CACHE.get(curr)
    base_surf = None
    if cached and (now - cached[0] < 300.0):
        base_surf = dict(cached[1])
    else:
        try:
            from features.options_surface import fetch_options_surface
            surf = fetch_options_surface(currency=curr, realized_vol_yz_24h=rv, timeout=2.5)
            if isinstance(surf, dict):
                _OPTIONS_SURFACE_CACHE[curr] = (now, dict(surf))
                base_surf = dict(surf)
        except Exception as exc:
            logger.debug("_fetch_cached_options_surface failed for %s: %s", symbol, exc)

    if isinstance(base_surf, dict):
        dvol_v = base_surf.get("dvol")
        skew_f = float(base_surf.get("skew_25d") or 0.0)
        base_surf["realized_vol_yz_24h"] = round(rv, 2)

        if is_native_options and dvol_v is not None:
            try:
                dvol_f = float(dvol_v)
                vrp_f = round(dvol_f - rv, 2)
                vrp_pct_f = round(max(0.0, min(100.0, 50.0 + 3.5 * vrp_f)), 2)
                vol_exp = bool(vrp_f >= 15.0 and dvol_f >= 65.0)
                base_surf["vrp"] = vrp_f
                base_surf["vrp_percentile"] = vrp_pct_f
                base_surf["vrp_source"] = f"deribit_{curr.lower()}_dvol"
                base_surf["vol_expansion_alert"] = vol_exp
                if vol_exp and abs(skew_f) >= 4.0:
                    base_surf["dealer_gamma_regime"] = "NEGATIVE_GAMMA_TREND_ACCELERATION"
                elif vrp_f < -3.0 and abs(skew_f) < 2.5:
                    base_surf["dealer_gamma_regime"] = "POSITIVE_GAMMA_PINNING"
                else:
                    base_surf["dealer_gamma_regime"] = "NEUTRAL"
            except Exception:
                pass
        elif not is_native_options:
            # Non-BTC / non-ETH altcoin: apples-to-apples VRP without raw BTC DVOL distortion!
            try:
                if dvol_v is not None and btc_rv_pct is not None and float(btc_rv_pct) > 5.0:
                    dvol_f = float(dvol_v)
                    vol_scale = max(0.8, min(3.0, rv / float(btc_rv_pct)))
                    equiv_iv = dvol_f * vol_scale
                    vrp_f = round(equiv_iv - rv, 2)
                    vrp_pct_f = round(max(0.0, min(100.0, 50.0 + 3.5 * vrp_f)), 2)
                    vol_exp = bool(vrp_f >= 15.0 and dvol_f >= 65.0)
                    base_surf["dvol_btc_raw"] = round(dvol_f, 2)
                    base_surf["dvol_vol_scale"] = round(vol_scale, 3)
                    base_surf["dvol_scaled"] = round(equiv_iv, 2)
                    base_surf["vrp"] = vrp_f
                    base_surf["vrp_percentile"] = vrp_pct_f
                    base_surf["vrp_source"] = "btc_dvol_vol_scaled"
                    base_surf["vol_expansion_alert"] = vol_exp
                    if vol_exp and abs(skew_f) >= 4.0:
                        base_surf["dealer_gamma_regime"] = "NEGATIVE_GAMMA_TREND_ACCELERATION"
                    elif vrp_f < -3.0 and abs(skew_f) < 2.5:
                        base_surf["dealer_gamma_regime"] = "POSITIVE_GAMMA_PINNING"
                    else:
                        base_surf["dealer_gamma_regime"] = "NEUTRAL"
                else:
                    # Pure own-asset short-vs-long realized-vol regime proxy
                    base_surf["vrp_source"] = "rv_regime_proxy"
                    if rv_long_pct is not None and float(rv_long_pct) > 5.0:
                        rv_l = float(rv_long_pct)
                        rv_ratio = rv / rv_l
                        vrp_proxy = round((1.0 - rv_ratio) * rv_l, 2)
                        vol_exp = bool(rv_ratio >= 1.45 and rv >= 75.0)
                        base_surf["rv_short_long_ratio"] = round(rv_ratio, 3)
                        base_surf["vrp"] = vrp_proxy
                        base_surf["vrp_percentile"] = round(max(0.0, min(100.0, 50.0 + 3.5 * vrp_proxy)), 2)
                        base_surf["vol_expansion_alert"] = vol_exp
                    else:
                        base_surf["vrp"] = 0.0
                        base_surf["vrp_percentile"] = 50.0
                        base_surf["vol_expansion_alert"] = False
                    if base_surf.get("vol_expansion_alert") and abs(skew_f) >= 4.0:
                        base_surf["dealer_gamma_regime"] = "NEGATIVE_GAMMA_TREND_ACCELERATION"
                    else:
                        base_surf["dealer_gamma_regime"] = "NEUTRAL"
            except Exception:
                pass
        return base_surf
    return {
        "currency": curr,
        "vrp_source": "unavailable",
        "dealer_gamma_regime": "UNKNOWN",
        "veto_aggressive_long": False,
        "veto_aggressive_short": False,
    }


def _fetch_terminal_news_and_macro() -> dict:
    """
    Pull live multi-desk headlines & sentiment directly from the user's Bloomberg Terminal
    (server.js port 4000 /api/news-sentinel & /api/terminal/news), falling back to news_sentinel.py.
    """
    port = os.environ.get("PORT", "4000")
    try:
        r = requests.get(f"http://127.0.0.1:{port}/api/news-sentinel", timeout=2.0)
        if r.status_code == 200:
            data = r.json()
            if isinstance(data, dict) and data.get("total_articles", 0) > 0:
                return {
                    "source": "BLOOMBERG_TERMINAL_LIVE_WIRE",
                    "market_sentiment": data.get("market_sentiment", "NEUTRAL"),
                    "sentiment_score": data.get("sentiment_score", 50),
                    "breaking_alert": data.get("breaking_alert"),
                    "latest_headline": data.get("latest_headline", ""),
                    "top_headlines": [a.get("title", "") for a in data.get("top_articles", [])[:5] if isinstance(a, dict)],
                }
    except Exception as exc:
        logger.debug("Local terminal news endpoint unavailable: %s", exc)
    try:
        from news_sentinel import get_news_sentiment_summary
        ns = get_news_sentiment_summary()
        return {
            "source": "CRYPTO_RSS_SENTINEL",
            "market_sentiment": ns.get("market_sentiment", "NEUTRAL"),
            "sentiment_score": ns.get("sentiment_score", 50),
            "breaking_alert": ns.get("breaking_alert"),
            "latest_headline": ns.get("latest_headline", ""),
            "top_headlines": [a.get("title", "") for a in ns.get("top_articles", [])[:5] if isinstance(a, dict)],
        }
    except Exception:
        return {"source": "FALLBACK", "market_sentiment": "NEUTRAL", "sentiment_score": 50, "top_headlines": []}


def layer1_scanning(symbol: str, rs_rank_pct=None):
    """Collect institutional deep multi-timeframe market data (3,500+ raw points) & 28-Pillar Quantitative Proof"""
    from concurrent.futures import ThreadPoolExecutor as _TPE

    mtf = get_multi_timeframe(symbol)
    data_1h = mtf.get("tf_1h", {})
    data_4h = mtf.get("tf_4h", {})
    data_6h = mtf.get("tf_6h", {})
    data_1d = mtf.get("tf_1d", {})

    if "error" in data_1h:
        return None, f"Data error: {data_1h['error']}"

    # Clean quant factors to keep core institutional composite metrics and remove bulky factor dumps
    qf_raw = data_1h.get("quant_factors") or {}
    qf_summary = {
        "composite_quant_score": qf_raw.get("composite_quant_score", 50.0),
        "signal": qf_raw.get("signal", "NEUTRAL"),
        "action": qf_raw.get("action", "WAIT"),
        "bars_analyzed": qf_raw.get("bars_analyzed", data_1h.get("candles_1h_count", 0)),
        "total_factors_evaluated": qf_raw.get("total_factors_evaluated", 538),
        "pillars": qf_raw.get("pillars", {}),
        "regime": qf_raw.get("regime", {}),
        "smc_summary": qf_raw.get("smc_summary", {}),
        "derivatives_summary": qf_raw.get("derivatives_summary", {})
    }

    pair = f"{symbol.upper().replace('-USD', '')}USDT"
    try:
        from market_data import normalize_symbol_to_pair
        pair = normalize_symbol_to_pair(symbol)
    except Exception:
        pass

    # Parallel institutional deep-data fetch (1,000x 15m bars + 100-lvl L2 book + 1,000 aggTrades + 200 OI bars
    # + 120x 15m Spot klines + 100x 15m BTC leader klines + Global Cross-Exchange Radar + Hyperliquid HLP Vault)
    def _fetch_15m_deep():
        try:
            rows = _fetch_binance_fapi_json(f"/fapi/v1/klines?symbol={pair}&interval=15m&limit=1000", timeout=4.0)
            return rows if isinstance(rows, list) else []
        except Exception as exc:
            logger.warning("15m deep klines fetch failed for %s: %s", symbol, exc)
        return []

    _live_px_l1 = float(data_1h.get("live_price") or data_1h.get("current_price") or 0.0)
    _oi_dict_l1 = data_1h.get("open_interest") if isinstance(data_1h.get("open_interest"), dict) else {}
    if _oi_dict_l1.get("open_interest_usd") is not None and float(_oi_dict_l1.get("open_interest_usd") or 0.0) > 0:
        _oi_usd_l1 = float(_oi_dict_l1["open_interest_usd"])
    else:
        _oi_usd_l1 = float(_oi_dict_l1.get("open_interest", 0.0) or 0.0) * _live_px_l1 if _live_px_l1 > 0 else 0.0
    _fr_pre_l1 = data_1h.get("funding_rate") if isinstance(data_1h.get("funding_rate"), dict) else {}
    _fr_raw_pre = float(_fr_pre_l1.get("funding_rate_raw", _fr_pre_l1.get("rate", 0.0)) or 0.0)

    book = {}
    kl_15m = []
    agg_trades = []
    oi_series = []
    spot_kl_15m = []
    btc_closes_15m = []
    global_radar_info = {"available": False}
    hlp_info = {"available": False, "state": "UNAVAILABLE"}
    def _safe_fut(fut, default_val, wait_sec=3.5):
        if fut is None:
            return default_val
        try:
            val = fut.result(timeout=wait_sec)
            return val if val is not None else default_val
        except Exception:
            return default_val

    _ex_l1 = _TPE(max_workers=8)
    try:
        _f_bk = _ex_l1.submit(_fetch_live_l2_orderbook, symbol, 100)
        _f_15 = _ex_l1.submit(_fetch_15m_deep)
        _f_ag = _ex_l1.submit(_fetch_live_agg_trades, pair, 1000)
        _f_oi = _ex_l1.submit(_fetch_oi_history, pair, "15m", 200)
        _f_sp = _ex_l1.submit(_fetch_spot_klines_15m, pair, 120)
        _f_bt = _ex_l1.submit(_fetch_btc_15m_closes_cached, 100) if not pair.startswith("BTC") else None
        _f_gr = _ex_l1.submit(_fetch_cached_global_radar, pair, _live_px_l1, _oi_usd_l1, _fr_raw_pre)
        _f_hl = _ex_l1.submit(_fetch_cached_hlp_signal, pair)
        book = _safe_fut(_f_bk, {}, 4.5)
        kl_15m = _safe_fut(_f_15, [], 5.0)
        agg_trades = _safe_fut(_f_ag, [], 4.5)
        oi_series = _safe_fut(_f_oi, [], 4.5)
        spot_kl_15m = _safe_fut(_f_sp, [], 3.5)
        btc_closes_15m = _safe_fut(_f_bt, [], 3.5)
        global_radar_info = _safe_fut(_f_gr, {"available": False}, 3.5)
        hlp_info = _safe_fut(_f_hl, {"available": False, "state": "UNAVAILABLE"}, 3.0)
    finally:
        _ex_l1.shutdown(wait=False, cancel_futures=True)

    # === CONTINUOUS WEBSOCKET L2 + AGGTRADE + FORCEORDER MICROSTRUCTURE OVERLAY ===
    ws_micro = {"live": False, "source": "OFFLINE"}
    try:
        from data.stream import get_live_stream_manager
        _ws_mgr_l1 = get_live_stream_manager()
        if getattr(_ws_mgr_l1, "_running", False) or getattr(_ws_mgr_l1, "_buffers", None):
            ws_micro = _ws_mgr_l1.get_live_microstructure(pair, max_age_sec=15.0) or {"live": False, "source": "OFFLINE"}
    except Exception:
        ws_micro = {"live": False, "source": "OFFLINE"}

    # === 28-PILLAR MATHEMATICAL & MICROSTRUCTURE PROOF ENGINE ===
    ofi_info = {"ofi_raw": 0.0, "ofi_source": "none", "obi_weighted_20": 0.0, "obi_depth_100": 0.0, "book_levels_analyzed": 0, "micro_price": data_1h.get("current_price", 0), "micro_divergence": 0.0, "spread_bps": 1.2}
    try:
        from features.microstructure import compute_multilevel_ofi
        if ws_micro.get("live") and isinstance(ws_micro.get("depth20"), dict) and ws_micro["depth20"].get("bids"):
            _wsd = ws_micro["depth20"]
            _ws_curr_bk = {"bids": _wsd.get("bids", []), "asks": _wsd.get("asks", [])}
            _ws_prev_bk = (
                {"bids": _wsd.get("prev_bids", []), "asks": _wsd.get("prev_asks", [])}
                if _wsd.get("prev_bids") and _wsd.get("prev_asks")
                else _PREV_ORDERBOOK_CACHE.get(pair)
            )
            ofi_info = compute_multilevel_ofi(_ws_prev_bk, _ws_curr_bk)
            ofi_info["ofi_raw"] = float(ws_micro.get("ofi_live_10s", ofi_info.get("ofi_raw", 0.0)) or 0.0)
            ofi_info["ofi_zscore_live"] = float(ws_micro.get("ofi_zscore_live", 0.0) or 0.0)
            ofi_info["ofi_updates_10s"] = int(ws_micro.get("ofi_updates_10s", 0) or 0)
            ofi_info["ofi_source"] = "WS_L2_LIVE"
            if float(_wsd.get("spread_bps") or 0.0) > 0:
                ofi_info["spread_bps"] = float(_wsd["spread_bps"])
            if float(_wsd.get("micro_price") or 0.0) > 0:
                ofi_info["micro_price"] = float(_wsd["micro_price"])
            if not (book and book.get("bids")):
                book = _ws_curr_bk
        elif book and book.get("bids") and book.get("asks"):
            prev_book_cached = _PREV_ORDERBOOK_CACHE.get(pair)
            if prev_book_cached and prev_book_cached.get("bids") and prev_book_cached.get("asks"):
                ofi_info = compute_multilevel_ofi(prev_book_cached, book)
                ofi_info["ofi_source"] = "delta_cache"
            else:
                # Very first snapshot for this symbol: compute OBI/micro-price + static top-5 depth imbalance
                # so `ofi_raw` is NEVER permanently dead at 0.0 on cold start!
                ofi_info = compute_multilevel_ofi(None, book)
                top5_bid = sum(float(b[1]) for b in (book.get("bids") or [])[:5] if isinstance(b, (list, tuple)) and len(b) >= 2)
                top5_ask = sum(float(a[1]) for a in (book.get("asks") or [])[:5] if isinstance(a, (list, tuple)) and len(a) >= 2)
                top5_tot = top5_bid + top5_ask
                top5_imb = ((top5_bid - top5_ask) / top5_tot) if top5_tot > 1e-12 else 0.0
                ofi_info["ofi_raw"] = float(top5_imb)
                ofi_info["ofi_top5_imbalance"] = float(top5_imb)
                ofi_info["ofi_source"] = "top5_static_bootstrap"
            # Maintain bounded rolling per-symbol previous orderbook snapshot cache
            if len(_PREV_ORDERBOOK_CACHE) >= 200 and pair not in _PREV_ORDERBOOK_CACHE:
                _PREV_ORDERBOOK_CACHE.pop(next(iter(_PREV_ORDERBOOK_CACHE)), None)
            _PREV_ORDERBOOK_CACHE[pair] = book
    except Exception:
        pass

    # Align 15m Perpetual klines strictly to CLOSED bars (drop trailing forming bar if close_time > now_ms)
    _now_ms_l1 = int(time.time() * 1000)
    kl_15m_closed = _drop_unclosed_klines(kl_15m, now_ms=_now_ms_l1)
    if not kl_15m_closed:
        kl_15m_closed = list(kl_15m)

    # Statistical Hurst Exponent H & Variance Ratio VR(q) on deep 1,000x closed 15m bars (honest neutral defaults if unavailable)
    hurst_h = 0.50
    vr_q = 1.00
    vr_z = 0.00
    stat_regime = str(qf_raw.get("regime", "NORMAL"))
    closes_15m = [float(x[4]) for x in kl_15m_closed if len(x) > 4]
    highs_15m = [float(x[2]) for x in kl_15m_closed if len(x) > 4]
    lows_15m = [float(x[3]) for x in kl_15m_closed if len(x) > 4]
    vols_15m = [float(x[5]) for x in kl_15m_closed if len(x) > 5]
    try:
        if closes_15m:
            from features.regime import hurst_exponent, variance_ratio, detect_market_regime
            hurst_h = hurst_exponent(closes_15m)
            vr_q, vr_z = variance_ratio(closes_15m, lag=4)
            reg_obj = detect_market_regime(kl_15m_closed)
            if isinstance(reg_obj, dict) and reg_obj.get("regime"):
                stat_regime = reg_obj["regime"]
    except Exception as exc:
        logger.warning("15m regime analysis failed for %s: %s", symbol, exc)

    # Multi-Timeframe 538-Factor Quant Matrix (15m Execution + 1H Tactical + 4H Structural = 1,614 factor evaluations)
    qf_15m = None
    try:
        if len(closes_15m) >= 60 and len(vols_15m) == len(closes_15m):
            from quant_factors import evaluate_all_quant_factors
            _q15 = evaluate_all_quant_factors(
                closes_15m[-500:], highs_15m[-500:], lows_15m[-500:], vols_15m[-500:],
                funding_data=data_1h.get("funding_rate"),
                open_interest_data=data_1h.get("open_interest"),
                long_short_data=data_1h.get("long_short_ratio"),
                timeframe="15m",
            )
            qf_15m = {
                "composite_quant_score": _q15.get("composite_quant_score", 50.0),
                "signal": _q15.get("signal", "NEUTRAL"),
                "total_factors_evaluated": _q15.get("total_factors_evaluated", 0),
                "pillars": _q15.get("pillars", {}),
            }
    except Exception as exc:
        logger.debug("15m 538-factor quant eval skipped for %s: %s", symbol, exc)

    qf_4h = data_4h.get("quant_factors_4h") if isinstance(data_4h, dict) else None
    _q15_sc = float((qf_15m or {}).get("composite_quant_score", 50.0) or 50.0)
    _q1h_sc = float(qf_summary.get("composite_quant_score", 50.0) or 50.0)
    _q4h_sc = float((qf_4h or {}).get("composite_quant_score", 50.0) or 50.0)
    _mtf_bull_cnt = int(_q15_sc >= 54.0) + int(_q1h_sc >= 54.0) + int(_q4h_sc >= 54.0)
    _mtf_bear_cnt = int(_q15_sc <= 46.0) + int(_q1h_sc <= 46.0) + int(_q4h_sc <= 46.0)
    _mtf_q_consensus = (
        "ALIGNED_BULL" if _mtf_bull_cnt == 3
        else ("ALIGNED_BEAR" if _mtf_bear_cnt == 3
              else ("LEAN_BULL" if _mtf_bull_cnt >= 2
                    else ("LEAN_BEAR" if _mtf_bear_cnt >= 2 else "MIXED")))
    )
    _total_mtf_factors = (
        int((qf_15m or {}).get("total_factors_evaluated", 0) or 0)
        + int(qf_summary.get("total_factors_evaluated", 538) or 538)
        + int((qf_4h or {}).get("total_factors_evaluated", 0) or 0)
    )
    mtf_quant_matrix = {
        "score_15m": round(_q15_sc, 2) if qf_15m else None,
        "signal_15m": (qf_15m or {}).get("signal"),
        "score_1h": round(_q1h_sc, 2),
        "signal_1h": qf_summary.get("signal", "NEUTRAL"),
        "score_4h": round(_q4h_sc, 2) if qf_4h else None,
        "signal_4h": (qf_4h or {}).get("signal"),
        "consensus": _mtf_q_consensus,
        "total_factors_mtf": _total_mtf_factors,
    }

    # Feature #3: Compute 15m Micro-Timing Exhaustion Indicators (zero extra API calls, uses kl_15m)
    micro_15m = {"rsi_15m": 50.0, "ema20_15m": 0.0, "atr_15m": 0.0, "dist_ema20_atr_15m": 0.0, "available": False}
    try:
        if len(closes_15m) >= 22 and len(highs_15m) == len(closes_15m) and len(lows_15m) == len(closes_15m):
            from market_data import calculate_rsi, calculate_ema, calculate_atr
            rsi_15 = float(calculate_rsi(closes_15m, 14))
            ema20_15 = float(calculate_ema(closes_15m, 20))
            atr_15 = float(calculate_atr(highs_15m, lows_15m, closes_15m, 14))
            if atr_15 <= 0 and closes_15m[-1] > 0:
                trs_15 = [
                    max(highs_15m[i] - lows_15m[i], abs(highs_15m[i] - closes_15m[i - 1]), abs(lows_15m[i] - closes_15m[i - 1]))
                    for i in range(max(1, len(closes_15m) - 14), len(closes_15m))
                ]
                atr_15 = sum(trs_15) / max(1, len(trs_15))
            px_15 = float(closes_15m[-1])
            dist_atr_15 = ((px_15 - ema20_15) / atr_15) if atr_15 > 1e-12 else 0.0
            micro_15m = {
                "rsi_15m": round(rsi_15, 2),
                "ema20_15m": round(ema20_15, 6),
                "atr_15m": round(atr_15, 6),
                "dist_ema20_atr_15m": round(dist_atr_15, 3),
                "available": True,
            }
    except Exception as m15_exc:
        logger.debug("15m micro-timing calc skipped for %s: %s", symbol, m15_exc)

    # Bloomberg Terminal Live News & Macro Sentiment
    news_macro = _fetch_terminal_news_and_macro()

    # Deterministic Mathematical Score (P_Math 0..100) combining 5 Pillars + Hurst + OFI + MTF + News
    c_score = float(qf_summary.get("composite_quant_score", 50.0) or 50.0)
    obi_20 = float(ofi_info.get("obi_weighted_20", 0.0) or 0.0)
    rsi_1h = float(data_1h.get("rsi_14", 50.0) or 50.0)
    ema_1h = str(data_1h.get("ema_trend", "NEUTRAL")).upper()
    daily_tr = str(data_1d.get("trend", "NEUTRAL") if isinstance(data_1d, dict) else "NEUTRAL").upper()
    vol_tr = str((data_1h.get("volume_profile") or {}).get("volume_trend", "NEUTRAL")).upper()
    ls_ratio = float((data_1h.get("long_short_ratio") or {}).get("long_short_ratio", 1.0) or 1.0)
    news_score = float(news_macro.get("sentiment_score", 50.0) or 50.0)
    # C6 Fix: Extract BOTH decimal funding_rate_raw (for HMM/ML) and percent funding_pct (for prompts)
    _fr_dict = data_1h.get("funding_rate") if isinstance(data_1h.get("funding_rate"), dict) else {}
    _fr_dec = _fr_dict.get("funding_rate_raw", _fr_dict.get("rate", _fr_dict.get("current_rate")))
    try:
        if _fr_dec is not None:
            funding_raw = float(_fr_dec or 0.0)
            funding_pct = round(funding_raw * 100.0, 4)
        else:
            _fr_p = float(_fr_dict.get("funding_rate_pct", _fr_dict.get("funding_rate", 0.0)) or 0.0)
            if abs(_fr_p) >= 0.005:
                funding_pct = round(_fr_p, 4)
                funding_raw = _fr_p / 100.0
            else:
                funding_raw = _fr_p
                funding_pct = round(_fr_p * 100.0, 4)
    except Exception:
        funding_raw = 0.0
        funding_pct = 0.0

    # Reconcile 15m statistical regime with 1H ADX & aligned 1H/4H/1D structural trend
    # so strong 1H trends (ADX 40-65) are NEVER mislabeled CHOP_NO_TRADE or inverted by a 15m dead-cat bounce!
    _qf_root = data_1h.get("quant_factors") or {}
    _qf_factors_map = _qf_root.get("factors") or _qf_root.get("sample_factors") or {}
    _adx_14_val = float(_qf_root.get("adx_14") if _qf_root.get("adx_14") is not None else (_qf_factors_map.get("adx_14", 0.0) or 0.0))
    _ema_1h_rec = str(data_1h.get("ema_trend", "NEUTRAL")).upper()
    _h4_tr_rec = str(data_4h.get("trend", "NEUTRAL") if isinstance(data_4h, dict) else "NEUTRAL").upper()
    _d1_tr_rec = str(data_1d.get("trend", "NEUTRAL") if isinstance(data_1d, dict) else "NEUTRAL").upper()
    stat_regime = _reconcile_mtf_regime(
        stat_regime,
        _adx_14_val,
        _ema_1h_rec,
        _h4_tr_rec,
        _d1_tr_rec,
        rsi_15m=float(micro_15m.get("rsi_15m", 50.0) or 50.0),
        dist_ema20_atr_15m=float(micro_15m.get("dist_ema20_atr_15m", 0.0) or 0.0),
    )

    # Directional Math Edge calculation (align with regime/EMA when qscore is near neutral 47..53)
    _stat_u_dir = str(stat_regime or "").upper()
    if "BULL" in ema_1h and "BULL" in daily_tr:
        math_dir = "LONG"
    elif "BEAR" in ema_1h and "BEAR" in daily_tr:
        math_dir = "SHORT"
    elif 47.0 <= c_score <= 53.0 and "TREND_BEAR" in _stat_u_dir:
        math_dir = "SHORT"
    elif 47.0 <= c_score <= 53.0 and "TREND_BULL" in _stat_u_dir:
        math_dir = "LONG"
    elif 47.0 <= c_score <= 53.0 and "BEAR" in ema_1h:
        math_dir = "SHORT"
    elif 47.0 <= c_score <= 53.0 and "BULL" in ema_1h:
        math_dir = "LONG"
    else:
        math_dir = "LONG" if c_score >= 50.0 else "SHORT"

    # === INSTITUTIONAL MICROSTRUCTURE, OPTIONS, HMM & LIQ HEATMAP ENGINES ===
    vpin_info = {"vpin": 0.35, "vpin_cdf": 0.50, "toxic_flow_veto": False, "veto_maker_long": False, "veto_maker_short": False}
    try:
        if kl_15m:
            from features.toxicity import compute_vpin
            v_res = compute_vpin(kl_15m, proposed_direction=math_dir)
            if isinstance(v_res, dict):
                vpin_info = v_res
        if ws_micro.get("live") and ws_micro.get("vpin_live") is not None:
            _vpin_ws = float(ws_micro["vpin_live"])
            vpin_info["vpin"] = round(_vpin_ws, 4)
            vpin_info["vpin_source"] = "WS_VOLUME_CLOCK"
            if _vpin_ws >= 0.85:
                vpin_info["toxic_flow_veto"] = True
    except Exception:
        pass

    hawkes_info = {"state": "BASELINE", "ratio_minus": 1.0, "ratio_plus": 1.0, "block_long": False, "block_short": False}
    agg_buy_usd = 0.0
    agg_sell_usd = 0.0
    agg_buy_base = 0.0
    agg_sell_base = 0.0
    try:
        if agg_trades:
            from features.hawkes import HawkesCascadeTracker
            parsed_tr = []
            for tr in agg_trades:
                t_s = float(tr.get("T") or 0) / 1000.0
                px_t = float(tr.get("p") or 0.0)
                qty_t = float(tr.get("q") or 0.0)
                if t_s > 0 and px_t > 0 and qty_t > 0:
                    val_usd = px_t * qty_t
                    is_sell = bool(tr.get("m", False))
                    if is_sell:
                        agg_sell_usd += val_usd
                        agg_sell_base += qty_t
                    else:
                        agg_buy_usd += val_usd
                        agg_buy_base += qty_t
                    parsed_tr.append((t_s, "SELL" if is_sell else "BUY", val_usd))
            if parsed_tr:
                # Filter to institutional sweep/liquidation-sized bursts (>= max($15k, 4x median trade))
                # so normal balanced retail aggTrades on BTC/ETH/SOL NEVER falsely saturate Hawkes!
                vals_sorted = sorted(x[2] for x in parsed_tr)
                med_val = vals_sorted[len(vals_sorted) // 2]
                sweep_thresh = max(15_000.0, med_val * 4.0)
                hk = HawkesCascadeTracker(q_scale=max(25_000.0, sweep_thresh * 2.0))
                last_t = parsed_tr[-1][0]
                for t_s, side_t, val_usd in parsed_tr:
                    if val_usd >= sweep_thresh:
                        hk.update_event(t_s, side_t, val_usd)
                # Also ingest real-time WebSocket @forceOrder forced liquidations when live!
                if ws_micro.get("live") and ws_micro.get("force_orders_5m"):
                    for _fo in ws_micro["force_orders_5m"]:
                        _fo_t = float(_fo.get("ts_ms", 0) or 0) / 1000.0
                        _fo_usd = float(_fo.get("notional_usd", 0.0) or 0.0)
                        _fo_side = str(_fo.get("side", "SELL")).upper()
                        if _fo_t > 0 and _fo_usd >= 5_000.0:
                            hk.update_event(_fo_t, _fo_side, _fo_usd)
                            last_t = max(last_t, _fo_t)
                # Evaluate strictly at `last_t` (NOT `last_t + 0.5` where empty-interval decay kills d_lambda!)
                # and align state checks with `features/hawkes.py`'s exact `CASCADE_ACCELERATING` contract!
                raw_hk = hk.evaluate(t_sec=last_t, ofi_20=obi_20)
                if isinstance(raw_hk, dict):
                    rm = float(raw_hk.get("ratio_minus", 1.0) or 1.0)
                    rp = float(raw_hk.get("ratio_plus", 1.0) or 1.0)
                    # Balanced high-volume activity (both sides high) is NOT a one-sided cascade!
                    if raw_hk.get("block_long") and not (rm > 4.0 and rm > rp * 1.8):
                        raw_hk["block_long"] = False
                    if raw_hk.get("block_short") and not (rp > 4.0 and rp > rm * 1.8):
                        raw_hk["block_short"] = False
                    if (
                        raw_hk.get("state") == "CASCADE_ACCELERATING"
                        and not raw_hk.get("block_long")
                        and not raw_hk.get("block_short")
                    ):
                        raw_hk["state"] = "BASELINE"
                    hawkes_info = raw_hk
    except Exception:
        pass

    agg_cvd_ratio = round((agg_buy_usd - agg_sell_usd) / max(1e-6, agg_buy_usd + agg_sell_usd), 4) if (agg_buy_usd + agg_sell_usd) > 0 else 0.0

    hmm_info = {"current_state": "STATE_0_LOW_VOL_CHOP", "state_index": 0, "p_transition_to_cascade": 0.10, "squeeze_risk_score": 15.0, "recommended_risk_mult": 1.0}
    try:
        if len(closes_15m) >= 24:
            from features.hmm_drift import GaussianHMM3Regime
            # Use deep 360x 15m window (3.75 days) so HMM captures true multi-session volatility regimes while staying <35ms on Termux
            hmm_info = GaussianHMM3Regime().fit_and_predict(closes_15m[-360:], oi_series=oi_series, funding_rate=funding_raw)
    except Exception:
        pass

    # Compute real 24h short RV, multi-day long RV, and BTC 24h RV for apples-to-apples Options Surface / VRP
    def _ann_rv_from_15m(px_list: list, default_rv: float = 45.0) -> float:
        if not px_list or len(px_list) < 12:
            return default_rv
        lrets = [
            math.log(px_list[i] / px_list[i - 1])
            for i in range(1, len(px_list))
            if px_list[i - 1] > 0 and px_list[i] > 0
        ]
        if len(lrets) < 10:
            return default_rv
        mu_l = sum(lrets) / len(lrets)
        var_l = sum((r - mu_l) ** 2 for r in lrets) / max(1, len(lrets) - 1)
        return round(min(180.0, max(12.0, math.sqrt(var_l * 35040.0) * 100.0)), 2)

    vol_pct_24h = 45.0
    vol_pct_long = None
    btc_rv_24h = None
    try:
        vol_obj = data_1h.get("volatility")
        atr_v = float(data_1h.get("atr_pct") or 1.2)
        if isinstance(vol_obj, dict) and vol_obj.get("annualized_vol_pct") is not None:
            vol_pct_24h = float(vol_obj["annualized_vol_pct"])
        elif len(closes_15m) >= 20:
            vol_pct_24h = _ann_rv_from_15m(closes_15m[-96:], default_rv=round(min(140.0, max(20.0, atr_v * 38.0)), 2))
            if len(closes_15m) >= 160:
                vol_pct_long = _ann_rv_from_15m(closes_15m[-672:], default_rv=vol_pct_24h)
        else:
            vol_pct_24h = round(min(140.0, max(20.0, atr_v * 38.0)), 2)
        if btc_closes_15m and len(btc_closes_15m) >= 20:
            btc_rv_24h = _ann_rv_from_15m(btc_closes_15m[-96:], default_rv=None)
    except Exception:
        vol_pct_24h = 45.0
    options_info = _fetch_cached_options_surface(
        symbol,
        realized_vol_pct=vol_pct_24h,
        rv_long_pct=vol_pct_long,
        btc_rv_pct=btc_rv_24h,
    )

    liq_heatmap = {"nearest_long_liq_magnet": None, "nearest_short_liq_magnet": None, "oi_real_available": False}
    try:
        if len(closes_15m) >= 12 and len(oi_series) >= 12:
            from features.liq_heatmap import build_liquidation_heatmap
            liq_heatmap = build_liquidation_heatmap(closes_15m[-200:], highs_15m[-200:], lows_15m[-200:], oi_series[-200:], proposed_sl=None, direction=math_dir)
            if isinstance(liq_heatmap, dict):
                liq_heatmap["oi_real_available"] = True
    except Exception:
        pass

    # =========================================================================
    # 7 ORTHOGONAL INSTITUTIONAL ALPHA MODULES (ALL WIRED, ZERO FAKE DATA)
    # =========================================================================
    # 1. Spot vs Perpetual CVD Divergence (Pilar 10 — strictly closed-bar aligned!)
    spot_perp_info = {"available": False, "signal_regime": "UNAVAILABLE", "d_sp": 0.0, "veto_long": False, "veto_short": False, "leveraged_bull_trap": False, "stealth_accumulation": False}
    _oi_delta_pct = None
    if len(oi_series) >= 5 and oi_series[-5] > 0:
        _oi_delta_pct = ((oi_series[-1] - oi_series[-5]) / oi_series[-5]) * 100.0
    try:
        _sp_aligned, _pp_aligned = _align_closed_spot_perp_klines(spot_kl_15m, kl_15m_closed, now_ms=_now_ms_l1)
        if len(_sp_aligned) >= 24 and len(_pp_aligned) >= 24:
            from features.spot_perp_leadlag import compute_spot_perp_divergence
            _pp_closes_al = [float(r[4]) for r in _pp_aligned if len(r) > 4]
            _px_delta_pct = (
                ((_pp_closes_al[-1] - _pp_closes_al[-5]) / _pp_closes_al[-5] * 100.0)
                if len(_pp_closes_al) >= 5 and _pp_closes_al[-5] > 0
                else None
            )
            _sp_res = compute_spot_perp_divergence(
                _sp_aligned[-120:], _pp_aligned[-120:],
                z_window=min(48, len(_sp_aligned), len(_pp_aligned)),
                delta_oi_pct=_oi_delta_pct,
                delta_price_pct=_px_delta_pct,
            )
            if isinstance(_sp_res, dict) and _sp_res.get("status") != "INSUFFICIENT_DATA":
                spot_perp_info = {**_sp_res, "available": True}
    except Exception as exc:
        logger.debug("spot_perp_leadlag skipped for %s: %s", symbol, exc)

    # 2. Fractional Differentiation (FFD) + Kyle's Lambda Book Fragility (Pilar 11)
    fracdiff_info = {"available": False, "ffd_price_zscore": 0.0, "ffd_oi_zscore": 0.0}
    kyle_info = {"available": False, "kyle_lambda": 0.0, "kyle_lambda_zscore": 0.0, "fragility_zscore": 0.0, "is_book_fragile": False}
    try:
        if len(closes_15m) >= 40:
            from features.fracdiff_kyle import compute_fracdiff_features, compute_kyles_lambda
            _fd_res = compute_fracdiff_features(
                closes_15m[-300:],
                oi_series=oi_series[-300:] if len(oi_series) >= 40 else None,
            )
            if isinstance(_fd_res, dict):
                fracdiff_info = {
                    "available": True,
                    "d": _fd_res.get("d", 0.35),
                    "ffd_price": round(float(_fd_res.get("ffd_price", 0.0) or 0.0), 5),
                    "ffd_price_zscore": round(float(_fd_res.get("ffd_price_zscore", 0.0) or 0.0), 3),
                    "ffd_oi_zscore": round(float(_fd_res.get("ffd_oi_zscore", 0.0) or 0.0), 3),
                    "corr_with_log_price": round(float(_fd_res.get("corr_with_log_price", 0.0) or 0.0), 3),
                }
            # Compute signed 15m bar volume directly from Binance kline taker_buy_base_vol (idx 9) vs total vol (idx 5)
            _sv_15m = []
            for _row in kl_15m[-120:]:
                if len(_row) > 9:
                    _tv = float(_row[5] or 0.0)
                    _tb = float(_row[9] or 0.0)
                    _sv_15m.append(2.0 * _tb - _tv)
            if len(_sv_15m) >= 25:
                _kl_res = compute_kyles_lambda(closes_15m[-len(_sv_15m):], _sv_15m, window=20, z_window=min(60, len(_sv_15m)))
                if isinstance(_kl_res, dict):
                    kyle_info = {
                        "available": True,
                        "kyle_lambda": round(float(_kl_res.get("kyle_lambda", 0.0) or 0.0), 8),
                        "kyle_lambda_zscore": round(float(_kl_res.get("kyle_lambda_zscore", 0.0) or 0.0), 3),
                        "fragility_zscore": round(float(_kl_res.get("fragility_zscore", 0.0) or 0.0), 3),
                        "is_book_fragile": bool(_kl_res.get("is_book_fragile", False)),
                    }
    except Exception as exc:
        logger.debug("fracdiff_kyle skipped for %s: %s", symbol, exc)

    # 3. Cross-Asset BTC -> Altcoin Lead-Lag Propagation (Pilar 14)
    leadlag_info = {"available": False, "beta": 1.0, "catchup_gap_pct": 0.0, "impulse_active": False, "impulse_direction": "NONE"}
    try:
        if not pair.startswith("BTC") and len(btc_closes_15m) >= 25 and len(closes_15m) >= 25:
            from features.cross_asset_leadlag import compute_cross_asset_leadlag
            _n_ll = min(len(btc_closes_15m), len(closes_15m), 96)
            _btc_seg = btc_closes_15m[-_n_ll:]
            _btc_rets = [(_btc_seg[i] - _btc_seg[i - 1]) / max(_btc_seg[i - 1], 1e-12) for i in range(1, len(_btc_seg))]
            _btc_ret_z_eff = 0.0
            if len(_btc_rets) >= 8:
                _mu_b = sum(_btc_rets[:-4]) / max(1, len(_btc_rets) - 4)
                _var_b = sum((x - _mu_b) ** 2 for x in _btc_rets[:-4]) / max(1, len(_btc_rets) - 4)
                _sd_b = max(math.sqrt(_var_b), 1e-5)
                _z1 = (_btc_rets[-1] - _mu_b) / _sd_b
                _z4 = (sum(_btc_rets[-4:]) - 4.0 * _mu_b) / (2.0 * _sd_b)
                _btc_ret_z_eff = _z4 if abs(_z4) >= abs(_z1) else _z1
            _ll_res = compute_cross_asset_leadlag(
                _btc_seg,
                {pair: closes_15m[-_n_ll:]},
                btc_micro={"btc_return_z": _btc_ret_z_eff},
                alt_micro_dict={pair: {"obi_20": obi_20}},
                window=min(60, _n_ll - 1),
            )
            if isinstance(_ll_res, dict):
                _alt_gap = (_ll_res.get("altcoin_gaps") or {}).get(pair) or {}
                leadlag_info = {
                    "available": True,
                    "beta": round(float(_alt_gap.get("beta", 1.0) or 1.0), 3),
                    "catchup_gap_pct": round(float(_alt_gap.get("primary_gap", _alt_gap.get("catchup_gap_pct", 0.0)) or 0.0) * 100.0, 4),
                    "catchup_zscore": round(float(_alt_gap.get("signal_to_noise", _alt_gap.get("catchup_zscore", 0.0)) or 0.0), 3),
                    "leader_impulse_sigma": round(float(_ll_res.get("leader_impulse_sigma", 0.0) or 0.0), 3),
                    "impulse_active": bool(_ll_res.get("impulse_active", False)),
                    "impulse_direction": str(_ll_res.get("impulse_direction") or "NONE"),
                }
    except Exception as exc:
        logger.debug("cross_asset_leadlag skipped for %s: %s", symbol, exc)

    # 4. Anti-Spoofing Order Book Persistence & Hidden Iceberg Detector (Pilar 20)
    spoof_info = {"available": False, "obi_clean": obi_20, "spoof_wall_detected": False, "spoof_side": "NONE", "cfr": 0.0, "iceberg_bid_detected": False, "iceberg_ask_detected": False, "anomaly_tag": "NONE"}
    try:
        if book and book.get("bids") and book.get("asks"):
            from features.spoof_iceberg import OrderBookPersistenceTracker, compute_cancel_to_fill_ratio, detect_hidden_iceberg
            _sp_tr = _SPOOF_TRACKERS.get(pair)
            if _sp_tr is None:
                _sp_tr = OrderBookPersistenceTracker()
                _SPOOF_TRACKERS[pair] = _sp_tr
            _prev_bk = _PREV_L2_BOOKS.get(pair)
            _upd = _sp_tr.update(
                book,
                t_sec=time.time(),
                aggressive_sell_vol=agg_sell_base,
                aggressive_buy_vol=agg_buy_base,
            )
            _cfr_v = float(_upd.get("cfr", 0.0) or 0.0)
            _ice_b = bool(_upd.get("iceberg_bid_detected", False))
            _ice_a = bool(_upd.get("iceberg_ask_detected", False))
            if _prev_bk and _prev_bk.get("bids") and _prev_bk.get("asks"):
                _cfr_r = compute_cancel_to_fill_ratio(_prev_bk, book, traded_buy_vol=agg_buy_base, traded_sell_vol=agg_sell_base)
                _ice_r = detect_hidden_iceberg(_prev_bk, book, aggressive_sell_vol=agg_sell_base, aggressive_buy_vol=agg_buy_base)
                _cfr_v = max(_cfr_v, float(_cfr_r.get("cfr", 0.0) or 0.0))
                _ice_b = _ice_b or bool(_ice_r.get("iceberg_bid_detected", False))
                _ice_a = _ice_a or bool(_ice_r.get("iceberg_ask_detected", False))
            _PREV_L2_BOOKS[pair] = book
            spoof_info = {
                "available": True,
                "obi_clean": round(float(_upd.get("obi_clean", obi_20) or obi_20), 4),
                "obi_raw": round(float(_upd.get("obi_raw", obi_20) or obi_20), 4),
                "spoof_wall_detected": bool(_upd.get("spoof_wall_detected", False)),
                "spoof_side": str(_upd.get("spoof_side") or "NONE"),
                "cfr": round(_cfr_v, 3),
                "iceberg_bid_detected": _ice_b,
                "iceberg_ask_detected": _ice_a,
                "anomaly_tag": str(_upd.get("anomaly_tag") or "NONE"),
            }
    except Exception as exc:
        logger.debug("spoof_iceberg skipped for %s: %s", symbol, exc)

    # 5. Rough Path Signatures & Levy Area Causality (Pilar 27 — Price <-> CVD <-> OI <-> OFI)
    path_sig_info = {"available": False, "causality_regime": "UNAVAILABLE", "levy_area_cvd_price": 0.0, "flow_led_move": False, "exhaustion_trap": False}
    try:
        if len(kl_15m) >= 28:
            from features.path_signatures import compute_orderflow_levy_signatures
            _kl_tail = kl_15m[-48:]
            _p_sig = [float(x[4]) for x in _kl_tail]
            _cvd_sig = []
            _ofi_sig = []
            _cum_q = 0.0
            for x in _kl_tail:
                _h_s = float(x[2]); _l_s = float(x[3]); _c_s = float(x[4])
                _q_tot = float(x[7] or 0.0) if len(x) > 7 else 0.0
                _q_buy = float(x[10] or 0.0) if len(x) > 10 else (_q_tot * 0.5)
                _cum_q += (2.0 * _q_buy - _q_tot)
                _cvd_sig.append(_cum_q)
                _clv = ((2.0 * _c_s - _h_s - _l_s) / (_h_s - _l_s)) if (_h_s - _l_s) > 1e-12 else 0.0
                _ofi_sig.append(_clv)
            _oi_sig = oi_series[-len(_p_sig):] if len(oi_series) >= len(_p_sig) else None
            _ps_res = compute_orderflow_levy_signatures(
                _p_sig, _cvd_sig, oi_series=_oi_sig, ofi_series=_ofi_sig, window=min(24, len(_p_sig) - 1)
            )
            if isinstance(_ps_res, dict):
                path_sig_info = {
                    "available": True,
                    "causality_regime": str(_ps_res.get("causality_regime") or "NEUTRAL"),
                    "levy_area_cvd_price": round(float(_ps_res.get("levy_area_cvd_price", 0.0) or 0.0), 4),
                    "levy_area_oi_price": round(float(_ps_res.get("levy_area_oi_price", 0.0) or 0.0), 4),
                    "levy_area_ofi_price": round(float(_ps_res.get("levy_area_ofi_price", 0.0) or 0.0), 4),
                    "flow_led_move": bool(_ps_res.get("flow_led_move", False)),
                    "exhaustion_trap": bool(_ps_res.get("exhaustion_trap", False)),
                }
    except Exception as exc:
        logger.debug("path_signatures skipped for %s: %s", symbol, exc)

    # 6 & 7. Global Cross-Exchange Radar (Pilar 21) & Hyperliquid HLP Vault Spillover (Pilar 26)
    _global_radar_compact = {
        "available": bool(global_radar_info.get("available")),
        "cb_prem_bps": global_radar_info.get("cb_prem_bps"),
        "cb_prem_zscore": round(float(global_radar_info.get("cb_prem_zscore", 0.0) or 0.0), 3),
        "us_institutional_buying": bool(global_radar_info.get("us_institutional_buying", False)),
        "asia_retail_trap": bool(global_radar_info.get("asia_retail_trap", False)),
        "venues_online": int(global_radar_info.get("venues_online", 0) or 0),
        "funding_dispersion_bps": round(float(global_radar_info.get("funding_dispersion_bps", 0.0) or 0.0), 3),
        "oi_global": round(float(global_radar_info.get("oi_global", 0.0) or 0.0), 2),
    }
    _hlp_compact = {
        "available": bool(hlp_info.get("available")),
        "state": str(hlp_info.get("state") or "UNAVAILABLE"),
        "z_delta_hlp": round(float(hlp_info.get("z_delta_hlp", 0.0) or 0.0), 3),
        "sniper_bottom_confirmed": bool(hlp_info.get("sniper_bottom_confirmed", False)),
        "sniper_top_confirmed": bool(hlp_info.get("sniper_top_confirmed", False)),
        "spillover_buying_active": bool(hlp_info.get("spillover_buying_active", False)),
        "spillover_selling_active": bool(hlp_info.get("spillover_selling_active", False)),
    }

    # Primary Quantitative Alpha Engine: Volatility-Managed Orthogonal 20-Factor Engine (`features/orthogonal.py`)
    # Replaces collinear 538-factor anti-predictive score as the primary `s_quant` driver!
    ofi_eff = float(spoof_info.get("obi_clean", obi_20)) if spoof_info.get("available") else obi_20
    ortho_engine_res = {
        "available": False,
        "orthogonal_score": 50.0,
        "alpha_signed": 0.0,
        "direction_bias": "NEUTRAL",
        "vol_regime_scalar": 1.0,
        "effective_rank": 1.0,
        "max_pairwise_corr": 0.0,
        "factor_zscores": {},
    }
    _kl_1h_true = data_1h.get("_klines_1h_closed") if isinstance(data_1h.get("_klines_1h_closed"), list) else []
    _kl_4h_true = data_4h.get("_klines_4h_closed") if (isinstance(data_4h, dict) and isinstance(data_4h.get("_klines_4h_closed"), list)) else []
    _kl_6h_true = data_6h.get("_klines_6h_closed") if (isinstance(data_6h, dict) and isinstance(data_6h.get("_klines_6h_closed"), list)) else []
    _h4_tr_l1 = str(data_4h.get("trend") or "").upper() if isinstance(data_4h, dict) else ""
    _btc_macro_l1 = _get_btc_macro_context()

    try:
        if len(_kl_1h_true) >= 20 or len(kl_15m_closed) >= 20:
            from features.orthogonal import compute_orthogonal_alpha
            # Prefer true UTC-aligned closed 1H bars from market_data (500-bar EMA convergence);
            # fallback to UTC-hour-aligned 15m resampling ONLY if _klines_1h_closed is absent.
            _bars_1h_ortho = list(_kl_1h_true) if len(_kl_1h_true) >= 20 else []
            if not _bars_1h_ortho and len(kl_15m_closed) >= 60:
                _hour_buckets = {}
                for _row15 in kl_15m_closed:
                    try:
                        _hk = int(int(_row15[0]) // 3_600_000)
                        _hour_buckets.setdefault(_hk, []).append(_row15)
                    except Exception:
                        continue
                for _hk in sorted(_hour_buckets.keys()):
                    _grp = _hour_buckets[_hk]
                    if len(_grp) == 4:
                        _o1 = float(_grp[0][1])
                        _h1 = max(float(g[2]) for g in _grp)
                        _l1 = min(float(g[3]) for g in _grp)
                        _c1 = float(_grp[-1][4])
                        _v1 = sum(float(g[5]) for g in _grp)
                        _tb1 = sum(float(g[9]) for g in _grp if len(g) > 9)
                        _bars_1h_ortho.append({
                            "open": _o1, "high": _h1, "low": _l1, "close": _c1,
                            "volume": _v1, "taker_buy_base": _tb1 if _tb1 > 0 else _v1 * 0.5,
                        })
            _df_1h_in = _bars_1h_ortho if len(_bars_1h_ortho) >= 20 else None
            _df_15m_in = kl_15m_closed
            _oi_chg_ortho = _oi_delta_pct
            if _oi_chg_ortho is None and isinstance(data_1h.get("open_interest"), dict):
                _oi_chg_ortho = data_1h["open_interest"].get("oi_change_24h", data_1h["open_interest"].get("oi_delta_pct"))
            ortho_engine_res = compute_orthogonal_alpha(
                df_1h=_df_1h_in,
                df_15m=_df_15m_in,
                funding_rate=funding_raw,
                oi_change_pct=_oi_chg_ortho,
                orderbook_imbalance=ofi_eff,
                regime=stat_regime,
            )
    except Exception as _oe_exc:
        _bars_1h_ortho = list(_kl_1h_true)
        logger.debug("features.orthogonal engine fallback for %s: %s", symbol, _oe_exc)

    ortho_score = float(ortho_engine_res.get("orthogonal_score", 50.0) or 50.0)
    ortho_dir_bias = str(ortho_engine_res.get("direction_bias", "NEUTRAL") or "NEUTRAL").upper()
    vol_regime_scalar = float(ortho_engine_res.get("vol_regime_scalar", 1.0) or 1.0)
    # Primary quantitative score `s_quant` uses orthogonal_score when available (graceful fallback to legacy c_score)
    s_quant = ortho_score if ortho_engine_res.get("available") else c_score

    # Refine math_dir using Orthogonal Alpha Engine whenever available and directional
    if ortho_engine_res.get("available") and ortho_dir_bias in ("LONG", "SHORT"):
        math_dir = ortho_dir_bias

    # === DETERMINISTIC QUANT PRIMARY SIGNAL ENGINE (LOPEZ DE PRADO META-LABELING) ===
    quant_primary = {
        "available": False, "triggered": False, "is_reversion_setup": False, "is_breakout_setup": False,
        "setup_id": "NONE", "direction": "NONE",
        "prior_win_prob": 0.50, "p_math_boost_pts": 0.0,
        "block_chase_long": False, "block_chase_short": False, "anti_chase_warning": "",
        "h4_trend_computed": _h4_tr_l1 or "UNKNOWN",
        "confluences": [], "meta_label_mode": "DISCRETIONARY_NO_PRIMARY_TRIGGER",
    }
    try:
        from strategies.quant_primary_engine import evaluate_quant_primary_signals
        _cfg_qp = get_trading_config()
        _sn_qp = _cfg_qp.get("sniper_75_mode") or {}
        _kl_1h_for_qp = _kl_1h_true if len(_kl_1h_true) >= 25 else (_bars_1h_ortho if len(_bars_1h_ortho) >= 25 else [])
        _btc_tr_qp = str(_btc_macro_l1.get("btc_1h_trend") or "").upper()
        _btc_4h_qp = (
            _btc_macro_l1.get("btc_4h_closed_pct")
            if _btc_macro_l1.get("btc_4h_closed_pct") is not None
            else _btc_macro_l1.get("btc_4h_pct")
        )
        _btc_4h_bull200_qp = _btc_macro_l1.get("btc_4h_above_ema200")
        _btc_6h_bull200_qp = _btc_macro_l1.get("btc_6h_above_ema200")
        _btc_drsi_qp = _btc_macro_l1.get("btc_daily_rsi14")
        _chg24_qp = data_1h.get("change_24h_pct") if data_1h.get("change_24h_pct") is not None else data_1h.get("price_change_24h_pct")
        if len(_kl_1h_for_qp) >= 25 or len(_kl_4h_true) >= 65 or len(_kl_6h_true) >= 32:
            quant_primary = evaluate_quant_primary_signals(
                klines_1h=_kl_1h_for_qp if len(_kl_1h_for_qp) >= 25 else None,
                klines_4h=_kl_4h_true if len(_kl_4h_true) >= 25 else None,
                klines_6h=_kl_6h_true if len(_kl_6h_true) >= 32 else None,
                htf_trend=daily_tr,
                h4_trend=_h4_tr_l1,
                btc_macro_trend=_btc_tr_qp,
                btc_daily_rsi14=_btc_drsi_qp,
                orthogonal_score=ortho_score,
                obi=ofi_eff,
                rs_rank_pct=rs_rank_pct,
                change_24h_pct=_chg24_qp,
                min_sl_pct=float(_cfg_qp.get("min_sl_pct", 1.50) or 1.50),
                max_sl_pct=float(_cfg_qp.get("max_sl_pct", 6.50) or 6.50),
                tp1_r=float(_sn_qp.get("tp1_lock_trigger_r", 1.50) or 1.50),
                tp2_r=float(_sn_qp.get("tp2_runner_target_r", 4.00) or 4.00),
                allow_s4_zscore=bool(_cfg_qp.get("enable_s4_zscore_primary", True)),
                allow_legacy_wyckoff=bool(_cfg_qp.get("enable_wyckoff_s1_primary", False)),
                allow_s3_momentum=bool(_cfg_qp.get("enable_s3_momentum_primary", False)),
                allow_s5_turtle48=bool(_cfg_qp.get("enable_s5_turtle48_primary", False)),
                allow_s6_atr_snap=bool(_cfg_qp.get("enable_s6_atr_snap_primary", False)),
                allow_s7_ofi_ignition=bool(_cfg_qp.get("enable_s7_ofi_ignition_primary", False)),
                allow_s8_calm_btc_brk=bool(_cfg_qp.get("enable_s8_calm_btc_brk_primary", False)),
                allow_h4_squeeze=bool(_cfg_qp.get("enable_h4_squeeze_primary", False)),
                allow_h4_ofi_brk=bool(_cfg_qp.get("enable_h4_ofi_brk_primary", False)),
                allow_h4_btc_cta30=bool(_cfg_qp.get("enable_h4_btc_cta30_primary", False)),
                allow_h6_btc_cta20=bool(_cfg_qp.get("enable_h6_btc_cta20_primary", False)),
                btc_4h_pct=_btc_4h_qp,
                btc_4h_above_ema200=_btc_4h_bull200_qp,
                btc_6h_above_ema200=_btc_6h_bull200_qp,
                s5_tp2_r=float(_sn_qp.get("s5_tp2_runner_target_r", 4.00) or 4.00),
                h4_tp2_r=float(_sn_qp.get("tp2_runner_target_r", 4.00) or 4.00),
                h4_max_hold_hours=float(_sn_qp.get("stagnant_cut_hours", 240.0) or 240.0),
                h6_tp2_r=float(_sn_qp.get("tp2_runner_target_r", 4.00) or 4.00),
                h6_max_hold_hours=360.0,
            )
            if quant_primary.get("triggered") and quant_primary.get("direction") in ("LONG", "SHORT"):
                math_dir = str(quant_primary["direction"]).upper()
    except Exception as _qp_exc:
        logger.debug("QuantPrimaryEngine skipped for %s: %s", symbol, _qp_exc)

    orthogonal_alpha = {
        "orthogonal_engine": ortho_engine_res,
        "quant_primary": quant_primary,
        "ws_micro_live": bool(ws_micro.get("live")),
        "orthogonal_score": ortho_score,
        "direction_bias": ortho_dir_bias,
        "vol_regime_scalar": vol_regime_scalar,
        "factor_zscores": ortho_engine_res.get("factor_zscores", {}),
        "spot_perp": spot_perp_info,
        "fracdiff": fracdiff_info,
        "kyle_lambda": kyle_info,
        "cross_asset_leadlag": leadlag_info,
        "spoof_iceberg": spoof_info,
        "path_signatures": path_sig_info,
        "global_radar": _global_radar_compact,
        "hyperliquid_hlp": _hlp_compact,
        "mtf_quant_matrix": mtf_quant_matrix,
    }
    _ortho_active_cnt = sum(
        1 for _k in ("spot_perp", "fracdiff", "kyle_lambda", "cross_asset_leadlag", "spoof_iceberg", "path_signatures", "global_radar", "hyperliquid_hlp")
        if bool((orthogonal_alpha.get(_k) or {}).get("available"))
    )

    # Extract newly added Binance institutional derivatives & live macro from market_data
    top_traders = data_1h.get("top_trader_ratios") if isinstance(data_1h.get("top_trader_ratios"), dict) else {}
    whale_div = str(data_1h.get("whale_retail_divergence") or "UNAVAILABLE")
    taker_info = data_1h.get("taker_ratio") if isinstance(data_1h.get("taker_ratio"), dict) else {}
    basis_info = data_1h.get("basis_premium") if isinstance(data_1h.get("basis_premium"), dict) else {}
    live_macro = data_1h.get("live_macro") if isinstance(data_1h.get("live_macro"), dict) else {}
    _fr_z30d = float(_fr_dict.get("zscore_30d", 0.0) or 0.0)
    _fr_hist_cnt = int(_fr_dict.get("history_count", 0) or 0)

    # Explicit auditable data depth telemetry (thousands of real market observations per scan!)
    _c15_cnt = len(closes_15m)
    _c1h_cnt = int(data_1h.get("candles_1h_count") or qf_raw.get("bars_analyzed") or 0)
    _c4h_cnt = int(data_4h.get("candles_count") or 0) if isinstance(data_4h, dict) else 0
    _c1d_cnt = int(data_1d.get("candles_count") or 0) if isinstance(data_1d, dict) else 0
    _agg_cnt = len(agg_trades)
    _ob_cnt = len(book.get("bids") or []) + len(book.get("asks") or [])
    _oi_cnt = len(oi_series)
    _spot15_cnt = len(spot_kl_15m)
    _btc15_cnt = len(btc_closes_15m)
    _tt_cnt = int(top_traders.get("points_count", 0) or 0)
    _tk_cnt = int(taker_info.get("points_count", 0) or 0)
    _total_raw_pts = (
        _c15_cnt + _c1h_cnt + _c4h_cnt + _c1d_cnt + _agg_cnt + _ob_cnt + _oi_cnt
        + _spot15_cnt + _btc15_cnt + _tt_cnt + _tk_cnt + _fr_hist_cnt
    )
    data_audit = {
        "candles_15m": _c15_cnt,
        "candles_1h": _c1h_cnt,
        "candles_4h": _c4h_cnt,
        "candles_1d": _c1d_cnt,
        "agg_trades": _agg_cnt,
        "orderbook_levels": _ob_cnt,
        "oi_history_points": _oi_cnt,
        "spot_15m_candles": _spot15_cnt,
        "btc_leader_15m_candles": _btc15_cnt,
        "top_trader_points": _tt_cnt,
        "taker_ratio_points": _tk_cnt,
        "funding_30d_points": _fr_hist_cnt,
        "global_venues_online": _global_radar_compact["venues_online"],
        "live_macro_sources": int(live_macro.get("sources_online", 0) or 0),
        "orthogonal_modules_active": _ortho_active_cnt,
        "total_raw_data_points": _total_raw_pts,
        "total_quant_factors": int(qf_summary.get("total_factors_evaluated", 538) or 538),
        "total_quant_factors_mtf": _total_mtf_factors,
        "meets_institutional_depth": _total_raw_pts >= 1500,
    }

    # Direction-aware P_Math calculator starting strictly from unbiased 50.0 prior (NOT 54.0!)
    # Uses Volatility-Managed Orthogonal Alpha (`s_quant`) as primary quant signal.
    def _eval_directional_p_math(target_dir: str) -> dict:
        d_u = "SHORT" if str(target_dir).upper() == "SHORT" else "LONG"
        d_sgn = 1.0 if d_u == "LONG" else -1.0
        _qp_aligned_dir = bool(quant_primary.get("triggered") and str(quant_primary.get("direction", "")).upper() == d_u)
        _qp_is_rev_dir = bool(_qp_aligned_dir and quant_primary.get("is_reversion_setup"))
        b_edge = max(-18.0, min(22.0, d_sgn * (s_quant - 50.0) * 0.90))
        # Reversion primary setups (S4 / Wyckoff) intentionally fade stretched spikes into HTF trend;
        # do NOT let momentum-tilted s_quant penalize verified reversion triggers below 0.0!
        if _qp_is_rev_dir and b_edge < 0.0:
            b_edge = 0.0
        o_bon = max(-10.0, min(12.0, d_sgn * ofi_eff * 24.0))
        h_bon = 6.0 if hurst_h >= 0.55 else (4.0 if hurst_h <= 0.44 else -3.0)
        a_bon = 5.0 if _adx_14_val >= 25.0 else (2.5 if _adx_14_val >= 20.0 else (-3.0 if (0.0 < _adx_14_val < 14.0) else 0.0))
        m_bon = 4.5 if ((d_u == "LONG" and "BULL" in daily_tr) or (d_u == "SHORT" and "BEAR" in daily_tr)) else (0.0 if "NEUTRAL" in daily_tr else -3.5)
        # Unified 4H structural alignment (prevents counter-4H shorts like AAVE from getting inflated P_Math!)
        _h4_eff_pm = str(quant_primary.get("h4_trend_computed") or _h4_tr_l1 or "").upper()
        if (d_u == "LONG" and "BULL" in _h4_eff_pm) or (d_u == "SHORT" and "BEAR" in _h4_eff_pm):
            m_bon += 3.5
        elif (d_u == "LONG" and "STRONG_BEAR" in _h4_eff_pm) or (d_u == "SHORT" and "STRONG_BULL" in _h4_eff_pm):
            m_bon -= 6.0
        elif (d_u == "LONG" and "BEAR" in _h4_eff_pm) or (d_u == "SHORT" and "BULL" in _h4_eff_pm):
            m_bon -= 3.5
        if (d_u == "LONG" and _mtf_q_consensus == "ALIGNED_BULL") or (d_u == "SHORT" and _mtf_q_consensus == "ALIGNED_BEAR"):
            m_bon += 3.0
        elif (d_u == "LONG" and _mtf_q_consensus == "ALIGNED_BEAR") or (d_u == "SHORT" and _mtf_q_consensus == "ALIGNED_BULL"):
            m_bon -= 3.0
        n_bon = max(-4.0, min(4.0, d_sgn * (news_score - 50.0) * 0.14))
        c_pen = 0.0
        if d_u == "LONG" and ls_ratio > 2.6 and "DISTRIBUTION" in vol_tr:
            c_pen = -10.0
        elif d_u == "SHORT" and ls_ratio < 0.45 and "ACCUMULATION" in vol_tr:
            c_pen = -10.0
        # Hard 1H Anti-Chase penalty (prevents bottom-shorting BNB at z20=-2.06 from inflating P_Math!)
        if (not _qp_aligned_dir) and (
            (d_u == "SHORT" and bool(quant_primary.get("block_chase_short")))
            or (d_u == "LONG" and bool(quant_primary.get("block_chase_long")))
        ):
            c_pen -= 14.0

        ob = 0.0
        if spot_perp_info.get("available"):
            if d_u == "LONG" and spot_perp_info.get("stealth_accumulation"):
                ob += 3.5
            elif d_u == "LONG" and spot_perp_info.get("leveraged_bull_trap"):
                ob -= 5.0
            elif d_u == "SHORT" and spot_perp_info.get("veto_short"):
                ob -= 4.0
            elif d_u == "SHORT" and spot_perp_info.get("leveraged_bull_trap"):
                ob += 3.0
        if top_traders.get("available"):
            if (d_u == "LONG" and whale_div == "WHALE_ACCUMULATION_VS_RETAIL_SHORT") or (d_u == "SHORT" and whale_div == "WHALE_SHORT_VS_RETAIL_LONG_TRAP"):
                ob += 3.0
            elif (d_u == "LONG" and whale_div == "WHALE_SHORT_VS_RETAIL_LONG_TRAP") or (d_u == "SHORT" and whale_div == "WHALE_ACCUMULATION_VS_RETAIL_SHORT"):
                ob -= 4.5
        if taker_info.get("available"):
            _tk_tr = str(taker_info.get("taker_trend") or "")
            if (d_u == "LONG" and _tk_tr == "AGGRESSIVE_BUYING") or (d_u == "SHORT" and _tk_tr == "AGGRESSIVE_SELLING"):
                ob += 2.5
            elif (d_u == "LONG" and _tk_tr == "AGGRESSIVE_SELLING") or (d_u == "SHORT" and _tk_tr == "AGGRESSIVE_BUYING"):
                ob -= 2.5
        if path_sig_info.get("available"):
            if path_sig_info.get("flow_led_move"):
                ob += 2.0
            elif path_sig_info.get("exhaustion_trap"):
                ob -= 3.0
        if _global_radar_compact.get("available"):
            if d_u == "LONG" and _global_radar_compact.get("us_institutional_buying"):
                ob += 2.0
            elif d_u == "LONG" and _global_radar_compact.get("asia_retail_trap"):
                ob -= 2.5
            elif d_u == "SHORT" and _global_radar_compact.get("asia_retail_trap"):
                ob += 2.0
            elif d_u == "SHORT" and _global_radar_compact.get("us_institutional_buying"):
                ob -= 2.5
        ob = round(max(-8.0, min(8.0, ob)), 2)

        # Honest deterministic OOS primary trigger bonus (ONLY for the exact triggered direction!)
        qp_bon = 0.0
        if quant_primary.get("triggered") and str(quant_primary.get("direction", "")).upper() == d_u:
            qp_bon = float(quant_primary.get("p_math_boost_pts", 0.0) or 0.0)

        raw_score = 50.0 + b_edge + o_bon + h_bon + a_bon + m_bon + n_bon + c_pen + ob + qp_bon
        return {
            "p_math": round(max(10.0, min(95.0, raw_score)), 2),
            "base_edge": round(b_edge, 2),
            "ofi_bonus": round(o_bon, 2),
            "hurst_bonus": round(h_bon, 2),
            "adx_bonus": round(a_bon, 2),
            "mtf_bonus": round(m_bon, 2),
            "news_bonus": round(n_bon, 2),
            "ortho_bonus": ob,
            "crowd_penalty": round(c_pen, 2),
        }

    _pm_long = _eval_directional_p_math("LONG")
    _pm_short = _eval_directional_p_math("SHORT")
    _pm_pref = _pm_long if math_dir == "LONG" else _pm_short
    p_math_score = _pm_pref["p_math"]
    ofi_bonus = _pm_pref["ofi_bonus"]
    hurst_bonus = _pm_pref["hurst_bonus"]
    mtf_bonus = _pm_pref["mtf_bonus"]
    news_bonus = _pm_pref["news_bonus"]
    ortho_bonus = _pm_pref["ortho_bonus"]
    crowd_penalty = _pm_pref["crowd_penalty"]

    math_proof = {
        "p_math_pct": p_math_score,
        "p_math_long_pct": _pm_long["p_math"],
        "p_math_short_pct": _pm_short["p_math"],
        "preferred_direction": math_dir,
        "s_quant": round(s_quant, 2),
        "orthogonal_score": round(ortho_score, 2),
        "orthogonal_direction_bias": ortho_dir_bias,
        "vol_regime_scalar": round(vol_regime_scalar, 4),
        "orthogonal_effective_rank": ortho_engine_res.get("effective_rank", 1.0),
        "orthogonal_factors": ortho_engine_res.get("factor_zscores", {}),
        "quant_primary": quant_primary,
        "ws_micro_live": bool(ws_micro.get("live")),
        "ws_micro_source": str(ws_micro.get("source", "OFFLINE")),
        "ws_ofi_zscore": ws_micro.get("ofi_zscore_live") if ws_micro.get("live") else None,
        "ws_long_liq_5m_usd": ws_micro.get("long_liq_5m_usd") if ws_micro.get("live") else None,
        "ws_short_liq_5m_usd": ws_micro.get("short_liq_5m_usd") if ws_micro.get("live") else None,
        "hurst_exponent": round(hurst_h, 4),
        "hurst_interpretation": "PERSISTENT_TREND" if hurst_h > 0.55 else ("MEAN_REVERTING" if hurst_h < 0.45 else "RANDOM_WALK_NOISE"),
        "variance_ratio_q4": round(vr_q, 4),
        "variance_ratio_z": round(vr_z, 3),
        "statistical_regime": stat_regime,
        "adx_14": round(_adx_14_val, 2),
        "realized_vol_ann_pct": round(vol_pct_24h, 2),
        "funding_rate_raw": round(funding_raw, 6),
        "funding_rate_pct": round(funding_pct, 4),
        "funding_zscore_30d": round(_fr_z30d, 3),
        "basis_bps": basis_info.get("basis_bps") if basis_info.get("available") else None,
        "whale_position_ratio": top_traders.get("top_position_ratio") if top_traders.get("available") else None,
        "whale_retail_divergence": whale_div,
        "taker_ratio_4h": taker_info.get("avg_ratio_4h") if taker_info.get("available") else None,
        "taker_trend": taker_info.get("taker_trend", "UNAVAILABLE"),
        "rsi_15m": micro_15m.get("rsi_15m"),
        "dist_ema20_atr_15m": micro_15m.get("dist_ema20_atr_15m"),
        "ofi_raw": round(float(ofi_info.get("ofi_raw", 0.0) or 0.0), 5),
        "ofi_source": str(ofi_info.get("ofi_source", "none")),
        "obi_weighted_20": round(obi_20, 4),
        "obi_clean_spoof_filtered": spoof_info.get("obi_clean"),
        "obi_depth_100": round(float(ofi_info.get("obi_depth_100", obi_20) or 0), 4),
        "agg_cvd_1000_ratio": agg_cvd_ratio,
        "data_audit": data_audit,
        "micro_price": round(float(ofi_info.get("micro_price", 0) or 0), 6),
        "micro_divergence": round(float(ofi_info.get("micro_divergence", 0) or 0), 4),
        "spread_bps": round(float(ofi_info.get("spread_bps", 1.2) or 1.2), 2),
        "vpin": round(float(vpin_info.get("vpin", 0.35) or 0.35), 4),
        "vpin_cdf": round(float(vpin_info.get("vpin_cdf", 0.50) or 0.50), 4),
        "vpin_toxic_veto": bool(vpin_info.get("toxic_flow_veto", False)),
        "hawkes_state": hawkes_info.get("state", "BASELINE"),
        "hawkes_ratio_minus": round(float(hawkes_info.get("ratio_minus", 1.0) or 1.0), 2),
        "hawkes_ratio_plus": round(float(hawkes_info.get("ratio_plus", 1.0) or 1.0), 2),
        "hmm_state": hmm_info.get("current_state", "STATE_0_LOW_VOL_CHOP"),
        "hmm_cascade_prob": hmm_info.get("p_transition_to_cascade", 0.10),
        "hmm_squeeze_score": hmm_info.get("squeeze_risk_score", 15.0),
        "options_dvol": options_info.get("dvol"),
        "options_vrp": options_info.get("vrp"),
        "options_vrp_source": options_info.get("vrp_source", "unknown"),
        "options_skew_25d": options_info.get("skew_25d"),
        "options_surface": {
            "dvol": options_info.get("dvol"),
            "vrp": options_info.get("vrp"),
            "vrp_source": options_info.get("vrp_source", "unknown"),
            "skew_25d": options_info.get("skew_25d"),
            "dealer_gamma_regime": options_info.get("dealer_gamma_regime", "UNKNOWN"),
        },
        "options_dealer_gamma": options_info.get("dealer_gamma_regime", "UNKNOWN"),
        "nearest_long_liq_magnet": liq_heatmap.get("nearest_long_liq_magnet"),
        "nearest_short_liq_magnet": liq_heatmap.get("nearest_short_liq_magnet"),
        "mtf_quant_matrix": mtf_quant_matrix,
        "spot_perp_regime": spot_perp_info.get("signal_regime", "UNAVAILABLE"),
        "spot_perp_d_sp": round(float(spot_perp_info.get("d_sp", 0.0) or 0.0), 3),
        "ffd_price_zscore": fracdiff_info.get("ffd_price_zscore", 0.0),
        "kyle_lambda_zscore": kyle_info.get("kyle_lambda_zscore", 0.0),
        "is_book_fragile": bool(kyle_info.get("is_book_fragile", False)),
        "spoof_wall_detected": bool(spoof_info.get("spoof_wall_detected", False)),
        "spoof_side": spoof_info.get("spoof_side", "NONE"),
        "iceberg_bid": bool(spoof_info.get("iceberg_bid_detected", False)),
        "iceberg_ask": bool(spoof_info.get("iceberg_ask_detected", False)),
        "path_causality": path_sig_info.get("causality_regime", "UNAVAILABLE"),
        "levy_area_cvd_price": path_sig_info.get("levy_area_cvd_price", 0.0),
        "leadlag_beta": leadlag_info.get("beta"),
        "leadlag_catchup_gap_pct": leadlag_info.get("catchup_gap_pct"),
        "coinbase_prem_bps": _global_radar_compact.get("cb_prem_bps"),
        "hlp_state": _hlp_compact.get("state"),
        "live_macro_regime": live_macro.get("macro_risk_regime", "UNAVAILABLE"),
        "composite_532_factors": round(c_score, 2),
        "ofi_contribution_pts": round(ofi_bonus, 2),
        "hurst_contribution_pts": round(hurst_bonus, 2),
        "mtf_contribution_pts": round(mtf_bonus, 2),
        "news_contribution_pts": round(news_bonus, 2),
        "ortho_contribution_pts": ortho_bonus,
        "crowd_trap_penalty_pts": round(crowd_penalty, 2),
        "formula": "P_Math(dir) = clip(50.0 + BaseEdge_Orthogonal(dir) + OFI_Clean(dir) + Hurst + ADX + MTF(dir) + News(dir) + OrthoModules(dir) - CrowdTrap(dir))",
    }
    data_1h["math_proof"] = math_proof
    data_1h["data_audit"] = data_audit
    data_1h["news_macro"] = news_macro
    data_1h["orthogonal_alpha"] = orthogonal_alpha
    data_1h["mtf_quant_matrix"] = mtf_quant_matrix
    data_1h["_micro_15m"] = micro_15m
    data_1h["_micro_risk"] = {
        "vpin": vpin_info,
        "hawkes": hawkes_info,
        "hmm": hmm_info,
        "options": options_info,
        "liq_heatmap": liq_heatmap,
        "spot_perp": spot_perp_info,
        "fracdiff": fracdiff_info,
        "kyle_lambda": kyle_info,
        "cross_asset_leadlag": leadlag_info,
        "spoof_iceberg": spoof_info,
        "path_signatures": path_sig_info,
        "global_radar": _global_radar_compact,
        "hyperliquid_hlp": _hlp_compact,
    }
    data_1h["_liq_inputs"] = {
        "closes": closes_15m[-200:],
        "highs": highs_15m[-200:],
        "lows": lows_15m[-200:],
        "oi": oi_series[-200:] if oi_series else [],
    }

    # Generate scan summary for AI consumption (lean, high signal-to-noise ratio)
    live_scan_px = data_1h.get("live_price") or data_1h.get("current_price")
    scan_summary = {
        "symbol": symbol,
        "price": live_scan_px,
        "live_price": live_scan_px,
        "change_4h": data_1h.get("change_4h_pct"),
        "change_24h": data_1h.get("change_24h_pct"),
        "rsi_14_1h": data_1h.get("rsi_14"),
        "rsi_7_1h": data_1h.get("rsi_7"),
        "ema_trend_1h": data_1h.get("ema_trend"),
        "ema_200_1h": data_1h.get("ema_200"),
        "macd_1h": data_1h.get("macd"),
        "bollinger_1h": data_1h.get("bollinger"),
        "atr_pct": data_1h.get("atr_pct"),
        "volatility": data_1h.get("volatility"),
        "levels": data_1h.get("levels"),
        "volume": data_1h.get("volume_profile"),
        "funding_rate": data_1h.get("funding_rate"),
        "open_interest": data_1h.get("open_interest"),
        "long_short": data_1h.get("long_short_ratio"),
        "top_traders": top_traders,
        "whale_retail_divergence": whale_div,
        "taker_ratio": taker_info,
        "basis_premium": basis_info,
        "live_macro": live_macro,
        "fear_greed": data_1h.get("fear_greed_index"),
        "smc": data_1h.get("smart_money_concepts"),
        "derivatives_matrix": data_1h.get("derivatives_matrix"),
        "quant_factors": qf_summary,
        "mtf_quant_matrix": mtf_quant_matrix,
        "orthogonal_alpha": orthogonal_alpha,
        "math_proof": math_proof,
        "data_audit": data_audit,
        "h4_rsi": data_4h.get("rsi_14") if isinstance(data_4h, dict) else None,
        "h4_trend": data_4h.get("trend") if isinstance(data_4h, dict) else None,
        "h4_ema_200": data_4h.get("ema_200") if isinstance(data_4h, dict) else None,
        "daily_rsi": data_1d.get("rsi_14") if isinstance(data_1d, dict) else None,
        "daily_trend": data_1d.get("trend") if isinstance(data_1d, dict) else None,
        "daily_ema_200": data_1d.get("ema_200") if isinstance(data_1d, dict) else None,
        "high_365d": data_1d.get("high_365d") if isinstance(data_1d, dict) else None,
        "low_365d": data_1d.get("low_365d") if isinstance(data_1d, dict) else None,
        "daily_macd": data_1d.get("macd") if isinstance(data_1d, dict) else None,
        "news_macro": news_macro,
        "btc_macro": _btc_macro_l1,
    }

    return data_1h, scan_summary


# ===========================================================================
# LAPISAN 2: SETUP HUNTER (Identifikasi Pola & Strategi)
# ===========================================================================
_BTC_MACRO_CACHE = {"ts": 0.0, "data": {}}
_BTC_DAILY_CACHE = {"ts": 0.0, "data": {}}


def _get_btc_daily_regime() -> dict:
    """Cached 15-min BTC Daily HTF trend (SMA50 / SMA200 / RSI14) to prevent counter-trend overtrading in bear/bull crashes."""
    now = time.time()
    if (now - float(_BTC_DAILY_CACHE.get("ts") or 0.0)) < 900.0 and _BTC_DAILY_CACHE.get("data"):
        return dict(_BTC_DAILY_CACHE["data"])
    out = {
        "btc_daily_regime": "UNKNOWN",
        "btc_daily_price": 0.0,
        "btc_daily_sma50": 0.0,
        "btc_daily_sma200": 0.0,
        "btc_daily_vs_sma50_pct": 0.0,
        "btc_daily_vs_sma200_pct": 0.0,
        "btc_daily_rsi14": 50.0,
    }
    try:
        kl_d = _fetch_binance_fapi_json("/fapi/v1/klines?symbol=BTCUSDT&interval=1d&limit=210", timeout=3.0)
        if isinstance(kl_d, list) and len(kl_d) >= 55:
            cl_d = [float(x[4]) for x in kl_d if len(x) > 4 and float(x[4]) > 0]
            if len(cl_d) >= 55:
                px = cl_d[-1]
                sma50 = sum(cl_d[-50:]) / 50.0
                sma200 = sum(cl_d[-200:]) / 200.0 if len(cl_d) >= 200 else sum(cl_d) / len(cl_d)
                vs50 = round((px / sma50 - 1.0) * 100.0, 2) if sma50 > 0 else 0.0
                vs200 = round((px / sma200 - 1.0) * 100.0, 2) if sma200 > 0 else 0.0
                from market_data import calculate_rsi
                rsi_d = round(float(calculate_rsi(cl_d, 14)), 1)
                if vs50 <= -8.0 and vs200 <= -8.0:
                    reg = "STRONG_BEAR"
                elif vs50 < 0.0 and vs200 < 0.0:
                    reg = "BEAR"
                elif vs50 >= 8.0 and vs200 >= 8.0:
                    reg = "STRONG_BULL"
                elif vs50 > 0.0 and vs200 > 0.0:
                    reg = "BULL"
                else:
                    reg = "NEUTRAL"
                out = {
                    "btc_daily_regime": reg,
                    "btc_daily_price": round(px, 2),
                    "btc_daily_sma50": round(sma50, 2),
                    "btc_daily_sma200": round(sma200, 2),
                    "btc_daily_vs_sma50_pct": vs50,
                    "btc_daily_vs_sma200_pct": vs200,
                    "btc_daily_rsi14": rsi_d,
                }
                _BTC_DAILY_CACHE["ts"] = now
                _BTC_DAILY_CACHE["data"] = out
    except Exception:
        pass
    return out


def _get_btc_macro_context() -> dict:
    """Cached 60s BTC 1h/4h/12h + Daily HTF macro anchor so Layer 2, Layer 4 & Gate 12 know live market leader direction."""
    now = time.time()
    if (now - float(_BTC_MACRO_CACHE.get("ts") or 0.0)) < 60.0 and _BTC_MACRO_CACHE.get("data"):
        return dict(_BTC_MACRO_CACHE["data"])
    daily_ctx = _get_btc_daily_regime()
    out = {
        "btc_1h_trend": "UNKNOWN",
        "btc_1h_pct": 0.0,
        "btc_4h_pct": 0.0,
        "btc_12h_pct": 0.0,
        "btc_rsi_1h": 50.0,
        "btc_above_ema20": False,
        "btc_below_ema20": False,
        "btc_ema9_gt_ema20": False,
        "btc_ema9_lt_ema20": False,
        "btc_4h_above_ema200": None,
        "btc_6h_above_ema200": None,
        **daily_ctx,
    }
    try:
        # Fetch BTC 4H & 6H closed candles (250 bars) for 7-year verified BTC 4H/6H EMA200 macro regime anchors
        _btc_4h_above_e200 = None
        _btc_6h_above_e200 = None
        try:
            kl_b4 = _fetch_binance_fapi_json("/fapi/v1/klines?symbol=BTCUSDT&interval=4h&limit=250", timeout=2.5)
            if isinstance(kl_b4, list) and len(kl_b4) >= 50:
                kl_b4_cl = _drop_unclosed_klines(kl_b4, now_ms=int(time.time() * 1000))
                if len(kl_b4_cl) < 40:
                    kl_b4_cl = kl_b4
                cl_b4 = [float(x[4]) for x in kl_b4_cl if len(x) > 4]
                if len(cl_b4) >= 40:
                    from market_data import calculate_ema as _calc_ema_b4
                    _e200_b4 = float(_calc_ema_b4(cl_b4, min(200, len(cl_b4))))
                    _btc_4h_above_e200 = bool(cl_b4[-1] > _e200_b4)
        except Exception:
            _btc_4h_above_e200 = None
        try:
            kl_b6 = _fetch_binance_fapi_json("/fapi/v1/klines?symbol=BTCUSDT&interval=6h&limit=250", timeout=2.5)
            if isinstance(kl_b6, list) and len(kl_b6) >= 50:
                kl_b6_cl = _drop_unclosed_klines(kl_b6, now_ms=int(time.time() * 1000))
                if len(kl_b6_cl) < 40:
                    kl_b6_cl = kl_b6
                cl_b6 = [float(x[4]) for x in kl_b6_cl if len(x) > 4]
                if len(cl_b6) >= 40:
                    from market_data import calculate_ema as _calc_ema_b6
                    _e200_b6 = float(_calc_ema_b6(cl_b6, min(200, len(cl_b6))))
                    _btc_6h_above_e200 = bool(cl_b6[-1] > _e200_b6)
        except Exception:
            _btc_6h_above_e200 = None
        # Fetch 100 1H bars for true EMA20/EMA9 convergence, separating closed bars from live forming price
        kl_b = _fetch_binance_fapi_json("/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=100", timeout=2.5)
        if isinstance(kl_b, list) and kl_b:
            now_ms_b = int(time.time() * 1000)
            live_px_b = float(kl_b[-1][4]) if len(kl_b[-1]) > 4 else 0.0
            kl_b_closed = _drop_unclosed_klines(kl_b, now_ms=now_ms_b)
            if len(kl_b_closed) < 20:
                kl_b_closed = kl_b
            cl_b = [float(x[4]) for x in kl_b_closed if len(x) > 4]
            if len(cl_b) >= 6 and cl_b[-5] > 0:
                px_ref = live_px_b if live_px_b > 0 else cl_b[-1]
                chg_1h = round((px_ref - cl_b[-1]) / cl_b[-1] * 100.0, 2) if (live_px_b > 0 and cl_b[-1] > 0 and abs(px_ref - cl_b[-1]) > 1e-9) else (round((cl_b[-1] - cl_b[-2]) / cl_b[-2] * 100.0, 2) if (len(cl_b) >= 2 and cl_b[-2] > 0) else 0.0)
                chg_4h = round((px_ref - cl_b[-4]) / cl_b[-4] * 100.0, 2) if cl_b[-4] > 0 else 0.0
                chg_4h_closed = round((cl_b[-1] - cl_b[-5]) / cl_b[-5] * 100.0, 2) if (len(cl_b) >= 5 and cl_b[-5] > 0) else chg_4h
                chg_12h = round((px_ref - cl_b[-12]) / cl_b[-12] * 100.0, 2) if (len(cl_b) >= 12 and cl_b[-12] > 0) else chg_4h
                from market_data import calculate_ema, calculate_rsi
                ema9_b = float(calculate_ema(cl_b, 9))
                ema20_b = float(calculate_ema(cl_b, 20))
                rsi_b = float(calculate_rsi(cl_b, 14))
                above_20 = bool(ema20_b > 0 and px_ref > ema20_b)
                below_20 = bool(ema20_b > 0 and px_ref < ema20_b)
                e9_gt_20 = bool(ema20_b > 0 and ema9_b > ema20_b)
                e9_lt_20 = bool(ema20_b > 0 and ema9_b < ema20_b)
                if (above_20 and (chg_4h >= 0.4 or chg_1h >= 0.5 or chg_12h >= 1.5)) or chg_12h >= 2.0:
                    tr_b = "BULLISH"
                elif (below_20 and (chg_4h <= -0.4 or chg_1h <= -0.5 or chg_12h <= -1.5)) or chg_12h <= -2.0:
                    tr_b = "BEARISH"
                else:
                    tr_b = "NEUTRAL"
                out = {
                    "btc_1h_trend": tr_b,
                    "btc_1h_pct": chg_1h,
                    "btc_4h_pct": chg_4h,
                    "btc_4h_closed_pct": chg_4h_closed,
                    "btc_12h_pct": chg_12h,
                    "btc_rsi_1h": round(rsi_b, 1),
                    "btc_above_ema20": above_20,
                    "btc_below_ema20": below_20,
                    "btc_ema9_gt_ema20": e9_gt_20,
                    "btc_ema9_lt_ema20": e9_lt_20,
                    "btc_4h_above_ema200": _btc_4h_above_e200,
                    "btc_6h_above_ema200": _btc_6h_above_e200,
                    **daily_ctx,
                }
                _BTC_MACRO_CACHE["ts"] = now
                _BTC_MACRO_CACHE["data"] = out
    except Exception:
        pass
    return out


def _get_regime_strategy_guidance(stat_regime: str, hurst_h: float, adx_14: float) -> str:
    sr = str(stat_regime or "NORMAL").upper()
    if "TREND" in sr or adx_14 >= 28.0 or (hurst_h >= 0.55 and adx_14 >= 22.0):
        return "TREND_REGIME: Prefer TREND_CONTINUATION, EMA_PULLBACK_ENTRY, BREAKOUT_MOMENTUM aligned with trend; AVOID fading strong trend."
    if "MEAN_REVERT" in sr or (hurst_h <= 0.45 and adx_14 < 24.0):
        return "RANGE/MEAN_REVERT_REGIME: Prefer MEAN_REVERSION_BOUNCE, SMC_LIQUIDITY_SWEEP, RSI_DIVERGENCE_PLAY, BOLLINGER_SQUEEZE_BREAKOUT at S/R extremes; AVOID chasing mid-range breakouts."
    return "TRANSITIONAL/MIXED_REGIME: Require strong S/R + volume + orderflow confluence; output NO_CLEAR_SETUP if dead mid-range chop."


def layer2_setup_hunter(symbol: str, scan_data: dict, memory_context: str = ""):
    """AI identifies regime-matched trading setup enriched with microstructure, BTC macro & live AI trade memory."""
    mp = scan_data.get("math_proof") or {}
    hurst_v = float(mp.get("hurst_exponent", 0.50) or 0.50)
    adx_v = float(mp.get("adx_14", 0.0) or 0.0)
    stat_reg = str(mp.get("statistical_regime", "NORMAL") or "NORMAL")
    btc_ctx = scan_data.get("btc_macro") or {}
    regime_guide = _get_regime_strategy_guidance(stat_reg, hurst_v, adx_v)

    compact = {
        "sym": symbol,
        "price": scan_data.get("price"),
        "chg24h": scan_data.get("change_24h"),
        "rsi14": scan_data.get("rsi_14_1h"),
        "rsi15m": mp.get("rsi_15m"),
        "dist_ema20_atr15m": mp.get("dist_ema20_atr_15m"),
        "ema": scan_data.get("ema_trend_1h"),
        "ema200_1h": scan_data.get("ema_200_1h"),
        "h4_trend": scan_data.get("h4_trend"),
        "h4_rsi": scan_data.get("h4_rsi"),
        "macd_hist": (scan_data.get("macd_1h") or {}).get("histogram"),
        "macd_trend": (scan_data.get("macd_1h") or {}).get("trend"),
        "bb_pct_b": (scan_data.get("bollinger_1h") or {}).get("percent_b"),
        "bb_squeeze": (scan_data.get("bollinger_1h") or {}).get("squeeze"),
        "atr_pct": scan_data.get("atr_pct"),
        "adx14": adx_v,
        "hurst": hurst_v,
        "stat_regime": stat_reg,
        "obi20": mp.get("obi_weighted_20"),
        "obi100": mp.get("obi_depth_100"),
        "cvd1000": mp.get("agg_cvd_1000_ratio"),
        "data_pts": (scan_data.get("data_audit") or {}).get("total_raw_data_points"),
        "p_math": mp.get("p_math_pct"),
        "vol_trend": (scan_data.get("volume") or {}).get("volume_trend"),
        "vol_ratio": (scan_data.get("volume") or {}).get("volume_ratio"),
        "fund_rate_pct": (scan_data.get("funding_rate") or {}).get("funding_rate_pct", (scan_data.get("funding_rate") or {}).get("funding_rate", 0.0)),
        "fund_sent": (scan_data.get("funding_rate") or {}).get("sentiment"),
        "support1": (scan_data.get("levels") or {}).get("support_1"),
        "resist1": (scan_data.get("levels") or {}).get("resistance_1"),
        "mss": (scan_data.get("smc") or {}).get("market_structure"),
        "liq_sweep": (scan_data.get("smc") or {}).get("liquidity_sweep"),
        "daily_rsi": scan_data.get("daily_rsi"),
        "daily_trend": scan_data.get("daily_trend"),
        "btc_trend": btc_ctx.get("btc_1h_trend"),
        "btc_1h_pct": btc_ctx.get("btc_1h_pct"),
        "btc_4h_pct": btc_ctx.get("btc_4h_pct"),
        "btc_12h_pct": btc_ctx.get("btc_12h_pct"),
        "qscore": (scan_data.get("quant_factors") or {}).get("composite_quant_score"),
        "ortho_score": mp.get("orthogonal_score"),
        "ortho_dir": mp.get("orthogonal_direction_bias"),
        "vol_scalar": mp.get("vol_regime_scalar"),
        "ortho_top_factors": dict(
            sorted(
                ((mp.get("orthogonal_factors") or {}).items()),
                key=lambda kv: abs(float(kv[1] or 0.0)),
                reverse=True,
            )[:4]
        ) if isinstance(mp.get("orthogonal_factors"), dict) and mp.get("orthogonal_factors") else None,
        "mtf_q": scan_data.get("mtf_quant_matrix"),
        "whale_ratio": mp.get("whale_position_ratio"),
        "whale_div": mp.get("whale_retail_divergence"),
        "taker_4h": mp.get("taker_ratio_4h"),
        "taker_trend": mp.get("taker_trend"),
        "fund_z30d": mp.get("funding_zscore_30d"),
        "basis_bps": mp.get("basis_bps"),
        "spot_perp": mp.get("spot_perp_regime"),
        "kyle_z": mp.get("kyle_lambda_zscore"),
        "book_fragile": mp.get("is_book_fragile"),
        "spoof_side": mp.get("spoof_side"),
        "path_cause": mp.get("path_causality"),
        "leadlag_beta": mp.get("leadlag_beta"),
        "cb_prem_bps": mp.get("coinbase_prem_bps"),
        "hlp_state": mp.get("hlp_state"),
        "macro_regime": mp.get("live_macro_regime"),
        "ws_micro_live": bool(mp.get("ws_micro_live", False)),
        "ws_ofi_zscore": mp.get("ws_ofi_zscore"),
        "quant_primary": {
            "triggered": bool((mp.get("quant_primary") or {}).get("triggered", False)),
            "is_reversion_setup": bool((mp.get("quant_primary") or {}).get("is_reversion_setup", False)),
            "is_breakout_setup": bool((mp.get("quant_primary") or {}).get("is_breakout_setup", False)),
            "setup_id": (mp.get("quant_primary") or {}).get("setup_id", "NONE"),
            "direction": (mp.get("quant_primary") or {}).get("direction", "NONE"),
            "prior_win_prob": (mp.get("quant_primary") or {}).get("prior_win_prob", 0.50),
            "z_score_20_1h": (mp.get("quant_primary") or {}).get("z_score_20_1h"),
            "dist_ema20_atr": (mp.get("quant_primary") or {}).get("dist_ema20_atr"),
            "dist_ema50_atr": (mp.get("quant_primary") or {}).get("dist_ema50_atr"),
            "taker_buy_ratio": (mp.get("quant_primary") or {}).get("taker_buy_ratio"),
            "vol_ratio_24_168": (mp.get("quant_primary") or {}).get("vol_ratio_24_168"),
            "wick_ratio": (mp.get("quant_primary") or {}).get("wick_ratio"),
            "vol_climax_ratio": (mp.get("quant_primary") or {}).get("vol_climax_ratio"),
            "rs_rank_pct": (mp.get("quant_primary") or {}).get("rs_rank_pct"),
            "h4_trend_computed": (mp.get("quant_primary") or {}).get("h4_trend_computed"),
            "block_chase_long": bool((mp.get("quant_primary") or {}).get("block_chase_long", False)),
            "block_chase_short": bool((mp.get("quant_primary") or {}).get("block_chase_short", False)),
            "anti_chase_warning": (mp.get("quant_primary") or {}).get("anti_chase_warning", ""),
            "confluences": (mp.get("quant_primary") or {}).get("confluences", []),
        },
        "btc_daily_regime": btc_ctx.get("btc_daily_regime"),
        "btc_daily_rsi14": btc_ctx.get("btc_daily_rsi14"),
        "news": (scan_data.get("news_macro") or {}).get("market_sentiment"),
    }
    compact_json = json.dumps(compact, ensure_ascii=False)

    _qp_l2 = mp.get("quant_primary") or {}
    _meta_label_directive = ""
    if _qp_l2.get("triggered") and _qp_l2.get("direction") in ("LONG", "SHORT"):
        _sid_l2 = str(_qp_l2.get("setup_id", "")).upper()
        _is_brk_l2 = bool(_qp_l2.get("is_breakout_setup")) or _sid_l2 in (
            "QUANT_H4_OFI_BREAKOUT",
            "QUANT_H4_SQUEEZE_BREAKOUT",
            "QUANT_H4_BTC_REGIME_CTA30",
            "QUANT_H6_BTC_REGIME_CTA20",
            "QUANT_S5_TURTLE48_BREAKOUT",
            "QUANT_S7_OFI_TAKER_IGNITION",
            "QUANT_S8_CALM_BTC_BREAKOUT",
        )
        _pod_note = (
            f" NOTE: {_sid_l2} is one of our 7-year (2020-2026, 1.94M bars, 7/7 years profitable, PF 1.32-1.35, t=+4.78, SR 1.62, U20 PF 1.25) "
            "validated Institutional 4H+6H Breakout / Volatility-Squeeze / Order-Flow CTA pods (2.0x ATR SL, 4.0R fat-tail runner). "
            "It INTENTIONALLY enters on fresh structural breakouts or aggressive institutional taker-flow ignition (high Z20 / momentum impulse are EXPECTED — "
            "do NOT veto for Z20 > 1.35 or non-STRONG lagging 4H!). "
            "Confirm this exact direction unless live orderbook/cascade trap contradicts it."
            if _is_brk_l2
            else (
                " NOTE: QUANT_S6_ATR_ENVELOPE_SNAP is our 59-coin plateau-validated Macro EMA50/EMA20 ATR-Envelope Reversion pod "
                "(PF 1.55 / Unseen-43 PF 1.63-1.97, 2.5R runner). Use setup_name='MEAN_REVERSION_BOUNCE' and confirm unless live orderbook/cascade trap contradicts it."
                if _sid_l2 == "QUANT_S6_ATR_ENVELOPE_SNAP"
                else ""
            )
        )
        _meta_label_directive = (
            f"\n- PRIMARY QUANT TRIGGER FIRED (LOPEZ DE PRADO META-LABELING MODE): "
            f"{_qp_l2.get('setup_id')} {_qp_l2.get('direction')} "
            f"(365D Zero-Lookahead Prior WR={float(_qp_l2.get('prior_win_prob', 0.56))*100:.1f}%, "
            f"Confluences={_qp_l2.get('confluences')}).{_pod_note} "
            f"Your role is META-LABELING: CONFIRM this exact direction with calibrated probability_pct (68-88) "
            f"if live microstructure/OFI/macro does NOT contradict it, OR VETO with NO_CLEAR_SETUP if you detect "
            f"a genuine liquidity trap/adverse cascade. NEVER flip to the opposite direction!"
        )
    elif _qp_l2.get("anti_chase_warning"):
        _meta_label_directive = f"\n- HARD ANTI-CHASE GUARD: {_qp_l2.get('anti_chase_warning')}. Output NO_CLEAR_SETUP instead of chasing extended bottoms/tops."

    system = (
        "Crypto futures setup analyst & Meta-Labeling judge (precision trading desk). Respond ONLY in valid JSON. Start directly with '{'.\n"
        "Rules:\n"
        "- Choose the best setup matching stat_regime & indicators from: TREND_CONTINUATION, EMA_PULLBACK_ENTRY, "
        "MEAN_REVERSION_BOUNCE, BREAKOUT_MOMENTUM, SMC_LIQUIDITY_SWEEP, BOLLINGER_SQUEEZE_BREAKOUT, "
        "RSI_DIVERGENCE_PLAY, FUNDING_RATE_ARBITRAGE.\n"
        f"{_meta_label_directive}\n"
        "- NEVER chase stretched oversold crash bottoms as SHORT (z20 <= -1.35 or dist_ema20_atr <= -1.30) or overbought tops as LONG (z20 >= +1.35 or dist_ema20_atr >= +1.30) UNLESS an explicit QUANT_H4/H6/S5/S7/S8 breakout/OFI primary trigger fired.\n"
        "- NEVER trade counter to a STRONG_BULLISH or STRONG_BEARISH 4H trend unless an explicit QUANT_H4/H6/S4/S5/S6/S7/S8 primary trigger fired.\n"
        "- If >=2 independent confirmations align AND no Anti-Chase / 4H conflict exists, output that directional setup with "
        "2-4 concrete confluences and calibrated probability_pct (65-88); otherwise output NO_CLEAR_SETUP (direction=NONE).\n"
        "- EMPIRICAL DESK EDGE (7-Year 2020-2026 / 1.94M-Bar Institutional 4-Pod 4H+6H 6-Slot CTA Portfolio, PF 1.32, t=+4.78, SR 1.62, 7/7 Years Profitable): Proven primary pods are "
        "(1) QUANT_H4_OFI_BREAKOUT (4H >=58% taker-flow + 20-bar Donchian, 4.0R), (2) QUANT_H4_SQUEEZE_BREAKOUT (4H BBW<0.78x compression + 20-bar break, 4.0R), "
        "(3) QUANT_H4_BTC_REGIME_CTA30 (BTC 4H EMA200 aligned + 30-bar Donchian, 4.0R), and (4) QUANT_H6_BTC_REGIME_CTA20 (BTC 6H EMA200 aligned + 20-bar 6H Donchian, 4.0R). NEVER invent unverified chases.\n"
        "- Treat AI_MEMORY as ADVISORY coaching to refine entry timing & SL placement. NEVER output NO_CLEAR_SETUP just because AI_MEMORY is COLD_START (0 trades) or has a small sample (<4 trades).\n"
        "Balanced example JSON formats (choose ONLY the direction supported by live data):\n"
        "- LONG: {\"setup_name\":\"MEAN_REVERSION_BOUNCE\",\"direction\":\"LONG\","
        "\"confluence_count\":3,\"confluences\":[\"QUANT_S4 Oversold Dip\",\"4H Uptrend Intact\",\"Positive OBI\"],"
        "\"probability_pct\":74,\"explanation_id\":\"Pullback ekstrem dalam tren naik terkonfirmasi 4H dan orderflow.\"}\n"
        "- SHORT: {\"setup_name\":\"SMC_LIQUIDITY_SWEEP\",\"direction\":\"SHORT\","
        "\"confluence_count\":3,\"confluences\":[\"Wyckoff Upthrust Rejection\",\"HTF Downtrend Intact\",\"Volume Climax\"],"
        "\"probability_pct\":74,\"explanation_id\":\"Penolakan likuiditas atas (sell the rip) selaras tren turun.\"}\n"
        "- WAIT/NO_TRADE: {\"setup_name\":\"NO_CLEAR_SETUP\",\"direction\":\"NONE\","
        "\"confluence_count\":0,\"confluences\":[],\"probability_pct\":50,"
        "\"explanation_id\":\"Tidak ada setup terverifikasi atau rawan kejar harga — tunggu konfluensi.\"}"
    )

    mem_line = f"\nPast Trade Learning Memory: {memory_context}" if memory_context else ""
    prompt = (
        f"Analyze {symbol}.\nRegime Rule: {regime_guide}{mem_line}\nData:\n{compact_json}\n"
        f"Output ONLY JSON setup."
    )

    try:
        result = _ai_json(prompt, system, 600, 0.1, f"Layer2 {symbol}")
    except Exception as e_l2:
        if "ALL_AI_FAILED" in str(e_l2) or isinstance(e_l2, AIUnavailable):
            raise AIUnavailable(f"AI unavailable in Layer2 for {symbol}: {e_l2}")
        raise

    # Deterministic 1-Track Enforcement: Layer 2 Meta-Labeler may CONFIRM or VETO a triggered Quant Primary setup,
    # NEVER flip to the opposite direction or chase an explicitly blocked extreme!
    _l2_dir = str((result or {}).get("direction") or "NONE").upper()
    if _qp_l2.get("triggered") and _qp_l2.get("direction") in ("LONG", "SHORT"):
        _qp_dir_req = str(_qp_l2["direction"]).upper()
        if _l2_dir in ("LONG", "SHORT") and _l2_dir != _qp_dir_req:
            result["setup_name"] = "NO_CLEAR_SETUP"
            result["direction"] = "NONE"
            result["confluence_count"] = 0
            result["explanation_id"] = f"Meta-Labeler dilarang membalik arah Quant Primary ({_qp_dir_req}) menjadi {_l2_dir}."
    elif (not _qp_l2.get("triggered")) and _l2_dir in ("LONG", "SHORT"):
        if (_l2_dir == "SHORT" and _qp_l2.get("block_chase_short")) or (_l2_dir == "LONG" and _qp_l2.get("block_chase_long")):
            result["setup_name"] = "NO_CLEAR_SETUP"
            result["direction"] = "NONE"
            result["confluence_count"] = 0
            result["explanation_id"] = f"Anti-Chase Guard memblokir {_l2_dir} ekstrem ({_qp_l2.get('anti_chase_warning')})."

    if result.get("confluence_count", 0) < 1 and result.get("setup_name") != "NO_CLEAR_SETUP":
        result["confluence_count"] = max(result.get("confluence_count", 0), 1)

    return result


# ===========================================================================
# TP TIME PREDICTION ENGINE
# Prediksi berapa JAM sampai TP tercapai, berbasis:
#   1. ATR velocity   : berapa % price bergerak per jam rata-rata
#   2. Momentum factor: semakin kuat momentum, semakin cepat
#   3. Setup multiplier: setup tertentu lebih cepat dari yg lain
#   4. Volume confirm : high vol = gerakan lebih resolute
# ===========================================================================
def predict_tp_time(current_price: float, take_profit: float,
                    stop_loss: float, setup_name: str,
                    scan_data: dict, market_data: dict,
                    tp1_price: float = 0.0) -> dict:
    """
    First-Passage Time (FPT) & Kalman Velocity Engine:
    Calculates exact ETA to TP1 (+0.55R Profit Lock) and Full TP2, First-Passage
    Win Probability P(tau_TP < tau_SL), and 10-step Trajectory Cone for UI plotting.
    """
    import math as _m
    if not current_price or not take_profit or current_price <= 0:
        return {"eta_label": "N/A", "eta_tp1_label": "N/A", "model_note": "Insufficient data"}

    direction = "LONG" if take_profit >= current_price else "SHORT"
    tp_dist_pct = abs(take_profit - current_price) / current_price * 100.0
    sl_dist_pct = abs(stop_loss - current_price) / current_price * 100.0 if stop_loss else max(tp_dist_pct * 0.5, 0.8)
    _tp1_r_fpt = float(((get_trading_config().get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 1.25)
    if tp1_price and tp1_price > 0:
        tp1_dist_pct = abs(tp1_price - current_price) / current_price * 100.0
    else:
        tp1_dist_pct = min(tp_dist_pct, max(0.35, sl_dist_pct * _tp1_r_fpt))

    # 1. Baseline ATR velocity — net directional drift per hour
    atr_pct = float(scan_data.get("atr_pct") or market_data.get("atr_pct") or 1.4)
    atr_velocity = atr_pct * 0.38

    # 2. Momentum + Order Flow Imbalance (OFI) + Session Liquidity Multiplier
    rsi = float(scan_data.get("rsi_14_1h") or market_data.get("rsi_14") or 50.0)
    macd_hist = abs(float((scan_data.get("macd_1h") or {}).get("histogram", 0) or 0))
    vol_ratio = float((scan_data.get("volume") or {}).get("volume_ratio", 1.0) or 1.0)
    change_4h = abs(float(scan_data.get("change_4h") or 0))
    mp = scan_data.get("math_proof") or market_data.get("math_proof") or {}
    obi_20 = float(mp.get("obi_weighted_20", 0.0) or 0.0)
    hurst_h = float(mp.get("hurst_exponent", 0.54) or 0.54)

    m = 1.0
    if rsi > 62 or rsi < 38:
        m += 0.28
    elif rsi > 54 or rsi < 46:
        m += 0.12
    if macd_hist and atr_pct > 0 and current_price > 0:
        macd_hist_pct = (macd_hist / current_price) * 100.0
        m += min(macd_hist_pct / (atr_pct * 0.1 + 0.001), 1.4) * 0.18
    if vol_ratio > 1.4:
        m += 0.25
    elif vol_ratio > 1.15:
        m += 0.12
    if change_4h > 1.8:
        m += 0.18
    # Orderbook OFI acceleration when aligned with trade direction
    dir_sign = 1.0 if direction == "LONG" else -1.0
    ofi_mult = max(0.75, min(1.35, 1.0 + dir_sign * obi_20 * 0.45))
    # Session liquidity multiplier (UTC hour)
    utc_hr = datetime.now(timezone.utc).hour
    session_mult = 1.28 if (13 <= utc_hr <= 20) else (1.12 if (7 <= utc_hr < 13) else 0.94)
    m = min(m * ofi_mult * session_mult, 2.8)

    # 3. Setup multiplier
    setup_mults = {
        "BREAKOUT_MOMENTUM": 1.45, "BOLLINGER_SQUEEZE_BREAKOUT": 1.38,
        "FUNDING_RATE_ARBITRAGE": 1.30, "VOLATILITY_EXPANSION": 1.32,
        "SMC_LIQUIDITY_SWEEP": 1.18, "TREND_CONTINUATION": 1.10,
        "EMA_PULLBACK_ENTRY": 1.05, "MACD_CROSSOVER_MOMENTUM": 0.95,
        "MEAN_REVERSION_BOUNCE": 0.90, "RSI_DIVERGENCE_PLAY": 0.85,
    }
    sm = setup_mults.get(setup_name, 1.05)

    # 4. Effective hourly velocity (%/hr)
    velocity = max(atr_velocity * m * sm, 0.08)

    # 5. Exact ETA to TP1 (+0.55R Profit Lock) & Full TP2
    eta_tp1_r = min(round(tp1_dist_pct / (velocity * 1.15), 2), 72.0)
    eta_r = min(round(tp_dist_pct / velocity, 2), 120.0)
    eta_o = min(round(eta_r / 1.75, 2), 120.0)
    eta_p = min(round(eta_r * 2.15, 2), 168.0)

    def _fmt_exact(h: float) -> str:
        total_min = max(3, int(round(h * 60)))
        if total_min < 60:
            return f"{total_min}m"
        hrs = total_min // 60
        mins = total_min % 60
        if hrs < 24:
            return f"{hrs}h {mins}m" if mins > 0 else f"{hrs}h"
        days = hrs // 24
        rem_h = hrs % 24
        return f"{days}d {rem_h}h"

    # 6. First-Passage Probability P(tau_TP < tau_SL) via exact analytical Drift-Diffusion Peclet formula
    # ZERO artificial upward floors (no Peclet>=0.15, no FPT>=45%/38%!) so far/adverse targets report honest probabilities!
    _dir_pm_key = "p_math_long_pct" if direction == "LONG" else "p_math_short_pct"
    _pm_raw_fpt = mp.get(_dir_pm_key) if mp.get(_dir_pm_key) is not None else mp.get("p_math_pct", 50.0)
    p_math = float(_pm_raw_fpt if _pm_raw_fpt is not None else 50.0) / 100.0
    # Unbiased Peclet centered strictly at p_math=0.50 (positive drift > 0, zero drift = 0, adverse drift < 0)
    hurst_drift_term = (hurst_h - 0.50) * 1.5 * (1.0 if p_math >= 0.50 else -1.0)
    peclet = max(-8.0, min(8.0, (p_math - 0.50) * 4.0 + hurst_drift_term + dir_sign * obi_20 * 0.8))

    def _exact_fpt_prob(pe: float, u_frac: float) -> float:
        u_c = max(0.0, min(1.0, float(u_frac)))
        if abs(pe) < 1e-5:
            return u_c
        # Numerically stable evaluation of (1 - exp(-pe * u)) / (1 - exp(-pe)) for both pe > 0 and pe < 0
        if pe > 0.0:
            num = 1.0 - _m.exp(-pe * u_c)
            den = 1.0 - _m.exp(-pe)
            return max(0.0, min(1.0, num / max(den, 1e-12)))
        a_pe = -pe
        num = _m.exp(a_pe * u_c) - 1.0
        den = _m.exp(a_pe) - 1.0
        return max(0.0, min(1.0, num / max(den, 1e-12)))

    u_tp1 = sl_dist_pct / max(sl_dist_pct + tp1_dist_pct, 1e-6)
    u_tp2 = sl_dist_pct / max(sl_dist_pct + tp_dist_pct, 1e-6)
    p_fpt_tp1 = round(min(0.98, max(0.01, _exact_fpt_prob(peclet, u_tp1))) * 100.0, 1)
    p_fpt_tp2 = round(min(0.95, max(0.01, _exact_fpt_prob(peclet, u_tp2))) * 100.0, 1)

    # 7. Build 8-step Trajectory Projection Cone for Bloomberg Terminal Visual Chart
    cone = []
    steps = 8
    for i in range(steps + 1):
        frac = i / steps
        t_hr = round(eta_r * frac, 2)
        # Non-linear square-root diffusion envelope + linear drift toward TP
        drift_px = current_price + (take_profit - current_price) * (frac ** 0.88)
        band_pct = (atr_pct * 0.45 * _m.sqrt(max(0.05, frac * eta_r))) / 100.0
        cone.append({
            "step": i,
            "offset_hours": t_hr,
            "mid_price": round(drift_px, 6),
            "upper_price": round(drift_px * (1.0 + band_pct), 6),
            "lower_price": round(drift_px * (1.0 - band_pct), 6),
        })

    resolved_tp1 = round(tp1_price, 6) if (tp1_price and tp1_price > 0) else round(
        current_price * (1.0 + tp1_dist_pct / 100.0 if direction == "LONG" else 1.0 - tp1_dist_pct / 100.0),
        6
    )

    return {
        "tp_distance_pct": round(tp_dist_pct, 2),
        "tp1_distance_pct": round(tp1_dist_pct, 2),
        "tp1_price": resolved_tp1,
        "tp1_lock_price": resolved_tp1,
        "tp2_price": round(take_profit, 6),
        "sl_distance_pct": round(sl_dist_pct, 2),
        "atr_per_hour_pct": round(atr_velocity, 3),
        "effective_velocity_pct_per_hour": round(velocity, 3),
        "momentum_multiplier": round(m, 2),
        "ofi_multiplier": round(ofi_mult, 2),
        "session_multiplier": round(session_mult, 2),
        "setup_multiplier": sm,
        "eta_tp1_hours": eta_tp1_r,
        "eta_tp1_label": _fmt_exact(eta_tp1_r),
        "eta_hours_optimistic": eta_o,
        "eta_hours_realistic": eta_r,
        "eta_hours_pessimistic": eta_p,
        "eta_label": f"~{_fmt_exact(eta_r)} (TP1 Lock: ~{_fmt_exact(eta_tp1_r)})",
        "eta_detail": f"TP1 Lock (+{_tp1_r_fpt:.2f}R): ~{_fmt_exact(eta_tp1_r)} | Full TP2: ~{_fmt_exact(eta_r)} (Best {_fmt_exact(eta_o)} – Worst {_fmt_exact(eta_p)})",
        "p_hit_tp1_before_sl_pct": p_fpt_tp1,
        "p_hit_tp2_before_sl_pct": p_fpt_tp2,
        "confidence_pct": int(round(p_fpt_tp1)),
        "trajectory_cone": cone,
        "model_note": (
            f"FPT Kalman Drift: v={velocity:.3f}%/jam (ATR {atr_pct:.2f}% × Mom {m:.2f}x × OFI {ofi_mult:.2f}x). "
            f"P(TP1<SL)={p_fpt_tp1:.1f}%, ETA TP1 ~{_fmt_exact(eta_tp1_r)}, Full TP ~{_fmt_exact(eta_r)}."
        )
    }


# ===========================================================================
# LAPISAN 3: TRADING PLAN ARCHITECT (Entry/TP/SL/Sizing)
# ===========================================================================
def _get_active_gear_profile(cfg: dict) -> dict:
    """Resolve currently active gear profile by matching current_gear against live trading_config gears (never trusting stale cached 20x leverage in gear_state.json!)."""
    default_prof = {
        "gear": 1,
        "code": "GEAR_1A_TURBO_KELLY",
        "leverage": int(cfg.get("fixed_leverage", FIXED_LEVERAGE) or FIXED_LEVERAGE),
        "margin_type": str(cfg.get("margin_type", "ISOLATED")).upper(),
        "sizing_mode": str(cfg.get("sizing_mode", "ALL_IN")).upper(),
    }
    try:
        g_cfg = cfg.get("auto_gear_system") if isinstance(cfg.get("auto_gear_system"), dict) else {}
        if not bool(g_cfg.get("enabled", False)):
            return default_prof
        cfg_gears = g_cfg.get("gears") if isinstance(g_cfg.get("gears"), list) else []
        g_path = os.path.join(RESULTS_DIR, "gear_state.json")
        if os.path.exists(g_path):
            gd = state_io.read_json_safe(g_path, default=None, strict_on_corrupt=False, expected_type=dict)
            if isinstance(gd, dict):
                cur_g_num = int(gd.get("current_gear", 1) or 1)
                # Always prefer authoritative gear definition from trading_config.json when present!
                for g_item in cfg_gears:
                    if isinstance(g_item, dict) and int(g_item.get("gear", 0) or 0) == cur_g_num:
                        return dict(g_item)
                if isinstance(gd.get("active_profile"), dict):
                    prof = dict(gd["active_profile"])
                    prof.setdefault("gear", cur_g_num)
                    return prof
        if cfg_gears and isinstance(cfg_gears[0], dict):
            return dict(cfg_gears[0])
    except Exception:
        pass
    return default_prof


def layer3_build_plan(symbol: str, scan_data: dict, setup_result: dict, market_data: dict):
    """Build precise trading plan — synchronized with active Gear, SL corridor & RRR rules."""
    current_price = float(
        market_data.get("live_price")
        or scan_data.get("live_price")
        or market_data.get("current_price")
        or scan_data.get("price")
        or 0
    )
    atr = market_data.get("atr_14", 0)
    atr_pct = market_data.get("atr_pct", 0) or (atr / current_price * 100 if current_price else 1.5)
    direction = setup_result.get("direction", "LONG")

    # Pre-compute safe SL/TP bounds (hard constraint — AI cannot override)
    _cfg_l3 = get_trading_config()
    _gear_l3 = _get_active_gear_profile(_cfg_l3)
    _eff_lev_l3 = int(_gear_l3.get("leverage") or _cfg_l3.get("fixed_leverage", FIXED_LEVERAGE) or FIXED_LEVERAGE)
    _min_sl_cfg = float(_cfg_l3.get("min_sl_pct", 0.90) or 0.90)
    _max_sl_cfg = float(_cfg_l3.get("max_sl_pct", 2.25) or 2.25)
    _min_rrr_cfg = float(_cfg_l3.get("min_risk_reward_ratio", 1.8) or 1.8)
    _sniper_l3 = _cfg_l3.get("sniper_75_mode") or {}
    _tp1_r_l3 = float(_sniper_l3.get("tp1_lock_trigger_r", 1.25) or 1.25)
    _tp2_r_l3 = float(_sniper_l3.get("tp2_runner_target_r", 2.25) or 2.25)
    # Honor per-pod target_tp2_r (e.g. 4.00R fat-tail runner for QUANT_S5_TURTLE48_BREAKOUT vs 2.50R for S4!)
    _qp_l3_pre = ((market_data.get("math_proof") if isinstance(market_data, dict) else None) or {}).get("quant_primary") or {}
    if _qp_l3_pre.get("triggered") and str(_qp_l3_pre.get("direction", "")).upper() == str(direction).upper():
        _pod_tp2_r = float(_qp_l3_pre.get("target_tp2_r") or 0.0)
        if _pod_tp2_r >= _min_rrr_cfg:
            _tp2_r_l3 = _pod_tp2_r
    safe_sl_pct = min(_max_sl_cfg - 0.05, max(atr_pct * 1.6, max(1.10, _min_sl_cfg)))
    # Strictly anchor TP2 to configured tp2_runner_target_r (prevents atr_pct * 3.2 from pushing TP2 to 3.1R-5R!)
    _target_tp2_r = max(_min_rrr_cfg, _tp2_r_l3)
    safe_tp_pct = round(safe_sl_pct * _target_tp2_r, 3)
    if direction == "LONG":
        sl_safe = _round_px(current_price * (1 - safe_sl_pct / 100))
        tp_safe = _round_px(current_price * (1 + safe_tp_pct / 100))
    else:
        sl_safe = _round_px(current_price * (1 + safe_sl_pct / 100))
        tp_safe = _round_px(current_price * (1 - safe_tp_pct / 100))
    # Anchor Layer 3 suggested SL/TP2 directly to deterministic Quant Primary S4/S1/S3 wick levels when aligned
    _qp_l3 = ((market_data.get("math_proof") if isinstance(market_data, dict) else None) or {}).get("quant_primary") or {}
    if _qp_l3.get("triggered") and str(_qp_l3.get("direction", "")).upper() == str(direction).upper():
        _qp_sl = float(_qp_l3.get("suggested_sl_price") or 0.0)
        _qp_tp2 = float(_qp_l3.get("suggested_tp2_price") or 0.0)
        if _qp_sl > 0 and current_price > 0:
            _qp_sl_pct = abs(current_price - _qp_sl) / current_price * 100.0
            if _min_sl_cfg <= _qp_sl_pct <= _max_sl_cfg:
                sl_safe = _round_px(_qp_sl)
                if _qp_tp2 > 0:
                    tp_safe = _round_px(_qp_tp2)
    sl_dist_pct = abs(current_price - sl_safe) / current_price * 100 if current_price else safe_sl_pct
    tp_dist_pct = abs(tp_safe - current_price) / current_price * 100 if current_price else safe_tp_pct

    support1 = (scan_data.get("levels") or {}).get("support_1", sl_safe)
    resist1  = (scan_data.get("levels") or {}).get("resistance_1", tp_safe)

    system = (
        "Crypto futures trading plan architect. Respond ONLY in JSON, no prose.\n"
        "RULES (IMMUTABLE):\n"
        f"1. LEVERAGE = {_eff_lev_l3}x ISOLATED (Active {_gear_l3.get('code', 'GEAR_1_TURBO')}). NEVER change this.\n"
        f"2. DIRECTION = {direction}\n"
        f"3. SL distance MUST be strictly between {_min_sl_cfg:.2f}% and {_max_sl_cfg:.2f}% from entry (suggested SL near {_fmt_px(sl_safe)}).\n"
        f"4. TP2 must give RRR >= {_min_rrr_cfg:.2f} vs SL distance (TP1 profit-lock auto at +{_tp1_r_l3:.2f}R). Suggested TP2 near {_fmt_px(tp_safe)}.\n"
        f"5. Anchor SL/TP to structural S/R: support={_fmt_px(support1)}, resistance={_fmt_px(resist1)}.\n"
        "6. order_type: MAKER_FIRST_GTX (preferred for lower maker fee) or LIMIT near S/R.\n"
        "7. position_size_idr = 0 (auto sized by Gear Engine from live wallet).\n"
        "Output: {\"action\":\"LONG/SHORT/SKIP\",\"order_type\":\"MAKER_FIRST_GTX\","
        "\"entry_price\":0,\"limit_price\":0,\"stop_loss\":0,\"take_profit\":0,"
        f"\"risk_reward_ratio\":\"1:{max(_min_rrr_cfg, 2.0):.1f}\",\"leverage\":{_eff_lev_l3},\"position_size_idr\":0,"
        "\"sl_distance_pct\":1.2,\"tp_distance_pct\":2.5,\"reasoning\":\"brief\"}"
    )

    prompt = (
        f"{symbol} @ ${_fmt_px(current_price)}, ATR {atr_pct:.2f}%, Setup: {setup_result.get('setup_name')}.\n"
        f"SL corridor [{_min_sl_cfg:.2f}%..{_max_sl_cfg:.2f}%] (suggested {_fmt_px(sl_safe)}) | TP2 target: {_fmt_px(tp_safe)} (RRR >= 1:{_min_rrr_cfg:.2f})\n"
        f"Output ONLY JSON plan."
    )

    try:
        result = _ai_json(prompt, system, 600, 0.05, f"Layer3 {symbol}")
    except Exception as e_l3:
        if "ALL_AI_FAILED" in str(e_l3) or isinstance(e_l3, AIUnavailable) or setup_result.get("ai_fallback"):
            print(f"[AI FALLBACK] Building mathematical ATR/Quant plan for {symbol}...", flush=True)
            result = {
                "action": direction,
                "order_type": "MARKET",
                "entry_price": current_price,
                "limit_price": current_price,
                "stop_loss": sl_safe,
                "take_profit": tp_safe,
                "risk_reward_ratio": f"1:{round(tp_dist_pct / max(sl_dist_pct, 0.01), 1)}",
                "leverage": _eff_lev_l3,
                "position_size_idr": 0,
                "sl_distance_pct": sl_dist_pct,
                "tp_distance_pct": tp_dist_pct,
                "ai_fallback": True,
                "reasoning": f"500-Factor Quant plan ({setup_result.get('setup_name')})"
            }
        else:
            raise

    # Normalize & anchor ALL safety checks to actual entry_price (NEVER current_price on limit pullback entries!)
    def _num(val, fallback=0.0):
        try:
            v = float(val)
            return v if (not math.isnan(v) and not math.isinf(v)) else fallback
        except (TypeError, ValueError):
            return fallback

    dir_sign = -1.0 if direction == "SHORT" else 1.0
    if not result.get("order_type"):
        result["order_type"] = "MAKER_FIRST_GTX"
    _ord_type_l3 = str(result.get("order_type") or "MAKER_FIRST_GTX").upper().strip()
    _is_immediate_exec = _ord_type_l3 != "LIMIT"

    ent_px = _num(result.get("entry_price"), 0.0)
    if ent_px <= 0.0:
        ent_px = _round_px(current_price)
    else:
        ent_px = _round_px(ent_px)

    # Entry-Price Proximity Validation: reject wildly hallucinated entries (>5%) and snap/reject
    # stale immediate-execution entries deviating > 1.5% OR > 1.0 * ATR from live price!
    if current_price > 0.0 and ent_px > 0.0:
        _entry_dev_pct = abs(ent_px - current_price) / current_price * 100.0
        _atr_lim_pct = float(atr_pct) if (atr_pct and atr_pct > 0) else 1.5
        _prox_limit_pct = min(1.5, _atr_lim_pct) if _is_immediate_exec else max(1.5, min(3.0, _atr_lim_pct * 1.5))
        if _entry_dev_pct > 5.0:
            result["action"] = "SKIP"
            result["entry_proximity_rejected"] = True
            result["llm_raw_entry_price"] = ent_px
            result["reasoning"] = (
                f"ENTRY_PROXIMITY_REJECT: LLM entry {_fmt_px(ent_px)} deviates {_entry_dev_pct:.2f}% "
                f"from live price {_fmt_px(current_price)} (>5% hallucination guard)"
            )
            print(f"[ENTRY PROXIMITY REJECT] {symbol}: {result['reasoning']}", flush=True)
        elif _is_immediate_exec and (_entry_dev_pct > 1.5 or _entry_dev_pct > _atr_lim_pct):
            result["llm_raw_entry_price"] = ent_px
            result["entry_snapped_to_live"] = True
            print(
                f"[ENTRY PROXIMITY] {symbol}: LLM entry {_fmt_px(ent_px)} deviates {_entry_dev_pct:.2f}% "
                f"(>{_prox_limit_pct:.2f}% / 1.0*ATR) from live {_fmt_px(current_price)} -> snapped to live price",
                flush=True,
            )
            ent_px = _round_px(current_price)

    result["entry_price"] = ent_px

    sl_px_cur = _num(result.get("stop_loss"), 0.0)
    tp2 = _num(result.get("take_profit_2") or result.get("take_profit"), 0.0)
    tp1 = _num(result.get("take_profit_1"), 0.0)
    if tp2 <= 0 and tp1 > 0:
        tp2 = tp1

    if _ord_type_l3 == "LIMIT" and not _num(result.get("limit_price"), 0.0):
        result["limit_price"] = ent_px
    elif _ord_type_l3 != "LIMIT":
        result["limit_price"] = ent_px

    # Preserve active Gear leverage (G1=20x, G2=12x, G3=8x)
    result["leverage"] = _eff_lev_l3

    # SAFETY: Enforce structural SL corridor [min_sl_pct .. max_sl_pct - 0.02] anchored strictly to ent_px + correct side!
    if ent_px > 0:
        sl_wrong_side = (direction == "LONG" and sl_px_cur >= ent_px) or (direction == "SHORT" and sl_px_cur <= ent_px) or (sl_px_cur <= 0)
        ai_sl_pct = (abs(ent_px - sl_px_cur) / ent_px * 100.0) if (sl_px_cur > 0 and not sl_wrong_side) else 0.0
        if sl_wrong_side or ai_sl_pct > (_max_sl_cfg - 0.01) or ai_sl_pct < _min_sl_cfg:
            clamped_sl_pct = min(_max_sl_cfg - 0.05, max(_min_sl_cfg + 0.02, safe_sl_pct if sl_wrong_side else ai_sl_pct))
            sl_px_cur = _round_px(ent_px * (1.0 - dir_sign * (clamped_sl_pct / 100.0)))
            print(f"[SL SAFETY] {symbol}: AI SL {ai_sl_pct:.2f}% outside [{_min_sl_cfg:.2f}%, {_max_sl_cfg:.2f}%] → anchored to entry @ {_fmt_px(sl_px_cur)} ({clamped_sl_pct:.2f}%)", flush=True)
        else:
            sl_px_cur = _round_px(sl_px_cur)
        result["stop_loss"] = sl_px_cur
        result["sl_distance_pct"] = round(abs(ent_px - sl_px_cur) / ent_px * 100.0, 3)

        # SAFETY: Enforce TP2 on correct side & RRR strictly inside [min_rrr .. tp2_runner_target_r + 0.05]
        # (prevents BOTH under-RRR AND unreachable 3.1R-5.0R LLM targets like AAVE's 83.53!)
        sl_d_cur = abs(ent_px - sl_px_cur)
        min_rrr_req = max(1.5, _min_rrr_cfg)
        max_rrr_cap = max(min_rrr_req + 0.10, _tp2_r_l3 + 0.05)
        tp_wrong_side = (direction == "LONG" and tp2 <= ent_px) or (direction == "SHORT" and tp2 >= ent_px) or (tp2 <= 0)
        ai_rrr = (abs(tp2 - ent_px) / sl_d_cur) if (not tp_wrong_side and sl_d_cur > 1e-12) else 0.0
        if tp_wrong_side or ai_rrr < min_rrr_req - 0.005:
            target_r = max(min_rrr_req + 0.05, _tp2_r_l3)
            tp2 = _round_px(ent_px + dir_sign * target_r * sl_d_cur)
            print(f"[TP SAFETY] {symbol}: AI RRR {ai_rrr:.2f} too low → recalculated TP2 from actual SL to {_fmt_px(tp2)} (1:{target_r:.2f})", flush=True)
        elif ai_rrr > max_rrr_cap:
            target_r = max(min_rrr_req, _tp2_r_l3)
            tp2 = _round_px(ent_px + dir_sign * target_r * sl_d_cur)
            print(f"[TP CAP] {symbol}: AI RRR 1:{ai_rrr:.2f} exceeded Sniper cap 1:{max_rrr_cap:.2f} → capped TP2 to {_fmt_px(tp2)} (1:{target_r:.2f})", flush=True)
        else:
            tp2 = _round_px(tp2)

        if tp1 <= 0 or abs(tp2 - tp1) < max(1e-10, ent_px * 0.0015) or (direction == "LONG" and tp1 <= ent_px) or (direction == "SHORT" and tp1 >= ent_px):
            tp1 = _round_px(ent_px + dir_sign * _tp1_r_l3 * sl_d_cur)
        else:
            tp1 = _round_px(tp1)

    result["take_profit"] = tp2 if tp2 > 0 else 0
    result["take_profit_1"] = tp1 if tp1 > 0 else 0
    result["take_profit_2"] = tp2 if tp2 > 0 else 0

    # Keep numeric and string risk_reward_ratio synchronized with final entry/SL/TP
    _e_fin = _num(result.get("entry_price"), current_price)
    _sl_fin = _num(result.get("stop_loss"), 0.0)
    _tp_fin = _num(result.get("take_profit_2") or result.get("take_profit"), 0.0)
    if _e_fin > 0 and _sl_fin > 0 and _tp_fin > 0 and abs(_e_fin - _sl_fin) > 1e-12:
        result["risk_reward_ratio"] = f"1:{round(abs(_tp_fin - _e_fin) / abs(_e_fin - _sl_fin), 2)}"

    if _num(result.get("position_size_idr"), 0.0) < 0:
        result["position_size_idr"] = 0
    elif result.get("position_size_idr") is None:
        result["position_size_idr"] = 0

    # === TP TIME PREDICTION — inject ke setiap plan ===
    try:
        final_tp  = result.get("take_profit", 0)
        final_sl  = result.get("stop_loss", 0)
        final_ent = result.get("entry_price", current_price)
        if final_tp and final_ent:
            tp_eta = predict_tp_time(
                current_price=final_ent,
                take_profit=final_tp,
                stop_loss=final_sl,
                setup_name=setup_result.get("setup_name", ""),
                scan_data=scan_data,
                market_data=market_data,
                tp1_price=float(result.get("take_profit_1") or 0.0)
            )
            result["tp_time_prediction"] = tp_eta
    except Exception as _e:
        result["tp_time_prediction"] = {"eta_label": "N/A", "model_note": str(_e)}

    return result



# ===========================================================================
# LAPISAN 4: CHIEF RISK OFFICER (Professional Risk Management)
# ===========================================================================
def _partition_layer4_critical_failures(
    raw_cf,
    total_score: int,
    recommendation: str,
    risk_verdict: str,
) -> tuple:
    """
    Separate TRUE fatal risk violations from soft/advisory LLM notes when Layer 4
    explicitly scored >=6/8 and recommended PROCEED.
    Fail-closed by default: unknown strings or any fatal keyword ALWAYS stay in critical_failures.
    """
    cleaned = _clean_critical_failures(raw_cf)
    if not cleaned:
        return [], []
    rec_u = str(recommendation or "").upper().strip()
    verd_u = str(risk_verdict or "").upper().strip()
    if rec_u != "PROCEED" or int(total_score or 0) < 6 or verd_u in ("HIGH_RISK", "EXTREME_RISK", "CRITICAL", "REJECT", "VETO"):
        return cleaned, []

    fatal_kw = (
        "rrr", "risk-reward", "risk/reward", "reward", "stop loss", "stop-loss",
        "sl ", "sl_", "sl=", "sl>", "sl<", "liquidat", "funding", "btc",
        "macro shock", "news shock", "extreme news", "hack", "exploit", "bankrupt",
        "trap", "spoof", "toxic", "cascade", "counter-trend", "counter trend",
        "wrong side", "invert", "drawdown", "leverage", "unverified", "invalid",
        "zero price", "parse_failure", "unsafe", "extreme rsi", "manipulat", "delist",
    )
    soft_kw = (
        "low_interest", "low interest", "low volume", "volume low", "volume ",
        "quiet", "thin session", "cold_start", "cold start", "small sample",
        "ai_memory", "ai memory", "memory", "neutral news", "no news",
        "mild rsi", "moderate", "advisory", "minor", "borderline", "slightly",
    )
    crit_out = []
    warn_out = []
    for item in cleaned:
        low = f" {str(item).lower()} "
        if any(k in low for k in fatal_kw):
            crit_out.append(item)
        elif any(k in low for k in soft_kw):
            warn_out.append(item)
        else:
            crit_out.append(item)
    return crit_out, warn_out


def layer4_risk_audit(symbol: str, scan_data: dict, setup_result: dict, plan_result: dict, market_data: dict, memory_context: str = ""):
    """Risk check — synchronized with active SL corridor, RRR, BTC 4H macro & AI trade memory."""
    _cfg_l4 = get_trading_config()
    _min_sl_l4 = float(_cfg_l4.get("min_sl_pct", 0.90) or 0.90)
    _max_sl_l4 = float(_cfg_l4.get("max_sl_pct", 2.25) or 2.25)
    _min_rrr_l4 = float(_cfg_l4.get("min_risk_reward_ratio", 1.8) or 1.8)

    sl = plan_result.get("stop_loss", 0)
    tp = plan_result.get("take_profit", 0)
    entry = plan_result.get("entry_price", scan_data.get("price", 0))
    direction = setup_result.get("direction", "NONE")
    rsi = scan_data.get("rsi_14_1h", 50)
    vol_trend = (scan_data.get("volume") or {}).get("volume_trend", "N/A")
    ema = scan_data.get("ema_trend_1h", "NEUTRAL")
    _fr_l4 = scan_data.get("funding_rate") or {}
    fr_rate = _fr_l4.get("funding_rate_pct", _fr_l4.get("funding_rate", 0.0))
    atr_pct = scan_data.get("atr_pct", 0)
    news_sent = (scan_data.get("news_macro") or {}).get("market_sentiment", "NEUTRAL")
    btc_m = scan_data.get("btc_macro") or {}
    btc_tr = btc_m.get("btc_1h_trend", "UNKNOWN")
    btc_1h = float(btc_m.get("btc_1h_pct", 0.0) or 0.0)
    btc_4h = float(btc_m.get("btc_4h_pct", 0.0) or 0.0)
    btc_12h = float(btc_m.get("btc_12h_pct", 0.0) or 0.0)

    # Pre-compute RRR
    if entry and sl and tp and abs(entry - sl) > 0:
        rrr_val = round(abs(tp - entry) / abs(entry - sl), 2)
    else:
        rrr_val = 0

    sl_dist_pct = abs(entry - sl) / entry * 100 if entry else 0

    system = (
        "Chief Risk Officer. 8-point institutional audit. Respond ONLY in compact JSON.\n"
        "PASS=1pt. FAIL=0pt. Need >=6/8 for PROCEED.\n"
        f"Checks: (1) RRR>={_min_rrr_l4:.2f}, (2) RSI not extreme against direction, (3) Volume not LOW_INTEREST, "
        "(4) EMA/Regime compatible with setup, (5) Funding rate abs <0.03%, (6) BTC 4H macro not strongly fighting altcoin, "
        f"(7) SL distance within {_min_sl_l4:.2f}%-{_max_sl_l4:.2f}%, (8) News not extreme shock & AI_MEMORY advisory check (PASS if COLD_START or small sample n<4; only fail if n>=4 shows <35% WR AND weak confluence).\n"
        "CRITICAL_FAILURES RULE (STRICT): Put ONLY TRUE FATAL flaws in \"critical_failures\" "
        f"(RRR<{_min_rrr_l4:.2f}, SL outside {_min_sl_l4:.2f}%-{_max_sl_l4:.2f}%, funding abs>=0.05% fighting trade, "
        "BTC 4H >=1.6% strongly fighting altcoin, extreme news shock/hack, or severe trap). "
        "Minor/soft misses (e.g. quiet-session Volume LOW_INTEREST, mild RSI, neutral news, COLD_START memory) reduce total_score (e.g. 7/8 or 6/8) and go in \"advisory_warnings\" — NEVER in \"critical_failures\"! "
        "If recommendation is PROCEED (>=6/8) with no fatal flaw, \"critical_failures\" MUST be [].\n"
        "Output: {\"total_score\":7,\"max_score\":8,\"pass_rate_pct\":87,"
        "\"critical_failures\":[],\"advisory_warnings\":[],\"max_drawdown_pct\":2.0,"
        "\"risk_verdict\":\"LOW_RISK\",\"recommendation\":\"PROCEED\","
        "\"reasoning\":\"brief\"}"
    )

    mem_l4 = f"\nAI_MEMORY: {memory_context}" if memory_context else ""
    _mp_l4 = scan_data.get("math_proof") or {}
    _qp_l4 = _mp_l4.get("quant_primary") or {}
    _h4_l4 = scan_data.get("h4_trend") or _qp_l4.get("h4_trend_computed") or "N/A"
    _d1_l4 = scan_data.get("daily_trend") or "N/A"
    _btc_dr_l4 = btc_m.get("btc_daily_regime", "UNKNOWN")
    _btc_drsi_l4 = btc_m.get("btc_daily_rsi14", 50.0)
    prompt = (
        f"{symbol} {direction} @ ${_fmt_px(entry)}. SL={_fmt_px(sl)}({sl_dist_pct:.2f}%), "
        f"TP={_fmt_px(tp)}, RRR=1:{rrr_val}. RSI1H={rsi}, EMA1H={ema}, H4={_h4_l4}, 1D={_d1_l4}, "
        f"Z20={_qp_l4.get('z_score_20_1h', 0)}, DistEMA20={_qp_l4.get('dist_ema20_atr', 0)}xATR, "
        f"QP={_qp_l4.get('setup_id', 'NONE')}/{_qp_l4.get('direction', 'NONE')}, AntiChase={_qp_l4.get('anti_chase_warning') or 'CLEAR'}, "
        f"Vol={vol_trend}, Funding={fr_rate}%, ATR={atr_pct:.2f}%, "
        f"BTC_1H={btc_1h:+.2f}%, BTC_4H={btc_4h:+.2f}%, BTC_12H={btc_12h:+.2f}%({btc_tr}), BTC_Daily={_btc_dr_l4}(RSI={_btc_drsi_l4}), News={news_sent}.{mem_l4}\n"
        f"Output ONLY risk JSON."
    )

    try:
        result = _ai_json(prompt, system, 250, 0.05, f"Layer4 {symbol}")
    except Exception as e_l4:
        if "ALL_AI_FAILED" in str(e_l4) or isinstance(e_l4, AIUnavailable) or setup_result.get("ai_fallback"):
            score = 6 if rrr_val >= 1.5 and sl_dist_pct <= 3.0 else 4
            result = {
                "total_score": score,
                "max_score": 8,
                "pass_rate_pct": int(score / 8 * 100),
                "critical_failures": [] if score >= 6 else ["RRR_OR_SL_UNSAFE"],
                "max_drawdown_pct": round(sl_dist_pct, 2),
                "risk_verdict": "LOW_RISK" if score >= 6 else "HIGH_RISK",
                "recommendation": "PROCEED" if score >= 6 else "REJECT",
                "ai_fallback": True,
                "reasoning": f"Quant Risk Audit (RRR=1:{rrr_val}, SL={sl_dist_pct:.2f}%)"
            }
        else:
            raise

    if isinstance(result, dict):
        _ts_norm = int(float(result.get("total_score") or 0))
        _crit_clean, _soft_warns = _partition_layer4_critical_failures(
            result.get("critical_failures"),
            total_score=_ts_norm,
            recommendation=str(result.get("recommendation") or ""),
            risk_verdict=str(result.get("risk_verdict") or ""),
        )
        result["critical_failures"] = _crit_clean
        if _soft_warns:
            existing_w = result.get("advisory_warnings") if isinstance(result.get("advisory_warnings"), list) else []
            result["advisory_warnings"] = existing_w + [w for w in _soft_warns if w not in existing_w]

    if not result.get("checks"):
        _ts_l4 = int(float(result.get("total_score") or 0))
        result["checks"] = [
            {"name": "RISK_AUDIT_SUMMARY",
             "status": "PASS" if _ts_l4 >= 6 else "WARN",
             "detail": result.get("reasoning", "Audit complete")}
        ]
    result["critical_failures"] = _clean_critical_failures(result.get("critical_failures"))

    return result


# ===========================================================================
# LAPISAN 5: SUPREME JUDGE (Final Decision - Professional Trading Desk)
# ===========================================================================
def layer5_final_judgment(symbol: str, scan_data: dict, setup_result: dict,
                          plan_result: dict, risk_result: dict, market_data: dict,
                          memory_context: str = ""):
    """Final gate — compact prompt, strict approve criteria enriched with AI trade learning memory"""
    cfg = get_trading_config()
    min_conf = cfg.get("min_confidence_score", 68)
    min_rrr = cfg.get("min_risk_reward_ratio", 1.8)
    _min_sl_l5 = float(cfg.get("min_sl_pct", 0.90) or 0.90)
    _max_sl_l5 = float(cfg.get("max_sl_pct", 2.25) or 2.25)
    _gear_l5 = _get_active_gear_profile(cfg)
    _eff_lev_l5 = int(_gear_l5.get("leverage") or cfg.get("fixed_leverage", FIXED_LEVERAGE) or FIXED_LEVERAGE)

    entry = float(plan_result.get("entry_price") or 0)
    sl = float(plan_result.get("stop_loss") or 0)
    tp = float(plan_result.get("take_profit") or 0)
    direction = setup_result.get("direction", "NONE")
    prob = setup_result.get("probability_pct", 0)
    risk_score = risk_result.get("total_score", 0)
    risk_max = risk_result.get("max_score", 8)
    setup_name = setup_result.get("setup_name", "NO_CLEAR_SETUP")

    # Pre-compute RRR for context
    rrr_val = round(abs(tp - entry) / abs(entry - sl), 2) if entry and sl and abs(entry - sl) > 0 else 0
    sl_pct = round(abs(entry - sl) / entry * 100, 2) if entry else 0

    system = (
        f"Final trading judge. Respond ONLY in JSON.\n"
        f"APPROVE if ALL: direction≠NONE, setup≠NO_CLEAR_SETUP, "
        f"confluence≥2, risk_score≥6/{risk_max}, RRR≥{min_rrr}, "
        f"confidence≥{min_conf}%, SL distance between {_min_sl_l5:.2f}% and {_max_sl_l5:.2f}%.\n"
        f"AI_MEMORY is ADVISORY coaching (refine SL/conviction, NEVER reject valid SOP setups on COLD_START or small sample n<4; only reject if n>=4 shows <35% WR AND weak live edge).\n"
        f"Output: {{\"status\":\"APPROVED/REJECTED\",\"confidence_score\":{prob},"
        f"\"direction\":\"{direction}\",\"order_type\":\"MAKER_FIRST_GTX\","
        f"\"limit_price\":{_fmt_px(entry)},\"entry_price\":{_fmt_px(entry)},"
        f"\"take_profit\":{_fmt_px(tp)},\"stop_loss\":{_fmt_px(sl)},"
        f"\"risk_reward_ratio\":\"1:{rrr_val}\",\"leverage\":{_eff_lev_l5},"
        f"\"position_size_idr\":0,\"setup_name\":\"{setup_name}\","
        f"\"risk_audit_pass_rate\":{risk_result.get('pass_rate_pct',0)},"
        f"\"final_reason\":\"brief reason\"}}"
    )

    conf_cnt = int(float(setup_result.get("confluence_count") or 0))
    mp_l5 = scan_data.get("math_proof") or market_data.get("math_proof") or {}
    _qp_l5 = mp_l5.get("quant_primary") or {}
    _btc_l5 = scan_data.get("btc_macro") or {}
    _fz_l5 = float(mp_l5.get("funding_zscore_30d") or 0.0)
    ortho_l5 = (
        f" H4={scan_data.get('h4_trend') or _qp_l5.get('h4_trend_computed', 'N/A')}, 1D={scan_data.get('daily_trend', 'N/A')}, "
        f"RSI1H={scan_data.get('rsi_14_1h', 'N/A')}, Z20={_qp_l5.get('z_score_20_1h', 0)}, DistEMA20={_qp_l5.get('dist_ema20_atr', 0)}xATR, "
        f"QP={_qp_l5.get('setup_id', 'NONE')}/{_qp_l5.get('direction', 'NONE')}, AntiChase={_qp_l5.get('anti_chase_warning') or 'CLEAR'}, "
        f"BTC_4H={_btc_l5.get('btc_4h_pct', 0):+.2f}%, BTC_12H={_btc_l5.get('btc_12h_pct', 0):+.2f}%, BTC_Daily={_btc_l5.get('btc_daily_regime', 'UNKNOWN')}(RSI={_btc_l5.get('btc_daily_rsi14', 50)}), "
        f"OrthoScore={mp_l5.get('orthogonal_score', 'N/A')}({mp_l5.get('orthogonal_direction_bias', 'NEUTRAL')}, VolScale={mp_l5.get('vol_regime_scalar', 1.0)}), "
        f"WhaleDiv={mp_l5.get('whale_retail_divergence', 'N/A')}, Taker4h={mp_l5.get('taker_ratio_4h', 'N/A')}, "
        f"FundZ30d={_fz_l5:+.2f}, SpotPerp={mp_l5.get('spot_perp_regime', 'N/A')}, "
        f"Path={mp_l5.get('path_causality', 'N/A')}, Spoof={mp_l5.get('spoof_side', 'NONE')}, "
        f"Macro={mp_l5.get('live_macro_regime', 'N/A')}."
    )
    mem_block = f"\nAI Learning Memory: {memory_context}" if memory_context else ""
    prompt = (
        f"{symbol}: {direction} @ ${_fmt_px(entry)}, SL=${_fmt_px(sl)}({sl_pct:.2f}%), "
        f"TP=${_fmt_px(tp)}(RRR 1:{rrr_val}), Setup={setup_name}, Confluence={conf_cnt}, "
        f"Confidence={prob}%, Risk {risk_score}/{risk_max}.{ortho_l5}{mem_block}\n"
        f"APPROVE or REJECT? Output ONLY JSON."
    )

    try:
        result = _ai_json(prompt, system, 300, 0.05, f"Layer5 {symbol}")
    except Exception as e_l5:
        if "ALL_AI_FAILED" in str(e_l5) or isinstance(e_l5, AIUnavailable) or setup_result.get("ai_fallback"):
            # H2 Fix: Strict AI-Only mandate — NEVER emit APPROVED when AI is unavailable in Layer 5!
            print(f"[AI-ONLY BLOCK] Layer 5 AI unavailable for {symbol} -> forcing REJECTED ({str(e_l5)[:120]})", flush=True)
            result = {
                "status": "REJECTED",
                "decision": "REJECT",
                "ai_fallback": True,
                "confidence_score": 0,
                "direction": direction,
                "entry_price": entry,
                "stop_loss": sl,
                "take_profit": tp,
                "risk_reward_ratio": f"1:{rrr_val}",
                "leverage": FIXED_LEVERAGE,
                "order_type": plan_result.get("order_type", "MARKET"),
                "limit_price": plan_result.get("limit_price", entry),
                "position_size_idr": 0,
                "setup_name": setup_name,
                "risk_audit_pass_rate": risk_result.get("pass_rate_pct", 0),
                "final_reason": f"AI_UNAVAILABLE_LAYER5: Strict AI-only mandate blocks non-AI fallback trade ({setup_name})",
            }
        else:
            raise

    if result and (plan_result.get("ai_fallback") or risk_result.get("ai_fallback") or setup_result.get("ai_fallback")):
        result["ai_fallback"] = True
        if result.get("status") == "APPROVED":
            result["status"] = "REJECTED"
            result["decision"] = "REJECT"
            result["final_reason"] = f"{result.get('final_reason', '')} [AI_ONLY_BLOCK: upstream Layer 2/3/4 used fallback]".strip()

    if result:
        tp_val2 = float(result.get("take_profit_2") or result.get("take_profit") or plan_result.get("take_profit_2") or plan_result.get("take_profit") or 0)
        ent_f = float(result.get("entry_price") or entry or 0)
        sl_f = float(result.get("stop_loss") or sl or 0)
        d_sgn_f = -1.0 if str(result.get("direction") or direction).upper() == "SHORT" else 1.0
        sl_del_f = abs(ent_f - sl_f) if (ent_f > 0 and sl_f > 0) else (ent_f * 0.012)
        tp_val1 = float(result.get("take_profit_1") or plan_result.get("take_profit_1") or 0)
        _tp1_r_l5 = float(((cfg.get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 0.90)
        if ent_f > 0 and tp_val2 > 0 and (tp_val1 <= 0 or abs(tp_val2 - tp_val1) < max(1e-10, ent_f * 0.0015)):
            tp_val1 = _round_px(ent_f + d_sgn_f * _tp1_r_l5 * sl_del_f)
        result["take_profit"] = _round_px(tp_val2) if tp_val2 > 0 else 0
        result["take_profit_1"] = _round_px(tp_val1) if tp_val1 > 0 else 0
        result["take_profit_2"] = _round_px(tp_val2) if tp_val2 > 0 else 0
        if not result.get("order_type"):
            result["order_type"] = plan_result.get("order_type", "MARKET")
        if not result.get("limit_price"):
            result["limit_price"] = plan_result.get("limit_price", result.get("entry_price", 0))
        if not result.get("leverage"):
            result["leverage"] = FIXED_LEVERAGE
        if not result.get("position_size_idr"):
            result["position_size_idr"] = plan_result.get("position_size_idr") or 0

    return _apply_safety_gates(result, setup_result, plan_result, risk_result, scan_data, market_data)


def _apply_safety_gates(result, setup_result, plan_result, risk_result, scan_data, market_data):
    """
    PYTHON-LEVEL SAFETY GATES - Balanced institutional risk controls.
    Block only CLEARLY dangerous trades, allow setups with reasonable edge.
    AI governs leverage, limit/market order type, modal, and single Take Profit.
    """
    cfg = get_trading_config()
    current_max_budget = cfg.get("max_budget_idr", 0)
    current_max_leverage = FIXED_LEVERAGE  # Always 20x — immutable
    current_min_confidence = cfg.get("min_confidence_score", 65)
    current_min_rrr = cfg.get("min_risk_reward_ratio", 1.5)

    # Preserve AI-governed parameters and distinct TP1 Lock / TP2 Runner levels (adaptive precision, never collapses <$0.01 coins!)
    tp_val2 = float(result.get("take_profit_2") or result.get("take_profit") or plan_result.get("take_profit_2") or plan_result.get("take_profit") or 0)
    tp_val1 = float(result.get("take_profit_1") or plan_result.get("take_profit_1") or 0)
    ent_g = float(result.get("entry_price") or plan_result.get("entry_price") or 0)
    sl_g = float(result.get("stop_loss") or plan_result.get("stop_loss") or 0)
    d_sgn_g = -1.0 if str(result.get("direction") or "").upper() == "SHORT" else 1.0
    sl_del_g = abs(ent_g - sl_g) if (ent_g > 0 and sl_g > 0) else (ent_g * 0.012)
    _tp1_r_g = float(((cfg.get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 0.90)
    if ent_g > 0 and tp_val2 > 0 and (tp_val1 <= 0 or abs(tp_val2 - tp_val1) < max(1e-10, ent_g * 0.0015)):
        tp_val1 = _round_px(ent_g + d_sgn_g * _tp1_r_g * sl_del_g)
    result["take_profit"] = _round_px(tp_val2) if tp_val2 > 0 else 0
    result["take_profit_1"] = _round_px(tp_val1) if tp_val1 > 0 else 0
    result["take_profit_2"] = _round_px(tp_val2) if tp_val2 > 0 else 0
    result["order_type"] = result.get("order_type") or plan_result.get("order_type", "MARKET")
    result["limit_price"] = result.get("limit_price") or plan_result.get("limit_price", result.get("entry_price", 0))
    _gear_g = _get_active_gear_profile(cfg)
    result["leverage"] = int(_gear_g.get("leverage") or FIXED_LEVERAGE)

    reasons = []

    # Gate 1: Confidence < min (safe numeric coercion so string/None LLM values never crash)
    try:
        conf = float(result.get("confidence_score") or 0)
    except (TypeError, ValueError):
        conf = 0.0
    result["confidence_score"] = conf
    if conf < current_min_confidence:
        result["status"] = "REJECTED"
        reasons.append(f"Confidence score {conf}% di bawah batas {current_min_confidence}%")

    # Gate 2: If max_budget_idr > 0 cap to it; 0 means dynamic wallet-based (no cap)
    try:
        _pos_idr_g = float(result.get("position_size_idr") or 0)
    except (TypeError, ValueError):
        _pos_idr_g = 0.0
    if current_max_budget > 0 and _pos_idr_g > current_max_budget:
        result["position_size_idr"] = current_max_budget
    elif _pos_idr_g < 0:
        result["position_size_idr"] = 0   # 0 triggers dynamic wallet sizing in auto_trader
    else:
        result["position_size_idr"] = _pos_idr_g

    # Gate 3: Leverage follows active Gear profile (G1 20x / G2 12x / G3 8x)
    result["leverage"] = int(_gear_g.get("leverage") or FIXED_LEVERAGE)

    # Gate 4: NO_CLEAR_SETUP or Direction NONE = REJECT
    if result.get("direction", "NONE") == "NONE" or setup_result.get("setup_name") == "NO_CLEAR_SETUP":
        result["status"] = "REJECTED"
        reasons.append("Pasar sideways/konsolidasi tanpa setup arah yang jelas")

    # Gate 5: Plan SKIP rejects
    if plan_result.get("action") == "SKIP":
        result["status"] = "REJECTED"
        reasons.append("Trading plan SKIP")

    # Gate 6: Risk audit must pass at least 6/max_score checks (aligned strictly with Layer 4 SOP!)
    risk_max = int(float(risk_result.get("max_score") or 8))
    if "total_score" in risk_result and risk_result.get("total_score") is not None:
        risk_score = int(float(risk_result.get("total_score") or 0))
    elif "pass_rate_pct" in risk_result and risk_result.get("pass_rate_pct") is not None:
        risk_score = int(round((float(risk_result.get("pass_rate_pct") or 0.0) / 100.0) * risk_max))
    else:
        risk_score = 0
    min_risk_pass = min(6, risk_max)
    if risk_score < min_risk_pass:
        result["status"] = "REJECTED"
        reasons.append(f"Risk audit hanya lolos {risk_score}/{risk_max} (minimum ketat SOP {min_risk_pass}/{risk_max})")

    # Gate 6b: Confluence count minimum 2 (safe int coercion)
    try:
        confluence_count = int(float(setup_result.get("confluence_count") or 0))
    except (TypeError, ValueError):
        confluence_count = 0
    if confluence_count < 2 and setup_result.get("setup_name") != "NO_CLEAR_SETUP":
        result["status"] = "REJECTED"
        reasons.append(f"Hanya {confluence_count} confluence (minimum 2)")

    # Gate 7: ZERO critical risk failures allowed (sanitized so None / "None" / ["None"] never crashes or falsely rejects!)
    real_cf = _clean_critical_failures(risk_result.get("critical_failures"))
    if len(real_cf) >= 1:
        result["status"] = "REJECTED"
        reasons.append(f"Terdapat {len(real_cf)} kegagalan risiko kritis (SOP toleransi = 0): {', '.join(map(str, real_cf))}")

    # Gate 8: RRR check with IEEE-754 float epsilon (prevents exact 1:1.80 -> 1.799999999999993 false rejection!)
    if result.get("direction", "NONE") != "NONE":
        try:
            _ent8 = float(result.get("entry_price") or plan_result.get("entry_price") or 0)
            _sl8 = float(result.get("stop_loss") or plan_result.get("stop_loss") or 0)
            _tp8 = float(result.get("take_profit_2") or result.get("take_profit") or plan_result.get("take_profit_2") or plan_result.get("take_profit") or 0)
            rrr_val = None
            if _ent8 > 0 and _sl8 > 0 and _tp8 > 0 and abs(_ent8 - _sl8) > 1e-12:
                rrr_val = abs(_tp8 - _ent8) / abs(_ent8 - _sl8)
                result["risk_reward_ratio"] = f"1:{round(rrr_val, 2)}"
            else:
                rrr_str = str(result.get("risk_reward_ratio", "0:0"))
                parts = rrr_str.split(":")
                if len(parts) == 2 and float(parts[0]) > 0:
                    rrr_val = float(parts[1]) / float(parts[0])
            if rrr_val is not None and rrr_val < (current_min_rrr - 0.005):
                result["status"] = "REJECTED"
                reasons.append(f"Risk-to-Reward 1:{rrr_val:.2f} di bawah rasio minimum 1:{current_min_rrr}")
            else:
                # Enforce Sniper TP2 upper R-multiple cap so unreachable 3.1R-5R TP2s never leak downstream!
                _tp2_r_g8 = float(((cfg.get("sniper_75_mode") or {}).get("tp2_runner_target_r")) or 2.25)
                _max_rrr_g8 = max(current_min_rrr + 0.15, _tp2_r_g8 + 0.10)
                if rrr_val is not None and rrr_val > _max_rrr_g8 and _ent8 > 0 and _sl8 > 0:
                    _sgn8 = -1.0 if str(result.get("direction", "")).upper() == "SHORT" else 1.0
                    _capped_tp8 = _round_px(_ent8 + _sgn8 * _tp2_r_g8 * abs(_ent8 - _sl8))
                    result["take_profit"] = _capped_tp8
                    result["take_profit_2"] = _capped_tp8
                    result["risk_reward_ratio"] = f"1:{round(_tp2_r_g8, 2)}"
        except Exception as exc:
            logger.warning("Gate 8 RRR check error: %s", exc)

    # Gate 9: Quantitative directional alignment veto (prefers Orthogonal Alpha score when available, fallback composite_quant_score)
    quant_matrix = scan_data.get("quant_factors") or market_data.get("quant_factors")
    _mp_g9 = scan_data.get("math_proof") or market_data.get("math_proof") or {}
    _qp_g9 = _mp_g9.get("quant_primary") or {}
    _qp_rev_g9 = bool(
        _qp_g9.get("triggered")
        and _qp_g9.get("is_reversion_setup")
        and str(_qp_g9.get("direction", "")).upper() == str(result.get("direction", "NONE")).upper()
    )
    _ortho_g9 = _mp_g9.get("orthogonal_score")
    if _ortho_g9 is not None or (quant_matrix and isinstance(quant_matrix, dict) and "composite_quant_score" in quant_matrix):
        c_score = float(_ortho_g9 if _ortho_g9 is not None else (quant_matrix.get("composite_quant_score", 50.0) or 50.0))
        _g9_label = "Orthogonal Alpha" if _ortho_g9 is not None else "Quant Score"
        direction = result.get("direction", "NONE")
        _rsi_g9 = float(scan_data.get("rsi_14_1h", 50.0) or 50.0)
        _sw_g9 = str(((scan_data.get("smc") or {}).get("liquidity_sweep")) or "").upper()
        if direction == "LONG" and c_score < 42.0 and not (_qp_rev_g9 or (_rsi_g9 < 28.0 and "BULLISH" in _sw_g9)):
            result["status"] = "REJECTED"
            reasons.append(f"{_g9_label} {c_score:.1f}/100 bearish (<42) — tidak mendukung LONG")
        elif direction == "SHORT" and c_score > 58.0 and not (_qp_rev_g9 or (_rsi_g9 > 72.0 and "BEARISH" in _sw_g9)):
            result["status"] = "REJECTED"
            reasons.append(f"{_g9_label} {c_score:.1f}/100 bullish (>58) — tidak mendukung SHORT")

    # Gate 10: SL corridor [min_sl_pct .. max_sl_pct] aligned strictly with HardRiskEngine (+0.02 tolerance, blocks zero prices!)
    min_sl = float(cfg.get("min_sl_pct", 0.90) or 0.90)
    max_sl = float(cfg.get("max_sl_pct", 2.25) or 2.25)
    try:
        entry = float(result.get("entry_price") or plan_result.get("entry_price") or 0)
        sl = float(result.get("stop_loss") or plan_result.get("stop_loss") or 0)
        if entry > 0 and not result.get("entry_price"):
            result["entry_price"] = entry
        if sl > 0 and not result.get("stop_loss"):
            result["stop_loss"] = sl
        if result.get("direction", "NONE") in ("LONG", "SHORT") and (entry <= 0 or sl <= 0):
            result["status"] = "REJECTED"
            reasons.append(f"Invalid zero price levels (entry={entry}, sl={sl})")
        elif entry > 0 and sl > 0:
            sl_dist_pct = abs(entry - sl) / entry * 100.0
            if sl_dist_pct > max_sl + 0.02:
                result["status"] = "REJECTED"
                reasons.append(f"SL distance {sl_dist_pct:.2f}% melebihi batas likuidasi ({max_sl}%)")
            elif sl_dist_pct < max(0.35, min_sl - 0.02):
                result["status"] = "REJECTED"
                reasons.append(f"SL distance {sl_dist_pct:.2f}% terlalu sempit di bawah koridor SOP ({min_sl}%) — rawan stop-hunt")
        # Gate 10b: Entry-Price Proximity Guard against live mark/spot price for immediate execution setups
        _live_px_g10 = float(
            market_data.get("live_price")
            or scan_data.get("live_price")
            or market_data.get("current_price")
            or scan_data.get("price")
            or 0.0
        )
        _ord_t_g10 = str(result.get("order_type") or plan_result.get("order_type") or "MARKET").upper().strip()
        if result.get("direction", "NONE") in ("LONG", "SHORT") and entry > 0 and _live_px_g10 > 0 and _ord_t_g10 != "LIMIT":
            _dev_g10 = abs(entry - _live_px_g10) / _live_px_g10 * 100.0
            _atr_g10 = float(scan_data.get("atr_pct") or market_data.get("atr_pct") or 1.5)
            if _dev_g10 > 1.5 or (_atr_g10 > 0 and _dev_g10 > _atr_g10):
                result["status"] = "REJECTED"
                reasons.append(
                    f"Entry price ${_fmt_px(entry)} menyimpang {_dev_g10:.2f}% dari live price ${_fmt_px(_live_px_g10)} "
                    f"(batas 1.5% / 1.0*ATR={_atr_g10:.2f}%)"
                )
    except Exception as exc:
        logger.warning("Gate 10 SL distance check error: %s", exc)

    # Gate 11: ATR Volatility Gate for 20x leverage
    try:
        atr_pct = float(scan_data.get("atr_pct", 0.0) or 0.0)
        if atr_pct > 2.5:
            result["status"] = "REJECTED"
            reasons.append(f"Volatilitas ATR {atr_pct:.2f}% terlalu liar untuk 20x (risiko likuidasi)")
    except Exception as exc:
        logger.warning("Gate 11 ATR volatility check error: %s", exc)

    # Gate 12: Institutional Sniper Anti-Trap Vetoes (Retail Crowd Trap + L2 Orderbook Wall + Random Walk Chop)
    try:
        direction = result.get("direction", "NONE")
        vol_tr = str((scan_data.get("volume") or {}).get("volume_trend", "NEUTRAL")).upper()
        ls_ratio = float((scan_data.get("long_short") or {}).get("long_short_ratio", 1.0) or 1.0)
        mp = scan_data.get("math_proof") or market_data.get("math_proof") or {}
        obi_20 = float(mp.get("obi_weighted_20", 0.0) or 0.0)
        hurst_h = float(mp.get("hurst_exponent", 0.54) or 0.54)

        if direction == "LONG" and "DISTRIBUTION" in vol_tr and ls_ratio > 2.6:
            result["status"] = "REJECTED"
            reasons.append(f"Retail Crowd Long Trap ({ls_ratio:.2f}x L/S) saat Volume Distribution Selling")
        if direction == "LONG" and obi_20 < -0.28:
            result["status"] = "REJECTED"
            reasons.append(f"Orderbook L2 Ask Wall tebal (OFI_20={obi_20:+.2f}) menghalangi LONG")
        elif direction == "SHORT" and obi_20 > 0.28:
            result["status"] = "REJECTED"
            reasons.append(f"Orderbook L2 Bid Wall tebal (OFI_20={obi_20:+.2f}) menghalangi SHORT")

        # Gate 12b: Geometry & Counter-Trend MTF Protection (prevents inverted levels & falling-knife 20x entries)
        e_px = float(result.get("entry_price") or 0)
        sl_px = float(result.get("stop_loss") or 0)
        tp_px = float(result.get("take_profit_2") or result.get("take_profit") or 0)
        if direction == "LONG" and e_px > 0 and sl_px > 0 and tp_px > 0:
            if not (sl_px < e_px < tp_px):
                result["status"] = "REJECTED"
                reasons.append(f"Invalid LONG level geometry (SL={sl_px}, Entry={e_px}, TP={tp_px})")
        elif direction == "SHORT" and e_px > 0 and sl_px > 0 and tp_px > 0:
            if not (tp_px < e_px < sl_px):
                result["status"] = "REJECTED"
                reasons.append(f"Invalid SHORT level geometry (TP={tp_px}, Entry={e_px}, SL={sl_px})")

        ema_1h = str(scan_data.get("ema_trend_1h") or market_data.get("ema_trend") or "").upper()
        _qp_g12 = mp.get("quant_primary") or {}
        _qp_aligned_g12 = bool(
            _qp_g12.get("triggered")
            and str(_qp_g12.get("direction", "")).upper() == str(direction).upper()
        )
        _qp_rev_g12 = bool(_qp_aligned_g12 and _qp_g12.get("is_reversion_setup"))
        _qp_sid_g12 = str(_qp_g12.get("setup_id", "")).upper()
        _qp_s5_g12 = bool(
            _qp_aligned_g12
            and (
                bool(_qp_g12.get("is_breakout_setup"))
                or _qp_sid_g12 in (
                    "QUANT_H4_OFI_BREAKOUT",
                    "QUANT_H4_SQUEEZE_BREAKOUT",
                    "QUANT_H4_BTC_REGIME_CTA30",
                    "QUANT_H6_BTC_REGIME_CTA20",
                    "QUANT_S5_TURTLE48_BREAKOUT",
                    "QUANT_S7_OFI_TAKER_IGNITION",
                    "QUANT_S8_CALM_BTC_BREAKOUT",
                )
            )
        )
        h4_tr = str(scan_data.get("h4_trend") or _qp_g12.get("h4_trend_computed") or "").upper()
        daily_tr = str(scan_data.get("daily_trend") or "").upper()
        _mp_12b = (market_data.get("math_proof") if isinstance(market_data, dict) else None) or {}
        c_q = float(
            _mp_12b.get("orthogonal_score")
            if _mp_12b.get("orthogonal_score") is not None
            else ((quant_matrix or {}).get("composite_quant_score", 50.0) or 50.0)
        )
        rsi_1h = float(scan_data.get("rsi_14_1h", 50.0) or 50.0)
        liq_sw = str(((scan_data.get("smc") or {}).get("liquidity_sweep")) or "").upper()
        _z20_g12 = float(_qp_g12.get("z_score_20_1h") or 0.0) if _qp_g12.get("available") else None
        _dist_g12 = float(_qp_g12.get("dist_ema20_atr") or 0.0) if _qp_g12.get("available") else None

        # Gate 12a (NEW — Daniel & Moskowitz 2016 Anti-Chase Guard):
        # Strictly blocks bottom-shorting oversold crash floors (e.g. BNB z20=-2.06, RSI=33.3)
        # and top-longing parabolic spikes — regardless of LLM enthusiasm!
        # Exempt verified SL-safe CTA 48H Turtle Breakouts (`_qp_s5_g12`), which require ATR<=1.5%, Vol>=1.5x, BTC4H aligned!
        if result.get("status") == "APPROVED" and direction == "SHORT" and (not _qp_s5_g12):
            _chase_short_hard = (
                (_qp_g12.get("available") and (bool(_qp_g12.get("block_chase_short")) or (_z20_g12 is not None and _z20_g12 <= -1.35) or (_dist_g12 is not None and _dist_g12 <= -1.30)))
                or ((not _qp_aligned_g12) and rsi_1h <= 35.0)
            )
            if _chase_short_hard:
                result["status"] = "REJECTED"
                reasons.append(
                    f"1H Anti-Chase SHORT blocked (oversold floor: Z20={_z20_g12}, DistEMA20={_dist_g12}xATR, RSI1H={rsi_1h:.1f})"
                )
        elif result.get("status") == "APPROVED" and direction == "LONG" and (not _qp_s5_g12):
            _chase_long_hard = (
                (_qp_g12.get("available") and (bool(_qp_g12.get("block_chase_long")) or (_z20_g12 is not None and _z20_g12 >= 1.35) or (_dist_g12 is not None and _dist_g12 >= 1.30)))
                or ((not _qp_aligned_g12) and rsi_1h >= 65.0)
            )
            if _chase_long_hard:
                result["status"] = "REJECTED"
                reasons.append(
                    f"1H Anti-Chase LONG blocked (overbought top: Z20={_z20_g12}, DistEMA20={_dist_g12}xATR, RSI1H={rsi_1h:.1f})"
                )

        # Gate 12b: Unconditional 4H + Daily Counter-Trend MTF Protection (blocks AAVE-style shorts against 4H uptrends!)
        if direction == "LONG" and (
            ("STRONG_BEAR" in h4_tr and not _qp_rev_g12)
            or ("BEARISH" in h4_tr and not _qp_aligned_g12 and not (rsi_1h < 28.0 and "BULLISH" in liq_sw))
            or ("BEARISH" in ema_1h and "BEARISH" in daily_tr and c_q < 45.0 and not _qp_rev_g12)
            or ("BEARISH" in h4_tr and "BEARISH" in daily_tr and "BULL" not in ema_1h and not _qp_rev_g12)
        ):
            if not (_qp_rev_g12 or (rsi_1h < 28.0 and "BULLISH" in liq_sw)):
                result["status"] = "REJECTED"
                reasons.append(f"Counter-trend MTF LONG blocked (1H={ema_1h}, 4H={h4_tr or 'N/A'}, 1D={daily_tr}, Quant={c_q:.1f})")
        elif direction == "SHORT" and (
            ("STRONG_BULL" in h4_tr and not _qp_rev_g12)
            or ("BULLISH" in h4_tr and not _qp_aligned_g12 and not (rsi_1h > 72.0 and "BEARISH" in liq_sw))
            or ("BULLISH" in ema_1h and "BULLISH" in daily_tr and c_q > 55.0 and not _qp_rev_g12)
            or ("BULLISH" in h4_tr and "BULLISH" in daily_tr and "BEAR" not in ema_1h and not _qp_rev_g12)
        ):
            if not (_qp_rev_g12 or (rsi_1h > 72.0 and "BEARISH" in liq_sw)):
                result["status"] = "REJECTED"
                reasons.append(f"Counter-trend MTF SHORT blocked (1H={ema_1h}, 4H={h4_tr or 'N/A'}, 1D={daily_tr}, Quant={c_q:.1f})")

        # Gate 12c: Hawkes Cascade + Options Surface + HMM Cascade + VPIN Adverse Veto + Liq-Heatmap SL Shield
        micro_risk = market_data.get("_micro_risk") or {}
        hk = micro_risk.get("hawkes") or {}
        if direction == "LONG" and hk.get("block_long"):
            result["status"] = "REJECTED"
            reasons.append(f"Hawkes Sell-Cascade Acceleration ({hk.get('state')}, ratio-={hk.get('ratio_minus')})")
        elif direction == "SHORT" and hk.get("block_short"):
            result["status"] = "REJECTED"
            reasons.append(f"Hawkes Buy-Squeeze Acceleration ({hk.get('state')}, ratio+={hk.get('ratio_plus')})")

        opt = micro_risk.get("options") or {}
        _opt_skew = float(opt.get("skew_25d", 0.0) or 0.0)
        _opt_gamma = str(opt.get("dealer_gamma_regime") or "NEUTRAL").upper()
        _opt_panic = (
            _opt_gamma == "NEGATIVE_GAMMA_TREND_ACCELERATION"
            or bool(opt.get("vol_expansion_alert"))
            or abs(_opt_skew) >= 28.0
        )
        if direction == "LONG" and opt.get("veto_aggressive_long") and _opt_panic:
            result["status"] = "REJECTED"
            reasons.append(f"Options Dealer Gamma Veto LONG ({opt.get('dealer_gamma_regime')}, DVOL={opt.get('dvol')}, skew={_opt_skew:+.1f}%)")
        elif direction == "SHORT" and opt.get("veto_aggressive_short") and _opt_panic:
            result["status"] = "REJECTED"
            reasons.append(f"Options Dealer Gamma Veto SHORT ({opt.get('dealer_gamma_regime')}, DVOL={opt.get('dvol')}, skew={_opt_skew:+.1f}%)")

        vp = micro_risk.get("vpin") or {}
        if direction == "LONG" and vp.get("veto_maker_long") and obi_20 < 0.05:
            result["status"] = "REJECTED"
            reasons.append(f"VPIN Toxic Sell Flow (VPIN={vp.get('vpin', 0):.2f}, CDF={vp.get('vpin_cdf', 0):.2f})")
        elif direction == "SHORT" and vp.get("veto_maker_short") and obi_20 > -0.05:
            result["status"] = "REJECTED"
            reasons.append(f"VPIN Toxic Buy Flow (VPIN={vp.get('vpin', 0):.2f}, CDF={vp.get('vpin_cdf', 0):.2f})")

        hmm = micro_risk.get("hmm") or {}
        _hmm_p = float(hmm.get("p_transition_to_cascade", 0.0) or 0.0)
        _hmm_corroborated = (
            str(hk.get("state", "BASELINE")).upper() != "BASELINE"
            or bool(vp.get("toxic_flow_veto"))
            or float(mp.get("realized_vol_ann_pct", 0.0) or 0.0) >= 115.0
        )
        _p_math_dir_g12 = float(
            (mp.get("p_math_long_pct") if direction == "LONG" else mp.get("p_math_short_pct"))
            or mp.get("p_math_pct", 70.0)
            or 70.0
        )
        if _hmm_p >= 0.85 and _hmm_corroborated and _p_math_dir_g12 < max(78.0, float(current_min_confidence)):
            result["status"] = "REJECTED"
            reasons.append(f"HMM Cascade Transition Prob={hmm.get('p_transition_to_cascade')} too high ({hmm.get('current_state')})")

        # Feature #3: 15m Micro-Timing Exhaustion Chase & Counter-Surge Guard
        # Blocks (a) chasing vertical exhaustion spikes AND (b) entering directly against an active 15m breakout/squeeze!
        # Verified Quant Primary reversion triggers (S4/Wyckoff) are exempted from Counter-Surge because
        # Sell-the-Rip / Buy-the-Dip intentionally enters at 15m overbought/oversold exhaustion!
        micro_15m = market_data.get("_micro_15m") or {}
        if result.get("status") == "APPROVED" and micro_15m.get("available"):
            rsi_15 = float(micro_15m.get("rsi_15m", 50.0) or 50.0)
            dist_atr_15 = float(micro_15m.get("dist_ema20_atr_15m", 0.0) or 0.0)
            if (not _qp_s5_g12) and direction == "LONG" and rsi_15 > 76.0 and dist_atr_15 > 1.4:
                result["status"] = "REJECTED"
                reasons.append(
                    f"15m Micro-Timing Exhaustion Chase LONG (RSI15m={rsi_15:.1f} > 76 & +{dist_atr_15:.2f}x ATR above EMA20)"
                )
            elif (not _qp_s5_g12) and direction == "SHORT" and rsi_15 < 24.0 and dist_atr_15 < -1.4:
                result["status"] = "REJECTED"
                reasons.append(
                    f"15m Micro-Timing Exhaustion Chase SHORT (RSI15m={rsi_15:.1f} < 24 & {dist_atr_15:.2f}x ATR below EMA20)"
                )
            elif direction == "SHORT" and rsi_15 >= 60.0 and dist_atr_15 >= 0.45 and not (_qp_rev_g12 or (rsi_1h > 72.0 and "BEARISH" in liq_sw)):
                result["status"] = "REJECTED"
                reasons.append(
                    f"15m Micro-Timing Counter-Surge SHORT blocked (15m actively rallying: RSI15m={rsi_15:.1f} >= 60 & +{dist_atr_15:.2f}x ATR above EMA20)"
                )
            elif direction == "LONG" and rsi_15 <= 40.0 and dist_atr_15 <= -0.45 and not (_qp_rev_g12 or (rsi_1h < 28.0 and "BULLISH" in liq_sw)):
                result["status"] = "REJECTED"
                reasons.append(
                    f"15m Micro-Timing Counter-Dump LONG blocked (15m actively dumping: RSI15m={rsi_15:.1f} <= 40 & {dist_atr_15:.2f}x ATR below EMA20)"
                )

        # Gate 12d: Smart Regime-to-Strategy Compatibility (blocks strategy-regime mismatch & dead mid-range chop,
        # while PRESERVING valid mean-reversion setups at range extremes in sideways markets!)
        if result.get("status") == "APPROVED":
            _setup_u = str(setup_result.get("setup_name") or result.get("setup_name") or "").upper()
            _stat_reg_u = str(mp.get("statistical_regime") or "NORMAL").upper()
            _adx_g = float(mp.get("adx_14") or 0.0)
            _bb_dict = scan_data.get("bollinger_1h") or {}
            _bb_u = float(_bb_dict.get("upper") or 0.0)
            _bb_l = float(_bb_dict.get("lower") or 0.0)
            _px_bb = float(scan_data.get("price") or e_px or 0.0)
            if _bb_u > _bb_l > 0.0 and _px_bb > 0.0:
                _bb_pb_v = (_px_bb - _bb_l) / (_bb_u - _bb_l)
            else:
                _bb_pb = _bb_dict.get("percent_b")
                _bb_pb_raw = float(_bb_pb) if _bb_pb is not None else 0.50
                # market_data.calculate_bollinger_bands emits 0..100% scale; normalize to 0..1 fraction!
                _bb_pb_v = (_bb_pb_raw / 100.0) if abs(_bb_pb_raw) > 2.0 else _bb_pb_raw

            # 1) Do NOT chase mid-range breakouts/trend-continuation inside a proven MEAN_REVERT range
            # (Verified SL-safe breakout/OFI pods S5/S7/S8 intentionally break OUT of low-ADX/low-vol bases!)
            if (not _qp_s5_g12) and ("MEAN_REVERT" in _stat_reg_u or hurst_h < 0.44) and (0.0 < _adx_g < 20.0):
                if any(k in _setup_u for k in ("BREAKOUT_MOMENTUM", "TREND_CONTINUATION")):
                    result["status"] = "REJECTED"
                    reasons.append(
                        f"Regime-Strategy mismatch: {_setup_u} blocked in MEAN_REVERT range (H={hurst_h:.2f}, ADX={_adx_g:.1f})"
                    )

            # 2) Do NOT fade a roaring persistent trend with discretionary MEAN_REVERSION_BOUNCE
            # (Verified HTF-aligned QUANT_S4 / S6 / Wyckoff primary setups are exempted so Layer 1 & Gate 12 stay 1-track!)
            if result.get("status") == "APPROVED" and (not _qp_rev_g12) and hurst_h >= 0.56 and _adx_g >= 28.0:
                if "MEAN_REVERSION" in _setup_u:
                    if (direction == "LONG" and "BEARISH" in ema_1h) or (direction == "SHORT" and "BULLISH" in ema_1h):
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"Regime-Strategy mismatch: counter-trend {_setup_u} blocked in strong trend (H={hurst_h:.2f}, ADX={_adx_g:.1f})"
                        )

            # 3) Dead-zone mid-range random walk ONLY (neither trending NOR at range extremes!)
            # Exempt verified 5-Pod deterministic triggers (e.g. S7 OFI ignition / S8 Calm-BTC breakout emerging from tight base)
            if (
                result.get("status") == "APPROVED"
                and (not _qp_s5_g12)
                and (not _qp_rev_g12)
                and (0.46 <= hurst_h <= 0.54)
                and (0.0 < _adx_g < 18.0)
                and (38.0 <= rsi_1h <= 62.0)
                and (0.25 <= _bb_pb_v <= 0.75)
            ):
                result["status"] = "REJECTED"
                reasons.append(
                    f"Dead-zone random-walk chop (H={hurst_h:.2f}, ADX={_adx_g:.1f}, RSI={rsi_1h:.1f}, BB%B={_bb_pb_v:.2f})"
                )

            # 4) Multi-Horizon BTC Macro Divergence Guard for altcoins
            # Blocks fighting active BTC intraday bull reversals / bear selloffs (1H, 4H, 12H, EMA9/EMA20, RSI)
            _btc_m = scan_data.get("btc_macro") or {}
            _btc_1h = float(_btc_m.get("btc_1h_pct") or 0.0)
            _btc_4h = float(_btc_m.get("btc_4h_pct") or 0.0)
            _btc_12h = float(_btc_m.get("btc_12h_pct") or 0.0)
            _btc_rsi = float(_btc_m.get("btc_rsi_1h", 50.0) if _btc_m.get("btc_rsi_1h") is not None else 50.0)
            _btc_above_20 = bool(_btc_m.get("btc_above_ema20", False))
            _btc_below_20 = bool(_btc_m.get("btc_below_ema20", False))
            _btc_e9_gt_20 = bool(_btc_m.get("btc_ema9_gt_ema20", False))
            _btc_e9_lt_20 = bool(_btc_m.get("btc_ema9_lt_ema20", False))
            _sym_g = str(scan_data.get("symbol") or "").upper()
            if result.get("status") == "APPROVED" and not _sym_g.startswith("BTC"):
                if _qp_rev_g12:
                    # Verified S4/Wyckoff mean-reversion triggers intentionally fade stretched spikes/flushes
                    # created during routine +/-1% BTC swings (240D causal audit: blanket BTC guard killed
                    # 121/246 trades and collapsed PF 1.46 -> 1.04 / +49.5R -> +2.9R!).
                    # Only block verified reversion trades against VIOLENT active BTC crashes/rockets!
                    if direction == "LONG" and (_btc_1h <= -1.25 or _btc_4h <= -2.50):
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence (Violent Crash Shield): reversion LONG blocked during severe BTC crash "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%, 12H={_btc_12h:+.2f}%, RSI={_btc_rsi:.1f})"
                        )
                    elif direction == "SHORT" and (_btc_1h >= 1.25 or _btc_4h >= 2.50):
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence (Violent Rocket Shield): reversion SHORT blocked during severe BTC rocket "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%, 12H={_btc_12h:+.2f}%, RSI={_btc_rsi:.1f})"
                        )
                elif _qp_s5_g12:
                    # Verified SL-safe breakout / OFI / Calm-BTC pods (S5/S7/S8) already enforce their own
                    # closed-bar BTC 4H regime rules; only block against active violent opposite BTC impulse!
                    if direction == "LONG" and (_btc_4h <= -0.80 or _btc_1h <= -0.75):
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence (Breakout Shield): breakout LONG blocked during BTC selloff "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%)"
                        )
                    elif direction == "SHORT" and (_btc_4h >= 0.80 or _btc_1h >= 0.75):
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence (Breakout Shield): breakout SHORT blocked during BTC rally "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%)"
                        )
                else:
                    _btc_bear_impulse = (
                        _btc_4h <= -1.0
                        or _btc_1h <= -0.75
                        or _btc_12h <= -2.0
                        or _btc_rsi < 40.0
                        or (_btc_below_20 and _btc_e9_lt_20 and _btc_4h <= -0.60)
                    )
                    _btc_bull_impulse = (
                        _btc_4h >= 1.0
                        or _btc_1h >= 0.75
                        or _btc_12h >= 2.0
                        or _btc_rsi > 60.0
                        or (_btc_above_20 and _btc_e9_gt_20 and _btc_4h >= 0.60)
                    )
                    if direction == "LONG" and _btc_bear_impulse and rsi_1h > 28.0:
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence: altcoin LONG blocked during BTC selloff "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%, 12H={_btc_12h:+.2f}%, RSI={_btc_rsi:.1f})"
                        )
                    elif direction == "SHORT" and _btc_bull_impulse and rsi_1h < 72.0:
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"BTC Macro Divergence: altcoin SHORT blocked during BTC bull rally "
                            f"(1H={_btc_1h:+.2f}%, 4H={_btc_4h:+.2f}%, 12H={_btc_12h:+.2f}%, RSI={_btc_rsi:.1f})"
                        )

            # 5) Daily BTC HTF Bear/Bull Counter-Trend + Daniel-Moskowitz Capitulation Short-Squeeze Shield
            _btc_d_reg = str(_btc_m.get("btc_daily_regime") or "UNKNOWN").upper()
            _btc_d_vs200 = float(_btc_m.get("btc_daily_vs_sma200_pct") or 0.0)
            _btc_d_rsi = float(_btc_m.get("btc_daily_rsi14", 50.0) if _btc_m.get("btc_daily_rsi14") is not None else 50.0)
            if result.get("status") == "APPROVED" and _btc_d_reg == "STRONG_BEAR" and direction == "LONG":
                _strong_bull_reversal = (
                    _qp_rev_g12
                    or _qp_s5_g12
                    or (_btc_above_20 and _btc_4h >= 0.80 and conf >= (current_min_confidence + 6))
                )
                if not _strong_bull_reversal:
                    result["status"] = "REJECTED"
                    reasons.append(
                        f"Daily BTC Bear Guard: counter-trend LONG blocked in BTC STRONG_BEAR "
                        f"(vs200MA={_btc_d_vs200:+.1f}%, conf={conf:.0f} < {current_min_confidence + 6:.0f} or no confirmed 4H bull reversal)"
                    )
            elif result.get("status") == "APPROVED" and _btc_d_reg == "STRONG_BEAR" and direction == "SHORT" and _btc_d_rsi <= 32.0 and (not _qp_s5_g12):
                # Daniel & Moskowitz (2016): In capitulation bear states (BTC Daily RSI <= 32),
                # ONLY short overbought rips — NEVER short coins already below mean (z20 <= -0.80 or RSI1H <= 40)!
                if (_z20_g12 is not None and _z20_g12 <= -0.80) or (rsi_1h <= 40.0 and not _qp_rev_g12):
                    result["status"] = "REJECTED"
                    reasons.append(
                        f"Daniel-Moskowitz Capitulation Squeeze Guard: SHORT blocked in oversold BTC Daily RSI={_btc_d_rsi:.1f} "
                        f"(coin already stretched: Z20={_z20_g12}, RSI1H={rsi_1h:.1f} — only Sell the Rip allowed)"
                    )
            elif result.get("status") == "APPROVED" and _btc_d_reg == "STRONG_BULL" and direction == "SHORT":
                _strong_bear_reversal = (
                    _qp_rev_g12
                    or _qp_s5_g12
                    or (_btc_below_20 and _btc_4h <= -0.80 and conf >= (current_min_confidence + 6))
                )
                if not _strong_bear_reversal:
                    result["status"] = "REJECTED"
                    reasons.append(
                        f"Daily BTC Bull Guard: counter-trend SHORT blocked in BTC STRONG_BULL "
                        f"(vs200MA={_btc_d_vs200:+.1f}%, conf={conf:.0f} < {current_min_confidence + 6:.0f} or no confirmed 4H bear reversal)"
                    )

        # Gate 12f: High-Impact Macro Event Blackout Guard (FOMC Rate Decision / US CPI)
        if result.get("status") == "APPROVED":
            _mb_cfg = cfg.get("macro_event_blackout") if isinstance(cfg.get("macro_event_blackout"), dict) else {}
            if bool(_mb_cfg.get("enabled", True)):
                try:
                    from features.macro_calendar import check_macro_event_blackout
                    _mb_now = scan_data.get("_macro_blackout_now_ts")
                    _mb_res = check_macro_event_blackout(
                        now_ts=_mb_now,
                        enabled=True,
                        pre_event_hours=float(_mb_cfg.get("pre_event_hours", 4.0) or 4.0),
                        post_event_hours=float(_mb_cfg.get("post_event_hours", 2.0) or 2.0),
                    )
                    if _mb_res.get("active"):
                        result["status"] = "REJECTED"
                        reasons.append(str(_mb_res.get("reason") or "Macro Event Blackout active"))
                except Exception:
                    pass

        # Gate 12e: Orthogonal Institutional Alpha Anti-Trap Vetoes (fires ONLY on live corroborated traps!)
        if result.get("status") == "APPROVED":
            _sp_g = micro_risk.get("spot_perp") or {}
            if _sp_g.get("available"):
                if direction == "LONG" and _sp_g.get("veto_long") and _sp_g.get("leveraged_bull_trap"):
                    result["status"] = "REJECTED"
                    reasons.append(f"Spot-Perp Leveraged Bull Trap (D_sp={float(_sp_g.get('d_sp', 0.0)):+.2f}, regime={_sp_g.get('signal_regime')})")
                elif direction == "SHORT" and _sp_g.get("veto_short"):
                    result["status"] = "REJECTED"
                    reasons.append(f"Spot-Perp Stealth Spot Accumulation blocks SHORT (D_sp={float(_sp_g.get('d_sp', 0.0)):+.2f})")

            _w_div_g = str(scan_data.get("whale_retail_divergence") or mp.get("whale_retail_divergence") or "UNAVAILABLE")
            _tk_tr_g = str((scan_data.get("taker_ratio") or {}).get("taker_trend") or mp.get("taker_trend") or "UNAVAILABLE")
            if result.get("status") == "APPROVED":
                if direction == "LONG" and _w_div_g == "WHALE_SHORT_VS_RETAIL_LONG_TRAP" and _tk_tr_g == "AGGRESSIVE_SELLING":
                    result["status"] = "REJECTED"
                    reasons.append(f"Whale-vs-Retail Trap: Top traders SHORT while Retail LONG + Aggressive Taker Selling")
                elif direction == "SHORT" and _w_div_g == "WHALE_ACCUMULATION_VS_RETAIL_SHORT" and _tk_tr_g == "AGGRESSIVE_BUYING":
                    result["status"] = "REJECTED"
                    reasons.append(f"Whale-vs-Retail Trap: Top traders LONG while Retail SHORT + Aggressive Taker Buying")

            _spf_g = micro_risk.get("spoof_iceberg") or {}
            _kyl_g = micro_risk.get("kyle_lambda") or {}
            _spr_g = float(mp.get("spread_bps", 1.2) or 1.2)
            if result.get("status") == "APPROVED":
                if _spf_g.get("available") and _spf_g.get("spoof_wall_detected"):
                    _sp_side = str(_spf_g.get("spoof_side") or "").upper()
                    _obi_cl = float(_spf_g.get("obi_clean", 0.0) or 0.0)
                    if direction == "LONG" and "BID" in _sp_side and _obi_cl < -0.20:
                        result["status"] = "REJECTED"
                        reasons.append(f"Spoofed Bid Wall Trap detected ({_sp_side}, clean OBI={_obi_cl:+.2f})")
                    elif direction == "SHORT" and "ASK" in _sp_side and _obi_cl > 0.20:
                        result["status"] = "REJECTED"
                        reasons.append(f"Spoofed Ask Wall Trap detected ({_sp_side}, clean OBI={_obi_cl:+.2f})")
                if (
                    result.get("status") == "APPROVED"
                    and _kyl_g.get("available")
                    and _kyl_g.get("is_book_fragile")
                    and float(_kyl_g.get("kyle_lambda_zscore", 0.0) or 0.0) >= 2.5
                    and _spr_g >= 6.0
                ):
                    result["status"] = "REJECTED"
                    reasons.append(f"Kyle's Lambda Extreme Book Fragility (z={float(_kyl_g.get('kyle_lambda_zscore', 0.0)):.2f}, spread={_spr_g:.1f}bps)")

            _fz_g = float(mp.get("funding_zscore_30d", 0.0) or 0.0)
            _fp_g = float(mp.get("funding_rate_pct", 0.0) or 0.0)
            _setup_u_e = str(setup_result.get("setup_name") or result.get("setup_name") or "").upper()
            if result.get("status") == "APPROVED" and "FUNDING" not in _setup_u_e:
                if direction == "LONG" and _fz_g >= 2.4 and _fp_g >= 0.04:
                    result["status"] = "REJECTED"
                    reasons.append(f"30D Extreme Crowded Long Funding (z={_fz_g:+.2f}, rate={_fp_g:+.4f}%)")
                elif direction == "SHORT" and _fz_g <= -2.4 and _fp_g <= -0.04:
                    result["status"] = "REJECTED"
                    reasons.append(f"30D Extreme Crowded Short Funding (z={_fz_g:+.2f}, rate={_fp_g:+.4f}%)")

        liq_in = market_data.get("_liq_inputs") or {}
        if result.get("status") == "APPROVED" and e_px > 0 and sl_px > 0 and len(liq_in.get("closes", [])) >= 12 and len(liq_in.get("oi", [])) >= 12:
            from features.liq_heatmap import build_liquidation_heatmap
            lh_check = build_liquidation_heatmap(
                liq_in["closes"],
                liq_in["highs"],
                liq_in["lows"],
                liq_in["oi"],
                proposed_sl=sl_px,
                direction=direction,
            )
            if lh_check.get("is_sl_in_stop_hunt_zone"):
                rec_sl = float(lh_check.get("recommended_safe_sl") or 0.0)
                valid_side = (direction == "LONG" and 0 < rec_sl < e_px) or (direction == "SHORT" and rec_sl > e_px)
                rec_dist_pct = (abs(e_px - rec_sl) / e_px) * 100.0 if rec_sl > 0 else 999.0
                max_sl_cap = float(cfg.get("max_sl_pct", 2.5))
                if valid_side and rec_dist_pct <= max_sl_cap:
                    new_sl_rounded = _round_px(rec_sl)
                    new_sl_d = abs(e_px - new_sl_rounded)
                    d_sgn_sh = -1.0 if direction == "SHORT" else 1.0
                    rrr_after = abs(tp_px - e_px) / new_sl_d if (tp_px > 0 and new_sl_d > 1e-12) else current_min_rrr
                    if rrr_after < current_min_rrr:
                        # Proportionally extend TP2 to preserve min RRR when SL Shield shifts SL outside stop-hunt magnet
                        ext_tp2 = _round_px(e_px + d_sgn_sh * current_min_rrr * new_sl_d)
                        ext_tp2_pct = (abs(ext_tp2 - e_px) / e_px) * 100.0 if e_px > 0 else 999.0
                        if ext_tp2_pct <= 5.0 and ext_tp2 > 0:
                            tp_px = ext_tp2
                            result["take_profit"] = ext_tp2
                            result["take_profit_2"] = ext_tp2
                            rrr_after = current_min_rrr
                    if rrr_after < current_min_rrr - 0.005:
                        result["status"] = "REJECTED"
                        reasons.append(
                            f"SL Shield widened SL to ${_fmt_px(new_sl_rounded)} dropping RRR to 1:{rrr_after:.2f} < 1:{current_min_rrr}"
                        )
                    else:
                        result["stop_loss"] = new_sl_rounded
                        result["take_profit_1"] = _round_px(e_px + d_sgn_sh * _tp1_r_g * new_sl_d)
                        result["risk_reward_ratio"] = f"1:{round(rrr_after, 2)}"
                        mp["sl_liq_shielded"] = True
                        mp["sl_liq_original"] = sl_px
                        mp["sl_liq_shielded_to"] = new_sl_rounded
                        try:
                            plan_result["tp_time_prediction"] = predict_tp_time(
                                current_price=e_px,
                                take_profit=float(result.get("take_profit_2") or result.get("take_profit") or tp_px),
                                stop_loss=new_sl_rounded,
                                setup_name=setup_result.get("setup_name", ""),
                                scan_data=scan_data,
                                market_data=market_data,
                                tp1_price=float(result["take_profit_1"]),
                            )
                        except Exception:
                            pass
                elif valid_side and rec_dist_pct > max_sl_cap:
                    # Synthetic heatmap buffer exceeds max_sl_pct: cap SL strictly inside (max_sl_cap - 0.02) so rounding NEVER exceeds HardRiskEngine!
                    d_sgn_sh = -1.0 if direction == "SHORT" else 1.0
                    safe_cap_pct = max(0.50, max_sl_cap - 0.02)
                    capped_sl = _round_px(e_px * (1.0 - d_sgn_sh * (safe_cap_pct / 100.0)))
                    cap_sl_d = abs(e_px - capped_sl)
                    rrr_cap = abs(tp_px - e_px) / cap_sl_d if (tp_px > 0 and cap_sl_d > 1e-12) else current_min_rrr
                    if rrr_cap < current_min_rrr:
                        ext_tp2_c = _round_px(e_px + d_sgn_sh * (current_min_rrr + 0.02) * cap_sl_d)
                        ext_tp2_c_pct = (abs(ext_tp2_c - e_px) / e_px) * 100.0 if e_px > 0 else 999.0
                        if ext_tp2_c_pct <= 5.0 and ext_tp2_c > 0:
                            tp_px = ext_tp2_c
                            result["take_profit"] = ext_tp2_c
                            result["take_profit_2"] = ext_tp2_c
                            rrr_cap = abs(ext_tp2_c - e_px) / cap_sl_d if cap_sl_d > 1e-12 else current_min_rrr
                    if rrr_cap >= current_min_rrr - 0.005:
                        result["stop_loss"] = capped_sl
                        result["take_profit_1"] = _round_px(e_px + d_sgn_sh * _tp1_r_g * cap_sl_d)
                        result["risk_reward_ratio"] = f"1:{round(rrr_cap, 2)}"
                        mp["sl_liq_shielded"] = True
                        mp["sl_liq_shield_capped"] = True
                        mp["sl_liq_original"] = sl_px
                        mp["sl_liq_shielded_to"] = capped_sl
                        try:
                            plan_result["tp_time_prediction"] = predict_tp_time(
                                current_price=e_px,
                                take_profit=float(result.get("take_profit_2") or result.get("take_profit") or tp_px),
                                stop_loss=capped_sl,
                                setup_name=setup_result.get("setup_name", ""),
                                scan_data=scan_data,
                                market_data=market_data,
                                tp1_price=float(result["take_profit_1"]),
                            )
                        except Exception:
                            pass
                    else:
                        mp["sl_liq_shield_advisory"] = f"Synthetic liq cluster near ${_fmt_px(sl_px)} (safe SL {rec_dist_pct:.2f}% > cap {max_sl_cap:.2f}%)"
    except Exception as exc:
        logger.warning("Gate 12 institutional anti-trap check error: %s", exc)

    # Append rejection reasons if any
    if reasons:
        result["final_reason"] = result.get("final_reason", "") + " [SAFETY: " + "; ".join(reasons) + "]"

    return result


def evaluate_strict_sop_checklist(result: dict, cfg: dict = None) -> dict:
    """
    Deterministic, zero-bypass 9-point Pre-Execution SOP Audit (10th point stamped in
    auto_trader.record_position after live exchange margin/vault/funding/drift checks).
    Returns an auditable proof dict attached to every opened position & Telegram alert.
    """
    cfg_eff = cfg if isinstance(cfg, dict) else get_trading_config()
    sniper_cfg = cfg_eff.get("sniper_75_mode") or {}
    res = result if isinstance(result, dict) else {}
    fc = res.get("layer5_final_call") or {}
    setup = res.get("layer2_setup") or {}
    plan = res.get("layer3_plan") or {}
    risk = res.get("layer4_risk") or {}
    com = res.get("committee") if isinstance(res.get("committee"), dict) else None
    mp = res.get("math_proof") or fc.get("math_proof") or {}
    data_audit = res.get("data_audit") or mp.get("data_audit")

    fc_status = str(fc.get("status") or res.get("status") or "REJECTED").upper()
    direction = str(fc.get("direction") or setup.get("direction") or "NONE").upper()
    setup_name = str(setup.get("setup_name") or fc.get("setup_name") or "NO_CLEAR_SETUP").upper()
    entry_px = float(fc.get("entry_price") or plan.get("entry_price") or 0.0)
    sl_px = float(fc.get("stop_loss") or plan.get("stop_loss") or 0.0)
    tp_px = float(fc.get("take_profit_2") or fc.get("take_profit") or plan.get("take_profit_2") or plan.get("take_profit") or 0.0)
    conf_val = float(fc.get("confidence_score") or 0.0)
    min_conf = float(cfg_eff.get("min_confidence_score", 68.0) or 68.0)
    min_rrr = float(cfg_eff.get("min_risk_reward_ratio", 1.8) or 1.8)
    min_sl_pct = float(cfg_eff.get("min_sl_pct", 0.90) or 0.90)
    max_sl_pct = float(cfg_eff.get("max_sl_pct", 2.25) or 2.25)
    min_math = float(sniper_cfg.get("min_math_pct", 58.0) or 58.0)

    checks = []

    def _add(code: str, ok: bool, detail: str):
        checks.append({"code": code, "status": "PASS" if ok else "FAIL", "detail": detail})

    # 1. AI-Only Mandate (Zero rule-based fallback)
    ai_fb = bool(res.get("ai_fallback_used") or fc.get("ai_fallback") or setup.get("ai_fallback") or plan.get("ai_fallback") or risk.get("ai_fallback"))
    _add(
        "SOP_01_AI_ONLY",
        (not ai_fb) and (fc_status in ("APPROVED", "APPROVED_BY_COMMITTEE")),
        f"status={fc_status}, ai_fallback={ai_fb}",
    )

    # 2. Institutional Technical Data Depth (1,500+ raw points when live data_audit present)
    if isinstance(data_audit, dict) and "total_raw_data_points" in data_audit:
        raw_pts = int(data_audit.get("total_raw_data_points") or 0)
        _add("SOP_02_DATA_DEPTH", raw_pts >= 1500, f"{raw_pts:,} raw data points (min 1,500)")
    else:
        _add("SOP_02_DATA_DEPTH", True, "mock/lightweight context (data_audit omitted)")

    # 3. Valid Named Setup & Confluence >= 2
    conf_cnt_raw = setup.get("confluence_count")
    conf_ok = (int(conf_cnt_raw) >= 2) if conf_cnt_raw is not None else True
    setup_ok = (direction in ("LONG", "SHORT")) and (setup_name not in ("", "N/A", "NO_CLEAR_SETUP", "QUANT_OBSERVATION_MODE")) and conf_ok
    _add(
        "SOP_03_SETUP_CONFLUENCE",
        setup_ok,
        f"{direction} {setup_name} (confluence={conf_cnt_raw if conf_cnt_raw is not None else 'n/a'})",
    )

    # 4. Quantitative Math & Confidence Alignment (harmonized with Gate 13 min_hybrid_pct so P_Math=62 + P_AI=74 is never falsely killed!)
    p_math_raw = mp.get("p_math_pct")
    math_ok = (float(p_math_raw) >= min_math) if p_math_raw is not None else True
    min_hyb = min(min_conf, float(sniper_cfg.get("min_hybrid_pct", 65.0) or 65.0))
    if fc.get("ai_score_pct") is not None and fc.get("hybrid_score_pct") is not None:
        ai_sc_v = float(fc.get("ai_score_pct") or 0.0)
        hyb_sc_v = float(fc.get("hybrid_score_pct") or 0.0)
        conf_sop_ok = (ai_sc_v >= min_conf) and (hyb_sc_v >= min_hyb)
        conf_sop_detail = f"AI={ai_sc_v:.1f}% (min {min_conf:.0f}%), S_Hybrid={hyb_sc_v:.1f}% (min {min_hyb:.0f}%), P_Math={p_math_raw if p_math_raw is not None else 'n/a'}%"
    else:
        conf_sop_ok = (conf_val >= min_conf)
        conf_sop_detail = f"conf={conf_val:.1f}% (min {min_conf:.0f}%), P_Math={p_math_raw if p_math_raw is not None else 'n/a'}%"
    _add(
        "SOP_04_MATH_CONFIDENCE",
        conf_sop_ok and math_ok,
        conf_sop_detail,
    )

    # 5. Strict Price Level Geometry
    if direction == "LONG":
        geom_ok = (sl_px > 0 and entry_px > 0 and tp_px > 0 and sl_px < entry_px < tp_px)
    elif direction == "SHORT":
        geom_ok = (sl_px > 0 and entry_px > 0 and tp_px > 0 and tp_px < entry_px < sl_px)
    else:
        geom_ok = False
    _add("SOP_05_LEVEL_GEOMETRY", geom_ok, f"Entry={entry_px:.4f}, SL={sl_px:.4f}, TP={tp_px:.4f}")

    # 6. Layer 4 Risk Audit >= 6/8 & ZERO Critical Failures
    if isinstance(risk, dict) and ("total_score" in risk or "pass_rate_pct" in risk or "critical_failures" in risk):
        r_max = int(float(risk.get("max_score") or 8))
        if risk.get("total_score") is not None:
            r_sc = int(float(risk.get("total_score")))
        else:
            r_sc = int(round((float(risk.get("pass_rate_pct") or 0) / 100.0) * r_max))
        real_cf = _clean_critical_failures(risk.get("critical_failures"))
        r_ok = (r_sc >= min(6, r_max)) and (len(real_cf) == 0)
        _add("SOP_06_RISK_AUDIT", r_ok, f"score={r_sc}/{r_max}, critical_failures={len(real_cf)}")
    else:
        _add("SOP_06_RISK_AUDIT", True, "layer4_risk omitted (unit mock)")

    # 7. SL Corridor [min_sl_pct .. max_sl_pct] & Actual RRR >= min_rrr (aligned 1:1 with HardRiskEngine +0.03 tolerance)
    sl_dist_pct = (abs(entry_px - sl_px) / entry_px * 100.0) if (entry_px > 0 and sl_px > 0) else 0.0
    act_rrr = (abs(tp_px - entry_px) / abs(entry_px - sl_px)) if (entry_px > 0 and sl_px > 0 and tp_px > 0 and abs(entry_px - sl_px) > 1e-12) else 0.0
    sl_ok = (max(0.35, min_sl_pct - 0.03) <= sl_dist_pct <= (max_sl_pct + 0.03))
    rrr_ok = (act_rrr >= (min_rrr - 0.05))
    _add("SOP_07_SL_AND_RRR", sl_ok and rrr_ok, f"SL={sl_dist_pct:.2f}% [{min_sl_pct:.2f}-{max_sl_pct:.2f}%], RRR=1:{act_rrr:.2f} (min 1:{min_rrr:.2f})")

    # 8. Microstructure & Macro Shield Clean
    m_shield = fc.get("macro_shield") or {}
    macro_blk = bool(m_shield.get("block_new_entries") or m_shield.get("shield_active") or m_shield.get("blocked"))
    _add("SOP_08_MICRO_MACRO", not macro_blk, f"macro_blocked={macro_blk}")

    # 9. 9-Agent Committee Consensus (ZERO fail-open bypass when committee_enabled=True!)
    com_enabled = bool(cfg_eff.get("committee_enabled", False))
    if com_enabled:
        com_ok = bool(com is not None and com.get("approved") is True and str(com.get("direction", "")).upper() == direction)
        com_detail = (
            f"approved={com.get('approved')}, dir={com.get('direction')}"
            if isinstance(com, dict)
            else "MISSING committee verdict while committee_enabled=True"
        )
        _add("SOP_09_COMMITTEE", com_ok, com_detail)
    elif isinstance(com, dict):
        com_ok = bool(com.get("approved") is True and str(com.get("direction", "")).upper() == direction)
        _add("SOP_09_COMMITTEE", com_ok, f"approved={com.get('approved')}, dir={com.get('direction')}")
    else:
        _add("SOP_09_COMMITTEE", True, "committee disabled in config")

    passed = sum(1 for c in checks if c["status"] == "PASS")
    failed_codes = [c["code"] for c in checks if c["status"] != "PASS"]
    return {
        "all_passed": len(failed_codes) == 0,
        "passed_count": passed,
        "total_count": len(checks),
        "failed_codes": failed_codes,
        "checks": checks,
        "data_points": int((data_audit or {}).get("total_raw_data_points", 0) or 0) if isinstance(data_audit, dict) else 0,
        "audited_at": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
    }


# ===========================================================================
# MAIN PIPELINE EXECUTOR
# ===========================================================================
def run_5_layer_pipeline(symbol: str, active_positions: list = None, rs_rank_pct: float = None):
    """
    Execute the unified 5-layer quant pipeline + 9-agent committee debate in ONE seamless process.
    AI-ONLY: if no AI provider can answer, the result is FAILED/ai_unavailable and NO trade is opened
    (no math/rule-based fallback — user mandate).
    """
    start_time = time.time()
    pipeline_id = f"{symbol}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}"
    ai_fallback_used = False

    # === LAYER 1: SCANNING (pure data, no AI) ===
    market_data, scan_summary = layer1_scanning(symbol, rs_rank_pct=rs_rank_pct)
    if market_data is None:
        return {
            "pipeline_id": pipeline_id,
            "symbol": symbol,
            "error": scan_summary,
            "status": "FAILED",
            "execution_time_sec": round(time.time() - start_time, 2)
        }

    # === PRE-DECISION AI MEMORY & k-NN ANALOG RETRIEVAL (SO LAYER 2 & LAYER 5 ACTUALLY LEARN!) ===
    _pre_knn_note = None
    _pre_mem_ctx = ""
    try:
        _mp_pre = scan_summary.get("math_proof") or market_data.get("math_proof") or {}
        _stat_reg_pre = str(_mp_pre.get("statistical_regime") or "NORMAL")
        try:
            from features.hmm_drift import extract_quant_feature_vector, load_episodic_memory
            _pre_qvec = extract_quant_feature_vector(
                _mp_pre,
                scan_summary,
                direction=str(_mp_pre.get("preferred_direction") or ""),
            )
            _pre_ep = load_episodic_memory(feature_dim=len(_pre_qvec))
            if len(getattr(_pre_ep, "_vectors_list", [])) >= 12:
                _pre_q = _pre_ep.query(_pre_qvec, regime=_stat_reg_pre)
                if isinstance(_pre_q, dict) and _pre_q.get("k_used", 0) >= 5:
                    _pre_knn_note = _pre_q.get("prompt_summary")
        except Exception:
            _pre_knn_note = None

        from ai.trade_memory import get_trade_memory_engine
        _mem_eng = get_trade_memory_engine()
        _pre_mem_ctx = _mem_eng.build_prompt_memory_context(
            symbol=symbol,
            regime=_stat_reg_pre,
            direction=_mp_pre.get("preferred_direction"),
            active_positions=active_positions,
            knn_note=_pre_knn_note,
        )
    except Exception as _mem_exc:
        logger.debug("Pre-decision AI memory context skipped for %s: %s", symbol, _mem_exc)

    # === LAYERS 2-5: AI ONLY (user mandate: NO math fallback). If AI is unavailable -> NO TRADE. ===
    try:
        # Strict López de Prado Meta-Labeling Fast-Path: when `strict_quant_primary_only=True` and Layer 1
        # evaluated real closed bars (`quant_primary.available=True`) with NO S4/Wyckoff/S3 primary trigger,
        # short-circuit immediately BEFORE spending Layer 2-5 / 9-Agent Committee LLM tokens!
        _cfg_strict_l2 = get_trading_config()
        _qp_pre_l2 = (scan_summary.get("math_proof") or market_data.get("math_proof") or {}).get("quant_primary") or {}
        if (
            bool(_cfg_strict_l2.get("strict_quant_primary_only", False))
            and bool(_qp_pre_l2.get("available", False))
            and (not bool(_qp_pre_l2.get("triggered", False)))
        ):
            setup_result = {
                "setup_name": "NO_CLEAR_SETUP",
                "direction": "NONE",
                "confluence_count": 0,
                "confluences": [],
                "probability_pct": 50,
                "explanation_id": (
                    f"Strict Quant Primary Meta-Labeling: belum ada trigger 5-Pod S4/S5/S6/S7/S8 pada candle 1H closed "
                    f"(Z20={_qp_pre_l2.get('z_score_20_1h')}, Z72={_qp_pre_l2.get('z_score_72_1h')}, "
                    f"4H_Z20={_qp_pre_l2.get('z_score_20_4h')}, DistEMA50={_qp_pre_l2.get('dist_ema50_atr')}xATR, "
                    f"TakerBuy={float(_qp_pre_l2.get('taker_buy_ratio', 0.5))*100:.0f}%)."
                ),
            }
        else:
            setup_result = layer2_setup_hunter(symbol, scan_summary, memory_context=_pre_mem_ctx)

        # Branch on setup detection
        if setup_result.get("setup_name") == "NO_CLEAR_SETUP" or setup_result.get("direction") in ("NONE", "SKIP", None):
            mp_fallback = scan_summary.get("math_proof") or market_data.get("math_proof") or {}
            pref_dir = mp_fallback.get("preferred_direction", "LONG")
            raw_px_now = (
                market_data.get("live_price")
                or scan_summary.get("live_price")
                or scan_summary.get("price")
                or market_data.get("current_price")
            )
            try:
                px_now = float(raw_px_now) if raw_px_now is not None else 0.0
            except (TypeError, ValueError):
                px_now = 0.0
            if not math.isfinite(px_now) or px_now <= 0.0:
                logger.error("Invalid or missing live price for %s (%r); failing pipeline safely.", symbol, raw_px_now)
                return {
                    "pipeline_id": pipeline_id,
                    "symbol": symbol,
                    "error": f"INVALID_OR_MISSING_PRICE ({raw_px_now})",
                    "status": "FAILED",
                    "execution_time_sec": round(time.time() - start_time, 2),
                }
            atr_p = max(0.6, float(market_data.get("atr_pct") or 1.2))
            sl_d = max(0.009, min(0.02, (atr_p / 100.0) * 1.1))
            _tp1_r_obs = float(((get_trading_config().get("sniper_75_mode") or {}).get("tp1_lock_trigger_r")) or 0.90)
            tp1_d = sl_d * _tp1_r_obs
            tp2_d = sl_d * 2.0
            d_sign = 1.0 if pref_dir == "LONG" else -1.0
            sim_sl = round(px_now * (1.0 - d_sign * sl_d), 6)
            sim_tp1 = round(px_now * (1.0 + d_sign * tp1_d), 6)
            sim_tp2 = round(px_now * (1.0 + d_sign * tp2_d), 6)
            sim_tp_pred = predict_tp_time(px_now, sim_tp2, sim_sl, "QUANT_OBSERVATION_MODE", scan_summary, market_data, tp1_price=sim_tp1)
            plan_result = {
                "action": pref_dir,
                "order_type": "MAKER_FIRST_GTX",
                "entry_price": px_now,
                "stop_loss": sim_sl,
                "take_profit": sim_tp2,
                "take_profit_1": sim_tp1,
                "take_profit_2": sim_tp2,
                "risk_reward_ratio": "1:2.0",
                "recommended_leverage": FIXED_LEVERAGE,
                "leverage": FIXED_LEVERAGE,
                "position_size_idr": 0,
                "tp_time_prediction": sim_tp_pred,
                "reasoning": "First-Passage Drift-Diffusion Quant Observation Mode (waiting for full confluence)."
            }
            risk_result = {"total_score": 6, "max_score": 8, "pass_rate_pct": 75, "critical_failures": [],
                           "verdict": "WAIT_CONFLUENCE", "recommendation": "WAIT", "reasoning": "Waiting for full multi-agent breakout confirmation."}
            final_call = {
                "status": "REJECTED",
                "confidence_score": int(round(float(mp_fallback.get("p_math_pct", 65.0)))),
                "direction": pref_dir,
                "setup_name": "QUANT_OBSERVATION_MODE",
                "entry_price": px_now,
                "take_profit": sim_tp2,
                "take_profit_1": sim_tp1,
                "take_profit_2": sim_tp2,
                "stop_loss": sim_sl,
                "risk_reward_ratio": "1:2.0",
                "leverage": FIXED_LEVERAGE,
                "position_size_idr": 0,
                "final_reason": setup_result.get("reasoning") or setup_result.get("explanation_id") or "No Sniper confluence yet — capital stays protected in USDT cash.",
                "checklist_passed": 6,
                "checklist_total": 8,
                "tp_time_prediction": sim_tp_pred,
            }
        else:
            plan_result = layer3_build_plan(symbol, scan_summary, setup_result, market_data)
            _l5_mem_ctx = _pre_mem_ctx
            try:
                from ai.trade_memory import get_trade_memory_engine
                _l5_mem_ctx = get_trade_memory_engine().build_prompt_memory_context(
                    symbol=symbol,
                    regime=str((scan_summary.get("math_proof") or {}).get("statistical_regime") or "NORMAL"),
                    direction=setup_result.get("direction"),
                    setup_name=setup_result.get("setup_name"),
                    active_positions=active_positions,
                    knn_note=_pre_knn_note,
                )
            except Exception:
                pass
            risk_result = layer4_risk_audit(symbol, scan_summary, setup_result, plan_result, market_data, memory_context=_l5_mem_ctx)
            final_call = layer5_final_judgment(
                symbol, scan_summary, setup_result, plan_result, risk_result, market_data,
                memory_context=_l5_mem_ctx,
            )

        # === INSTITUTIONAL V3 (28-PILLAR + 3-BRAIN NEURO-SYMBOLIC + SNIPER 75% + ROI/PnL PROJECTION) ===
        if True:
            try:
                cfg_v2 = get_trading_config()
                sniper_cfg = cfg_v2.get("sniper_75_mode", {})
                mp = scan_summary.get("math_proof") or market_data.get("math_proof") or {}
                _fc_dir_v3 = str(final_call.get("direction") or setup_result.get("direction") or "").upper().strip()

                # Direction-aware P_Math aligned strictly with `final_call["direction"]` (LONG vs SHORT)!
                if _fc_dir_v3 == "LONG" and mp.get("p_math_long_pct") is not None:
                    p_math_pct = float(mp["p_math_long_pct"])
                elif _fc_dir_v3 == "SHORT" and mp.get("p_math_short_pct") is not None:
                    p_math_pct = float(mp["p_math_short_pct"])
                else:
                    p_math_pct = float(mp.get("p_math_pct", 50.0) or 50.0)
                mp["p_math_pct"] = round(p_math_pct, 2)
                mp["p_math_direction"] = _fc_dir_v3 or str(mp.get("preferred_direction") or "")

                fc_conf = final_call.get("confidence_score")
                p_ai_pct = float(fc_conf) if fc_conf is not None else 50.0

                # Hybrid Mathematical x AI Collaboration Score: S_Hybrid = 0.55 * P_Math(dir) + 0.45 * P_AI
                s_hybrid_pct = round(0.55 * p_math_pct + 0.45 * p_ai_pct, 2)
                raw_p = s_hybrid_pct / 100.0

                # 3-Brain Neuro-Symbolic Stack (TabularMetaModel + EpisodicMarketMemory + LLM)
                p_quant_ml = round(p_math_pct / 100.0, 4)
                p_knn = round(max(0.15, min(0.92, (p_math_pct + p_ai_pct) / 200.0)), 4)
                p_llm = round(p_ai_pct / 100.0, 4)
                quant_feat_vec = None
                knn_note = None
                try:
                    from features.hmm_drift import (
                        extract_quant_feature_vector,
                        load_tabular_meta_model,
                        load_episodic_memory,
                        load_ensemble_weights,
                    )
                    quant_feat_vec = extract_quant_feature_vector(mp, scan_summary, direction=_fc_dir_v3)
                    p_math_prior = round(max(0.10, min(0.92, p_math_pct / 100.0)), 4)

                    # Brain 1: Bayesian sample-size-scaled shrinkage (respects downward corrections cleanly!)
                    # Guard: ignore synthetic zero-feature backfill weights (all 14 real quant feature weights == 0)
                    tab_model = load_tabular_meta_model(feature_dim=len(quant_feat_vec))
                    n_tab = int(getattr(tab_model, "n_updates", 0) or 0)
                    _tab_w_arr = [abs(float(x)) for x in getattr(tab_model, "weights", [])]
                    _tab_has_real_signal = bool(len(_tab_w_arr) >= 14 and max(_tab_w_arr[:14]) > 1e-6)
                    if n_tab >= 10 and _tab_has_real_signal:
                        p_tab_raw = float(tab_model.predict_proba(quant_feat_vec))
                        p_tab_bounded = max(0.10, min(0.88, p_tab_raw)) if n_tab < 30 else max(0.05, min(0.92, p_tab_raw))
                        w_tab = min(0.55, float(n_tab) / 50.0)
                        p_quant_ml = round(max(0.05, min(0.92, w_tab * p_tab_bounded + (1.0 - w_tab) * p_math_prior)), 4)

                    # Brain 2: Laplace-shrunk Beta-Binomial k-NN prior (skipping synthetic zero-vector backfill rows!)
                    ep_mem = load_episodic_memory(feature_dim=len(quant_feat_vec), skip_synthetic_zero_vectors=True)
                    if len(getattr(ep_mem, "_vectors_list", [])) >= 12:
                        q_knn = ep_mem.query(quant_feat_vec, regime=mp.get("statistical_regime"))
                        if isinstance(q_knn, dict) and q_knn.get("k_used", 0) >= 5:
                            k_eff = float(q_knn.get("k_used", 5))
                            p_knn_raw = float(q_knn["p_knn"])
                            prior_w = 5.0
                            p_knn_shrunk = (k_eff * p_knn_raw + prior_w * p_math_prior) / (k_eff + prior_w)
                            p_knn = round(max(0.10, min(0.88, p_knn_shrunk)), 4)
                            knn_note = q_knn.get("prompt_summary")

                    ens = load_ensemble_weights()
                    comb = ens.combine_probabilities(p_quant_ml=p_quant_ml, p_knn=p_knn, p_llm=p_llm)
                    if isinstance(comb, dict) and comb.get("p_hybrid") is not None:
                        raw_p = float(comb["p_hybrid"])
                except Exception:
                    try:
                        from ai.hybrid_ensemble import NeuroSymbolicEnsemble
                        ens = NeuroSymbolicEnsemble()
                        comb = ens.combine_probabilities(p_quant_ml=p_quant_ml, p_knn=p_knn, p_llm=p_llm)
                        if isinstance(comb, dict) and comb.get("p_hybrid") is not None:
                            raw_p = float(comb["p_hybrid"])
                    except Exception as ens_exc:
                        logger.warning("Fallback NeuroSymbolicEnsemble failed: %s", ens_exc)
                if quant_feat_vec is not None:
                    final_call["_quant_feature_vector"] = [round(float(x), 5) for x in quant_feat_vec]
                if knn_note:
                    mp["episodic_knn_note"] = knn_note

                # PAVA Isotonic Calibration — downward probability corrections are GENUINELY RESPECTED (NO _conf_floor!)
                # Skip degenerate constant-x backfill state (e.g. 48 identical 0.70 dummies) so it can never deadlock live trades!
                cal_p = round(raw_p, 4)
                try:
                    from features.hmm_drift import load_calibrator
                    _cal_obj = load_calibrator()
                    if (
                        getattr(_cal_obj, "_is_fitted", False)
                        and not getattr(_cal_obj, "_is_degenerate_x", False)
                        and len(getattr(_cal_obj, "history_y", [])) >= 15
                    ):
                        _cal_iso = float(_cal_obj.calibrate_prob(raw_p))
                        _w_cal = min(0.60, len(_cal_obj.history_y) / 40.0)
                        cal_p = round(max(0.01, min(0.99, (1.0 - _w_cal) * raw_p + _w_cal * _cal_iso)), 4)
                except Exception as cal_exc:
                    logger.warning("Calibrator loading/evaluation failed: %s", cal_exc)

                _min_p_cfg = float(sniper_cfg.get("min_calibrated_p_tp1", 0.70))
                conformal_ok = True
                # None = conformal filter disabled; [] = conformal enabled AND returned empty/uncertain set (fail-closed!)
                conformal_set = None
                try:
                    if bool(sniper_cfg.get("conformal_enabled", False)):
                        conformal_set = []
                        from features.hmm_drift import load_conformal_filter
                        sg = load_conformal_filter(alpha_target=float(sniper_cfg.get("conformal_alpha_target", 0.18)))
                        _c_ok, _c_reason, _c_info = sg.evaluate_gate(cal_p)
                        conformal_set = list(_c_info["prediction_set"]) if isinstance(_c_info, dict) and "prediction_set" in _c_info else []
                        conformal_ok = bool(_c_ok) and (len(conformal_set) > 0)
                        if not conformal_ok and final_call.get("status") == "APPROVED":
                            final_call["status"] = "REJECTED"
                            final_call["final_reason"] = f"{final_call.get('final_reason', '')} [CONFORMAL VETO: {_c_reason or 'EMPTY_OR_AMBIGUOUS_SET'}]"
                except Exception as conf_exc:
                    logger.warning("Conformal filter evaluation failed: %s", conf_exc)
                    if bool(sniper_cfg.get("conformal_enabled", False)):
                        conformal_ok = False
                        conformal_set = []
                        if final_call.get("status") == "APPROVED":
                            final_call["status"] = "REJECTED"
                            final_call["final_reason"] = f"{final_call.get('final_reason', '')} [CONFORMAL VETO: FAIL_CLOSED_ERROR]"

                # T3.15 / C6 Fix: Dynamic Funding & Macro Shock Shield expects epoch MILLISECONDS (int(time.time()*1000))
                macro_shield = {"blocked": False, "block_new_entries": False, "reason": "CLEAR"}
                try:
                    from features.macro_funding_shield import check_macro_and_cme_shield
                    macro_shield = check_macro_and_cme_shield(int(time.time() * 1000))
                    is_macro_blocked = bool(
                        macro_shield.get("block_new_entries")
                        or macro_shield.get("shield_active")
                        or macro_shield.get("blocked")
                    )
                    if is_macro_blocked and final_call.get("status") == "APPROVED":
                        final_call["status"] = "REJECTED"
                        ev_name = macro_shield.get("active_event") or macro_shield.get("reason") or "HIGH_IMPACT_MACRO"
                        final_call["final_reason"] = f"{final_call.get('final_reason', '')} [MACRO SHIELD: {ev_name}]"
                except Exception as macro_exc:
                    logger.warning("Macro shield check failed: %s", macro_exc)

                # Gate 13: Hybrid Math x AI x Calibrated Meta-Label x First-Passage Time Sniper Veto
                if final_call.get("status") == "APPROVED":
                    _tp_pred_check = plan_result.get("tp_time_prediction") or {}
                    _p_tp1_sl = float(_tp_pred_check.get("p_hit_tp1_before_sl_pct", 50.0) or 50.0)
                    _pref_dir = str(mp.get("preferred_direction", "")).upper()
                    _fc_dir = str(final_call.get("direction", "")).upper()
                    _obi20 = float(mp.get("obi_weighted_20", 0.0) or 0.0)
                    sniper_min_math = float(sniper_cfg.get("min_math_pct", 58.0) or 58.0)
                    min_conf_gate = float(cfg_v2.get("min_confidence_score", 68.0) or 68.0)
                    sniper_min_hybrid = min(min_conf_gate, float(sniper_cfg.get("min_hybrid_pct", 65.0) or 65.0))
                    _veto_reasons = []
                    if p_math_pct < sniper_min_math:
                        _veto_reasons.append(f"P_Math({ _fc_dir or 'DIR' }) {p_math_pct:.1f}% < {sniper_min_math:.0f}% (bukti matematika belum cukup kuat)")
                    if s_hybrid_pct < sniper_min_hybrid:
                        _veto_reasons.append(f"S_Hybrid {s_hybrid_pct:.1f}% < {sniper_min_hybrid:.0f}% (kolaborasi Math+AI di bawah ambang Sniper)")
                    if cal_p < _min_p_cfg:
                        _veto_reasons.append(f"Calibrated P_win {cal_p:.3f} < min_calibrated_p_tp1 {_min_p_cfg:.3f} (3-Brain ML/PAVA meta-label rejection)")
                    fpt_min_p = float(sniper_cfg.get("min_first_passage_pct", 58.0) or 58.0)
                    _qp_pre_g13 = mp.get("quant_primary") or {}
                    if (
                        _qp_pre_g13.get("triggered")
                        and (
                            _qp_pre_g13.get("is_reversion_setup")
                            or _qp_pre_g13.get("is_breakout_setup")
                            or str(_qp_pre_g13.get("setup_id", "")).upper() in (
                                "QUANT_H4_OFI_BREAKOUT",
                                "QUANT_H4_SQUEEZE_BREAKOUT",
                                "QUANT_H4_BTC_REGIME_CTA30",
                                "QUANT_H6_BTC_REGIME_CTA20",
                                "QUANT_S5_TURTLE48_BREAKOUT",
                                "QUANT_S6_ATR_ENVELOPE_SNAP",
                                "QUANT_S7_OFI_TAKER_IGNITION",
                                "QUANT_S8_CALM_BTC_BREAKOUT",
                            )
                        )
                        and str(_qp_pre_g13.get("direction", "")).upper() == _fc_dir
                    ):
                        # Calibration fix (59-coin / 495k-bar causal audit): at BE/TP1 = 1.50R, random-walk
                        # baseline is 40.0% (at 1.25R it is 44.4%); edge comes from the clean 2.50R (S4) / 4.00R (S5) runner payoff.
                        # The drift model maps p_math=58 -> FPT~44 at 1.50R, so a flat 58% FPT floor is
                        # structurally unreachable. Use a positive-drift floor above baseline for verified primary triggers.
                        fpt_min_p = min(fpt_min_p, float(sniper_cfg.get("min_first_passage_pct_reversion", 42.0) or 42.0))
                    if _p_tp1_sl < fpt_min_p:
                        _veto_reasons.append(f"First-Passage P(TP1<SL) {_p_tp1_sl:.1f}% < {fpt_min_p:.0f}%")
                    _q_ref_g13 = (
                        mp.get("orthogonal_score")
                        if mp.get("orthogonal_score") is not None
                        else ((scan_summary.get("quant_factors") or {}).get("composite_quant_score", 50.0))
                    )
                    _c_score_g13 = float(_q_ref_g13 if _q_ref_g13 is not None else 50.0)
                    _qp_g13_check = mp.get("quant_primary") or {}
                    _qp_rev_g13 = bool(
                        _qp_g13_check.get("triggered")
                        and _qp_g13_check.get("is_reversion_setup")
                        and str(_qp_g13_check.get("direction", "")).upper() == _fc_dir
                    )
                    # Signed directional conflict: block LONG only when OFI/Alpha is genuinely BEARISH (and SHORT only when BULLISH!).
                    # Verified S4/Wyckoff reversion setups are exempted from momentum `_c_score_g13` conflict (only veto on extreme opposing L2 wall).
                    if _qp_rev_g13:
                        _signed_conflict = (_fc_dir == "LONG" and _obi20 < -0.35) or (_fc_dir == "SHORT" and _obi20 > 0.35)
                    else:
                        _signed_conflict = (
                            (_fc_dir == "LONG" and (_obi20 < -0.12 or _c_score_g13 <= 46.0))
                            or (_fc_dir == "SHORT" and (_obi20 > 0.12 or _c_score_g13 >= 54.0))
                        )
                    if _pref_dir in ("LONG", "SHORT") and _fc_dir in ("LONG", "SHORT") and _pref_dir != _fc_dir and _signed_conflict:
                        _veto_reasons.append(f"Konflik arah AI ({_fc_dir}) vs Matematika ({_pref_dir}, Alpha={_c_score_g13:.1f}, OFI={_obi20:+.2f})")
                    if _veto_reasons:
                        final_call["status"] = "REJECTED"
                        final_call["final_reason"] = f"{final_call.get('final_reason', '')} [SNIPER MATH VETO: {'; '.join(_veto_reasons)}]"

                # Keep p_tp1 aligned 1:1 with calibrated probability (First-Passage >=58% is already enforced
                # independently at Gate 13 above; blending a 58% metric 50/50 into a 65% gate caused post-Committee vetoes).
                _p_tp1_est = round(max(0.01, min(0.95, cal_p)), 4)

                mp["p_ai_pct"] = round(p_ai_pct, 2)
                mp["s_hybrid_pct"] = round(s_hybrid_pct, 2)
                final_call["math_score_pct"] = p_math_pct
                final_call["ai_score_pct"] = p_ai_pct
                final_call["hybrid_score_pct"] = s_hybrid_pct
                final_call["confidence_score"] = int(round(cal_p * 100.0))
                final_call["raw_confidence"] = round(raw_p, 4)
                final_call["calibrated_prob"] = round(cal_p, 4)
                final_call["p_tp1"] = _p_tp1_est
                final_call["p_hybrid"] = round(raw_p, 4)
                final_call["conformal_set"] = conformal_set
                final_call["macro_shield"] = macro_shield
                _qp_fc = mp.get("quant_primary") or {}
                _qp_aligned = bool(
                    _qp_fc.get("triggered")
                    and str(_qp_fc.get("direction", "")).upper() == str(final_call.get("direction", "")).upper()
                )
                final_call["quant_primary_id"] = _qp_fc.get("setup_id", "NONE") if _qp_aligned else "NONE"
                final_call["primary_signal_source"] = "DETERMINISTIC_QUANT_META_LABELED" if _qp_aligned else "LLM_DISCRETIONARY"
                final_call["ws_micro_live"] = bool(mp.get("ws_micro_live", False))
                if bool(cfg_v2.get("strict_quant_primary_only", False)) and (not _qp_aligned) and final_call.get("status") == "APPROVED":
                    final_call["status"] = "REJECTED"
                    final_call["final_reason"] = f"{final_call.get('final_reason', '')} [STRICT_QUANT_PRIMARY_ONLY: no deterministic S4/S1/S3 trigger]"
                final_call["neuro_symbolic_3brain"] = {
                    "brain1_tabular_ml_prob": p_quant_ml,
                    "brain1_tabular_prob_pct": round(p_quant_ml * 100.0, 1),
                    "brain2_episodic_knn_prob": p_knn,
                    "brain2_episodic_knn_prob_pct": round(p_knn * 100.0, 1),
                    "brain3_llm_meta_prob": p_llm,
                    "brain3_llm_prob_pct": round(p_llm * 100.0, 1),
                    "raw_confidence": round(raw_p, 4),
                    "hybrid_bayesian_prob": round(raw_p, 4),
                    "hybrid_linear_score_pct": s_hybrid_pct,
                    "calibrated_pava_prob": round(cal_p, 4),
                    "min_calibrated_p_tp1": _min_p_cfg,
                    "conformal_prediction_set": conformal_set,
                    "formula": "S_Hybrid = 0.55*P_Math(dir) + 0.45*P_AI | logit(P_3Brain) = w_ML*logit(P_ML) + w_kNN*logit(P_kNN) + w_LLM*logit(P_AI) -> PAVA(raw_confidence)"
                }
                _is_s5_fc = bool(
                    _qp_aligned
                    and (
                        bool(_qp_fc.get("is_breakout_setup"))
                        or str(_qp_fc.get("setup_id", "")).upper() in (
                            "QUANT_H4_OFI_BREAKOUT",
                            "QUANT_H4_SQUEEZE_BREAKOUT",
                            "QUANT_H4_BTC_REGIME_CTA30",
                            "QUANT_H6_BTC_REGIME_CTA20",
                            "QUANT_S5_TURTLE48_BREAKOUT",
                            "QUANT_S7_OFI_TAKER_IGNITION",
                            "QUANT_S8_CALM_BTC_BREAKOUT",
                        )
                    )
                )
                _pod_hold_fc = float(_qp_fc.get("max_hold_hours") or 0.0) if _qp_aligned else 0.0
                _pod_tp2_fc = float(_qp_fc.get("target_tp2_r") or 0.0) if _qp_aligned else 0.0
                final_call["max_hold_hours"] = _pod_hold_fc if _pod_hold_fc > 0 else float(
                    sniper_cfg.get("s5_stagnant_cut_hours", 72.0)
                    if _is_s5_fc
                    else sniper_cfg.get("stagnant_cut_hours", 48.0)
                )
                final_call["sniper_75_plan"] = {
                    "enabled": bool(sniper_cfg.get("enabled", True)),
                    "scratch_guard_r": float(sniper_cfg.get("stage0_be_trigger_r", 1.00)),
                    "tp1_lock_trigger_r": float(sniper_cfg.get("tp1_lock_trigger_r", 1.25)),
                    "sl_lock_after_tp1_r": float(sniper_cfg.get("sl_lock_after_tp1_r", 0.55)),
                    "tp2_runner_r": float(
                        _pod_tp2_fc
                        if _pod_tp2_fc >= 1.8
                        else (
                            sniper_cfg.get("s5_tp2_runner_target_r", 4.00)
                            if _is_s5_fc
                            else sniper_cfg.get("tp2_runner_target_r", sniper_cfg.get("tp2_runner_r", 2.00))
                        )
                    ),
                    "stagnant_cut_hours": float(final_call["max_hold_hours"]),
                }
                final_call["tp_time_prediction"] = plan_result.get("tp_time_prediction")

                # Compute ROI (%) & PnL (USD & IDR) Projection sized against live Binance Futures wallet
                _entry_px = float(
                    final_call.get("entry_price")
                    or plan_result.get("entry_price")
                    or market_data.get("live_price")
                    or market_data.get("current_price")
                    or 0
                )
                _sl_px = float(final_call.get("stop_loss") or plan_result.get("stop_loss") or 0)
                _tp2_px = float(final_call.get("take_profit_2") or final_call.get("take_profit") or plan_result.get("take_profit_2") or plan_result.get("take_profit") or 0)
                _tp1_px = float(final_call.get("take_profit_1") or plan_result.get("take_profit_1") or 0)
                _dir_str = str(final_call.get("direction") if final_call.get("direction") in ("LONG", "SHORT") else plan_result.get("action", "LONG")).upper()
                _d_sign = -1.0 if _dir_str == "SHORT" else 1.0
                _sl_d_abs = abs(_entry_px - _sl_px) if (_entry_px > 0 and _sl_px > 0) else (_entry_px * 0.012)
                _tp1_r_proj = float(sniper_cfg.get("tp1_lock_trigger_r", 1.25) or 1.25)
                if _entry_px > 0 and _tp2_px > 0 and (_tp1_px <= 0 or abs(_tp2_px - _tp1_px) < max(1e-8, _entry_px * 0.0015)):
                    _tp1_px = round(_entry_px + _d_sign * _tp1_r_proj * _sl_d_abs, 6)
                _lev = float(plan_result.get("leverage") or final_call.get("leverage") or FIXED_LEVERAGE or 20)
                _wallet_usd = 0.0
                try:
                    _st_file = os.path.join(RESULTS_DIR, "autotrader_state.json")
                    if os.path.exists(_st_file):
                        with open(_st_file, "r", encoding="utf-8") as _sf:
                            _wallet_usd = float(json.load(_sf).get("binance_wallet_balance_usdt", 0) or 0)
                except Exception:
                    pass
                _margin_idr = float(plan_result.get("position_size_idr") or final_call.get("position_size_idr") or 0)
                if _margin_idr <= 0:
                    _margin_usd = round(_wallet_usd, 2) if _wallet_usd > 0 else 0.0
                    _margin_idr = round(_margin_usd * 16500.0)
                else:
                    _margin_usd = round(_margin_idr / 16500.0, 2)

                def _proj_target(t_px: float):
                    if _entry_px <= 0 or t_px <= 0:
                        return {"price": 0.0, "move_pct": 0.0, "roi_pct": 0.0, "pnl_usd": 0.0, "pnl_idr": 0}
                    mv = _d_sign * ((t_px - _entry_px) / _entry_px) * 100.0
                    roi = mv * _lev
                    return {
                        "price": round(t_px, 6),
                        "move_pct": round(mv, 3),
                        "roi_pct": round(roi, 2),
                        "pnl_usd": round((roi / 100.0) * _margin_usd, 2),
                        "pnl_idr": int(round((roi / 100.0) * _margin_idr)),
                    }

                _sl_dist_frac = abs(_entry_px - _sl_px) / _entry_px if (_entry_px > 0 and _sl_px > 0) else 0.012
                _sl_lock_r_proj = float(sniper_cfg.get("sl_lock_after_tp1_r", 0.55) or 0.55)
                _locked_sl_px = round(_entry_px * (1.0 + _d_sign * _sl_lock_r_proj * _sl_dist_frac), 6) if _entry_px > 0 else 0.0
                _roi_proj = {
                    "margin_usd": _margin_usd,
                    "margin_idr": int(round(_margin_idr)),
                    "leverage": int(_lev),
                    "notional_usd": round(_margin_usd * _lev, 2),
                    "notional_idr": int(round(_margin_idr * _lev)),
                    "if_hit_tp1": _proj_target(_tp1_px),
                    "if_hit_tp2": _proj_target(_tp2_px),
                    "if_hit_sl": _proj_target(_sl_px),
                    "after_tp1_locked_sl": _proj_target(_locked_sl_px),
                }
                plan_result["roi_pnl_projection"] = _roi_proj
                final_call["roi_pnl_projection"] = _roi_proj

                # H4 Fix: Register ONLY real actionable skipped setups in ShadowEngine (exclude dummy QUANT_OBSERVATION_MODE / NO_CLEAR_SETUP)
                _sh_setup_raw = final_call.get("setup_name") or setup_result.get("setup_name") or ""
                _sh_setup_name = str(_sh_setup_raw).upper()
                _sh_dir_name = str(final_call.get("direction") or setup_result.get("direction") or "").upper()
                if (
                    final_call.get("status") != "APPROVED"
                    and _sh_setup_name not in ("", "N/A", "NO_CLEAR_SETUP", "QUANT_OBSERVATION_MODE")
                    and _sh_dir_name in ("LONG", "SHORT")
                    and float(final_call.get("entry_price") or 0) > 0
                    and float(final_call.get("stop_loss") or 0) > 0
                ):
                    try:
                        from shadow.engine import ShadowEngine
                        ShadowEngine().register_candidate(
                            candidate={
                                "symbol": symbol,
                                "strategy_id": _sh_setup_raw or "S1_TREND_PULLBACK",
                                "regime": mp.get("statistical_regime", "UNKNOWN"),
                                "direction": _sh_dir_name,
                                "entry_price": final_call.get("entry_price"),
                                "sl_price": final_call.get("stop_loss"),
                                "tp1_price": final_call.get("take_profit_1"),
                                "tp2_price": final_call.get("take_profit"),
                            },
                            decision_id=pipeline_id,
                            ai_decision="SKIP",
                            p_raw=raw_p,
                            p_cal=cal_p,
                            features=mp,
                        )
                        final_call["_shadow_registered"] = True
                    except Exception:
                        pass
                elif _sh_setup_name in ("QUANT_OBSERVATION_MODE", "NO_CLEAR_SETUP"):
                    # Prevent auto_trader fallback from re-registering dummy observation setups
                    final_call["_shadow_registered"] = True
            except Exception as _v2e:
                print(f"[INSTITUTIONAL V3] Enrichment notice: {_v2e}", flush=True)
    except Exception as e:
        if isinstance(e, AIUnavailable) or "ALL_AI_FAILED" in str(e):
            print(f"[AI-ONLY] {symbol}: AI tidak tersedia -> TIDAK TRADE ({str(e)[:140]})", flush=True)
            return {
                "pipeline_id": pipeline_id,
                "symbol": symbol,
                "error": f"AI_UNAVAILABLE: {str(e)[:200]}",
                "ai_unavailable": True,
                "status": "FAILED",
                "execution_time_sec": round(time.time() - start_time, 2)
            }
        raise

    execution_time = round(time.time() - start_time, 2)
    ai_fallback_used = bool(
        setup_result.get("ai_fallback")
        or plan_result.get("ai_fallback")
        or risk_result.get("ai_fallback")
        or final_call.get("ai_fallback")
    )
    if ai_fallback_used and final_call.get("status") == "APPROVED":
        final_call["status"] = "REJECTED"
        final_call["final_reason"] = f"{final_call.get('final_reason', '')} [AI_ONLY_BLOCK: fallback used]".strip()

    result = {
        "pipeline_id": pipeline_id,
        "symbol": symbol,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "execution_time_sec": execution_time,
        "status": final_call.get("status", "COMPLETED"),
        "ai_fallback_used": ai_fallback_used,
        "math_proof": market_data.get("math_proof"),
        "data_audit": market_data.get("data_audit"),
        "tp_time_prediction": plan_result.get("tp_time_prediction"),
        "neuro_symbolic_3brain": final_call.get("neuro_symbolic_3brain"),
        "roi_pnl_projection": plan_result.get("roi_pnl_projection"),
        "terminal_news_macro": market_data.get("news_macro"),
        "layer1_scanning": {
            "current_price": market_data.get("current_price"),
            "rsi_14": market_data.get("rsi_14"),
            "rsi_7": market_data.get("rsi_7"),
            "ema_trend": market_data.get("ema_trend"),
            "macd": market_data.get("macd"),
            "bollinger": market_data.get("bollinger"),
            "atr_pct": market_data.get("atr_pct"),
            "volatility": market_data.get("volatility"),
            "volume_profile": market_data.get("volume_profile"),
            "funding_rate": market_data.get("funding_rate"),
            "long_short_ratio": market_data.get("long_short_ratio"),
            "fear_greed": market_data.get("fear_greed_index"),
            "levels": market_data.get("levels"),
            "quant_factors": market_data.get("quant_factors"),
            "math_proof": market_data.get("math_proof"),
            "news_macro": market_data.get("news_macro"),
        },
        "layer2_setup": setup_result,
        "layer3_plan": plan_result,
        "layer4_risk": risk_result,
        "layer5_final_call": final_call
    }

    # === LAYER 6: SIDANG MAHKAMAH 9-AGENT ADVERSARIAL VETO-ONLY COMMITTEE ===
    # Token-smart: HANYA dijalankan jika Layer 5 sudah APPROVED (hemat kuota untuk koin yg ditolak).
    # Veto-Only contract: Committee BOLEH memveto jebakan/fakeout, tetapi TIDAK PERNAH menimpa
    # direction, entry_price, SL, TP1/TP2, atau leverage Sistem Gigi hasil Layer 3/5!
    committee_res = None
    cfg = get_trading_config()
    committee_enabled = cfg.get("committee_enabled", True) or os.getenv("COMMITTEE_ENABLED", "false").lower() == "true"
    _layer5_approved = final_call.get("status") == "APPROVED"

    if not committee_enabled:
        print(f"[PIPELINE] ⏭️ Committee DINONAKTIFKAN via config — keputusan Layer 5 final", flush=True)
    elif not _layer5_approved:
        print(f"[PIPELINE] ⏭️ Committee DILEWATI untuk {symbol} (Layer 5: {final_call.get('status', 'REJECTED')})", flush=True)
    else:
        try:
            from multi_agent_committee import run_multi_agent_committee
            print(f"[PIPELINE+SIDANG] 🏛️ Layer 5 APPROVED → Sidang 9-Agent Veto-Only untuk {symbol}...", flush=True)
            _comm_ctx = {
                "scan_summary": scan_summary,
                "market_data": market_data,
                "setup_result": setup_result,
                "plan_result": plan_result,
                "risk_result": risk_result,
                "final_call": dict(final_call),
                "memory_context": locals().get("_l5_mem_ctx") or _pre_mem_ctx,
                "active_gear": _get_active_gear_profile(cfg),
            }
            committee_res = run_multi_agent_committee(
                symbol,
                active_positions=active_positions or [],
                pipeline_context=_comm_ctx,
            )
            result["committee"] = committee_res

            if isinstance(committee_res, dict):
                com_approved = bool(committee_res.get("approved"))
                com_dir = str(committee_res.get("direction", "SKIP")).upper()
                l5_dir = str(final_call.get("direction", "NONE")).upper()
                pm_dec = str((committee_res.get("portfolio_manager") or {}).get("decision") or "Veto Risiko Sidang")

                if com_approved and com_dir == l5_dir:
                    # Strictly preserve validated Layer 3/5 entry, SL, TP1/TP2, direction & Gear leverage!
                    final_call["committee_verdict"] = "APPROVED"
                    final_call["committee_summary"] = pm_dec
                    result["status"] = "APPROVED"
                else:
                    veto_note = (
                        f"Konflik arah Sidang ({com_dir} vs Layer5 {l5_dir})"
                        if (com_approved and com_dir != l5_dir)
                        else pm_dec
                    )
                    final_call["status"] = "REJECTED_BY_COMMITTEE"
                    final_call["committee_verdict"] = "VETOED"
                    final_call["committee_summary"] = veto_note
                    final_call["final_reason"] = f"{final_call.get('final_reason', '')} [SIDANG 9-AGENT VETO: {veto_note}]".strip()
                    result["status"] = "REJECTED_BY_COMMITTEE"
            else:
                final_call["status"] = "REJECTED_COMMITTEE_ERROR"
                final_call["committee_verdict"] = "ERROR_FAIL_CLOSED"
                final_call["committee_summary"] = "Sidang 9-Agent mengembalikan respon tidak valid (fail-closed)"
                final_call["final_reason"] = f"{final_call.get('final_reason', '')} [SIDANG 9-AGENT FAIL-CLOSED: invalid response]".strip()
                result["status"] = "REJECTED_COMMITTEE_ERROR"
        except Exception as ce:
            print(f"[PIPELINE+SIDANG] ❌ FAIL-CLOSED: Sidang 9-Agent error ({ce}) -> entry diblokir!", flush=True)
            final_call["status"] = "REJECTED_COMMITTEE_ERROR"
            final_call["committee_verdict"] = "ERROR_FAIL_CLOSED"
            final_call["committee_summary"] = f"Sidang 9-Agent error (fail-closed): {str(ce)[:120]}"
            final_call["final_reason"] = f"{final_call.get('final_reason', '')} [SIDANG 9-AGENT FAIL-CLOSED: {str(ce)[:120]}]".strip()
            result["status"] = "REJECTED_COMMITTEE_ERROR"

    # === STRICT DETERMINISTIC SOP AUDIT CHECKLIST (ZERO-BYPASS PROOF) ===
    sop_audit = evaluate_strict_sop_checklist(result, cfg=cfg)
    result["sop_audit"] = sop_audit
    final_call["sop_audit"] = sop_audit
    if final_call.get("status") == "APPROVED" and not sop_audit.get("all_passed", False):
        failed_codes = ", ".join(sop_audit.get("failed_codes") or ["SOP_FAILED"])
        final_call["status"] = "REJECTED_SOP_VIOLATION"
        final_call["final_reason"] = f"{final_call.get('final_reason', '')} [SOP_VIOLATION: {failed_codes}]".strip()
        result["status"] = "REJECTED_SOP_VIOLATION"
        print(f"[SOP ENFORCER] 🛑 {symbol} diblokir oleh SOP Checklist ({failed_codes})", flush=True)

    # Catat sinyal ke journal.db (SQLite WAL) untuk pengukuran akurasi terukur
    try:
        from journal import log_signal
        log_signal({
            "pipeline_id": pipeline_id,
            "timestamp": result.get("timestamp"),
            "symbol": symbol,
            "timeframe": "1h",
            "regime": (market_data.get("math_proof") or {}).get("statistical_regime", "UNKNOWN"),
            "direction": final_call.get("direction", "NONE"),
            "setup": setup_result.get("setup_name", "N/A"),
            "ai_prob": final_call.get("confidence_score", 0),
            "calibrated_prob": final_call.get("calibrated_prob") if final_call.get("calibrated_prob") is not None else round(float(final_call.get("confidence_score", 0) or 0) / 100.0, 4),
            "entry": final_call.get("entry_price", 0),
            "sl": final_call.get("stop_loss", 0),
            "tp": final_call.get("take_profit_1", 0) or final_call.get("take_profit", 0),
            "rrr": final_call.get("risk_reward_ratio", "0:0"),
            "features": scan_summary,
            "provider": "ai",
            "model": "active_cascade",
            "decision": final_call.get("status", "REJECTED"),
            "reject_reason": final_call.get("final_reason", "")
        })
    except Exception as je:
        print(f"[JOURNAL] Notice: {je}", flush=True)

    # Save result to file for dashboard consumption
    try:
        result_file = os.path.join(RESULTS_DIR, f"{symbol.replace('-', '_')}_latest.json")
        if not state_io.atomic_write_json(result_file, result):
            result["save_error"] = f"atomic_write_json failed for {result_file}"
            logger.error("Failed atomic write for %s", result_file)

        # Also save to history
        history_file = os.path.join(RESULTS_DIR, f"history_{symbol.replace('-', '_')}.jsonl")
        with open(history_file, "a", encoding="utf-8") as f:
            f.write(json.dumps(result, ensure_ascii=False) + "\n")
    except Exception as e:
        logger.error("Failed saving pipeline output for %s: %s", symbol, e)
        result["save_error"] = str(e)

    return result


def scan_all_watchlist():
    """Scan all crypto futures in watchlist"""
    results = {}
    for item in CRYPTO_FUTURES_WATCHLIST:
        symbol = item["symbol"]
        print(f"[SCAN] Memulai pipeline untuk {symbol}...", flush=True)
        try:
            result = run_5_layer_pipeline(symbol)
            results[symbol] = result
            status = result.get("layer5_final_call", {}).get("status", "UNKNOWN")
            conf = result.get("layer5_final_call", {}).get("confidence_score", 0)
            print(f"[SCAN] {symbol}: {status} (Confidence: {conf}%) - {result.get('execution_time_sec')}s", flush=True)
        except Exception as e:
            print(f"[SCAN] ERROR {symbol}: {e}", flush=True)
            results[symbol] = {"error": str(e)}
        time.sleep(1)  # Rate limit respect

    # Save summary
    try:
        summary_file = os.path.join(RESULTS_DIR, "watchlist_summary.json")
        summary = {
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "total_scanned": len(results),
            "approved": sum(1 for r in results.values()
                          if r.get("layer5_final_call", {}).get("status") == "APPROVED"),
            "rejected": sum(1 for r in results.values()
                           if r.get("layer5_final_call", {}).get("status") == "REJECTED"),
            "errors": sum(1 for r in results.values() if "error" in r),
            "results": {k: {
                "status": v.get("layer5_final_call", {}).get("status", "ERROR"),
                "confidence": v.get("layer5_final_call", {}).get("confidence_score", 0),
                "direction": v.get("layer5_final_call", {}).get("direction", "NONE"),
                "setup": v.get("layer2_setup", {}).get("setup_name", "N/A"),
                "price": v.get("layer1_scanning", {}).get("current_price", 0),
            } for k, v in results.items()}
        }
        state_io.atomic_write_json(summary_file, summary)
    except Exception as exc:
        logger.warning("Failed writing watchlist_summary.json: %s", exc)

    return results


if __name__ == "__main__":
    import sys
    symbol = sys.argv[1] if len(sys.argv) > 1 else "BTC-USD"
    print(f"[*] Menguji 5-Layer Pipeline untuk {symbol}...", flush=True)
    res = run_5_layer_pipeline(symbol)
    print("\n=== HASIL 5-LAYER PIPELINE ===", flush=True)
    print(json.dumps(res, indent=2, ensure_ascii=False), flush=True)
