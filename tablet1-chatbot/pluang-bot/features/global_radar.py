"""
Pilar 21 (T3.12) — Global Cross-Exchange Liquidity Radar: Coinbase US Institutional Premium
Index + Bybit/OKX Global Aggregated Open Interest & Funding Dispersion.

Formulas (Section 12.2):
  1. Coinbase Institutional Spot Premium (bps):
         CB_Prem_{bps, t} = ((P_{Coinbase, USD} - P_{Binance, USDT}) / P_{Binance, USDT}) * 10^4
     Rolling z-score Z_CB:
       - Z_CB > +1.8 -> US institutional spot buying (confirms Longs)
       - Z_CB < -1.8 -> US institutional selling / Asia retail froth trap
  2. Global Aggregated Open Interest & Funding Dispersion:
         OI_{Global, t} = OI_{Binance, t} + OI_{Bybit, t} + OI_{OKX, t}
  3. Graceful Degradation:
     If any external venue is slow or offline, falls back cleanly to Binance data without blocking.
"""

from __future__ import annotations

import ipaddress
import logging
import time
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np
import requests

logger = logging.getLogger(__name__)

_DOH_CACHE: Dict[str, Tuple[float, str]] = {}
_DOH_TTL_SEC: float = 300.0


def _doh_resolve(domain: str, timeout: float = 2.0) -> Optional[str]:
    """
    Resolve an A record via DNS-over-HTTPS (Cloudflare + Google) with 5-min TTL cache.
    Shared by global_radar and hyperliquid_radar for ISP DNS resilience.
    """
    host = str(domain or "").strip().lower()
    if not host:
        return None
    now = time.time()
    cached = _DOH_CACHE.get(host)
    if cached and (now - cached[0]) < _DOH_TTL_SEC:
        return cached[1]

    endpoints = (
        f"https://1.1.1.1/dns-query?name={host}&type=A",
        f"https://dns.google/resolve?name={host}&type=A",
    )
    for url in endpoints:
        try:
            resp = requests.get(
                url,
                headers={"accept": "application/dns-json", "User-Agent": "PyrofuelQuantBot/3.0"},
                timeout=timeout,
            )
            if resp.status_code != 200:
                continue
            payload = resp.json()
            for ans in (payload.get("Answer") or []):
                if int(ans.get("type", 0) or 0) == 1:
                    ip_str = str(ans.get("data") or "").strip()
                    try:
                        ipaddress.IPv4Address(ip_str)
                        _DOH_CACHE[host] = (now, ip_str)
                        return ip_str
                    except ValueError:
                        continue
        except Exception as exc:
            logger.debug("DoH resolve failed for %s via %s: %s", host, url, exc)
            continue
    return None


def compute_coinbase_premium(
    coinbase_usd_price: Optional[float],
    binance_usdt_price: Optional[float],
    premium_history_bps: Optional[Sequence[float]] = None,
) -> Dict[str, Any]:
    """
    Compute Coinbase US Institutional Spot Premium Index in basis points (`cb_prem_bps`)
    and its rolling z-score (`cb_prem_zscore`).
    """
    if (
        coinbase_usd_price is None
        or binance_usdt_price is None
        or float(coinbase_usd_price) <= 0.0
        or float(binance_usdt_price) <= 0.0
    ):
        return {
            "status": "OFFLINE_FALLBACK",
            "cb_prem_bps": 0.0,
            "cb_prem_zscore": 0.0,
            "us_institutional_buying": False,
            "asia_retail_trap": False,
            "signal": "NEUTRAL_OFFLINE",
        }

    cb_px = float(coinbase_usd_price)
    bn_px = float(binance_usdt_price)
    prem_bps = ((cb_px - bn_px) / bn_px) * 1e4

    if premium_history_bps is not None and len(premium_history_bps) >= 3:
        hist = np.asarray(list(premium_history_bps), dtype=float)
        mu = float(np.mean(hist))
        sd = float(np.std(hist))
        z_cb = ((prem_bps - mu) / sd) if sd > 1e-6 else (prem_bps / 5.0)
    else:
        # Typical baseline: normal Coinbase-Binance spread std ~ 4.0 bps
        z_cb = prem_bps / 4.0

    us_buying = bool(z_cb > 1.8)
    asia_trap = bool(z_cb < -1.8)

    if us_buying:
        sig = "US_INSTITUTIONAL_BUYING"
    elif asia_trap:
        sig = "US_INSTITUTIONAL_SELLING_ASIA_TRAP"
    else:
        sig = "NEUTRAL"

    return {
        "status": "OK",
        "cb_prem_bps": float(prem_bps),
        "cb_prem_zscore": float(z_cb),
        "us_institutional_buying": us_buying,
        "asia_retail_trap": asia_trap,
        "signal": sig,
    }


