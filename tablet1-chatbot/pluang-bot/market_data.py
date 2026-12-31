"""
=============================================================
CRYPTO FUTURES MARKET DATA ENGINE v2.0 - FULL UNIVERSE SCANNER
=============================================================
Advanced Technical Analysis: RSI, EMA, MACD, Bollinger Bands,
ATR, Volume Profile, Support/Resistance, Funding Rate

UPGRADE v2.0:
- Dynamically fetches ALL Binance USDT Perpetual Futures (~200+ pairs)
- Smart Prioritization: ranks by volume, volatility, and momentum
- Currency Conversion: USD <-> IDR real-time
- Faster parallel-ready data fetching
=============================================================
"""
import requests
import logging
import math
import json
import os
import threading
import time
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor, as_completed
import socket

logger = logging.getLogger(__name__)

# ---------------------------------------------------------
# T9.2: ISP DNS Poisoning / DPI Bypass via TTL-Cached DoH
# ---------------------------------------------------------
_orig_getaddrinfo = socket.getaddrinfo
_dns_cache = {}
_dns_lock = threading.Lock()
_DNS_TTL_SEC = 600
_POISON_IP_PREFIXES = ("202.3.", "36.86.", "114.127.", "127.", "0.")
_REAL_REQUESTS_GET = requests.get
_PUBLIC_SESSION = requests.Session()
try:
    from requests.adapters import HTTPAdapter as _MD_HTTPAdapter
    _md_adapter = _MD_HTTPAdapter(pool_connections=32, pool_maxsize=32, max_retries=0)
    _PUBLIC_SESSION.mount("https://", _md_adapter)
    _PUBLIC_SESSION.mount("http://", _md_adapter)
except Exception:
    pass

_BINANCE_STATIC_IPS = {
    "fapi.binance.com": "65.8.76.49",
    "fapi1.binance.com": "65.8.76.14",
    "fapi2.binance.com": "65.8.76.6",
    "fapi4.binance.com": "65.8.76.51",
    "api.binance.com": "65.8.76.49",
}

_MARKET_RATE_LIMIT_UNTIL = 0.0
_MARKET_RATE_LIMIT_STREAK = 0
_MARKET_RATE_LIMIT_LOCK = threading.Lock()


def _parse_retry_after_sec(headers) -> float | None:
    if not headers:
        return None
    try:
        val = headers.get("Retry-After")
        if val is None:
            val = headers.get("retry-after")
    except Exception:
        return None
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        f = float(val)
        return max(0.0, min(f, 600.0)) if math.isfinite(f) else None
    if isinstance(val, str):
        try:
            f = float(val.strip())
            return max(0.0, min(f, 600.0)) if math.isfinite(f) else None
        except ValueError:
            return None
    return None


def _public_get(url: str, timeout=8.0, headers: dict = None):
    """
    Execute TLS-verified HTTP GET for public market data while respecting 429/418 cooldowns.
    Returns `(resp_or_None, rate_limited: bool)`.
    """
    global _MARKET_RATE_LIMIT_UNTIL, _MARKET_RATE_LIMIT_STREAK
    now = time.time()
    with _MARKET_RATE_LIMIT_LOCK:
        if _MARKET_RATE_LIMIT_UNTIL > 0 and (_MARKET_RATE_LIMIT_UNTIL - now) > 3600.0:
            # Guard against mocked past clocks in unit tests
            _MARKET_RATE_LIMIT_UNTIL = 0.0
            _MARKET_RATE_LIMIT_STREAK = 0
        if now < _MARKET_RATE_LIMIT_UNTIL:
            logger.warning(
                "Market data 429/418 cooldown active (%.1fs left); skipping %s",
                _MARKET_RATE_LIMIT_UNTIL - now,
                url,
            )
            return None, True

    kw = {"timeout": timeout, "verify": True}
    if headers:
        kw["headers"] = headers
    use_pool = (requests.get is _REAL_REQUESTS_GET)
    try:
        resp = _PUBLIC_SESSION.get(url, **kw) if use_pool else requests.get(url, **kw)
    except requests.exceptions.ConnectionError:
        if not use_pool:
            raise
        # Auto-heal transient Termux/ISP NewConnectionError: evict cached DNS for host and retry once on fresh socket
        try:
            _host = str(url).replace("https://", "").replace("http://", "").split("/")[0].lower()
            with _dns_lock:
                _dns_cache.pop(_host, None)
        except Exception:
            pass
        time.sleep(0.3)
        resp = _PUBLIC_SESSION.get(url, **kw)
    status = int(getattr(resp, "status_code", 0) or 0)
    resp_headers = getattr(resp, "headers", None)

    if status in (429, 418):
        ra = _parse_retry_after_sec(resp_headers)
        with _MARKET_RATE_LIMIT_LOCK:
            streak = _MARKET_RATE_LIMIT_STREAK
            _MARKET_RATE_LIMIT_STREAK = min(streak + 1, 6)
            if ra is not None and ra > 0:
                wait_sec = float(ra)
            else:
                base = 60.0 if status == 418 else 5.0
                wait_sec = min(300.0, base * (2 ** min(streak, 5)))
            _MARKET_RATE_LIMIT_UNTIL = time.time() + wait_sec
        logger.warning("Public market data HTTP %s on %s; backing off %.1fs", status, url, wait_sec)
        return resp, True

    if status == 200:
        with _MARKET_RATE_LIMIT_LOCK:
            _MARKET_RATE_LIMIT_STREAK = 0
            _MARKET_RATE_LIMIT_UNTIL = 0.0

    return resp, False


def _resolve_doh(domain: str):
    now = time.time()
    with _dns_lock:
        cached = _dns_cache.get(domain)
        if cached and cached[1] > now:
            return cached[0]
    for doh_url in [
        f"https://1.1.1.1/dns-query?name={domain}&type=A",
        f"https://1.0.0.1/dns-query?name={domain}&type=A",
        f"https://8.8.8.8/resolve?name={domain}&type=A",
        f"https://dns.google/resolve?name={domain}&type=A",
    ]:
        try:
            r = requests.get(doh_url, headers={"accept": "application/dns-json"}, timeout=2.5, verify=True)
            data = r.json()
            ips = [ans["data"] for ans in data.get("Answer", []) if ans.get("type") == 1]
            for ip in ips:
                ip_s = str(ip or "").strip()
                if ip_s and not ip_s.startswith(_POISON_IP_PREFIXES):
                    with _dns_lock:
                        _dns_cache[domain] = (ip_s, now + _DNS_TTL_SEC)
                    return ip_s
        except Exception as exc:
            logger.debug("DoH lookup failed for %s via %s: %s", domain, doh_url, exc)
            continue
    fallback_ip = _BINANCE_STATIC_IPS.get(domain)
    if fallback_ip:
        with _dns_lock:
            _dns_cache[domain] = (fallback_ip, now + _DNS_TTL_SEC)
        return fallback_ip
    # M14 Fix: Never cache REST static IP (65.8.76.49) for WS/testnet domains
    return None

def _custom_getaddrinfo(host, port, family=0, type=0, proto=0, flags=0):
    if isinstance(host, str) and ("binance" in host.lower()):
        ip = _resolve_doh(host)
        if ip:
            return _orig_getaddrinfo(ip, port, socket.AF_INET, type, proto, flags)
    return _orig_getaddrinfo(host, port, family, type, proto, flags)

socket.getaddrinfo = _custom_getaddrinfo

try:
    from quant_factors import evaluate_all_quant_factors
except ImportError:
    evaluate_all_quant_factors = None

# ===================================================================
# UNIVERSAL SYMBOL NORMALIZATION
# ===================================================================
K1000_COINS = {
    "PEPE": "1000PEPEUSDT",
    "SHIB": "1000SHIBUSDT",
    "BONK": "1000BONKUSDT",
    "FLOKI": "1000FLOKIUSDT",
    "LUNC": "1000LUNCUSDT",
    "SATS": "1000SATSUSDT",
    "RATS": "1000RATSUSDT",
    "CAT": "1000CATUSDT",
    "MOG": "1000000MOGUSDT",
    "CHEEMS": "1000000CHEEMSUSDT",
}

def normalize_symbol_to_pair(symbol: str) -> str:
    """
    Convert any symbol format (BTC, btc, BTC-USD, BTCUSDT, pepe, PEPE, 1000pepe)
    into the exact Binance USDT Perpetual Futures pair name.
    """
    if not symbol:
        return "BTCUSDT"
    s = str(symbol).upper().strip().replace("-USD", "").replace("USDT", "")
    if s in K1000_COINS:
        return K1000_COINS[s]
    if s.startswith("1000") and s[4:] in K1000_COINS:
        return s + "USDT"
    return s + "USDT"


# T0.7: Known minimum notional & blacklist rules for pre-AI eligibility check
KNOWN_MIN_NOTIONAL = {
    "BTCUSDT": 100.0,
    "ETHUSDT": 20.0,
    "BNBUSDT": 10.0,
}
BLACKLIST_PREFIXES = ("AXTIB", "SNDKB", "SOXLB", "TSLAB", "NVDA", "AAPL", "GOOG", "MSFT", "AMZN", "BTCDOM", "DEFI")


def filter_eligible_symbols(
    symbols: list,
    available_balance_usdt: float,
    leverage: int = 20,
    sizing_mode: str = "ALL_IN",
    all_in_fraction: float = 0.95,
    balance_fraction: float = None,
    exchange_filters: dict = None,
    exchange_info_map: dict = None,
) -> tuple:
    """
    T0.7: Pre-check symbol capital & liquidity eligibility BEFORE calling AI.
    Eliminates symbols whose minNotional exceeds account purchasing power (e.g. BTCUSDT $50 when balance is $1.32 -> $25 max notional).
    Returns (eligible_list, skipped_records).
    """
    frac = float(balance_fraction) if balance_fraction is not None else float(all_in_fraction)
    ex_map = exchange_info_map if exchange_info_map is not None else exchange_filters
    eff_balance = max(0.0, float(available_balance_usdt))
    max_notional = eff_balance * frac * int(leverage)
    eligible = []
    skipped = []

    for item in symbols:
        sym_raw = item.get("pair") or item.get("symbol") if isinstance(item, dict) else str(item)
        pair = normalize_symbol_to_pair(sym_raw)
        base = pair.replace("USDT", "")

        # 1. Blacklist / non-standard symbols
        if len(base) <= 1 or any(pair.startswith(bp) for bp in BLACKLIST_PREFIXES):
            skipped.append({"symbol": pair, "skip_reason": "SKIP_NON_STANDARD_OR_ILLIQUID"})
            continue

        # 2. Check minNotional (honor item-level exchange filter metadata + ex_map)
        min_not = KNOWN_MIN_NOTIONAL.get(pair, 5.0)
        if isinstance(item, dict) and item.get("minNotional") is not None:
            try:
                min_not = max(min_not, float(item.get("minNotional") or 5.0))
            except (TypeError, ValueError):
                pass
        if ex_map and pair in ex_map:
            min_not = max(min_not, float(ex_map[pair].get("minNotional", 5.0)))
            if ex_map[pair].get("status", "TRADING") != "TRADING":
                skipped.append({"symbol": pair, "skip_reason": "SKIP_NOT_TRADING"})
                continue

        if max_notional < min_not * 1.04:
            skipped.append({
                "symbol": pair,
                "skip_reason": f"SKIP_MIN_NOTIONAL (max_notional=${max_notional:.2f} < required=${min_not * 1.04:.2f})",
                "min_notional": min_not,
                "max_notional": round(max_notional, 2),
            })
            continue

        # 2b. Check minQty notional capacity (from ex_map OR item-level metadata)
        min_qty = 0.0
        if ex_map and pair in ex_map:
            min_qty = float(ex_map[pair].get("minQty", 0.0) or 0.0)
        elif isinstance(item, dict) and item.get("minQty") is not None:
            try:
                min_qty = float(item.get("minQty") or 0.0)
            except (TypeError, ValueError):
                min_qty = 0.0
        last_price = (
            float(item.get("price") or item.get("lastPrice") or item.get("last_price") or 0.0)
            if isinstance(item, dict)
            else 0.0
        )
        if min_qty > 0 and last_price > 0 and (min_qty * last_price) > max_notional:
            skipped.append({
                "symbol": pair,
                "skip_reason": f"SKIP_MIN_QTY (minQty*price=${min_qty * last_price:.2f} > max_notional=${max_notional:.2f})",
                "min_notional": min_not,
                "max_notional": round(max_notional, 2),
            })
            continue

        # 3. Check 24h volume if provided in item dict
        if isinstance(item, dict):
            if "quoteVolume" in item:
                if float(item.get("quoteVolume", 0) or 0) < 15_000_000:
                    skipped.append({"symbol": pair, "skip_reason": "SKIP_LOW_24H_VOLUME"})
                    continue
            elif "volume_24h_usd" in item and float(item.get("volume_24h_usd", 0) or 0) > 0:
                if float(item.get("volume_24h_usd", 0) or 0) < 15_000_000:
                    skipped.append({"symbol": pair, "skip_reason": "SKIP_LOW_24H_VOLUME"})
                    continue

        eligible.append(item)

    return eligible, skipped