def compute_global_oi_and_funding(
    binance_oi: float,
    bybit_oi: Optional[float] = None,
    okx_oi: Optional[float] = None,
    binance_funding: float = 0.0,
    bybit_funding: Optional[float] = None,
    okx_funding: Optional[float] = None,
    global_oi_history: Optional[Sequence[float]] = None,
    mark_price: Optional[float] = None,
    binance_oi_is_usd: bool = True,
    bybit_oi_is_usd: bool = True,
    okx_oi_is_usd: bool = True,
) -> Dict[str, Any]:
    """
    Aggregate global Open Interest STRICTLY IN USD NOTIONAL across Binance, Bybit, and OKX:
        OI_{Global, USD, t} = OI_{Binance, USD, t} + OI_{Bybit, USD, t} + OI_{OKX, USD, t}
    Converts any base-coin OI inputs to USD using `mark_price` when `*_is_usd=False`, and
    sanitizes/rejects anomalous cross-venue unit mismatches (>100x or <0.001x vs Binance).
    """
    px_ref = float(mark_price) if (mark_price is not None and np.isfinite(mark_price) and float(mark_price) > 0.0) else 0.0

    def _to_usd(val: Optional[float], is_usd: bool) -> Optional[float]:
        if val is None or not np.isfinite(val):
            return None
        v = max(0.0, float(val))
        if is_usd:
            return v
        if px_ref > 0.0:
            return v * px_ref
        return None

    bn_oi_raw = _to_usd(binance_oi, binance_oi_is_usd)
    bn_oi = bn_oi_raw if bn_oi_raw is not None else 0.0

    by_oi_usd = _to_usd(bybit_oi, bybit_oi_is_usd)
    ok_oi_usd = _to_usd(okx_oi, okx_oi_is_usd)

    anomalies: List[str] = []
    # Cross-venue unit sanity check: reject 1000x/100,000x base-vs-USD unit mismatches
    if bn_oi > 0.0:
        if by_oi_usd is not None and by_oi_usd > 0.0:
            ratio_by = by_oi_usd / bn_oi
            if ratio_by > 100.0 or ratio_by < 0.001:
                logger.warning(
                    "Global OI anomaly: Bybit OI %.2f vs Binance OI %.2f (ratio=%.4g) — rejecting Bybit OI",
                    by_oi_usd, bn_oi, ratio_by,
                )
                anomalies.append(f"BYBIT_UNIT_MISMATCH(ratio={ratio_by:.4g})")
                by_oi_usd = None
        if ok_oi_usd is not None and ok_oi_usd > 0.0:
            ratio_ok = ok_oi_usd / bn_oi
            if ratio_ok > 100.0 or ratio_ok < 0.001:
                logger.warning(
                    "Global OI anomaly: OKX OI %.2f vs Binance OI %.2f (ratio=%.4g) — rejecting OKX OI",
                    ok_oi_usd, bn_oi, ratio_ok,
                )
                anomalies.append(f"OKX_UNIT_MISMATCH(ratio={ratio_ok:.4g})")
                ok_oi_usd = None

    by_oi = by_oi_usd if by_oi_usd is not None else 0.0
    ok_oi = ok_oi_usd if ok_oi_usd is not None else 0.0

    oi_global = bn_oi + by_oi + ok_oi
    venues_online = 1 + (1 if by_oi_usd is not None else 0) + (1 if ok_oi_usd is not None else 0)

    # Funding rates and weights (weighted strictly by USD notional OI)
    fund_list: List[float] = [float(binance_funding)]
    weights: List[float] = [max(bn_oi, 1.0)]
    if bybit_funding is not None and np.isfinite(bybit_funding):
        fund_list.append(float(bybit_funding))
        weights.append(max(by_oi, 1.0))
    if okx_funding is not None and np.isfinite(okx_funding):
        fund_list.append(float(okx_funding))
        weights.append(max(ok_oi, 1.0))

    w_sum = sum(weights)
    weighted_funding = sum(f * w for f, w in zip(fund_list, weights)) / w_sum if w_sum > 0 else float(binance_funding)
    funding_dispersion_bps = (max(fund_list) - min(fund_list)) * 1e4 if len(fund_list) >= 2 else 0.0

    if global_oi_history is not None and len(global_oi_history) >= 3:
        hist = np.asarray(list(global_oi_history), dtype=float)
        prev_oi = float(hist[-1])
        delta_global_oi_pct = ((oi_global - prev_oi) / prev_oi * 100.0) if prev_oi > 1e-12 else 0.0
        mu = float(np.mean(hist))
        sd = float(np.std(hist))
        global_oi_z = ((oi_global - mu) / sd) if sd > 1e-6 else 0.0
    else:
        delta_global_oi_pct = 0.0
        global_oi_z = 0.0

    return {
        "oi_unit": "USD",
        "oi_global": float(oi_global),
        "oi_global_usd": float(oi_global),
        "oi_binance": float(bn_oi),
        "oi_binance_usd": float(bn_oi),
        "oi_bybit": float(by_oi),
        "oi_bybit_usd": float(by_oi),
        "oi_okx": float(ok_oi),
        "oi_okx_usd": float(ok_oi),
        "oi_unit_anomalies": anomalies,
        "venues_online": int(venues_online),
        "delta_global_oi_pct": float(delta_global_oi_pct),
        "global_oi_zscore": float(global_oi_z),
        "global_weighted_funding": float(weighted_funding),
        "funding_dispersion_bps": float(funding_dispersion_bps),
    }


def fetch_global_liquidity_radar(
    symbol: str = "BTCUSDT",
    binance_spot_price: Optional[float] = None,
    binance_oi: float = 0.0,
    binance_funding: float = 0.0,
    premium_history_bps: Optional[Sequence[float]] = None,
    global_oi_history: Optional[Sequence[float]] = None,
    timeout: float = 2.0,
    binance_oi_is_usd: bool = True,
) -> Dict[str, Any]:
    """
    Query Coinbase Spot (`BTC-USD` / `ETH-USD` / `SOL-USD`), Bybit Linear Tickers,
    and OKX Swap Open Interest — normalizing ALL venue Open Interest strictly to USD notional
    with full graceful degradation if offline.
    """
    sym_u = symbol.upper()
    base_coin = sym_u[:-4] if sym_u.endswith("USDT") else sym_u

    cb_price: Optional[float] = None
    bybit_oi_usd: Optional[float] = None
    bybit_funding: Optional[float] = None
    bybit_mark_px: Optional[float] = None
    okx_oi_usd: Optional[float] = None
    okx_oi_ccy: Optional[float] = None

    headers = {"User-Agent": "PyrofuelQuantBot/3.0"}

    def _get_coinbase():
        try:
            resp_cb = requests.get(
                f"https://api.exchange.coinbase.com/products/{base_coin}-USD/ticker",
                headers=headers,
                timeout=timeout,
            )
            if resp_cb.status_code == 200:
                cb_data = resp_cb.json()
                if "price" in cb_data:
                    return float(cb_data["price"])
        except Exception as exc:
            logger.debug("Coinbase ticker fallback for %s: %s", base_coin, exc)
        return None

    def _get_bybit():
        try:
            resp_by = requests.get(
                "https://api.bybit.com/v5/market/tickers",
                params={"category": "linear", "symbol": sym_u},
                headers=headers,
                timeout=timeout,
            )
            if resp_by.status_code == 200:
                by_list = resp_by.json().get("result", {}).get("list", [])
                if by_list:
                    entry = by_list[0]
                    mk_px = None
                    for k_px in ("markPrice", "lastPrice", "indexPrice"):
                        if entry.get(k_px) not in (None, ""):
                            try:
                                v_px = float(entry[k_px])
                                if v_px > 0:
                                    mk_px = v_px
                                    break
                            except (TypeError, ValueError):
                                pass
                    # Prefer USD notional directly from Bybit `openInterestValue`; fallback to base qty * price
                    oi_usd_v = None
                    if entry.get("openInterestValue") not in (None, ""):
                        try:
                            val = float(entry["openInterestValue"])
                            if val > 0:
                                oi_usd_v = val
                        except (TypeError, ValueError):
                            pass
                    if oi_usd_v is None and entry.get("openInterest") not in (None, ""):
                        try:
                            base_qty = float(entry["openInterest"])
                            ref_p = mk_px or (float(binance_spot_price) if binance_spot_price else 0.0)
                            if base_qty > 0 and ref_p > 0:
                                oi_usd_v = base_qty * ref_p
                        except (TypeError, ValueError):
                            pass
                    fr_v = float(entry["fundingRate"]) if ("fundingRate" in entry and entry["fundingRate"] != "") else None
                    return oi_usd_v, fr_v, mk_px
        except Exception as exc:
            logger.debug("Bybit ticker fallback for %s: %s", sym_u, exc)
        return None, None, None

    def _get_okx():
        try:
            inst_id = f"{base_coin}-USDT-SWAP"
            resp_ok = requests.get(
                "https://www.okx.com/api/v5/public/open-interest",
                params={"instType": "SWAP", "instId": inst_id},
                headers=headers,
                timeout=timeout,
            )
            if resp_ok.status_code == 200:
                ok_list = resp_ok.json().get("data", [])
                if ok_list:
                    row = ok_list[0]
                    oi_usd_v = None
                    oi_ccy_v = None
                    if row.get("oiUsd") not in (None, ""):
                        try:
                            val = float(row["oiUsd"])
                            if val > 0:
                                oi_usd_v = val
                        except (TypeError, ValueError):
                            pass
                    if row.get("oiCcy") not in (None, ""):
                        try:
                            val = float(row["oiCcy"])
                            if val > 0:
                                oi_ccy_v = val
                        except (TypeError, ValueError):
                            pass
                    return oi_usd_v, oi_ccy_v
        except Exception as exc:
            logger.debug("OKX OI fallback for %s: %s", base_coin, exc)
        return None, None

    from concurrent.futures import ThreadPoolExecutor as _GlobalTPE
    _ex_gr = _GlobalTPE(max_workers=3)
    try:
        _f_cb = _ex_gr.submit(_get_coinbase)
        _f_by = _ex_gr.submit(_get_bybit)
        _f_ok = _ex_gr.submit(_get_okx)
        try:
            cb_price = _f_cb.result(timeout=timeout + 0.5)
        except Exception:
            cb_price = None
        try:
            bybit_oi_usd, bybit_funding, bybit_mark_px = _f_by.result(timeout=timeout + 0.5)
        except Exception:
            bybit_oi_usd, bybit_funding, bybit_mark_px = None, None, None
        try:
            okx_oi_usd, okx_oi_ccy = _f_ok.result(timeout=timeout + 0.5)
        except Exception:
            okx_oi_usd, okx_oi_ccy = None, None
    finally:
        _ex_gr.shutdown(wait=False, cancel_futures=True)

    # Resolve best reference USD price for base-coin -> USD fallback conversions
    ref_price_usd = None
    for cand_px in (binance_spot_price, bybit_mark_px, cb_price):
        if cand_px is not None and float(cand_px) > 0:
            ref_price_usd = float(cand_px)
            break

    # Convert OKX base-coin OI (`oiCcy`) to USD if `oiUsd` was absent
    if okx_oi_usd is None and okx_oi_ccy is not None and ref_price_usd is not None and ref_price_usd > 0:
        okx_oi_usd = okx_oi_ccy * ref_price_usd

    cb_metrics = compute_coinbase_premium(
        coinbase_usd_price=cb_price,
        binance_usdt_price=binance_spot_price,
        premium_history_bps=premium_history_bps,
    )
    oi_metrics = compute_global_oi_and_funding(
        binance_oi=binance_oi,
        bybit_oi=bybit_oi_usd,
        okx_oi=okx_oi_usd,
        binance_funding=binance_funding,
        bybit_funding=bybit_funding,
        okx_funding=None,
        global_oi_history=global_oi_history,
        mark_price=ref_price_usd,
        binance_oi_is_usd=binance_oi_is_usd,
        bybit_oi_is_usd=True,
        okx_oi_is_usd=True,
    )

    return {
        **cb_metrics,
        **oi_metrics,
        "symbol": sym_u,
    }