# ===================================================================
# STATIC CORE UNIVERSE (INSTANT FALLBACK / BOOTSTRAP)
# ===================================================================
STATIC_CORE_UNIVERSE = [
    {"symbol": "BTC-USD", "name": "Bitcoin", "pair": "BTCUSDT", "base_asset": "BTC", "leverage_max": 20, "tier": "T1_MEGA"},
    {"symbol": "ETH-USD", "name": "Ethereum", "pair": "ETHUSDT", "base_asset": "ETH", "leverage_max": 20, "tier": "T1_MEGA"},
    {"symbol": "SOL-USD", "name": "Solana", "pair": "SOLUSDT", "base_asset": "SOL", "leverage_max": 15, "tier": "T2_LARGE"},
    {"symbol": "BNB-USD", "name": "BNB", "pair": "BNBUSDT", "base_asset": "BNB", "leverage_max": 15, "tier": "T2_LARGE"},
    {"symbol": "XRP-USD", "name": "Ripple", "pair": "XRPUSDT", "base_asset": "XRP", "leverage_max": 15, "tier": "T2_LARGE"},
    {"symbol": "DOGE-USD", "name": "Dogecoin", "pair": "DOGEUSDT", "base_asset": "DOGE", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "SUI-USD", "name": "Sui", "pair": "SUIUSDT", "base_asset": "SUI", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "ADA-USD", "name": "Cardano", "pair": "ADAUSDT", "base_asset": "ADA", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "AVAX-USD", "name": "Avalanche", "pair": "AVAXUSDT", "base_asset": "AVAX", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "LINK-USD", "name": "Chainlink", "pair": "LINKUSDT", "base_asset": "LINK", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "NEAR-USD", "name": "NEAR", "pair": "NEARUSDT", "base_asset": "NEAR", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "APT-USD", "name": "Aptos", "pair": "APTUSDT", "base_asset": "APT", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "ARB-USD", "name": "Arbitrum", "pair": "ARBUSDT", "base_asset": "ARB", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "OP-USD", "name": "Optimism", "pair": "OPUSDT", "base_asset": "OP", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "INJ-USD", "name": "Injective", "pair": "INJUSDT", "base_asset": "INJ", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "AAVE-USD", "name": "Aave", "pair": "AAVEUSDT", "base_asset": "AAVE", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "1000PEPE-USD", "name": "Pepe (1000x)", "pair": "1000PEPEUSDT", "base_asset": "1000PEPE", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "1000SHIB-USD", "name": "Shiba (1000x)", "pair": "1000SHIBUSDT", "base_asset": "1000SHIB", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "1000BONK-USD", "name": "Bonk (1000x)", "pair": "1000BONKUSDT", "base_asset": "1000BONK", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "1000FLOKI-USD", "name": "Floki (1000x)", "pair": "1000FLOKIUSDT", "base_asset": "1000FLOKI", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "WIF-USD", "name": "dogwifhat", "pair": "WIFUSDT", "base_asset": "WIF", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "ZEC-USD", "name": "Zcash", "pair": "ZECUSDT", "base_asset": "ZEC", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "WLD-USD", "name": "Worldcoin", "pair": "WLDUSDT", "base_asset": "WLD", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "HYPE-USD", "name": "Hyperliquid", "pair": "HYPEUSDT", "base_asset": "HYPE", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "ENA-USD", "name": "Ethena", "pair": "ENAUSDT", "base_asset": "ENA", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "ONDO-USD", "name": "Ondo", "pair": "ONDOUSDT", "base_asset": "ONDO", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "TAO-USD", "name": "Bittensor", "pair": "TAOUSDT", "base_asset": "TAO", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "STRK-USD", "name": "Starknet", "pair": "STRKUSDT", "base_asset": "STRK", "leverage_max": 10, "tier": "T3_MID"},
    {"symbol": "PUMP-USD", "name": "Pump", "pair": "PUMPUSDT", "base_asset": "PUMP", "leverage_max": 5, "tier": "T4_MEME"},
    {"symbol": "DOT-USD", "name": "Polkadot", "pair": "DOTUSDT", "base_asset": "DOT", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "LTC-USD", "name": "Litecoin", "pair": "LTCUSDT", "base_asset": "LTC", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "BCH-USD", "name": "Bitcoin Cash", "pair": "BCHUSDT", "base_asset": "BCH", "leverage_max": 10, "tier": "T2_LARGE"},
    {"symbol": "TRX-USD", "name": "TRON", "pair": "TRXUSDT", "base_asset": "TRX", "leverage_max": 20, "tier": "T2_LARGE"},
    {"symbol": "RENDER-USD", "name": "Render", "pair": "RENDERUSDT", "base_asset": "RENDER", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "FET-USD", "name": "Artificial Superintelligence", "pair": "FETUSDT", "base_asset": "FET", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "TIA-USD", "name": "Celestia", "pair": "TIAUSDT", "base_asset": "TIA", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "SEI-USD", "name": "Sei Network", "pair": "SEIUSDT", "base_asset": "SEI", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "ATOM-USD", "name": "Cosmos", "pair": "ATOMUSDT", "base_asset": "ATOM", "leverage_max": 20, "tier": "T2_LARGE"},
    {"symbol": "FTM-USD", "name": "Fantom", "pair": "FTMUSDT", "base_asset": "FTM", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "ALGO-USD", "name": "Algorand", "pair": "ALGOUSDT", "base_asset": "ALGO", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "ICP-USD", "name": "Internet Computer", "pair": "ICPUSDT", "base_asset": "ICP", "leverage_max": 20, "tier": "T2_LARGE"},
    {"symbol": "POL-USD", "name": "Polygon Ecosystem", "pair": "POLUSDT", "base_asset": "POL", "leverage_max": 20, "tier": "T2_LARGE"},
    {"symbol": "STX-USD", "name": "Stacks", "pair": "STXUSDT", "base_asset": "STX", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "CRV-USD", "name": "Curve DAO", "pair": "CRVUSDT", "base_asset": "CRV", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "JUP-USD", "name": "Jupiter", "pair": "JUPUSDT", "base_asset": "JUP", "leverage_max": 20, "tier": "T3_MID"},
    {"symbol": "PYTH-USD", "name": "Pyth Network", "pair": "PYTHUSDT", "base_asset": "PYTH", "leverage_max": 20, "tier": "T3_MID"},
]

# Universe alias
BINANCE_FUTURES_UNIVERSE = STATIC_CORE_UNIVERSE
CRYPTO_FUTURES_WATCHLIST = STATIC_CORE_UNIVERSE

# Cache for dynamic universe
_DYNAMIC_UNIVERSE_CACHE = {"data": [], "last_fetch": 0, "ttl": 600}  # 10 min cache
_FX_RATE_CACHE = {"usd_idr": 16000, "last_fetch": 0, "ttl": 600}     # 10 min cache

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ===================================================================
# CURRENCY CONVERSION ENGINE
# ===================================================================
def get_usd_idr_rate():
    """Get real-time USD/IDR exchange rate"""
    now = time.time()
    if now - _FX_RATE_CACHE["last_fetch"] < _FX_RATE_CACHE["ttl"]:
        return _FX_RATE_CACHE["usd_idr"]

    sources = [
        ("https://api.exchangerate-api.com/v4/latest/USD", lambda d: d["rates"]["IDR"]),
        ("https://open.er-api.com/v6/latest/USD", lambda d: d["rates"]["IDR"]),
    ]

    for url, extractor in sources:
        try:
            r = requests.get(url, timeout=5, verify=True)
            if r.status_code == 200:
                rate = extractor(r.json())
                _FX_RATE_CACHE["usd_idr"] = rate
                _FX_RATE_CACHE["last_fetch"] = now
                return rate
        except Exception as exc:
            logger.debug("FX source failed (%s): %s", url, exc)
            continue

    return _FX_RATE_CACHE["usd_idr"]


def convert_usd_to_idr(usd_amount):
    """Convert USD to IDR"""
    rate = get_usd_idr_rate()
    return round(usd_amount * rate, 2)


def convert_idr_to_usd(idr_amount):
    """Convert IDR to USD"""
    rate = get_usd_idr_rate()
    return round(idr_amount / rate, 6) if rate else 0


def get_fx_info():
    """Get full FX info"""
    rate = get_usd_idr_rate()
    return {
        "usd_idr": rate,
        "idr_usd": round(1 / rate, 8) if rate else 0,
        "example_50k_idr_in_usd": convert_idr_to_usd(50000),
        "example_1_usd_in_idr": rate,
        "source": "exchangerate-api",
        "cached": time.time() - _FX_RATE_CACHE["last_fetch"] < _FX_RATE_CACHE["ttl"]
    }

# ===================================================================
# DYNAMIC UNIVERSE: FETCH ALL BINANCE USDT PERPETUAL FUTURES (500+ COINS)
# ===================================================================
def fetch_all_binance_futures_pairs():
    """
    Dynamically fetch ALL active USDT Perpetual Futures pairs from Binance Futures API.
    Retrieves full specifications, lot sizes, tick sizes, 24h volumes, and prices.
    Returns complete 500+ coin universe.
    """
    now = time.time()
    if now - _DYNAMIC_UNIVERSE_CACHE["last_fetch"] < _DYNAMIC_UNIVERSE_CACHE["ttl"] and _DYNAMIC_UNIVERSE_CACHE["data"]:
        return _DYNAMIC_UNIVERSE_CACHE["data"]

    endpoints = [
        "https://fapi.binance.com",
        "https://fapi1.binance.com",
        "https://fapi2.binance.com",
        "https://fapi4.binance.com",
    ]

    symbols_raw = None
    for base in endpoints:
        try:
            url = f"{base}/fapi/v1/exchangeInfo"
            resp, rate_limited = _public_get(url, timeout=10)
            if rate_limited:
                break
            if resp is not None and resp.status_code == 200:
                data = resp.json()
                if isinstance(data, dict) and "symbols" in data:
                    symbols_raw = [
                        s for s in data["symbols"]
                        if s.get("contractType") == "PERPETUAL"
                        and s.get("quoteAsset") == "USDT"
                        and s.get("status") == "TRADING"
                    ]
                    break
        except Exception as exc:
            logger.warning("exchangeInfo fetch failed (%s): %s", base, exc)
            continue

    if not symbols_raw:
        return _DYNAMIC_UNIVERSE_CACHE["data"] or list(STATIC_CORE_UNIVERSE)

    # Fetch 24hr tickers for live volume and price action
    ticker_map = {}
    for base in endpoints:
        try:
            url = f"{base}/fapi/v1/ticker/24hr"
            t_resp, rate_limited = _public_get(url, timeout=10)
            if rate_limited:
                break
            if t_resp is not None and t_resp.status_code == 200:
                t_list = t_resp.json()
                if isinstance(t_list, list):
                    for t in t_list:
                        sym = t.get("symbol")
                        if sym:
                            ticker_map[sym] = t
                    break
        except Exception as exc:
            logger.warning("24hr ticker fetch failed (%s): %s", base, exc)
            continue

    all_pairs = []
    for s in symbols_raw:
        pair = s.get("symbol", "")
        pair_upper = pair.upper()

        # Exclude non-ASCII, index baskets, dominance, tokenized assets, and quarterly delivery futures
        if (not pair_upper.isascii()) or \
           any(pair_upper.endswith(ex) for ex in ("DOMUSDT", "_PERP", "DEFUSDT")) or \
           pair_upper in ("DEFIUSDT", "FOOTBALLUSDT", "BLUEBIRDUSDT") or \
           (len(pair_upper) > 6 and pair_upper[-6:].isdigit()):
            continue

        base_asset = s.get("baseAsset", pair.replace("USDT", ""))
        lot = next((f for f in s.get("filters", []) if f["filterType"] == "LOT_SIZE"), {})
        p_filt = next((f for f in s.get("filters", []) if f["filterType"] == "PRICE_FILTER"), {})
        min_not = next((f for f in s.get("filters", []) if f["filterType"] == "MIN_NOTIONAL"), {})

        tk = ticker_map.get(pair, {})
        vol_usd = float(tk.get("quoteVolume", 0) or 0)
        last_p = float(tk.get("lastPrice", 0) or 0)
        change_24h = float(tk.get("priceChangePercent", 0) or 0)
        high_24h = float(tk.get("highPrice", 0) or 0)
        low_24h = float(tk.get("lowPrice", 0) or 0)

        # High-Liquidity Filter for 20x Leverage Safety:
        # Require >= $15M 24h volume for general altcoins, except CORE major coins
        is_core = pair_upper in ("BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "DOGEUSDT", "ADAUSDT", "AVAXUSDT", "LINKUSDT", "DOTUSDT", "SUIUSDT", "NEARUSDT")
        if not is_core and vol_usd < 15_000_000:
            continue

        # Categorize tier
        if pair in ("BTCUSDT", "ETHUSDT"):
            tier = "T1_MEGA"
            lev_max = 20
        elif vol_usd > 100_000_000:
            tier = "T2_LARGE"
            lev_max = 15
        elif pair.startswith("1000") or "PEPE" in pair or "DOGE" in pair or "MEME" in pair:
            tier = "T4_MEME"
            lev_max = 5
        elif vol_usd > 20_000_000:
            tier = "T3_MID"
            lev_max = 10
        else:
            tier = "T5_EXTENDED"
            lev_max = 10

        all_pairs.append({
            "symbol": f"{base_asset}-USD",
            "name": base_asset,
            "pair": pair,
            "base_asset": base_asset,
            "quote_asset": "USDT",
            "tier": tier,
            "leverage_max": lev_max,
            "last_price": last_p,
            "price_change_24h_pct": change_24h,
            "volume_24h_usd": vol_usd,
            "high_24h": high_24h,
            "low_24h": low_24h,
            "quantityPrecision": s.get("quantityPrecision", 3),
            "pricePrecision": s.get("pricePrecision", 2),
            "stepSize": float(lot.get("stepSize", 0.001)),
            "minQty": float(lot.get("minQty", 0.001)),
            "tickSize": float(p_filt.get("tickSize", 0.01)),
            "minNotional": float(min_not.get("notional", 5.0))
        })

    # Sort descending by volume
    all_pairs.sort(key=lambda x: x["volume_24h_usd"], reverse=True)

    if len(all_pairs) >= 15:
        _DYNAMIC_UNIVERSE_CACHE["data"] = all_pairs
        _DYNAMIC_UNIVERSE_CACHE["last_fetch"] = now
        return all_pairs

    return _DYNAMIC_UNIVERSE_CACHE["data"] or list(STATIC_CORE_UNIVERSE)


def get_full_universe():
    """Get the complete universe of ALL tradeable Binance USDT Perpetual Futures (500+ coins)"""
    return fetch_all_binance_futures_pairs()


# ===================================================================
# SMART PRIORITIZATION: RANK BY MOVERS & OPPORTUNITY
# ===================================================================
def get_binance_24h_tickers():
    """Get 24h ticker data for ALL Binance Futures pairs at once (1 API call)."""
    endpoints = [
        "https://fapi.binance.com/fapi/v1/ticker/24hr",
        "https://fapi1.binance.com/fapi/v1/ticker/24hr",
        "https://fapi2.binance.com/fapi/v1/ticker/24hr",
        "https://fapi4.binance.com/fapi/v1/ticker/24hr",
    ]
    for url in endpoints:
        try:
            resp, rate_limited = _public_get(url, timeout=8)
            if rate_limited:
                break
            if resp is not None and resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list) and len(data) > 0:
                    return data
        except Exception as exc:
            logger.warning("get_binance_24h_tickers failed (%s): %s", url, exc)
            continue
    return []


_PREMIUM_INDEX_CACHE = {"data": {}, "last_fetch": 0.0, "ttl": 60.0}


def get_binance_premium_index_bulk():
    """
    Feature #4 / C6 Fix: Fetch bulk funding rates & mark prices for ALL Binance Futures pairs
    in 1 lightweight call (60s TTL cache). Returns dict[pair -> {lastFundingRate, markPrice, ...}].
    """
    now = time.time()
    if _PREMIUM_INDEX_CACHE["data"] and (now - _PREMIUM_INDEX_CACHE["last_fetch"] < _PREMIUM_INDEX_CACHE["ttl"]):
        return _PREMIUM_INDEX_CACHE["data"]

    endpoints = [
        "https://fapi.binance.com/fapi/v1/premiumIndex",
        "https://fapi1.binance.com/fapi/v1/premiumIndex",
        "https://fapi2.binance.com/fapi/v1/premiumIndex",
    ]
    for url in endpoints:
        try:
            resp, rate_limited = _public_get(url, timeout=6)
            if rate_limited:
                break
            if resp is not None and resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list) and data:
                    pmap = {
                        str(item.get("symbol", "")).upper(): item
                        for item in data
                        if isinstance(item, dict) and str(item.get("symbol", "")).endswith("USDT")
                    }
                    if pmap:
                        _PREMIUM_INDEX_CACHE["data"] = pmap
                        _PREMIUM_INDEX_CACHE["last_fetch"] = now
                        return pmap
        except Exception as exc:
            logger.debug("get_binance_premium_index_bulk failed (%s): %s", url, exc)
            continue
    return _PREMIUM_INDEX_CACHE["data"] or {}


def rank_universe_by_opportunity():
    """
    Rank ALL crypto futures in Binance universe by trading opportunity score.
    Considers 500+ active pairs, prioritizing by:
    - 24h Absolute Volatility / Momentum
    - Liquidity / Institutional Volume
    - High-Low Range expansion
    - Bulk premiumIndex funding rate (crowded squeeze detection)
    """
    universe = get_full_universe()
    tickers = get_binance_24h_tickers()
    
    if not tickers:
        return universe

    ticker_map = {t["symbol"]: t for t in tickers if t.get("symbol", "").endswith("USDT")}
    prem_map = {}
    try:
        prem_map = get_binance_premium_index_bulk()
    except Exception:
        prem_map = {}

    ranked = []
    for coin in universe:
        pair = coin["pair"]
        t = ticker_map.get(pair)
        if not t:
            # Use cached metrics from coin object
            vol_usd = coin.get("volume_24h_usd", 0)
            change = coin.get("price_change_24h_pct", 0)
            last_p = coin.get("last_price", 0)
            high = coin.get("high_24h", last_p)
            low = coin.get("low_24h", last_p)
        else:
            vol_usd = float(t.get("quoteVolume", 0) or 0)
            change = float(t.get("priceChangePercent", 0) or 0)
            last_p = float(t.get("lastPrice", 0) or 0)
            high = float(t.get("highPrice", 0) or 0)
            low = float(t.get("lowPrice", 0) or 0)

        # Skip extremely illiquid pairs below $100K daily volume
        if vol_usd < 100_000:
            continue

        high_low_range = ((high - low) / low * 100) if low > 0 else 0
        abs_change = abs(change)

        # Feature #4: Attach live bulk funding rate from /fapi/v1/premiumIndex
        prem = prem_map.get(str(pair).upper()) or {}
        fr_raw = float(prem.get("lastFundingRate", coin.get("funding_rate_raw", 0.0)) or 0.0)
        fr_pct = round(fr_raw * 100.0, 4)

        # Opportunity score components:
        # 1. Volume score (log scale, rewards high liquidity)
        vol_score = min(math.log10(max(vol_usd, 1)) * 1.0, 10.0)
        # 2. Volatility score (rewards actionable moves)
        change_score = min(abs_change / 2.0, 10.0)
        # 3. High-Low range score
        range_score = min(high_low_range / 3.0, 10.0)

        opp_score = (vol_score * 0.35) + (change_score * 0.40) + (range_score * 0.25)
        if abs(fr_raw) >= 0.0003:
            opp_score += 0.35  # Slight boost for crowded funding squeeze candidates

        # Tiny liquidity anchor tie-breaker so high-volatility alts are never drowned out by flat majors
        if pair in ("BTCUSDT", "ETHUSDT", "SOLUSDT"):
            opp_score += 0.20

        c_copy = dict(coin)
        c_copy.update({
            "volume_24h_usd": vol_usd,
            "price_change_24h_pct": change,
            "last_price": last_p,
            "high_24h": high,
            "low_24h": low,
            "high_low_range_pct": round(high_low_range, 2),
            "lastFundingRate": fr_raw,
            "funding_rate_raw": fr_raw,
            "funding_rate": fr_pct,
            "funding_rate_pct": fr_pct,
            "opportunity_score": round(opp_score, 3),
            "volume_rank": "HIGH" if vol_usd > 100_000_000 else ("MEDIUM" if vol_usd > 10_000_000 else "LOW")
        })
        ranked.append(c_copy)

    ranked.sort(key=lambda x: x.get("opportunity_score", 0), reverse=True)
    return ranked


def get_top_movers(limit=50):
    """Get top N coins ranked by trading opportunity"""
    all_ranked = rank_universe_by_opportunity()
    return all_ranked[:limit]


def get_universe_summary():
    """Get a quick summary of the entire crypto futures universe"""
    all_ranked = rank_universe_by_opportunity()
    
    gainers = sorted([c for c in all_ranked if c.get("price_change_24h_pct", 0) > 0],
                     key=lambda x: x["price_change_24h_pct"], reverse=True)[:10]
    losers = sorted([c for c in all_ranked if c.get("price_change_24h_pct", 0) < 0],
                    key=lambda x: x["price_change_24h_pct"])[:10]
    
    total_vol = sum(c.get("volume_24h_usd", 0) for c in all_ranked)
    
    return {
        "total_pairs": len(all_ranked),
        "total_volume_24h_usd": total_vol,
        "total_volume_24h_idr": convert_usd_to_idr(total_vol),
        "top_10_gainers": [{"symbol": c["pair"], "change": c["price_change_24h_pct"]} for c in gainers],
        "top_10_losers": [{"symbol": c["pair"], "change": c["price_change_24h_pct"]} for c in losers],
        "top_by_volume": [{"symbol": c["pair"], "vol": c["volume_24h_usd"]} for c in all_ranked[:10]],
        "usd_idr_rate": get_usd_idr_rate(),
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    }


# ===================================================================
# TECHNICAL ANALYSIS FUNCTIONS
# ===================================================================
def calculate_rsi(prices, period=14):
    """Wilder's Smoothed RSI"""
    if len(prices) < period + 1:
        return 50.0
    gains, losses = [], []
    for i in range(1, len(prices)):
        diff = prices[i] - prices[i - 1]
        gains.append(max(diff, 0))
        losses.append(max(-diff, 0))

    avg_gain = sum(gains[:period]) / period
    avg_loss = sum(losses[:period]) / period

    for i in range(period, len(gains)):
        avg_gain = (avg_gain * (period - 1) + gains[i]) / period
        avg_loss = (avg_loss * (period - 1) + losses[i]) / period

    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return round(100.0 - (100.0 / (1.0 + rs)), 2)


def calculate_ema(prices, period):
    """Exponential Moving Average"""
    if len(prices) < period:
        return prices[-1] if prices else 0
    multiplier = 2 / (period + 1)
    ema = sum(prices[:period]) / period
    for p in prices[period:]:
        ema = (p - ema) * multiplier + ema
    return round(ema, 6)


def calculate_sma(prices, period):
    """Simple Moving Average"""
    if len(prices) < period:
        return sum(prices) / len(prices) if prices else 0
    return sum(prices[-period:]) / period


def calculate_macd(prices, fast=12, slow=26, signal=9):
    """MACD Line, Signal Line, Histogram"""
    if len(prices) < slow + signal:
        return {"macd_line": 0, "signal_line": 0, "histogram": 0, "trend": "NEUTRAL"}

    ema_fast_val = calculate_ema(prices, fast)
    ema_slow_val = calculate_ema(prices, slow)
    macd_line = ema_fast_val - ema_slow_val

    # Calculate MACD values for signal line
    macd_values = []
    for i in range(slow, len(prices)):
        subset = prices[:i + 1]
        ef = calculate_ema(subset, fast)
        es = calculate_ema(subset, slow)
        macd_values.append(ef - es)

    signal_line = calculate_ema(macd_values, signal) if len(macd_values) >= signal else macd_line
    histogram = macd_line - signal_line

    trend = "BULLISH" if histogram > 0 else "BEARISH"
    if abs(histogram) < abs(macd_line) * 0.1:
        trend = "CONVERGING"

    return {
        "macd_line": round(macd_line, 6),
        "signal_line": round(signal_line, 6),
        "histogram": round(histogram, 6),
        "trend": trend
    }


def calculate_bollinger_bands(prices, period=20, std_dev=2):
    """Bollinger Bands: Upper, Middle (SMA), Lower, Width, %B"""
    if len(prices) < period:
        p = prices[-1] if prices else 0
        return {"upper": p, "middle": p, "lower": p, "width": 0, "percent_b": 50, "squeeze": False}

    sma = calculate_sma(prices, period)
    recent = prices[-period:]
    variance = sum((x - sma) ** 2 for x in recent) / period
    std = math.sqrt(variance)

    upper = sma + std_dev * std
    lower = sma - std_dev * std
    width = ((upper - lower) / sma) * 100 if sma else 0
    current = prices[-1]
    percent_b = ((current - lower) / (upper - lower)) * 100 if (upper - lower) != 0 else 50

    # Bollinger Squeeze detection (low volatility = upcoming breakout)
    squeeze = width < 4.0  # Tight bands indicate compression

    return {
        "upper": round(upper, 6),
        "middle": round(sma, 6),
        "lower": round(lower, 6),
        "width_pct": round(width, 2),
        "percent_b": round(percent_b, 2),
        "squeeze": squeeze
    }


def calculate_atr(highs, lows, closes, period=14):
    """Average True Range (volatility measure — 6-decimal precision for sub-$1 alts like ADA/DOGE/XRP/SUI)"""
    if len(closes) < 2 or len(highs) < 2 or len(lows) < 2:
        return 0

    tr_values = []
    for i in range(1, min(len(highs), len(lows), len(closes))):
        h = highs[i]
        l = lows[i]
        pc = closes[i - 1]
        tr = max(h - l, abs(h - pc), abs(l - pc))
        tr_values.append(tr)

    if len(tr_values) < period:
        return round(sum(tr_values) / len(tr_values), 6) if tr_values else 0

    atr = sum(tr_values[:period]) / period
    for i in range(period, len(tr_values)):
        atr = (atr * (period - 1) + tr_values[i]) / period

    return round(atr, 6)


def calculate_support_resistance(highs, lows, closes, window=24):
    """Detect key support and resistance levels from recent price action (6-decimal precision)."""
    if len(closes) < window:
        c = closes[-1] if closes else 0
        return {
            "resistance_1": round(c * 1.02, 6),
            "support_1": round(c * 0.98, 6),
            "resistance_2": round(c * 1.05, 6),
            "support_2": round(c * 0.95, 6),
        }

    recent_highs = highs[-window:]
    recent_lows = lows[-window:]

    # Pivot Points calculation
    pivot = (max(recent_highs) + min(recent_lows) + closes[-1]) / 3
    r1 = 2 * pivot - min(recent_lows)
    s1 = 2 * pivot - max(recent_highs)
    r2 = pivot + (max(recent_highs) - min(recent_lows))
    s2 = pivot - (max(recent_highs) - min(recent_lows))

    return {
        "pivot": round(pivot, 6),
        "resistance_1": round(r1, 6),
        "resistance_2": round(r2, 6),
        "support_1": round(s1, 6),
        "support_2": round(s2, 6)
    }


def calculate_volume_profile(volumes, closes):
    """Analyze volume distribution to detect accumulation/distribution"""
    if len(volumes) < 10 or len(closes) < 10:
        return {"volume_trend": "N/A", "avg_volume": 0, "volume_ratio": 1.0}

    avg_vol_20 = sum(volumes[-20:]) / min(len(volumes), 20)
    avg_vol_5 = sum(volumes[-5:]) / min(len(volumes[-5:]), 5)
    vol_ratio = avg_vol_5 / avg_vol_20 if avg_vol_20 > 0 else 1.0

    # Price-Volume Divergence
    price_up = closes[-1] > closes[-5] if len(closes) >= 5 else False
    vol_up = vol_ratio > 1.2

    if price_up and vol_up:
        trend = "STRONG_ACCUMULATION"
    elif price_up and not vol_up:
        trend = "WEAK_RALLY_LOW_VOLUME"
    elif not price_up and vol_up:
        trend = "DISTRIBUTION_SELLING"
    else:
        trend = "LOW_INTEREST"

    return {
        "volume_trend": trend,
        "avg_volume_20": round(avg_vol_20),
        "avg_volume_5": round(avg_vol_5),
        "volume_ratio": round(vol_ratio, 2),
        "is_high_volume": vol_ratio > 1.5
    }


# ===================================================================
# BINANCE FUTURES SPECIFIC DATA
# ===================================================================
def get_binance_funding_rate(pair="BTCUSDT"):
    """Get 30-day funding rate history (90x 8h bars) + live Z-score from Binance Futures."""
    try:
        url = f"https://fapi.binance.com/fapi/v1/fundingRate?symbol={pair}&limit=90"
        resp, rate_limited = _public_get(url, timeout=5)
        if not rate_limited and resp is not None and resp.status_code == 200:
            data = resp.json()
            if data:
                rates = []
                for row in data:
                    try:
                        rates.append(float(row.get("fundingRate", 0.0)))
                    except (TypeError, ValueError):
                        continue
                latest = data[-1]
                rate = float(latest.get("fundingRate", 0.0))
                rate_pct = round(rate * 100.0, 4)
                avg_30d = sum(rates) / len(rates) if rates else rate
                std_30d = 0.0
                z_30d = 0.0
                if len(rates) >= 5:
                    var_r = sum((r - avg_30d) ** 2 for r in rates) / max(1, len(rates) - 1)
                    std_30d = math.sqrt(max(0.0, var_r))
                    if std_30d > 1e-9:
                        z_30d = (rate - avg_30d) / std_30d
                funding_extreme = (
                    "EXTREME_LONG_CROWD" if z_30d >= 2.0
                    else ("EXTREME_SHORT_CROWD" if z_30d <= -2.0 else "NORMAL")
                )
                return {
                    "funding_rate": rate_pct,
                    "funding_rate_pct": rate_pct,
                    "funding_rate_raw": rate,
                    "rate": rate,
                    "current_rate": rate,
                    "avg_30d_pct": round(avg_30d * 100.0, 4),
                    "std_30d_pct": round(std_30d * 100.0, 4),
                    "zscore_30d": round(z_30d, 3),
                    "funding_extreme": funding_extreme,
                    "history_count": len(rates),
                    "sentiment": "BEARISH_LONGS_PAY" if rate >= 0.0003 else ("BULLISH_SHORTS_PAY" if rate <= -0.0003 else "NEUTRAL"),
                    "timestamp": latest.get("fundingTime")
                }
    except Exception as exc:
        logger.warning("get_binance_funding_rate failed for %s: %s", pair, exc)
    return {
        "funding_rate": 0.0,
        "funding_rate_pct": 0.0,
        "funding_rate_raw": 0.0,
        "rate": 0.0,
        "current_rate": 0.0,
        "avg_30d_pct": 0.0,
        "std_30d_pct": 0.0,
        "zscore_30d": 0.0,
        "funding_extreme": "UNAVAILABLE",
        "history_count": 0,
        "sentiment": "UNAVAILABLE",
    }


def get_binance_open_interest(pair="BTCUSDT"):
    """Get open interest from Binance Futures"""
    try:
        url = f"https://fapi.binance.com/fapi/v1/openInterest?symbol={pair}"
        resp, rate_limited = _public_get(url, timeout=5)
        if not rate_limited and resp is not None and resp.status_code == 200:
            data = resp.json()
            return {
                "open_interest": float(data.get("openInterest", 0)),
                "symbol": data.get("symbol", pair)
            }
    except Exception as exc:
        logger.warning("get_binance_open_interest failed for %s: %s", pair, exc)
    return {"open_interest": 0}


def get_binance_long_short_ratio(pair="BTCUSDT"):
    """Get Retail Global Long/Short Account Ratio from Binance Futures"""
    try:
        url = f"https://fapi.binance.com/futures/data/globalLongShortAccountRatio?symbol={pair}&period=1h&limit=24"
        resp, rate_limited = _public_get(url, timeout=5)
        if not rate_limited and resp is not None and resp.status_code == 200:
            data = resp.json()
            if data:
                latest = data[-1]
                ratio = float(latest.get("longShortRatio", 1.0))
                long_pct = float(latest.get("longAccount", 0.5)) * 100
                short_pct = float(latest.get("shortAccount", 0.5)) * 100
                return {
                    "long_short_ratio": round(ratio, 3),
                    "long_pct": round(long_pct, 1),
                    "short_pct": round(short_pct, 1),
                    "history_count": len(data),
                    "crowd_sentiment": "CROWD_LONG" if ratio > 1.5 else ("CROWD_SHORT" if ratio < 0.67 else "BALANCED")
                }
    except Exception as exc:
        logger.warning("get_binance_long_short_ratio failed for %s: %s", pair, exc)
    return {"long_short_ratio": 1.0, "history_count": 0, "crowd_sentiment": "UNAVAILABLE"}


def get_binance_top_trader_ratios(pair="BTCUSDT"):
    """Get Binance Top 20% Whale Trader Position & Account Long/Short Ratios (1H x 24 bars)."""
    out = {
        "top_position_ratio": 1.0,
        "top_position_long_pct": 50.0,
        "top_position_short_pct": 50.0,
        "top_position_delta_6h": 0.0,
        "top_account_ratio": 1.0,
        "top_account_long_pct": 50.0,
        "whale_bias": "UNAVAILABLE",
        "points_count": 0,
        "available": False,
    }
    try:
        url_pos = f"https://fapi.binance.com/futures/data/topLongShortPositionRatio?symbol={pair}&period=1h&limit=24"
        url_acc = f"https://fapi.binance.com/futures/data/topLongShortAccountRatio?symbol={pair}&period=1h&limit=24"
        with ThreadPoolExecutor(max_workers=2) as _ex:
            f_pos = _ex.submit(_public_get, url_pos, 4.0)
            f_acc = _ex.submit(_public_get, url_acc, 4.0)
            resp_pos, rl_pos = f_pos.result()
            resp_acc, rl_acc = f_acc.result()

        pts = 0
        if not rl_pos and resp_pos is not None and resp_pos.status_code == 200:
            d_pos = resp_pos.json() or []
            if d_pos:
                pts += len(d_pos)
                last_p = d_pos[-1]
                pos_r = float(last_p.get("longShortRatio", 1.0) or 1.0)
                pos_l = float(last_p.get("longAccount", 0.5) or 0.5) * 100.0
                pos_s = float(last_p.get("shortAccount", 0.5) or 0.5) * 100.0
                prev_idx = max(0, len(d_pos) - 7)
                prev_r = float(d_pos[prev_idx].get("longShortRatio", pos_r) or pos_r)
                out["top_position_ratio"] = round(pos_r, 3)
                out["top_position_long_pct"] = round(pos_l, 1)
                out["top_position_short_pct"] = round(pos_s, 1)
                out["top_position_delta_6h"] = round(pos_r - prev_r, 3)
                out["whale_bias"] = (
                    "WHALE_LONG" if pos_r >= 1.20
                    else ("WHALE_SHORT" if pos_r <= 0.83 else "BALANCED")
                )
                out["available"] = True

        if not rl_acc and resp_acc is not None and resp_acc.status_code == 200:
            d_acc = resp_acc.json() or []
            if d_acc:
                pts += len(d_acc)
                last_a = d_acc[-1]
                out["top_account_ratio"] = round(float(last_a.get("longShortRatio", 1.0) or 1.0), 3)
                out["top_account_long_pct"] = round(float(last_a.get("longAccount", 0.5) or 0.5) * 100.0, 1)
                if not out["available"]:
                    ar = out["top_account_ratio"]
                    out["whale_bias"] = "WHALE_LONG" if ar >= 1.20 else ("WHALE_SHORT" if ar <= 0.83 else "BALANCED")
                    out["available"] = True

        out["points_count"] = pts
    except Exception as exc:
        logger.warning("get_binance_top_trader_ratios failed for %s: %s", pair, exc)
    return out


def get_binance_taker_ratio(pair="BTCUSDT"):
    """Get 12-hour historical Taker Buy/Sell Volume Ratio (48x 15m bars) from Binance Futures."""
    out = {
        "buy_sell_ratio": 1.0,
        "avg_ratio_4h": 1.0,
        "avg_ratio_12h": 1.0,
        "taker_delta_ratio": 0.0,
        "taker_trend": "UNAVAILABLE",
        "points_count": 0,
        "available": False,
    }
    try:
        url = f"https://fapi.binance.com/futures/data/takerlongshortRatio?symbol={pair}&period=15m&limit=48"
        resp, rate_limited = _public_get(url, timeout=4.0)
        if not rate_limited and resp is not None and resp.status_code == 200:
            data = resp.json() or []
            if data:
                ratios = [float(r.get("buySellRatio", 1.0) or 1.0) for r in data]
                last = data[-1]
                b_vol = float(last.get("buyVol", 0.0) or 0.0)
                s_vol = float(last.get("sellVol", 0.0) or 0.0)
                avg_4h = sum(ratios[-16:]) / max(1, len(ratios[-16:]))
                avg_12h = sum(ratios) / max(1, len(ratios))
                delta_r = (b_vol - s_vol) / (b_vol + s_vol) if (b_vol + s_vol) > 1e-12 else 0.0
                out.update({
                    "buy_sell_ratio": round(ratios[-1], 3),
                    "avg_ratio_4h": round(avg_4h, 3),
                    "avg_ratio_12h": round(avg_12h, 3),
                    "taker_delta_ratio": round(delta_r, 4),
                    "taker_trend": (
                        "AGGRESSIVE_BUYING" if avg_4h >= 1.12
                        else ("AGGRESSIVE_SELLING" if avg_4h <= 0.89 else "BALANCED")
                    ),
                    "points_count": len(ratios),
                    "available": True,
                })
    except Exception as exc:
        logger.warning("get_binance_taker_ratio failed for %s: %s", pair, exc)
    return out


def get_binance_basis_and_premium(pair="BTCUSDT"):
    """Get live Mark-vs-Index Basis Spread (bps) from Binance Futures /fapi/v1/premiumIndex."""
    out = {
        "mark_price": 0.0,
        "index_price": 0.0,
        "basis_bps": 0.0,
        "last_funding_rate_pct": 0.0,
        "basis_regime": "UNAVAILABLE",
        "available": False,
    }
    try:
        url = f"https://fapi.binance.com/fapi/v1/premiumIndex?symbol={pair}"
        resp, rate_limited = _public_get(url, timeout=4.0)
        if not rate_limited and resp is not None and resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict):
                mark = float(data.get("markPrice", 0.0) or 0.0)
                idx = float(data.get("indexPrice", 0.0) or 0.0)
                fr = float(data.get("lastFundingRate", 0.0) or 0.0)
                if mark > 0 and idx > 0:
                    basis_bps = ((mark - idx) / idx) * 10000.0
                    out.update({
                        "mark_price": round(mark, 6),
                        "index_price": round(idx, 6),
                        "basis_bps": round(basis_bps, 2),
                        "last_funding_rate_pct": round(fr * 100.0, 4),
                        "basis_regime": (
                            "CONTANGO_PERP_PREMIUM" if basis_bps >= 8.0
                            else ("BACKWARDATION_PERP_DISCOUNT" if basis_bps <= -8.0 else "PARITY")
                        ),
                        "available": True,
                    })
    except Exception as exc:
        logger.warning("get_binance_basis_and_premium failed for %s: %s", pair, exc)
    return out


_LIVE_MACRO_CACHE = {"ts": 0.0, "data": None}
_LIVE_MACRO_LOCK = threading.Lock()


def get_live_macro_snapshot(ttl_sec: float = 300.0):
    """
    Fetch live cross-market macro anchors (5-min cached, zero fake fallbacks):
    - DXY (US Dollar Index) 5D % change via Yahoo Finance v8
    - S&P 500 (^GSPC) 5D % change via Yahoo Finance v8
    - BTC Dominance (%), USDT Dominance (%), Total Crypto Market Cap 24h % via CoinGecko /api/v3/global
    """
    now = time.time()
    with _LIVE_MACRO_LOCK:
        cached = _LIVE_MACRO_CACHE.get("data")
        if cached and (now - float(_LIVE_MACRO_CACHE.get("ts") or 0.0)) < ttl_sec:
            return dict(cached)

    out = {
        "dxy_price": None,
        "dxy_change_5d_pct": None,
        "spx_price": None,
        "spx_change_5d_pct": None,
        "btc_dominance_pct": None,
        "usdt_dominance_pct": None,
        "total_mcap_change_24h_pct": None,
        "macro_risk_regime": "UNAVAILABLE",
        "sources_online": 0,
        "available": False,
    }
    hdrs = {"User-Agent": "Mozilla/5.0"}

    def _fetch_yf_5d(ticker: str):
        try:
            r = requests.get(
                f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?interval=1d&range=10d",
                headers=hdrs,
                timeout=3.0,
                verify=True,
            )
            if r.status_code == 200:
                res = (r.json().get("chart", {}).get("result") or [None])[0]
                if res:
                    closes = [c for c in ((res.get("indicators", {}).get("quote") or [{}])[0].get("close") or []) if c is not None and c > 0]
                    if len(closes) >= 2:
                        ref_idx = max(0, len(closes) - 6)
                        chg_5d = ((closes[-1] - closes[ref_idx]) / closes[ref_idx]) * 100.0
                        return round(float(closes[-1]), 3), round(float(chg_5d), 2)
        except Exception:
            pass
        return None, None

    def _fetch_cg_global():
        try:
            r = requests.get("https://api.coingecko.com/api/v3/global", headers=hdrs, timeout=3.0, verify=True)
            if r.status_code == 200:
                d = (r.json() or {}).get("data") or {}
                mcap_pct = d.get("market_cap_percentage") or {}
                btc_d = mcap_pct.get("btc")
                usdt_d = mcap_pct.get("usdt")
                chg_24 = d.get("market_cap_change_percentage_24h_usd")
                if btc_d is not None:
                    return (
                        round(float(btc_d), 2),
                        round(float(usdt_d), 2) if usdt_d is not None else None,
                        round(float(chg_24), 2) if chg_24 is not None else None,
                    )
        except Exception:
            pass
        return None, None, None

    try:
        with ThreadPoolExecutor(max_workers=3) as _ex:
            f_dxy = _ex.submit(_fetch_yf_5d, "DX-Y.NYB")
            f_spx = _ex.submit(_fetch_yf_5d, "%5EGSPC")
            f_cg = _ex.submit(_fetch_cg_global)
            dxy_px, dxy_5d = f_dxy.result()
            spx_px, spx_5d = f_spx.result()
            btc_d, usdt_d, mcap_24 = f_cg.result()

        online = 0
        if dxy_px is not None:
            out["dxy_price"] = dxy_px
            out["dxy_change_5d_pct"] = dxy_5d
            online += 1
        if spx_px is not None:
            out["spx_price"] = spx_px
            out["spx_change_5d_pct"] = spx_5d
            online += 1
        if btc_d is not None:
            out["btc_dominance_pct"] = btc_d
            out["usdt_dominance_pct"] = usdt_d
            out["total_mcap_change_24h_pct"] = mcap_24
            online += 1

        out["sources_online"] = online
        out["available"] = online > 0
        if online > 0:
            score = 0
            if dxy_5d is not None:
                score += -1 if dxy_5d >= 0.8 else (1 if dxy_5d <= -0.8 else 0)
            if spx_5d is not None:
                score += 1 if spx_5d >= 1.0 else (-1 if spx_5d <= -1.0 else 0)
            if mcap_24 is not None:
                score += 1 if mcap_24 >= 1.5 else (-1 if mcap_24 <= -1.5 else 0)
            out["macro_risk_regime"] = (
                "RISK_ON" if score >= 1 else ("RISK_OFF" if score <= -1 else "NEUTRAL")
            )
    except Exception as exc:
        logger.debug("get_live_macro_snapshot failed: %s", exc)

    with _LIVE_MACRO_LOCK:
        _LIVE_MACRO_CACHE["ts"] = now
        _LIVE_MACRO_CACHE["data"] = dict(out)
    return out


# ===================================================================
# INSTITUTIONAL SMART MONEY CONCEPTS (SMC) & DERIVATIVES MATRIX
# ===================================================================
def detect_smc_features(highs, lows, closes, lookback=15):
    """
    Institutional Smart Money Concepts (SMC) Engine:
    1. Fair Value Gap (FVG) detection (3-candle price imbalance)
    2. Liquidity Sweep (External stop hunt / swing high/low grab)
    3. Market Structure Shift (MSS)
    """
    if len(closes) < 5:
        return {"fvg": "NONE", "liquidity_sweep": "NONE", "market_structure": "NEUTRAL"}
    
    # 1. Fair Value Gap (FVG) 3-candle imbalance
    fvg = "NONE"
    fvg_zone = None
    for i in range(len(closes) - 1, max(len(closes) - 8, 2), -1):
        if lows[i] > highs[i - 2]:
            fvg = "BULLISH_FVG"
            fvg_zone = {"bottom": round(highs[i - 2], 4), "top": round(lows[i], 4), "candle": i}
            break
        elif highs[i] < lows[i - 2]:
            fvg = "BEARISH_FVG"
            fvg_zone = {"bottom": round(highs[i], 4), "top": round(lows[i - 2], 4), "candle": i}
            break

    # 2. Liquidity Sweep
    recent_highs = highs[-lookback:-1]
    recent_lows = lows[-lookback:-1]
    swing_high = max(recent_highs) if recent_highs else highs[-1]
    swing_low = min(recent_lows) if recent_lows else lows[-1]

    last_high = highs[-1]
    last_low = lows[-1]
    last_close = closes[-1]

    liquidity_sweep = "NONE"
    if last_high > swing_high and last_close < swing_high:
        liquidity_sweep = "BEARISH_BUY_SIDE_LIQUIDITY_GRAB"
    elif last_low < swing_low and last_close > swing_low:
        liquidity_sweep = "BULLISH_SELL_SIDE_LIQUIDITY_SWEEP"

    # 3. Market Structure
    ema_20 = calculate_ema(closes, 20)
    mss = "BULLISH" if last_close > ema_20 and closes[-1] >= closes[-2] else "BEARISH"

    return {
        "fvg": fvg,
        "fvg_zone": fvg_zone,
        "liquidity_sweep": liquidity_sweep,
        "swing_high": round(swing_high, 4),
        "swing_low": round(swing_low, 4),
        "market_structure": mss
    }


def analyze_derivatives_confluence(price_change, funding_rate, open_interest=None):
    """
    Four-Quadrant Confluence Matrix:
    Maps Price Action + Funding Rate + Open Interest into Institutional Regimes:
    - Overleveraged Long Trap: Rising Price + Extreme Positive Funding (Long Squeeze Risk)
    - Short Squeeze Setup: Extreme Negative Funding (Pump Reversal Risk)
    - Healthy Trend Continuation: Price trend backed by moderate leverage
    """
    if isinstance(funding_rate, dict):
        raw_fr = funding_rate.get("funding_rate_raw", funding_rate.get("current_rate", funding_rate.get("rate")))
        if raw_fr is not None:
            fr_val = float(raw_fr or 0.0)
        else:
            pct_fr = float(funding_rate.get("funding_rate_pct", funding_rate.get("funding_rate", 0.01)) or 0.0)
            fr_val = (pct_fr / 100.0) if abs(pct_fr) >= 0.005 else pct_fr
    else:
        fr_val = float(funding_rate or 0.0001)
    
    if fr_val > 0.0005 and price_change > 3:
        regime = "OVERLEVERAGED_LONG_TRAP_FADE"
        bias = "SHORT"
    elif fr_val < -0.0003:
        regime = "SHORT_SQUEEZE_POTENTIAL"
        bias = "LONG"
    elif price_change > 0 and 0 <= fr_val <= 0.0003:
        regime = "HEALTHY_BULLISH_CONTINUATION"
        bias = "LONG"
    elif price_change < 0 and fr_val <= 0:
        regime = "HEALTHY_BEARISH_CONTINUATION"
        bias = "SHORT"
    else:
        regime = "NEUTRAL_CONSOLIDATION"
        bias = "NONE"

    return {
        "regime": regime,
        "institutional_bias": bias,
        "funding_rate": fr_val
    }


def get_crypto_fear_greed():
    """Get Fear & Greed Index (important macro context)"""
    try:
        url = "https://api.alternative.me/fng/?limit=1&format=json"
        resp = requests.get(url, timeout=5, verify=True)
        if resp.status_code == 200:
            data = resp.json()["data"][0]
            val = int(data["value"])
            return {
                "value": val,
                "classification": data["value_classification"],
                "signal": "EXTREME_FEAR_BUY" if val <= 20 else ("EXTREME_GREED_SELL" if val >= 80 else "NEUTRAL")
            }
    except Exception as exc:
        logger.debug("get_crypto_fear_greed failed: %s", exc)
    return {"value": 50, "classification": "Neutral", "signal": "UNAVAILABLE"}


_INTERVAL_SECONDS_MAP = {
    "1m": 60, "3m": 180, "5m": 300, "15m": 900, "30m": 1800,
    "1h": 3600, "2h": 7200, "4h": 14400, "6h": 21600, "8h": 28800, "12h": 43200,
    "1d": 86400, "3d": 259200, "1w": 604800,
}


def _interval_to_ms(interval: str) -> int:
    sec = _INTERVAL_SECONDS_MAP.get(str(interval or "1h").lower().strip(), 3600)
    return int(sec * 1000)


def _validate_ohlcv_arrays(
    opens: list,
    highs: list,
    lows: list,
    closes: list,
    volumes: list,
    close_times: list,
    forming_bar: dict | None,
    interval: str,
    now_ms: int,
    check_freshness: bool = True,
) -> tuple[bool, str]:
    if not closes:
        return False, "empty_closes"
    n = len(closes)
    if not (len(opens) == len(highs) == len(lows) == len(volumes) == n):
        return False, "length_mismatch"

    for i in range(n):
        o, h, l, c, v = opens[i], highs[i], lows[i], closes[i], volumes[i]
        if not (math.isfinite(o) and math.isfinite(h) and math.isfinite(l) and math.isfinite(c) and math.isfinite(v)):
            return False, f"non_finite_at_{i}"
        if o <= 0 or h <= 0 or l <= 0 or c <= 0:
            return False, f"non_positive_price_at_{i}"
        if h < l:
            return False, f"high_below_low_at_{i}"
        if v < 0:
            return False, f"negative_volume_at_{i}"

    if sum(volumes) <= 0.0:
        return False, "all_zero_volume"

    if forming_bar is not None:
        fo, fh, fl, fc, fv = (
            forming_bar["open"],
            forming_bar["high"],
            forming_bar["low"],
            forming_bar["close"],
            forming_bar["volume"],
        )
        if not (math.isfinite(fo) and math.isfinite(fh) and math.isfinite(fl) and math.isfinite(fc) and math.isfinite(fv)):
            return False, "non_finite_forming_bar"
        if fo <= 0 or fh <= 0 or fl <= 0 or fc <= 0 or fv < 0 or fh < fl:
            return False, "invalid_forming_bar_ohlcv"

    if check_freshness:
        if forming_bar is not None:
            open_ms = int(forming_bar.get("open_time", 0) or 0)
            if open_ms > now_ms + 60_000:
                return False, "forming_bar_future_timestamp"
        elif close_times:
            last_ct = int(close_times[-1])
            max_age_ms = max(_interval_to_ms(interval) * 2, 180_000)
            if (now_ms - last_ct) > max_age_ms:
                return False, f"stale_candle_age_ms={now_ms - last_ct}"

    return True, "OK"


# ===================================================================
# BINANCE KLINES (T3.1: STRICT CLOSED-BAR INTEGRITY, NO LOOKAHEAD)
# ===================================================================
def get_binance_klines(pair="BTCUSDT", interval="1h", limit=120, closed_only=True, check_freshness=True):
    """
    Fetch klines from Binance Futures API with multi-endpoint failover (no Spot fallback).
    T3.1 / C-8: Excludes unclosed forming bar when `closed_only=True`, enforces TLS `verify=True`,
    respects 429/418 cooldown, and validates finite/positive OHLCV, non-zero volume, and freshness.
    """
    pair = normalize_symbol_to_pair(pair)
    req_limit = min(1500, int(limit) + 1) if closed_only else int(limit)
    endpoints = [
        f"https://fapi.binance.com/fapi/v1/klines?symbol={pair}&interval={interval}&limit={req_limit}",
        f"https://fapi1.binance.com/fapi/v1/klines?symbol={pair}&interval={interval}&limit={req_limit}",
        f"https://fapi2.binance.com/fapi/v1/klines?symbol={pair}&interval={interval}&limit={req_limit}",
        f"https://fapi4.binance.com/fapi/v1/klines?symbol={pair}&interval={interval}&limit={req_limit}",
    ]
    for url in endpoints:
        try:
            resp, rate_limited = _public_get(url, timeout=(3.05, 8.0))
            if rate_limited:
                break
            if resp is None or resp.status_code != 200:
                continue

            data = resp.json()
            if not isinstance(data, list) or len(data) == 0:
                continue

            now_ms = int(time.time() * 1000)
            forming_bar = None
            closed_rows = data

            if closed_only and len(data) >= 2:
                last_k = data[-1]
                close_time_ms = int(last_k[6]) if len(last_k) > 6 else 0
                open_time_ms = int(last_k[0]) if len(last_k) > 0 else 0
                if close_time_ms > now_ms:
                    duration_ms = max(1, close_time_ms - open_time_ms)
                    elapsed_ratio = max(0.01, min(1.0, (now_ms - open_time_ms) / duration_ms))
                    forming_bar = {
                        "open_time": open_time_ms,
                        "open": float(last_k[1]),
                        "high": float(last_k[2]),
                        "low": float(last_k[3]),
                        "close": float(last_k[4]),
                        "volume": float(last_k[5]),
                        "close_time": close_time_ms,
                        "quote_volume": float(last_k[7]) if len(last_k) > 7 else 0.0,
                        "taker_buy_base": float(last_k[9]) if len(last_k) > 9 else 0.0,
                        "taker_buy_quote": float(last_k[10]) if len(last_k) > 10 else 0.0,
                        "elapsed_ratio": round(elapsed_ratio, 4),
                        "projected_volume": round(float(last_k[5]) / max(elapsed_ratio, 0.05), 4),
                        "is_closed": False,
                    }
                    closed_rows = data[:-1]

            if len(closed_rows) > limit:
                closed_rows = closed_rows[-limit:]

            opens = [float(k[1]) for k in closed_rows]
            highs = [float(k[2]) for k in closed_rows]
            lows = [float(k[3]) for k in closed_rows]
            closes = [float(k[4]) for k in closed_rows]
            volumes = [float(k[5]) for k in closed_rows]
            close_times = [int(k[6]) for k in closed_rows if len(k) > 6]
            quote_volumes = [float(k[7]) if len(k) > 7 else 0.0 for k in closed_rows]
            taker_buy_base = [float(k[9]) if len(k) > 9 else 0.0 for k in closed_rows]
            taker_buy_quote = [float(k[10]) if len(k) > 10 else 0.0 for k in closed_rows]

            if not all(
                math.isfinite(x) and x >= 0.0
                for arr in (quote_volumes, taker_buy_base, taker_buy_quote)
                for x in arr
            ):
                logger.warning("Rejected klines for %s (%s): non-finite or negative volume metadata", pair, url)
                continue

            ok_valid, valid_reason = _validate_ohlcv_arrays(
                opens,
                highs,
                lows,
                closes,
                volumes,
                close_times,
                forming_bar,
                interval=interval,
                now_ms=now_ms,
                check_freshness=check_freshness,
            )
            if not ok_valid:
                logger.warning("Rejected klines for %s (%s): %s", pair, interval, valid_reason)
                continue

            live_price = forming_bar["close"] if forming_bar else (closes[-1] if closes else 0.0)

            return {
                "opens": opens,
                "highs": highs,
                "lows": lows,
                "closes": closes,
                "volumes": volumes,
                "close_times": close_times,
                "quote_volumes": quote_volumes,
                "taker_buy_base": taker_buy_base,
                "taker_buy_quote": taker_buy_quote,
                "live_price": live_price,
                "forming_bar": forming_bar,
                "closed_only": closed_only,
                "count": len(closes),
            }
        except Exception as exc:
            logger.warning("get_binance_klines error for %s (%s): %s", pair, url, exc)
            continue
    return None


def get_market_indicators_fast(binance_pair="BTCUSDT", yahoo_symbol=None):
    """
    Get market indicators using Binance Futures API (faster for crypto).
    Uses 500 1H candles (~20.8 days) for true EMA-200/SMA-200 & deep 530+ quant factors.
    Falls back to Yahoo Finance if Binance fails.
    """
    klines = get_binance_klines(binance_pair, "1h", 500)
    
    if not klines or not klines["closes"]:
        # Fallback to Yahoo without re-entering get_market_indicators_fast (prevents mutual recursion)
        if yahoo_symbol:
            return get_market_indicators(yahoo_symbol, _skip_fast=True)
        return {"symbol": binance_pair, "error": "No data available", "data_quality": "FAILED"}
    
    closes = klines["closes"]
    highs = klines["highs"]
    lows = klines["lows"]
    volumes = klines["volumes"]
    opens = klines.get("opens") or closes
    taker_buy_base = klines.get("taker_buy_base") or []
    _n_1h_keep = min(len(closes), 260)
    _klines_1h_closed = [
        {
            "open": float(opens[-_n_1h_keep + i]),
            "high": float(highs[-_n_1h_keep + i]),
            "low": float(lows[-_n_1h_keep + i]),
            "close": float(closes[-_n_1h_keep + i]),
            "volume": float(volumes[-_n_1h_keep + i]),
            "taker_buy_base": float(taker_buy_base[-_n_1h_keep + i]) if len(taker_buy_base) == len(closes) else float(volumes[-_n_1h_keep + i]) * 0.5,
        }
        for i in range(_n_1h_keep)
    ]

    # Prefer live forming-bar price over stale closed 1h candle close (B-10)
    raw_live_px = klines.get("live_price")
    current_price = float(raw_live_px) if (raw_live_px is not None and float(raw_live_px) > 0) else closes[-1]
    
    # === CORE INDICATORS (TRUE EMA-200 / SMA-200 ON 500 1H BARS) ===
    rsi_14 = calculate_rsi(closes, 14)
    rsi_7 = calculate_rsi(closes, 7)
    ema_9 = calculate_ema(closes, 9)
    ema_20 = calculate_ema(closes, 20)
    ema_50 = calculate_ema(closes, 50)
    ema_200 = calculate_ema(closes, 200) if len(closes) >= 200 else calculate_ema(closes, min(len(closes), 100))
    sma_200 = round(sum(closes[-200:]) / 200.0, 6) if len(closes) >= 200 else round(sum(closes) / max(1, len(closes)), 6)
    macd = calculate_macd(closes)
    bb = calculate_bollinger_bands(closes)
    atr = calculate_atr(highs, lows, closes)
    support_resistance = calculate_support_resistance(highs, lows, closes)
    vol_profile = calculate_volume_profile(volumes, closes)

    # === PRICE CHANGES ===
    last_24 = closes[-24:] if len(closes) >= 24 else closes
    change_24h = round(((current_price - last_24[0]) / last_24[0]) * 100, 2) if last_24[0] else 0
    last_12 = closes[-12:] if len(closes) >= 12 else closes
    change_12h = round(((current_price - last_12[0]) / last_12[0]) * 100, 2) if last_12[0] else 0
    last_4h = closes[-4:] if len(closes) >= 4 else closes
    change_4h = round(((current_price - last_4h[0]) / last_4h[0]) * 100, 2) if last_4h[0] else 0
    prev_1h = closes[-2] if len(closes) >= 2 else closes[0]
    change_1h = round(((current_price - prev_1h) / prev_1h) * 100, 2) if prev_1h else 0
    high_24h = max(highs[-24:]) if len(highs) >= 24 else max(highs) if highs else current_price
    low_24h = min(lows[-24:]) if len(lows) >= 24 else min(lows) if lows else current_price

    # === TREND ANALYSIS ===
    ema_trend = "STRONG_BULLISH" if ema_9 > ema_20 > ema_50 else (
        "STRONG_BEARISH" if ema_9 < ema_20 < ema_50 else (
            "BULLISH_CROSSOVER" if ema_9 > ema_20 else "BEARISH_CROSSOVER"
        )
    )

    # === ATR-BASED VOLATILITY ===
    atr_pct = (atr / current_price) * 100 if current_price else 0
    volatility_state = "HIGH" if atr_pct > 3 else ("MODERATE" if atr_pct > 1.5 else "LOW")

    # === DISTANCE FROM KEY LEVELS ===
    dist_to_r1 = round(((support_resistance["resistance_1"] - current_price) / current_price) * 100, 2) if current_price else 0
    dist_to_s1 = round(((current_price - support_resistance["support_1"]) / current_price) * 100, 2) if current_price else 0

    # === BINANCE FUTURES DERIVATIVES & LIVE MACRO (PARALLEL) ===
    with ThreadPoolExecutor(max_workers=8) as _ex_deriv:
        _f_fr = _ex_deriv.submit(get_binance_funding_rate, binance_pair)
        _f_oi = _ex_deriv.submit(get_binance_open_interest, binance_pair)
        _f_ls = _ex_deriv.submit(get_binance_long_short_ratio, binance_pair)
        _f_tt = _ex_deriv.submit(get_binance_top_trader_ratios, binance_pair)
        _f_tk = _ex_deriv.submit(get_binance_taker_ratio, binance_pair)
        _f_bs = _ex_deriv.submit(get_binance_basis_and_premium, binance_pair)
        _f_fg = _ex_deriv.submit(get_crypto_fear_greed)
        _f_mc = _ex_deriv.submit(get_live_macro_snapshot)
        funding = _f_fr.result()
        open_interest = _f_oi.result()
        long_short = _f_ls.result()
        top_traders = _f_tt.result()
        taker_ratio = _f_tk.result()
        basis_premium = _f_bs.result()
        fear_greed = _f_fg.result()
        live_macro = _f_mc.result()

    # Whale vs Retail Divergence classification (strictly from live Binance ratios, neutral if unavailable)
    whale_retail_divergence = "UNAVAILABLE"
    if top_traders.get("available") and long_short.get("crowd_sentiment") != "UNAVAILABLE":
        _w_r = float(top_traders.get("top_position_ratio", 1.0) or 1.0)
        _r_r = float(long_short.get("long_short_ratio", 1.0) or 1.0)
        if _r_r >= 1.45 and _w_r <= 0.92:
            whale_retail_divergence = "WHALE_SHORT_VS_RETAIL_LONG_TRAP"
        elif _r_r <= 0.75 and _w_r >= 1.18:
            whale_retail_divergence = "WHALE_ACCUMULATION_VS_RETAIL_SHORT"
        elif _w_r >= 1.20 and _r_r >= 1.10:
            whale_retail_divergence = "ALIGNED_LONG"
        elif _w_r <= 0.85 and _r_r <= 0.90:
            whale_retail_divergence = "ALIGNED_SHORT"
        else:
            whale_retail_divergence = "NEUTRAL"

    # === PRICE IN IDR ===
    price_idr = convert_usd_to_idr(current_price)

    # === SMC & INSTITUTIONAL DERIVATIVES CONFLUENCE ===
    smc = detect_smc_features(highs, lows, closes)
    deriv_confluence = analyze_derivatives_confluence(change_24h, funding, open_interest)

    # === 500+ QUANTITATIVE FACTORS MULTI-PILLAR MATRIX ===
    quant_matrix = None
    if evaluate_all_quant_factors:
        try:
            quant_matrix = evaluate_all_quant_factors(
                closes, highs, lows, volumes,
                funding_data=funding,
                open_interest_data=open_interest,
                long_short_data=long_short
            )
        except Exception as e:
            quant_matrix = {"error": str(e), "total_factors_evaluated": 0}

    return {
        "symbol": yahoo_symbol or binance_pair,
        "binance_pair": binance_pair,
        "currency": "USD",
        "current_price": round(current_price, 6),
        "live_price": round(current_price, 6),
        "closed_candle_price": round(closes[-1], 6),
        "current_price_idr": price_idr,
        "change_1h_pct": change_1h,
        "change_4h_pct": change_4h,
        "change_12h_pct": change_12h,
        "change_24h_pct": change_24h,
        "high_24h": round(high_24h, 6),
        "low_24h": round(low_24h, 6),
        # Technical Indicators
        "rsi_14": rsi_14,
        "rsi_7": rsi_7,
        "ema_9": ema_9,
        "ema_20": ema_20,
        "ema_50": ema_50,
        "ema_200": ema_200,
        "sma_200": sma_200,
        "candles_1h_count": len(closes),
        "ema_trend": ema_trend,
        # MACD
        "macd": macd,
        # Bollinger Bands
        "bollinger": bb,
        # ATR / Volatility
        "atr_14": atr,
        "atr_pct": round(atr_pct, 2),
        "volatility": volatility_state,
        # Support & Resistance
        "levels": support_resistance,
        "dist_to_resistance_1_pct": dist_to_r1,
        "dist_to_support_1_pct": dist_to_s1,
        # Volume Analysis
        "volume_profile": vol_profile,
        "volume_24h": sum(volumes[-24:]) if len(volumes) >= 24 else sum(volumes),
        "volume_24h_usd": round((sum(volumes[-24:]) if len(volumes) >= 24 else sum(volumes)) * current_price, 2),
        # Futures-Specific Data
        "funding_rate": funding,
        "open_interest": open_interest,
        "long_short_ratio": long_short,
        "top_trader_ratios": top_traders,
        "whale_retail_divergence": whale_retail_divergence,
        "taker_ratio": taker_ratio,
        "basis_premium": basis_premium,
        # Institutional SMC & Derivatives Matrix
        "smart_money_concepts": smc,
        "derivatives_matrix": deriv_confluence,
        # 500+ Multi-Pillar Quantitative Factors
        "quant_factors": quant_matrix,
        # Macro Sentiment & Live Cross-Market Benchmarks
        "fear_greed_index": fear_greed,
        "live_macro": live_macro,
        # Currency
        "usd_idr_rate": get_usd_idr_rate(),
        # Meta
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
        "data_quality": "COMPLETE",
        "data_source": "BINANCE_FUTURES",
        "_klines_1h_closed": _klines_1h_closed,
    }


def get_market_indicators(symbol="BTC-USD", _skip_fast=False):
    """
    Mengambil data market real-time & indikator teknikal komprehensif.
    KHUSUS CRYPTO - data dari Yahoo Finance + Binance Futures.
    """
    # Try to use fast Binance path first
    pair_map = {item["symbol"]: item["pair"] for item in CRYPTO_FUTURES_WATCHLIST}
    binance_pair = pair_map.get(symbol, symbol.replace("-USD", "USDT").replace("20947", ""))
    
    # Try Binance first (faster) unless already falling back from get_market_indicators_fast
    if not _skip_fast:
        result = get_market_indicators_fast(binance_pair, symbol)
        if result.get("data_quality") != "FAILED":
            return result

    # === Yahoo Finance 1H Data (5 day range) - FALLBACK ===
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1h&range=5d"
    headers = {"User-Agent": "Mozilla/5.0"}

    try:
        resp = requests.get(url, headers=headers, timeout=8, verify=True)
        if resp.status_code != 200:
            raise Exception(f"HTTP Error {resp.status_code}")

        data = resp.json()["chart"]["result"][0]
        meta = data["meta"]
        quotes = data["indicators"]["quote"][0]

        # Filter None / non-finite / non-positive values
        valid_indices = [
            i for i, c in enumerate(quotes["close"])
            if c is not None and math.isfinite(float(c)) and float(c) > 0
        ]
        closes = [float(quotes["close"][i]) for i in valid_indices]
        highs = [float(quotes["high"][i]) for i in valid_indices if quotes["high"][i] is not None and math.isfinite(float(quotes["high"][i])) and float(quotes["high"][i]) > 0]
        lows = [float(quotes["low"][i]) for i in valid_indices if quotes["low"][i] is not None and math.isfinite(float(quotes["low"][i])) and float(quotes["low"][i]) > 0]
        volumes = [max(0.0, float(quotes["volume"][i])) for i in valid_indices if quotes["volume"][i] is not None and math.isfinite(float(quotes["volume"][i]))]

        if not closes or (volumes and sum(volumes) <= 0.0):
            raise Exception("No valid price/volume data")

        current_price = closes[-1]

        # === CORE INDICATORS ===
        rsi_14 = calculate_rsi(closes, 14)
        rsi_7 = calculate_rsi(closes, 7)
        ema_9 = calculate_ema(closes, 9)
        ema_20 = calculate_ema(closes, 20)
        ema_50 = calculate_ema(closes, 50)
        ema_200 = calculate_ema(closes, 200) if len(closes) >= 200 else calculate_ema(closes, min(len(closes), 100))
        macd = calculate_macd(closes)
        bb = calculate_bollinger_bands(closes)
        atr = calculate_atr(highs, lows, closes)
        support_resistance = calculate_support_resistance(highs, lows, closes)
        vol_profile = calculate_volume_profile(volumes, closes)

        # === PRICE CHANGES ===
        last_24 = closes[-24:] if len(closes) >= 24 else closes
        change_24h = round(((current_price - last_24[0]) / last_24[0]) * 100, 2)
        last_12 = closes[-12:] if len(closes) >= 12 else closes
        change_12h = round(((current_price - last_12[0]) / last_12[0]) * 100, 2) if last_12[0] else 0
        last_4h = closes[-4:] if len(closes) >= 4 else closes
        change_4h = round(((current_price - last_4h[0]) / last_4h[0]) * 100, 2)
        prev_1h = closes[-2] if len(closes) >= 2 else closes[0]
        change_1h = round(((current_price - prev_1h) / prev_1h) * 100, 2) if prev_1h else 0
        high_24h = max(highs[-24:]) if len(highs) >= 24 else max(highs) if highs else current_price
        low_24h = min(lows[-24:]) if len(lows) >= 24 else min(lows) if lows else current_price

        # === TREND ANALYSIS ===
        ema_trend = "STRONG_BULLISH" if ema_9 > ema_20 > ema_50 else (
            "STRONG_BEARISH" if ema_9 < ema_20 < ema_50 else (
                "BULLISH_CROSSOVER" if ema_9 > ema_20 else "BEARISH_CROSSOVER"
            )
        )

        # === ATR-BASED VOLATILITY ===
        atr_pct = (atr / current_price) * 100 if current_price else 0
        volatility_state = "HIGH" if atr_pct > 3 else ("MODERATE" if atr_pct > 1.5 else "LOW")

        # === DISTANCE FROM KEY LEVELS ===
        dist_to_r1 = round(((support_resistance["resistance_1"] - current_price) / current_price) * 100, 2)
        dist_to_s1 = round(((current_price - support_resistance["support_1"]) / current_price) * 100, 2)

        # === BINANCE FUTURES DATA ===
        funding = get_binance_funding_rate(binance_pair)
        open_interest = get_binance_open_interest(binance_pair)
        long_short = get_binance_long_short_ratio(binance_pair)
        fear_greed = get_crypto_fear_greed()

        return {
            "symbol": symbol,
            "currency": meta.get("currency", "USD"),
            "current_price": round(current_price, 2),
            "current_price_idr": convert_usd_to_idr(current_price),
            "change_1h_pct": change_1h,
            "change_4h_pct": change_4h,
            "change_12h_pct": change_12h,
            "change_24h_pct": change_24h,
            "high_24h": round(high_24h, 2),
            "low_24h": round(low_24h, 2),
            # Technical Indicators
            "rsi_14": rsi_14,
            "rsi_7": rsi_7,
            "ema_9": ema_9,
            "ema_20": ema_20,
            "ema_50": ema_50,
            "ema_200": ema_200,
            "ema_trend": ema_trend,
            # MACD
            "macd": macd,
            # Bollinger Bands
            "bollinger": bb,
            # ATR / Volatility
            "atr_14": atr,
            "atr_pct": round(atr_pct, 2),
            "volatility": volatility_state,
            # Support & Resistance
            "levels": support_resistance,
            "dist_to_resistance_1_pct": dist_to_r1,
            "dist_to_support_1_pct": dist_to_s1,
            # Volume Analysis
            "volume_profile": vol_profile,
            "volume_24h": sum(volumes[-24:]) if len(volumes) >= 24 else sum(volumes),
            # Futures-Specific Data
            "funding_rate": funding,
            "open_interest": open_interest,
            "long_short_ratio": long_short,
            # Macro Sentiment
            "fear_greed_index": fear_greed,
            # Currency
            "usd_idr_rate": get_usd_idr_rate(),
            # Meta
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "data_quality": "COMPLETE",
            "data_source": "YAHOO_FINANCE"
        }
    except Exception as e:
        return {"symbol": symbol, "error": str(e), "data_quality": "FAILED"}


def get_multi_timeframe(symbol="BTC-USD"):
    """
    Get institutional deep multi-timeframe data in parallel:
    - 1H: 500 bars (~20.8 days, true EMA-200/SMA-200 + 530+ quant factors)
    - 4H: 300 bars (50 days structural trend + true EMA-200)
    - 6H: 260 bars (65 days CTA breakout trend + true EMA-200)
    - 1D: 365 bars (1 full year macro trend + 52-week High/Low + Daily EMA-200)
    """
    result = {"symbol": symbol}
    binance_pair = normalize_symbol_to_pair(symbol)

    def _fetch_1h():
        return get_market_indicators_fast(binance_pair, symbol)

    def _fetch_4h():
        try:
            klines_4h = get_binance_klines(binance_pair, "4h", 300)
            if klines_4h and klines_4h["closes"]:
                c4 = klines_4h["closes"]
                o4 = klines_4h.get("opens") or c4
                h4 = klines_4h.get("highs") or c4
                l4 = klines_4h.get("lows") or c4
                v4 = klines_4h.get("volumes") or [1.0] * len(c4)
                tb4 = klines_4h.get("taker_buy_base") or []
                has_tb4 = (len(tb4) == len(c4))
                _n4_keep = min(len(c4), 260)
                _klines_4h_closed = [
                    {
                        "open": float(o4[-_n4_keep + i]),
                        "high": float(h4[-_n4_keep + i]),
                        "low": float(l4[-_n4_keep + i]),
                        "close": float(c4[-_n4_keep + i]),
                        "volume": float(v4[-_n4_keep + i]),
                        **({"taker_buy_base": float(tb4[-_n4_keep + i])} if has_tb4 else {}),
                    }
                    for i in range(_n4_keep)
                ]
                e20_4 = calculate_ema(c4, 20)
                e50_4 = calculate_ema(c4, 50)
                e200_4 = calculate_ema(c4, 200) if len(c4) >= 200 else calculate_ema(c4, min(len(c4), 100))
                tr_4 = (
                    "STRONG_BULLISH" if (c4[-1] > e20_4 > e50_4)
                    else ("STRONG_BEARISH" if (c4[-1] < e20_4 < e50_4)
                          else ("BULLISH" if e20_4 > e50_4 else "BEARISH"))
                )
                qf_4h = None
                if evaluate_all_quant_factors and len(c4) >= 50:
                    try:
                        _q4 = evaluate_all_quant_factors(c4, h4, l4, v4)
                        qf_4h = {
                            "composite_quant_score": _q4.get("composite_quant_score", 50.0),
                            "signal": _q4.get("signal", "NEUTRAL"),
                            "total_factors_evaluated": _q4.get("total_factors_evaluated", 0),
                            "pillars": _q4.get("pillars", {}),
                        }
                    except Exception:
                        qf_4h = None
                return {
                    "rsi_14": calculate_rsi(c4, 14),
                    "ema_20": e20_4,
                    "ema_50": e50_4,
                    "ema_200": e200_4,
                    "macd": calculate_macd(c4),
                    "trend": tr_4,
                    "candles_count": len(c4),
                    "quant_factors_4h": qf_4h,
                    "_klines_4h_closed": _klines_4h_closed,
                }
            return {"error": "No 4H data", "candles_count": 0}
        except Exception as e:
            return {"error": str(e), "candles_count": 0}

    def _fetch_6h():
        try:
            klines_6h = get_binance_klines(binance_pair, "6h", 260)
            if klines_6h and klines_6h["closes"]:
                c6 = klines_6h["closes"]
                o6 = klines_6h.get("opens") or c6
                h6 = klines_6h.get("highs") or c6
                l6 = klines_6h.get("lows") or c6
                v6 = klines_6h.get("volumes") or [1.0] * len(c6)
                tb6 = klines_6h.get("taker_buy_base") or []
                has_tb6 = (len(tb6) == len(c6))
                _n6_keep = min(len(c6), 250)
                _klines_6h_closed = [
                    {
                        "open": float(o6[-_n6_keep + i]),
                        "high": float(h6[-_n6_keep + i]),
                        "low": float(l6[-_n6_keep + i]),
                        "close": float(c6[-_n6_keep + i]),
                        "volume": float(v6[-_n6_keep + i]),
                        **({"taker_buy_base": float(tb6[-_n6_keep + i])} if has_tb6 else {}),
                    }
                    for i in range(_n6_keep)
                ]
                e20_6 = calculate_ema(c6, 20)
                e50_6 = calculate_ema(c6, 50)
                e200_6 = calculate_ema(c6, 200) if len(c6) >= 200 else calculate_ema(c6, min(len(c6), 100))
                tr_6 = (
                    "STRONG_BULLISH" if (c6[-1] > e20_6 > e50_6)
                    else ("STRONG_BEARISH" if (c6[-1] < e20_6 < e50_6)
                          else ("BULLISH" if e20_6 > e50_6 else "BEARISH"))
                )
                return {
                    "rsi_14": calculate_rsi(c6, 14),
                    "ema_20": e20_6,
                    "ema_50": e50_6,
                    "ema_200": e200_6,
                    "trend": tr_6,
                    "candles_count": len(c6),
                    "_klines_6h_closed": _klines_6h_closed,
                }
            return {"error": "No 6H data", "candles_count": 0}
        except Exception as e:
            return {"error": str(e), "candles_count": 0}

    def _fetch_1d():
        try:
            klines_d = get_binance_klines(binance_pair, "1d", 365)
            if klines_d and klines_d["closes"]:
                closes_d = klines_d["closes"]
                highs_d = klines_d.get("highs") or closes_d
                lows_d = klines_d.get("lows") or closes_d
                e20_d = calculate_ema(closes_d, 20)
                e50_d = calculate_ema(closes_d, 50)
                e200_d = calculate_ema(closes_d, 200) if len(closes_d) >= 200 else calculate_ema(closes_d, min(len(closes_d), 100))
                return {
                    "rsi_14": calculate_rsi(closes_d, 14),
                    "ema_20": e20_d,
                    "ema_50": e50_d,
                    "ema_200": e200_d,
                    "high_365d": round(max(highs_d), 6),
                    "low_365d": round(min(lows_d), 6),
                    "macd": calculate_macd(closes_d),
                    "trend": "BULLISH" if e20_d > e50_d else "BEARISH",
                    "candles_count": len(closes_d),
                }
            return {"error": "No daily data", "candles_count": 0}
        except Exception as e:
            return {"error": str(e), "candles_count": 0}

    with ThreadPoolExecutor(max_workers=4) as ex:
        f_1h = ex.submit(_fetch_1h)
        f_4h = ex.submit(_fetch_4h)
        f_6h = ex.submit(_fetch_6h)
        f_1d = ex.submit(_fetch_1d)
        result["tf_1h"] = f_1h.result()
        result["tf_4h"] = f_4h.result()
        result["tf_6h"] = f_6h.result()
        result["tf_1d"] = f_1d.result()

    return result


def get_multi_timeframe_fast(binance_pair="BTCUSDT"):
    """
    Fast multi-timeframe analysis using only Binance data (deep 500x1H + 300x4H + 365x1D).
    Used for bulk scanning of the full universe.
    """
    result = {"pair": binance_pair}

    # 1H timeframe
    result["tf_1h"] = get_market_indicators_fast(binance_pair)

    # 4H timeframe (300 bars = 50 days)
    try:
        klines_4h = get_binance_klines(binance_pair, "4h", 300)
        if klines_4h and klines_4h["closes"]:
            c4 = klines_4h["closes"]
            result["tf_4h"] = {
                "rsi_14": calculate_rsi(c4, 14),
                "ema_20": calculate_ema(c4, 20),
                "ema_50": calculate_ema(c4, 50),
                "ema_200": calculate_ema(c4, 200) if len(c4) >= 200 else calculate_ema(c4, min(len(c4), 100)),
                "trend": "BULLISH" if calculate_ema(c4, 9) > calculate_ema(c4, 20) else "BEARISH",
                "candles_count": len(c4),
            }
    except Exception:
        result["tf_4h"] = {"error": "N/A", "candles_count": 0}

    # 1D timeframe (365 bars = 1 full year)
    try:
        klines_d = get_binance_klines(binance_pair, "1d", 365)
        if klines_d and klines_d["closes"]:
            cd = klines_d["closes"]
            result["tf_1d"] = {
                "rsi_14": calculate_rsi(cd, 14),
                "ema_20": calculate_ema(cd, 20),
                "ema_50": calculate_ema(cd, 50),
                "ema_200": calculate_ema(cd, 200) if len(cd) >= 200 else calculate_ema(cd, min(len(cd), 100)),
                "macd": calculate_macd(cd),
                "trend": "BULLISH" if calculate_ema(cd, 20) > calculate_ema(cd, 50) else "BEARISH",
                "candles_count": len(cd),
            }
    except Exception:
        result["tf_1d"] = {"error": "N/A", "candles_count": 0}

    return result


# ===================================================================
# BATCH SCANNING (PARALLEL)
# ===================================================================
def batch_quick_scan(pairs_list, max_workers=5):
    """
    Scan multiple pairs in parallel for quick screening.
    Returns dict of pair -> indicators.
    """
    results = {}
    
    def scan_one(pair_info):
        bp = pair_info.get("pair", pair_info.get("symbol", "").replace("-USD", "USDT"))
        try:
            data = get_market_indicators_fast(bp, pair_info.get("symbol"))
            return bp, data
        except Exception as e:
            return bp, {"error": str(e), "data_quality": "FAILED"}
    
    with ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = {executor.submit(scan_one, p): p for p in pairs_list}
        for future in as_completed(futures):
            try:
                pair, data = future.result()
                results[pair] = data
            except Exception as exc:
                logger.warning("batch_quick_scan future failed: %s", exc)
    
    return results


if __name__ == "__main__":
    print("=== CRYPTO FUTURES MARKET DATA ENGINE v2.0 ===")
    print(f"\n--- FX Rate ---")
    print(json.dumps(get_fx_info(), indent=2))
    
    print(f"\n--- Full Universe Count ---")
    universe = get_full_universe()
    print(f"Total tradeable pairs: {len(universe)}")
    
    print(f"\n--- Top 20 Movers ---")
    movers = get_top_movers(20)
    for i, m in enumerate(movers):
        print(f"  {i+1}. {m['pair']:12s} | Score: {m.get('opportunity_score', 0):6.3f} | "
              f"Change: {m.get('price_change_24h_pct', 0):+6.2f}% | "
              f"Vol: ${m.get('volume_24h_usd', 0)/1e6:,.1f}M | {m['tier']}")
    
    print(f"\n--- BTC Indicators (Fast) ---")
    data = get_market_indicators_fast("BTCUSDT", "BTC-USD")
    print(json.dumps({k: v for k, v in data.items() if k not in ["timestamp"]}, indent=2, ensure_ascii=False))
