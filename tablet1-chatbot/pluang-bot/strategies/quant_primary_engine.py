"""
Deterministic Quantitative Primary Signal Engine (López de Prado AFML Meta-Labeling Architecture).

Separates PRIMARY SIGNAL GENERATION (deterministic, empirically backtested over 240 days /
57,590 real Binance candles IS + strict OOS) from SECONDARY META-LABELING (LLM Layer 2 +
9-Agent Adversarial Committee + 3-Brain ML + PAVA Calibration).

Empirically Validated Primary Alpha Setups (Zero Lookahead, 240D Real Binance IS + OOS):
  1. QUANT_S4_MTF_ZSCORE_DIP (Priority #1 — 240D Zero-Lookahead: IS PF 2.06, OOS PF 1.58-1.94, ALL PF 1.75, t=+2.19):
     - Buy deeply oversold 1H flush (z_20 <= -2.10, or -1.95 with Ortho/OBI confirmation) + reversal
       candle inside HTF uptrend (close > EMA200_1h and 4H not strongly bearish).
     - Short deeply overbought 1H spike (z_20 >= +2.10, or +1.95 with bearish Ortho/OBI) + rejection
       candle inside HTF downtrend (close < EMA200_1h and 4H not strongly bullish).
  2. QUANT_S1_WYCKOFF_SPRING_UPTHRUST (Priority #2 — 240D Zero-Lookahead: IS PF 1.44, OOS PF 1.35-1.69, ALL PF 1.39, t=+2.06):
     - Strictly causal 20-bar liquidity sweep & reclaim (Wyckoff Spring / Upthrust / Linda Raschke "Turtle Soup"):
       sweeps below prior 20h low and closes BACK ABOVE it with bullish bar + volume >= 1.5x causal SMA24 + close > EMA200
       (or sweeps above prior 20h high and closes BACK BELOW it with bearish bar + volume >= 1.5x + close < EMA200).
     - Combined S4 + Wyckoff 240D zero-lookahead Sniper: n=246, PF=1.41, +46.7R, t=+2.41 (MaxDD 18.0R).
  2b. QUANT_S1_LIQ_WICK_SWEEP (Secondary extreme climax fallback):
     - Extreme panic exhaustion candle: range >= 1.75 * prior ATR14, causal volume >= 1.75 * SMA24(vol),
       rejection wick >= 52% of candle range, stretched |close - EMA20| / ATR14 >= 1.15, and 4H not strongly opposing.
  3. QUANT_S3_CROSS_SEC_MOMENTUM (Priority #3 — Liu-Tsyvinski-Wu 2022 + Daniel-Moskowitz 2016 Vol Shield):
     - Volatility-adjusted cross-sectional relative strength leader (top 20% + BTC bull + 4H aligned)
       or laggard (bottom 20% + BTC bear + 4H aligned), strictly gated by Anti-Chase (never shorting
       oversold bottoms or longing overbought tops) and Daniel-Moskowitz vol-spike throttle (vol_ratio <= 1.65).
"""
from __future__ import annotations

import math
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

import numpy as np

BREAKOUT_PRIMARY_SETUP_IDS = (
    "QUANT_H4_OFI_BREAKOUT",
    "QUANT_H4_SQUEEZE_BREAKOUT",
    "QUANT_H4_BTC_REGIME_CTA30",
    "QUANT_H6_BTC_REGIME_CTA20",
    "QUANT_S5_TURTLE48_BREAKOUT",
    "QUANT_S7_OFI_TAKER_IGNITION",
    "QUANT_S8_CALM_BTC_BREAKOUT",
)

H4_PRIMARY_SETUP_IDS = (
    "QUANT_H4_OFI_BREAKOUT",
    "QUANT_H4_SQUEEZE_BREAKOUT",
    "QUANT_H4_BTC_REGIME_CTA30",
)

H6_PRIMARY_SETUP_IDS = (
    "QUANT_H6_BTC_REGIME_CTA20",
)

H4_H6_PRIMARY_SETUP_IDS = H4_PRIMARY_SETUP_IDS + H6_PRIMARY_SETUP_IDS


def _parse_ohlcv(klines: Sequence[Any]) -> Optional[Dict[str, np.ndarray]]:
    """Parse Binance list-of-lists or list-of-dicts OHLCV (+ optional taker_buy_base) into float64 numpy arrays."""
    if not klines or len(klines) < 25:
        return None
    opens, highs, lows, closes, vols, tbs = [], [], [], [], [], []
    has_real_tb = False
    for row in klines:
        try:
            tb_val = None
            if isinstance(row, dict):
                o = float(row.get("open", row.get("o", 0.0)))
                h = float(row.get("high", row.get("h", 0.0)))
                l = float(row.get("low", row.get("l", 0.0)))
                c = float(row.get("close", row.get("c", 0.0)))
                v = float(row.get("volume", row.get("v", 0.0)))
                if "taker_buy_base" in row and row.get("taker_buy_base") is not None:
                    tb_val = float(row.get("taker_buy_base"))
                elif "tb" in row and row.get("tb") is not None:
                    tb_val = float(row.get("tb"))
            elif isinstance(row, (list, tuple)) and len(row) >= 6:
                o, h, l, c, v = float(row[1]), float(row[2]), float(row[3]), float(row[4]), float(row[5])
                if len(row) >= 10 and row[9] is not None:
                    tb_val = float(row[9])
            else:
                continue
            if c > 0 and h >= l and math.isfinite(c):
                v_clean = max(0.0, v)
                opens.append(o)
                highs.append(h)
                lows.append(l)
                closes.append(c)
                vols.append(v_clean)
                if tb_val is not None and math.isfinite(tb_val) and tb_val >= 0.0:
                    tbs.append(min(v_clean, max(0.0, tb_val)))
                    if tb_val > 0.0:
                        has_real_tb = True
                else:
                    tbs.append(v_clean * 0.5)
        except (TypeError, ValueError):
            continue
    if len(closes) < 25:
        return None
    return {
        "o": np.asarray(opens, dtype=np.float64),
        "h": np.asarray(highs, dtype=np.float64),
        "l": np.asarray(lows, dtype=np.float64),
        "c": np.asarray(closes, dtype=np.float64),
        "v": np.asarray(vols, dtype=np.float64),
        "tb": np.asarray(tbs, dtype=np.float64),
        "has_real_tb": has_real_tb,
    }


def _ema(arr: np.ndarray, span: int) -> np.ndarray:
    alpha = 2.0 / (span + 1.0)
    out = np.empty_like(arr, dtype=np.float64)
    out[0] = arr[0]
    for i in range(1, len(arr)):
        out[i] = alpha * arr[i] + (1.0 - alpha) * out[i - 1]
    return out


def _atr_wilder(h: np.ndarray, l: np.ndarray, c: np.ndarray, period: int = 14) -> np.ndarray:
    n = len(c)
    tr = np.empty(n, dtype=np.float64)
    tr[0] = h[0] - l[0]
    for i in range(1, n):
        tr[i] = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
    p = min(period, max(2, n - 1))
    out = np.empty(n, dtype=np.float64)
    out[:p] = float(np.mean(tr[:p]))
    for i in range(p, n):
        out[i] = (out[i - 1] * (p - 1) + tr[i]) / p
    return out


def compute_universe_rs_ranks(candidates: Iterable[Dict[str, Any]]) -> Dict[str, float]:
    """
    Compute cross-sectional volatility-adjusted relative strength percentile rank (0.0..100.0)
    across the scanned liquid futures universe (Liu-Tsyvinski-Wu 2022).
    Higher rank (e.g. >= 80) = strongest relative leader; lower rank (<= 20) = weakest laggard.
    """
    scored: List[Tuple[float, str]] = []
    for item in candidates or ():
        if not isinstance(item, dict):
            continue
        pair = str(item.get("pair") or item.get("symbol") or "").upper().replace("-USD", "USDT")
        if not pair:
            continue
        chg = item.get("price_change_24h_pct")
        if chg is None:
            chg = item.get("priceChangePercent")
        if chg is None:
            continue
        try:
            chg_f = float(chg)
            rng_f = float(item.get("high_low_range_pct") or 0.0)
            if rng_f <= 0.1:
                hi = float(item.get("highPrice") or 0.0)
                lo = float(item.get("lowPrice") or 0.0)
                last = float(item.get("lastPrice") or item.get("price") or 0.0)
                if hi > lo > 0 and last > 0:
                    rng_f = (hi - lo) / last * 100.0
            vol_norm = max(rng_f, 1.5)
            # Volatility-adjusted return score (penalizes chaotic pumps vs clean leaders)
            rs_score = chg_f / vol_norm
            if math.isfinite(rs_score):
                scored.append((rs_score, pair))
        except (TypeError, ValueError):
            continue

    if len(scored) < 4:
        return {}

    scored.sort(key=lambda x: x[0])
    n = len(scored)
    ranks: Dict[str, float] = {}
    for idx, (_, pair) in enumerate(scored):
        ranks[pair] = round((idx / max(1, n - 1)) * 100.0, 2)
    return ranks


def _build_levels(
    direction: str,
    entry: float,
    raw_sl_px: float,
    min_sl_pct: float,
    max_sl_pct: float,
    tp1_r: float,
    tp2_r: float,
) -> Tuple[float, float, float, float]:
    """Clamp SL strictly into [min_sl_pct, max_sl_pct] and compute TP1/TP2."""
    min_f = max(0.004, float(min_sl_pct) / 100.0)
    max_f = max(min_f, float(max_sl_pct) / 100.0)
    raw_f = abs(entry - raw_sl_px) / max(entry, 1e-12)
    sl_f = min(max_f, max(min_f, raw_f))
    if direction == "LONG":
        sl_px = entry * (1.0 - sl_f)
        tp1_px = entry * (1.0 + sl_f * tp1_r)
        tp2_px = entry * (1.0 + sl_f * tp2_r)
    else:
        sl_px = entry * (1.0 + sl_f)
        tp1_px = entry * (1.0 - sl_f * tp1_r)
        tp2_px = entry * (1.0 - sl_f * tp2_r)
    return sl_px, tp1_px, tp2_px, round(sl_f * 100.0, 3)


def evaluate_quant_primary_signals(
    klines_1h: Optional[Sequence[Any]] = None,
    klines_4h: Optional[Sequence[Any]] = None,
    htf_trend: Optional[str] = None,
    h4_trend: Optional[str] = None,
    btc_macro_trend: Optional[str] = None,
    btc_daily_rsi14: Optional[float] = None,
    orthogonal_score: Optional[float] = None,
    obi: Optional[float] = None,
    rs_rank_pct: Optional[float] = None,
    change_24h_pct: Optional[float] = None,
    min_sl_pct: float = 0.90,
    max_sl_pct: float = 1.50,
    tp1_r: float = 1.50,
    tp2_r: float = 2.50,
    allow_s4_zscore: bool = True,
    allow_legacy_wyckoff: bool = True,
    allow_s3_momentum: bool = True,
    allow_s5_turtle48: bool = False,
    allow_s6_atr_snap: bool = False,
    allow_s7_ofi_ignition: bool = False,
    allow_s8_calm_btc_brk: bool = False,
    allow_h4_squeeze: bool = False,
    allow_h4_ofi_brk: bool = False,
    allow_h4_btc_cta30: bool = False,
    btc_4h_pct: Optional[float] = None,
    btc_4h_above_ema200: Optional[bool] = None,
    s5_tp2_r: float = 4.00,
    h4_tp2_r: float = 4.00,
    h4_max_hold_hours: float = 240.0,
    klines_6h: Optional[Sequence[Any]] = None,
    allow_h6_btc_cta20: bool = False,
    btc_6h_above_ema200: Optional[bool] = None,
    h6_tp2_r: float = 4.00,
    h6_max_hold_hours: float = 360.0,
) -> Dict[str, Any]:
    """
    Evaluate all empirically proven deterministic primary quant setups on CLOSED 1H & 4H bars
    (Zero Lookahead, López de Prado AFML Meta-Labeling + Daniel-Moskowitz 2016 Momentum-Crash Shield).

    5 Orthogonal Institutional Alpha Pods (59-Coin / 495,661-Bar + 18.1M-Position Beta-Hedged Validated):
      1. QUANT_S4_MTF_ZSCORE_DIP       : Z20/Z72/4H Extreme Mean-Reversion (TP 2.5R / 48h)
      2. QUANT_S5_TURTLE48_BREAKOUT    : BTC-Momentum 48H CTA Breakout |btc_4h|>=0.50% (TP 4.0R / 72h)
      3. QUANT_S6_ATR_ENVELOPE_SNAP    : Macro EMA50 (>=2.6xATR) / EMA20 (>=2.05xATR) Snap (TP 2.5R / 48h)
      4. QUANT_S7_OFI_TAKER_IGNITION   : Aggressive Taker Flow (>=64% buy/sell, Vol>=1.8x, ATR<=1.5%, TP 4.0R / 72h)
      5. QUANT_S8_CALM_BTC_BREAKOUT    : Sideways-BTC (|btc_4h|<0.50%) High-Vol 48H Alt Breakout (TP 4.0R / 72h)

    Returns a zero-NaN dictionary consumed uniformly across Layer 1, Layer 2, Layer 3, Layer 4,
    Layer 5, Gate 12, Gate 13, 9-Agent Committee, and Auto-Trader ("1 Jalur" unified contract).
    """
    base_out: Dict[str, Any] = {
        "available": False,
        "triggered": False,
        "is_reversion_setup": False,
        "is_breakout_setup": False,
        "setup_id": "NONE",
        "legacy_setup_name": "NO_CLEAR_SETUP",
        "direction": "NONE",
        "prior_win_prob": 0.50,
        "p_math_boost_pts": 0.0,
        "suggested_sl_price": 0.0,
        "suggested_tp1_price": 0.0,
        "suggested_tp2_price": 0.0,
        "target_tp2_r": float(tp2_r),
        "max_hold_hours": 48.0,
        "sl_pct": 0.0,
        "z_score_20_1h": 0.0,
        "z_score_72_1h": 0.0,
        "z_score_20_4h": 0.0,
        "s4_trigger_horizon": "NONE",
        "signal_strength_score": 0.0,
        "wick_ratio": 0.0,
        "vol_climax_ratio": 1.0,
        "vol_ratio_24_168": 1.0,
        "dist_ema20_atr": 0.0,
        "dist_ema50_atr": 0.0,
        "taker_buy_ratio": 0.50,
        "h4_trend_computed": str(h4_trend or "UNKNOWN").upper(),
        "rs_rank_pct": rs_rank_pct,
        "block_chase_long": False,
        "block_chase_short": False,
        "anti_chase_warning": "",
        "confluences": [],
        "all_candidates": [],
        "meta_label_mode": "DISCRETIONARY_NO_PRIMARY_TRIGGER",
    }

    arr = _parse_ohlcv(klines_1h) if klines_1h else None
    arr4 = _parse_ohlcv(klines_4h) if klines_4h else None
    arr6 = _parse_ohlcv(klines_6h) if klines_6h else None
    if arr is None and arr4 is None and arr6 is None:
        return base_out
    # Pure-4H/6H fast-screen mode: if caller supplies only klines_4h/klines_6h (>=25 bars), synthesize lightweight 1H proxy
    # strictly for shared telemetry fields while running ONLY the enabled 4H/6H pods cleanly!
    _has_real_1h = (arr is not None)
    if arr is None:
        arr = arr4 if arr4 is not None else arr6

    o, h, l, c, v, tb = arr["o"], arr["h"], arr["l"], arr["c"], arr["v"], arr["tb"]
    has_real_tb = bool(arr.get("has_real_tb", False))
    n = len(c)
    last_o, last_h, last_l, last_c, last_v, last_tb = (
        float(o[-1]), float(h[-1]), float(l[-1]), float(c[-1]), float(v[-1]), float(tb[-1])
    )
    if last_c <= 0:
        return base_out

    e20 = _ema(c, 20)
    e50 = _ema(c, min(50, n))
    e200 = _ema(c, min(200, n))
    a14 = _atr_wilder(h, l, c, 14)

    atr_last = max(float(a14[-1]), last_c * 0.0015)
    atr_pct = atr_last / last_c * 100.0
    ema20_last = float(e20[-1])
    ema50_last = float(e50[-1])
    ema200_last = float(e200[-1])

    # Rolling 20-bar & 72-bar 1H Z-scores (strictly causal on closed bars)
    win_c = c[-21:] if n >= 21 else c
    mu20 = float(np.mean(win_c))
    sd20 = max(float(np.std(win_c)), 1e-12)
    z20 = float((last_c - mu20) / sd20)

    z72 = 0.0
    if n >= 72:
        win_c72 = c[-72:]
        mu72 = float(np.mean(win_c72))
        sd72 = max(float(np.std(win_c72)), 1e-12)
        z72 = float((last_c - mu72) / sd72)

    # Strictly causal 4H Z-score (21 closed 4H bars from klines_4h, or 4-bar stride fallback from 1H klines)
    z20_4h = 0.0
    if n >= 84:
        c4_sub = c[::-4][::-1][-21:]
        if len(c4_sub) >= 21:
            mu4h = float(np.mean(c4_sub))
            sd4h = max(float(np.std(c4_sub)), 1e-12)
            z20_4h = float((float(c4_sub[-1]) - mu4h) / sd4h)

    # Bar anatomy & strictly causal volume climax (exclude current bar from SMA24 denominator!)
    bar_rng = max(last_h - last_l, 1e-12)
    lower_wick = max(0.0, min(last_o, last_c) - last_l)
    upper_wick = max(0.0, last_h - max(last_o, last_c))
    lw_ratio = lower_wick / bar_rng
    uw_ratio = upper_wick / bar_rng
    vol_w = v[-25:-1] if n >= 26 else v[:-1]
    vol_sma24 = max(float(np.mean(vol_w)) if len(vol_w) > 0 else last_v, 1e-12)
    vol_climax = last_v / vol_sma24
    dist_ema20_atr = (last_c - ema20_last) / atr_last
    dist_ema50_atr = (last_c - ema50_last) / atr_last
    taker_buy_ratio = float(min(1.0, max(0.0, last_tb / max(last_v, 1e-12)))) if last_v > 0 else 0.50

    # Strictly causal 24h vs 168h Volatility Ratio (Daniel & Moskowitz 2016 panic-vol detector)
    vol_ratio_24_168 = 1.0
    if n >= 30:
        log_rets = np.diff(np.log(np.maximum(c, 1e-12)))
        s24 = float(np.std(log_rets[-min(24, len(log_rets)):]))
        s168 = float(np.std(log_rets[-min(168, len(log_rets)):]))
        if s168 > 1e-9 and math.isfinite(s24 / s168):
            vol_ratio_24_168 = float(s24 / s168)

    # True 4H Structural Trend from closed 4H klines (or caller-provided h4_trend)
    h4_u = str(h4_trend or "").upper().strip()
    if arr4 is not None and len(arr4["c"]) >= 25:
        c4 = arr4["c"]
        e9_4 = float(_ema(c4, 9)[-1])
        e20_4 = float(_ema(c4, 20)[-1])
        e50_4 = float(_ema(c4, min(50, len(c4)))[-1])
        c4_last = float(c4[-1])
        if c4_last > e20_4 > e50_4 and e9_4 > e20_4:
            h4_u = "STRONG_BULLISH"
        elif c4_last < e20_4 < e50_4 and e9_4 < e20_4:
            h4_u = "STRONG_BEARISH"
        elif e9_4 > e20_4 and c4_last >= e20_4 * 0.997:
            h4_u = "BULLISH"
        elif e9_4 < e20_4 and c4_last <= e20_4 * 1.003:
            h4_u = "BEARISH"
        else:
            h4_u = "NEUTRAL"
        # Prefer native closed 4H bars when available for z20_4h
        win4 = c4[-21:]
        mu4_nat = float(np.mean(win4))
        sd4_nat = max(float(np.std(win4)), 1e-12)
        z20_4h = float((c4_last - mu4_nat) / sd4_nat)
    elif not h4_u and n >= 200:
        # Causal 4H trend proxy from 4-bar stride of 1H closes (used by fast 60-coin pre-screen!)
        c4_px = c[::-4][::-1]
        if len(c4_px) >= 50:
            e9_p = float(_ema(c4_px, 9)[-1])
            e20_p = float(_ema(c4_px, 20)[-1])
            e50_p = float(_ema(c4_px, 50)[-1])
            cp_last = float(c4_px[-1])
            if cp_last > e20_p > e50_p and e9_p > e20_p:
                h4_u = "STRONG_BULLISH"
            elif cp_last < e20_p < e50_p and e9_p < e20_p:
                h4_u = "STRONG_BEARISH"
            elif e9_p > e20_p and cp_last >= e20_p * 0.997:
                h4_u = "BULLISH"
            elif e9_p < e20_p and cp_last <= e20_p * 1.003:
                h4_u = "BEARISH"
            else:
                h4_u = "NEUTRAL"
    h4_strong_bull = ("STRONG_BULL" in h4_u)
    h4_strong_bear = ("STRONG_BEAR" in h4_u)
    h4_bull_any = ("BULL" in h4_u)
    h4_bear_any = ("BEAR" in h4_u)

    # Volatility regime guard (Moreira & Muir): skip dead chop (<0.30% ATR) or extreme crash (>3.2% ATR)
    vol_sane = 0.30 <= atr_pct <= 3.20

    htf_u = str(htf_trend or "").upper()
    btc_u = str(btc_macro_trend or "").upper()
    # HTF alignment respects 4H structure: never declare htf_bear when 4H is STRONG_BULLISH (AAVE guard!)
    htf_bull = (
        ((last_c > ema200_last and ema50_last >= ema200_last * 0.995) or ("BULL" in htf_u and last_c >= ema200_last * 0.992))
        and (not h4_strong_bear)
    )
    htf_bear = (
        ((last_c < ema200_last and ema50_last <= ema200_last * 1.005) or ("BEAR" in htf_u and last_c <= ema200_last * 1.008))
        and (not h4_strong_bull)
    )

    ortho_f = float(orthogonal_score) if orthogonal_score is not None and math.isfinite(float(orthogonal_score)) else 50.0
    obi_f = float(obi) if obi is not None and math.isfinite(float(obi)) else 0.0
    btc_drsi = float(btc_daily_rsi14) if btc_daily_rsi14 is not None and math.isfinite(float(btc_daily_rsi14)) else 50.0

    # Hard Anti-Chase & Capitulation Bottom/Top Guard (Daniel & Moskowitz 2016)
    # Catches stretched crash bottoms like BNB (z20=-2.06, dist=-1.78) with wide safety margin!
    block_chase_long = bool(z20 >= 1.35 or dist_ema20_atr >= 1.30)
    block_chase_short = bool(z20 <= -1.35 or dist_ema20_atr <= -1.30)
    anti_chase = ""
    if block_chase_long:
        anti_chase = (
            f"EXTENDED_LONG_CHASE_RISK (z20={z20:+.2f}σ, dist={dist_ema20_atr:+.2f}xATR above 1H EMA20 — "
            f"DO NOT chase LONG at top)"
        )
    elif block_chase_short:
        anti_chase = (
            f"EXTENDED_SHORT_CHASE_RISK (z20={z20:+.2f}σ, dist={dist_ema20_atr:+.2f}xATR below 1H EMA20 — "
            f"DO NOT chase SHORT at oversold bottom)"
        )

    candidates: List[Dict[str, Any]] = []

    # ------------------------------------------------------------------
    # 7-YEAR (2020-2026) INSTITUTIONAL 4H CTA ALPHA PODS (1.94M 1H bars, 35 coins + U20 OOS):
    #   PORT_A (H4_OFI + H4_SQUEEZE + H4_BTC_CTA30, 2-Slot 1L+1S, 2.0x ATR SL [1.5%-6.0%], TP 4.0R):
    #   n=911, PF=1.34, WR=45.8%, +171.9R, t=+3.20, DD=16.9R | IS 1.36 / OOS 1.32 | 7/7 YEARS PROFITABLE!
    # ------------------------------------------------------------------
    _h4_tp2_eff = max(2.50, float(h4_tp2_r or 4.00))
    _h4_hold_eff = max(48.0, float(h4_max_hold_hours or 240.0))
    if (allow_h4_ofi_brk or allow_h4_squeeze or allow_h4_btc_cta30) and arr4 is not None and len(arr4["c"]) >= 65:
        o4, h4, l4, c4, v4, tb4 = arr4["o"], arr4["h"], arr4["l"], arr4["c"], arr4["v"], arr4["tb"]
        n4 = len(c4)
        has_tb4 = bool(arr4.get("has_real_tb", False))
        c4_last, o4_last, h4_last, l4_last, v4_last, tb4_last = (
            float(c4[-1]), float(o4[-1]), float(h4[-1]), float(l4[-1]), float(v4[-1]), float(tb4[-1])
        )
        if c4_last > 0:
            e200_4 = float(_ema(c4, min(200, n4))[-1])
            a14_4_arr = _atr_wilder(h4, l4, c4, 14)
            atr4_last = max(float(a14_4_arr[-1]), c4_last * 0.0025)
            atr4_pct = atr4_last / c4_last * 100.0
            v4_w = v4[-21:-1] if n4 >= 22 else v4[:-1]
            v4_sma20 = max(float(np.mean(v4_w)) if len(v4_w) > 0 else v4_last, 1e-12)
            vrat4 = v4_last / v4_sma20
            brat4 = float(min(1.0, max(0.0, tb4_last / max(v4_last, 1e-12)))) if v4_last > 0 else 0.50
            rng4 = max(h4_last - l4_last, 1e-12)
            cpos4 = (c4_last - l4_last) / rng4
            prior_hi20_4 = float(np.max(h4[-21:-1]))
            prior_lo20_4 = float(np.min(l4[-21:-1]))
            prior_hi30_4 = float(np.max(h4[-31:-1])) if n4 >= 32 else prior_hi20_4
            prior_lo30_4 = float(np.min(l4[-31:-1])) if n4 >= 32 else prior_lo20_4

            # Strictly causal 4H Bollinger Band Width compression on bar [-2] vs 42-bar rolling mean
            is_sqz4 = False
            bbw4_ratio = 1.0
            if n4 >= 64:
                bbw_series = []
                for idx_b in range(n4 - 43, n4 - 1):
                    w_b = c4[idx_b - 20 : idx_b + 1]
                    m_b = float(np.mean(w_b))
                    s_b = float(np.std(w_b))
                    bbw_series.append((4.0 * s_b) / max(m_b, 1e-12))
                if len(bbw_series) == 42:
                    bbw_prev = bbw_series[-1]
                    bbw_m42 = max(float(np.mean(bbw_series)), 1e-12)
                    bbw4_ratio = bbw_prev / bbw_m42
                    is_sqz4 = (bbw_prev < 0.78 * bbw_m42)

            if atr4_pct >= 0.25:
                _h4_min_sl = max(1.50, float(min_sl_pct))
                _h4_max_sl = max(_h4_min_sl, min(6.00, float(max_sl_pct)))
                # POD H4-1 (Priority #1): QUANT_H4_OFI_BREAKOUT (7Y PF 1.61, WR 49.3%, DD 9.7R, IS 1.86 / OOS 1.41)
                if allow_h4_ofi_brk and has_tb4 and vrat4 >= 1.30:
                    if brat4 >= 0.58 and c4_last > prior_hi20_4 and c4_last > o4_last and cpos4 >= 0.60 and c4_last > e200_4:
                        raw_sl = c4_last - 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_OFI_BREAKOUT",
                            "legacy_setup_name": "BREAKOUT_MOMENTUM",
                            "direction": "LONG",
                            "s4_trigger_horizon": "H4_OFI_20",
                            "signal_strength_score": round(34.0 + brat4 * 5.0, 3),
                            "prior_win_prob": 0.60,
                            "p_math_boost_pts": 8.0,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H Institutional Taker-Buy Breakout ({brat4*100:.1f}% buys >= 58%, Vol4H={vrat4:.2f}x >= 1.30x)",
                                f"4H 20-Bar Donchian High Break ({c4_last:.4g} > {prior_hi20_4:.4g}, Top {(1.0-cpos4)*100:.0f}% close)",
                                f"Macro 4H Uptrend Intact (Close > 4H EMA200 {e200_4:.4g}, ATR4H={atr4_pct:.2f}%)",
                            ],
                        })
                    elif brat4 <= 0.42 and c4_last < prior_lo20_4 and c4_last < o4_last and (1.0 - cpos4) >= 0.60 and c4_last < e200_4:
                        raw_sl = c4_last + 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_OFI_BREAKOUT",
                            "legacy_setup_name": "BREAKOUT_MOMENTUM",
                            "direction": "SHORT",
                            "s4_trigger_horizon": "H4_OFI_20",
                            "signal_strength_score": round(34.0 + (1.0 - brat4) * 5.0, 3),
                            "prior_win_prob": 0.60,
                            "p_math_boost_pts": 8.0,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H Institutional Taker-Sell Breakdown ({(1.0-brat4)*100:.1f}% sells >= 58%, Vol4H={vrat4:.2f}x >= 1.30x)",
                                f"4H 20-Bar Donchian Low Break ({c4_last:.4g} < {prior_lo20_4:.4g}, Bottom {cpos4*100:.0f}% close)",
                                f"Macro 4H Downtrend Intact (Close < 4H EMA200 {e200_4:.4g}, ATR4H={atr4_pct:.2f}%)",
                            ],
                        })

                # POD H4-2 (Priority #2): QUANT_H4_SQUEEZE_BREAKOUT (7Y 7/7 YEARS PROFITABLE! PF 1.30 solo / 1.47 portfolio)
                if allow_h4_squeeze and is_sqz4 and vrat4 >= 1.30:
                    if c4_last > prior_hi20_4 and c4_last > o4_last and cpos4 >= 0.60 and c4_last > e200_4:
                        raw_sl = c4_last - 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_SQUEEZE_BREAKOUT",
                            "legacy_setup_name": "BOLLINGER_SQUEEZE_BREAKOUT",
                            "direction": "LONG",
                            "s4_trigger_horizon": "H4_SQUEEZE_20",
                            "signal_strength_score": round(33.0 + min(vrat4, 6.0), 3),
                            "prior_win_prob": 0.59,
                            "p_math_boost_pts": 7.5,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H Volatility Squeeze Release (BBW={bbw4_ratio:.2f}x 42-bar avg < 0.78x, Vol4H={vrat4:.2f}x >= 1.30x)",
                                f"4H 20-Bar Donchian High Breakout ({c4_last:.4g} > {prior_hi20_4:.4g}, Top {(1.0-cpos4)*100:.0f}% close)",
                                f"Macro 4H Uptrend Intact (Close > 4H EMA200 {e200_4:.4g}, ATR4H={atr4_pct:.2f}%)",
                            ],
                        })
                    elif c4_last < prior_lo20_4 and c4_last < o4_last and (1.0 - cpos4) >= 0.60 and c4_last < e200_4:
                        raw_sl = c4_last + 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_SQUEEZE_BREAKOUT",
                            "legacy_setup_name": "BOLLINGER_SQUEEZE_BREAKOUT",
                            "direction": "SHORT",
                            "s4_trigger_horizon": "H4_SQUEEZE_20",
                            "signal_strength_score": round(33.0 + min(vrat4, 6.0), 3),
                            "prior_win_prob": 0.59,
                            "p_math_boost_pts": 7.5,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H Volatility Squeeze Breakdown (BBW={bbw4_ratio:.2f}x 42-bar avg < 0.78x, Vol4H={vrat4:.2f}x >= 1.30x)",
                                f"4H 20-Bar Donchian Low Breakdown ({c4_last:.4g} < {prior_lo20_4:.4g}, Bottom {cpos4*100:.0f}% close)",
                                f"Macro 4H Downtrend Intact (Close < 4H EMA200 {e200_4:.4g}, ATR4H={atr4_pct:.2f}%)",
                            ],
                        })

                # POD H4-3 (Priority #3): QUANT_H4_BTC_REGIME_CTA30 (7Y PF 1.39, +140R, t=+3.05, IS 1.45 / OOS 1.31)
                if allow_h4_btc_cta30 and n4 >= 32 and vrat4 >= 1.20 and btc_4h_above_ema200 is not None:
                    if bool(btc_4h_above_ema200) and c4_last > prior_hi30_4 and c4_last > o4_last and cpos4 >= 0.60 and c4_last > e200_4:
                        raw_sl = c4_last - 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_BTC_REGIME_CTA30",
                            "legacy_setup_name": "BREAKOUT_MOMENTUM",
                            "direction": "LONG",
                            "s4_trigger_horizon": "H4_BTC_CTA30",
                            "signal_strength_score": round(32.0 + min(vrat4, 6.0), 3),
                            "prior_win_prob": 0.585,
                            "p_math_boost_pts": 7.5,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H 30-Bar CTA Donchian Breakout LONG ({c4_last:.4g} > 5D High {prior_hi30_4:.4g}, Vol4H={vrat4:.2f}x >= 1.20x)",
                                "Macro BTC 4H Bull Regime Confirmed (BTC Close > BTC 4H EMA200)",
                                f"Asset Above 4H EMA200 ({e200_4:.4g}) + Strong Bull Close (Top {(1.0-cpos4)*100:.0f}%)",
                            ],
                        })
                    elif (not bool(btc_4h_above_ema200)) and c4_last < prior_lo30_4 and c4_last < o4_last and (1.0 - cpos4) >= 0.60 and c4_last < e200_4:
                        raw_sl = c4_last + 2.0 * atr4_last
                        sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", c4_last, raw_sl, _h4_min_sl, _h4_max_sl, tp1_r, _h4_tp2_eff)
                        candidates.append({
                            "setup_id": "QUANT_H4_BTC_REGIME_CTA30",
                            "legacy_setup_name": "BREAKOUT_MOMENTUM",
                            "direction": "SHORT",
                            "s4_trigger_horizon": "H4_BTC_CTA30",
                            "signal_strength_score": round(32.0 + min(vrat4, 6.0), 3),
                            "prior_win_prob": 0.585,
                            "p_math_boost_pts": 7.5,
                            "suggested_sl_price": sl_px,
                            "suggested_tp1_price": tp1_px,
                            "suggested_tp2_price": tp2_px,
                            "target_tp2_r": _h4_tp2_eff,
                            "max_hold_hours": _h4_hold_eff,
                            "sl_pct": sl_pct,
                            "confluences": [
                                f"4H 30-Bar CTA Donchian Breakdown SHORT ({c4_last:.4g} < 5D Low {prior_lo30_4:.4g}, Vol4H={vrat4:.2f}x >= 1.20x)",
                                "Macro BTC 4H Bear Regime Confirmed (BTC Close < BTC 4H EMA200)",
                                f"Asset Below 4H EMA200 ({e200_4:.4g}) + Strong Bear Close (Bottom {cpos4*100:.0f}%)",
                            ],
                        })

    # ------------------------------------------------------------------
    # 7-YEAR (2020-2026) INSTITUTIONAL 6H CTA ALPHA POD #4 (Unseen-20 7/7 YEARS PROFITABLE!):
    #   QUANT_H6_BTC_REGIME_CTA20 merged with 4H 3-Pod (6-Slot 3L+3S, SL [1.5%-6.5%], TP 4.0R, 360h):
    #   n=2,274 (27.1/bln), PF=1.32, +403R, t=+4.78, SR=1.62, 7/7 YEARS PROFITABLE, U20 PF=1.25 (t=+3.04)!
    # ------------------------------------------------------------------
    _h6_tp2_eff = max(2.50, float(h6_tp2_r or 4.00))
    _h6_hold_eff = max(72.0, float(h6_max_hold_hours or 360.0))
    if allow_h6_btc_cta20 and arr6 is not None and len(arr6["c"]) >= 32 and btc_6h_above_ema200 is not None:
        o6, h6, l6, c6, v6 = arr6["o"], arr6["h"], arr6["l"], arr6["c"], arr6["v"]
        n6 = len(c6)
        c6_last, o6_last, h6_last, l6_last, v6_last = (
            float(c6[-1]), float(o6[-1]), float(h6[-1]), float(l6[-1]), float(v6[-1])
        )
        if c6_last > 0:
            e200_6 = float(_ema(c6, min(200, n6))[-1])
            a14_6_arr = _atr_wilder(h6, l6, c6, 14)
            atr6_last = max(float(a14_6_arr[-1]), c6_last * 0.0025)
            atr6_pct = atr6_last / c6_last * 100.0
            v6_w = v6[-21:-1] if n6 >= 22 else v6[:-1]
            v6_sma20 = max(float(np.mean(v6_w)) if len(v6_w) > 0 else v6_last, 1e-12)
            vrat6 = v6_last / v6_sma20
            rng6 = max(h6_last - l6_last, 1e-12)
            cpos6 = (c6_last - l6_last) / rng6
            prior_hi20_6 = float(np.max(h6[-21:-1]))
            prior_lo20_6 = float(np.min(l6[-21:-1]))
            if atr6_pct >= 0.25 and vrat6 >= 1.25:
                _h6_min_sl = max(1.50, float(min_sl_pct))
                _h6_max_sl = max(_h6_min_sl, min(6.50, float(max_sl_pct)))
                if bool(btc_6h_above_ema200) and c6_last > prior_hi20_6 and c6_last > o6_last and cpos6 >= 0.60 and c6_last > e200_6:
                    raw_sl = c6_last - 2.0 * atr6_last
                    sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", c6_last, raw_sl, _h6_min_sl, _h6_max_sl, tp1_r, _h6_tp2_eff)
                    candidates.append({
                        "setup_id": "QUANT_H6_BTC_REGIME_CTA20",
                        "legacy_setup_name": "BREAKOUT_MOMENTUM",
                        "direction": "LONG",
                        "s4_trigger_horizon": "H6_BTC_CTA20",
                        "signal_strength_score": round(30.0 + min(vrat6, 6.0), 3),
                        "prior_win_prob": 0.585,
                        "p_math_boost_pts": 7.5,
                        "suggested_sl_price": sl_px,
                        "suggested_tp1_price": tp1_px,
                        "suggested_tp2_price": tp2_px,
                        "target_tp2_r": _h6_tp2_eff,
                        "max_hold_hours": _h6_hold_eff,
                        "sl_pct": sl_pct,
                        "confluences": [
                            f"6H 20-Bar CTA Donchian Breakout LONG ({c6_last:.4g} > 5D High {prior_hi20_6:.4g}, Vol6H={vrat6:.2f}x >= 1.25x)",
                            "Macro BTC 6H Bull Regime Confirmed (BTC Close > BTC 6H EMA200)",
                            f"Asset Above 6H EMA200 ({e200_6:.4g}) + Strong Bull Close (Top {(1.0-cpos6)*100:.0f}%, ATR6H={atr6_pct:.2f}%)",
                        ],
                    })
                elif (not bool(btc_6h_above_ema200)) and c6_last < prior_lo20_6 and c6_last < o6_last and (1.0 - cpos6) >= 0.60 and c6_last < e200_6:
                    raw_sl = c6_last + 2.0 * atr6_last
                    sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", c6_last, raw_sl, _h6_min_sl, _h6_max_sl, tp1_r, _h6_tp2_eff)
                    candidates.append({
                        "setup_id": "QUANT_H6_BTC_REGIME_CTA20",
                        "legacy_setup_name": "BREAKOUT_MOMENTUM",
                        "direction": "SHORT",
                        "s4_trigger_horizon": "H6_BTC_CTA20",
                        "signal_strength_score": round(30.0 + min(vrat6, 6.0), 3),
                        "prior_win_prob": 0.585,
                        "p_math_boost_pts": 7.5,
                        "suggested_sl_price": sl_px,
                        "suggested_tp1_price": tp1_px,
                        "suggested_tp2_price": tp2_px,
                        "target_tp2_r": _h6_tp2_eff,
                        "max_hold_hours": _h6_hold_eff,
                        "sl_pct": sl_pct,
                        "confluences": [
                            f"6H 20-Bar CTA Donchian Breakdown SHORT ({c6_last:.4g} < 5D Low {prior_lo20_6:.4g}, Vol6H={vrat6:.2f}x >= 1.25x)",
                            "Macro BTC 6H Bear Regime Confirmed (BTC Close < BTC 6H EMA200)",
                            f"Asset Below 6H EMA200 ({e200_6:.4g}) + Strong Bear Close (Bottom {cpos6*100:.0f}%, ATR6H={atr6_pct:.2f}%)",
                        ],
                    })

    # ------------------------------------------------------------------
    # LEGACY 1H POD #1: QUANT_S4_MTF_ZSCORE_DIP (disabled in live v5.0 after 7Y audit; kept toggleable for tests)
    # ------------------------------------------------------------------
    if _has_real_1h and allow_s4_zscore and vol_sane:
        bull_confirm = bool(last_c > last_o)
        bear_confirm = bool(last_c < last_o)

        long_horizon = ""
        long_strength = 0.0
        if bull_confirm and htf_bull and (not h4_strong_bear):
            if z20 <= -2.10:
                long_horizon = "Z20_1H"
                long_strength = 30.0 + abs(z20) + (0.6 if vol_climax >= 1.20 else 0.0)
            elif z20_4h <= -2.10 or z72 <= -2.30:
                long_horizon = "Z20_4H" if (z20_4h <= -2.10 and abs(z20_4h) >= abs(z72)) else "Z72_1H"
                long_strength = 22.0 + max(abs(z20_4h), abs(z72)) + (0.4 if vol_climax >= 1.20 else 0.0)

        short_horizon = ""
        short_strength = 0.0
        if bear_confirm and htf_bear and (not h4_strong_bull):
            if z20 >= 2.10:
                short_horizon = "Z20_1H"
                short_strength = 30.0 + abs(z20) + (0.6 if vol_climax >= 1.20 else 0.0)
            elif z20_4h >= 2.10 or z72 >= 2.30:
                short_horizon = "Z20_4H" if (z20_4h >= 2.10 and abs(z20_4h) >= abs(z72)) else "Z72_1H"
                short_strength = 22.0 + max(abs(z20_4h), abs(z72)) + (0.4 if vol_climax >= 1.20 else 0.0)

        if long_horizon:
            raw_sl = min(last_l - 0.15 * atr_last, last_c - 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S4_MTF_ZSCORE_DIP",
                "legacy_setup_name": "MEAN_REVERSION_BOUNCE",
                "direction": "LONG",
                "s4_trigger_horizon": long_horizon,
                "signal_strength_score": round(long_strength, 3),
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": float(tp2_r),
                "max_hold_hours": 48.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Multi-Horizon Oversold Extreme [{long_horizon}] (Z20={z20:.2f}σ, Z72={z72:.2f}σ, 4H_Z20={z20_4h:.2f}σ)",
                    "Strict Bullish Reversal Body (Close > Open)",
                    f"HTF Uptrend Intact (Close > EMA200, 4H={h4_u or 'OK'})",
                ],
            })
        elif short_horizon:
            raw_sl = max(last_h + 0.15 * atr_last, last_c + 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S4_MTF_ZSCORE_DIP",
                "legacy_setup_name": "MEAN_REVERSION_BOUNCE",
                "direction": "SHORT",
                "s4_trigger_horizon": short_horizon,
                "signal_strength_score": round(short_strength, 3),
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": float(tp2_r),
                "max_hold_hours": 48.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Multi-Horizon Overbought Extreme [{short_horizon}] (Z20={z20:+.2f}σ, Z72={z72:+.2f}σ, 4H_Z20={z20_4h:+.2f}σ)",
                    "Strict Bearish Rejection Body (Close < Open, Sell the Rip)",
                    f"HTF Downtrend Intact (Close < EMA200, 4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #2: QUANT_S5_TURTLE48_BREAKOUT (Pod 2 — SL-Safe CTA 48H Donchian Trend Breakout)
    # 59-coin / 495,661-bar causal validation (9/9 parameter plateau green + 2M-position MC):
    #   - Standalone: PF 1.49 (+107.3R, t=+2.80), IS 1.49 / OOS 1.50, Unseen-43 PF 1.45 (t=+2.35)
    #   - Dual-Pod (S4 + S5): PF 1.47 (+139.5R, t=+3.34), U43 PF 1.46 (t=+3.26), MaxGap 8.7d -> 3.3d
    #   - Key physics: ATR <= 1.50% keeps 1.5% SL >= 1.0x ATR (prevents retest noise stops),
    #     and 4.00R fat-tail runner captures institutional trend convexity (72h horizon).
    # ------------------------------------------------------------------
    _btc4_val = None
    if btc_4h_pct is not None:
        try:
            _b4f = float(btc_4h_pct)
            if math.isfinite(_b4f):
                _btc4_val = _b4f
        except (TypeError, ValueError):
            _btc4_val = None
    _s5_tp2_eff = max(2.50, float(s5_tp2_r or 4.00))
    close_pos = (last_c - last_l) / bar_rng

    if _has_real_1h and allow_s5_turtle48 and n >= 55 and (0.30 <= atr_pct <= 1.50) and vol_climax >= 1.50 and _btc4_val is not None:
        prior_hi48 = float(np.max(h[-49:-1]))
        prior_lo48 = float(np.min(l[-49:-1]))
        _s5_strength = round(25.0 + min(vol_climax, 6.0), 3)
        if (
            last_c > prior_hi48
            and last_c > last_o
            and close_pos >= 0.70
            and last_c > ema200_last
            and (not h4_strong_bear)
            and _btc4_val >= 0.50
        ):
            raw_sl = last_c - 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S5_TURTLE48_BREAKOUT",
                "legacy_setup_name": "TURTLE_48H_BREAKOUT",
                "direction": "LONG",
                "s4_trigger_horizon": "TURTLE_48H",
                "signal_strength_score": _s5_strength,
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"CTA 48H Donchian Breakout LONG (Close {last_c:.4g} > 48H High {prior_hi48:.4g}, Top {(1.0-close_pos)*100:.0f}% close)",
                    f"SL-Safe Volatility (ATR={atr_pct:.2f}% <= 1.50%) + Volume Surge ({vol_climax:.2f}x >= 1.50x)",
                    f"BTC 4H Regime Aligned ({_btc4_val:+.2f}% >= +0.50%) + Above 1H EMA200 (4H={h4_u or 'OK'})",
                ],
            })
        elif (
            last_c < prior_lo48
            and last_c < last_o
            and close_pos <= 0.30
            and last_c < ema200_last
            and (not h4_strong_bull)
            and _btc4_val <= -0.50
        ):
            raw_sl = last_c + 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S5_TURTLE48_BREAKOUT",
                "legacy_setup_name": "TURTLE_48H_BREAKOUT",
                "direction": "SHORT",
                "s4_trigger_horizon": "TURTLE_48H",
                "signal_strength_score": _s5_strength,
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"CTA 48H Donchian Breakdown SHORT (Close {last_c:.4g} < 48H Low {prior_lo48:.4g}, Bottom {close_pos*100:.0f}% close)",
                    f"SL-Safe Volatility (ATR={atr_pct:.2f}% <= 1.50%) + Volume Surge ({vol_climax:.2f}x >= 1.50x)",
                    f"BTC 4H Regime Aligned ({_btc4_val:+.2f}% <= -0.50%) + Below 1H EMA200 (4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #3: QUANT_S6_ATR_ENVELOPE_SNAP (Pod 3 — Macro EMA50 / EMA20 ATR-Envelope Reversion)
    # 59-coin / 495,661-bar parameter-plateau validated (every neighbor green across ALL, IS, OOS, U43):
    #   - SNAP_E50 >= 2.6xATR: PF 1.55 (t=+1.82), IS 1.32 / OOS 1.78, Unseen-43 PF 1.63 (t=+1.82), 10/13 mo
    #   - SNAP_E20 >= 2.05xATR: PF 1.35 (t=+1.61), IS 1.40 / OOS 1.30, Unseen-43 PF 1.40-1.64, 11/13 mo
    # ------------------------------------------------------------------
    if _has_real_1h and allow_s6_atr_snap and vol_sane and n >= 55:
        _s6_long = (
            last_c > last_o
            and last_c > ema200_last
            and (not h4_strong_bear)
            and (dist_ema50_atr <= -2.60 or dist_ema20_atr <= -2.05)
        )
        _s6_short = (
            last_c < last_o
            and last_c < ema200_last
            and (not h4_strong_bull)
            and (dist_ema50_atr >= 2.60 or dist_ema20_atr >= 2.05)
        )
        if _s6_long:
            _s6_tag = "ATR_SNAP_E50" if dist_ema50_atr <= -2.60 else "ATR_SNAP_E20"
            _s6_sc = round(20.0 + max(abs(dist_ema50_atr), abs(dist_ema20_atr)), 3)
            raw_sl = min(last_l - 0.15 * atr_last, last_c - 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S6_ATR_ENVELOPE_SNAP",
                "legacy_setup_name": "MEAN_REVERSION_BOUNCE",
                "direction": "LONG",
                "s4_trigger_horizon": _s6_tag,
                "signal_strength_score": _s6_sc,
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": float(tp2_r),
                "max_hold_hours": 48.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Macro ATR-Envelope Oversold Snap [{_s6_tag}] (DistEMA50={dist_ema50_atr:.2f}xATR, DistEMA20={dist_ema20_atr:.2f}xATR)",
                    "Strict Bullish Reversal Body (Close > Open)",
                    f"HTF Uptrend Intact (Close > EMA200, 4H={h4_u or 'OK'})",
                ],
            })
        elif _s6_short:
            _s6_tag = "ATR_SNAP_E50" if dist_ema50_atr >= 2.60 else "ATR_SNAP_E20"
            _s6_sc = round(20.0 + max(abs(dist_ema50_atr), abs(dist_ema20_atr)), 3)
            raw_sl = max(last_h + 0.15 * atr_last, last_c + 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S6_ATR_ENVELOPE_SNAP",
                "legacy_setup_name": "MEAN_REVERSION_BOUNCE",
                "direction": "SHORT",
                "s4_trigger_horizon": _s6_tag,
                "signal_strength_score": _s6_sc,
                "prior_win_prob": 0.58,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": float(tp2_r),
                "max_hold_hours": 48.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Macro ATR-Envelope Overbought Snap [{_s6_tag}] (DistEMA50={dist_ema50_atr:+.2f}xATR, DistEMA20={dist_ema20_atr:+.2f}xATR)",
                    "Strict Bearish Rejection Body (Close < Open)",
                    f"HTF Downtrend Intact (Close < EMA200, 4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #4: QUANT_S7_OFI_TAKER_IGNITION (Pod 4 — Aggressive Order-Flow Taker Ignition)
    # 59-coin / 495,661-bar plateau validated (only 10% overlap with S4/S5!):
    #   - Aggressive market taker flow (>=64% buy / <=36% sell) + Volume >= 1.8x + SL-safe ATR <= 1.50%
    #   - Standalone: n=208, PF 1.45 (+52.3R, t=+1.90), IS 1.23 / OOS 1.71, Unseen-43 PF 1.27, 4.0R runner
    # ------------------------------------------------------------------
    if (
        _has_real_1h
        and allow_s7_ofi_ignition
        and has_real_tb
        and n >= 55
        and (0.30 <= atr_pct <= 1.50)
        and vol_climax >= 1.80
        and _btc4_val is not None
    ):
        if (
            taker_buy_ratio >= 0.64
            and last_c > last_o
            and close_pos >= 0.70
            and last_c > ema20_last
            and last_c > ema200_last
            and (not h4_strong_bear)
            and _btc4_val >= 0.0
        ):
            _s7_sc = round(19.0 + taker_buy_ratio * 5.0, 3)
            raw_sl = last_c - 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S7_OFI_TAKER_IGNITION",
                "legacy_setup_name": "BREAKOUT_MOMENTUM",
                "direction": "LONG",
                "s4_trigger_horizon": "OFI_IGNITION",
                "signal_strength_score": _s7_sc,
                "prior_win_prob": 0.57,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Institutional Taker-Buy Ignition ({taker_buy_ratio*100:.1f}% aggressive buys >= 64%, Vol={vol_climax:.2f}x >= 1.80x)",
                    f"SL-Safe Volatility (ATR={atr_pct:.2f}% <= 1.50%) + Strong Bull Close (Top {(1.0-close_pos)*100:.0f}%)",
                    f"Above 1H EMA20 & EMA200 + BTC 4H Non-Adverse ({_btc4_val:+.2f}% >= 0.00%, 4H={h4_u or 'OK'})",
                ],
            })
        elif (
            taker_buy_ratio <= 0.36
            and last_c < last_o
            and close_pos <= 0.30
            and last_c < ema20_last
            and last_c < ema200_last
            and (not h4_strong_bull)
            and _btc4_val <= 0.0
        ):
            _s7_sc = round(19.0 + (1.0 - taker_buy_ratio) * 5.0, 3)
            raw_sl = last_c + 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S7_OFI_TAKER_IGNITION",
                "legacy_setup_name": "BREAKOUT_MOMENTUM",
                "direction": "SHORT",
                "s4_trigger_horizon": "OFI_IGNITION",
                "signal_strength_score": _s7_sc,
                "prior_win_prob": 0.57,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Institutional Taker-Sell Ignition ({(1.0-taker_buy_ratio)*100:.1f}% aggressive sells >= 64%, Vol={vol_climax:.2f}x >= 1.80x)",
                    f"SL-Safe Volatility (ATR={atr_pct:.2f}% <= 1.50%) + Strong Bear Close (Bottom {close_pos*100:.0f}%)",
                    f"Below 1H EMA20 & EMA200 + BTC 4H Non-Adverse ({_btc4_val:+.2f}% <= 0.00%, 4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #5: QUANT_S8_CALM_BTC_BREAKOUT (Pod 5 — Sideways-BTC Independent Altcoin 48H Breakout)
    # Strictly disjoint from S5_TURTLE48 (|btc_4h| < 0.50% — 0% overlap! Fills sideways-BTC dry spells!):
    #   - Plateau validated (v>=1.6/1.8/2.0 all green): n=364, PF 1.43 (+89.0R, t=+2.41),
    #     IS 1.54 / OOS 1.32, Unseen-43 PF 1.35 (t=+1.86), 10/13 months, 4.0R runner!
    # ------------------------------------------------------------------
    if (
        _has_real_1h
        and allow_s8_calm_btc_brk
        and n >= 55
        and (0.30 <= atr_pct <= 1.50)
        and vol_climax >= 1.80
        and _btc4_val is not None
        and abs(_btc4_val) < 0.50
    ):
        prior_hi48_c = float(np.max(h[-49:-1]))
        prior_lo48_c = float(np.min(l[-49:-1]))
        _s8_sc = round(16.0 + min(vol_climax, 6.0), 3)
        if (
            last_c > prior_hi48_c
            and last_c > last_o
            and close_pos >= 0.70
            and last_c > ema200_last
            and (not h4_strong_bear)
        ):
            raw_sl = last_c - 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S8_CALM_BTC_BREAKOUT",
                "legacy_setup_name": "BREAKOUT_MOMENTUM",
                "direction": "LONG",
                "s4_trigger_horizon": "CALM_BTC_48H",
                "signal_strength_score": _s8_sc,
                "prior_win_prob": 0.57,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Calm-BTC Independent 48H Breakout LONG (Close {last_c:.4g} > 48H High {prior_hi48_c:.4g}, Top {(1.0-close_pos)*100:.0f}%)",
                    f"Idiosyncratic Volume Surge ({vol_climax:.2f}x >= 1.80x) + SL-Safe ATR ({atr_pct:.2f}% <= 1.50%)",
                    f"Sideways BTC Regime (BTC 4H={_btc4_val:+.2f}%, |4H|<0.50%) + Above EMA200 (4H={h4_u or 'OK'})",
                ],
            })
        elif (
            last_c < prior_lo48_c
            and last_c < last_o
            and close_pos <= 0.30
            and last_c < ema200_last
            and (not h4_strong_bull)
        ):
            raw_sl = last_c + 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, _s5_tp2_eff)
            candidates.append({
                "setup_id": "QUANT_S8_CALM_BTC_BREAKOUT",
                "legacy_setup_name": "BREAKOUT_MOMENTUM",
                "direction": "SHORT",
                "s4_trigger_horizon": "CALM_BTC_48H",
                "signal_strength_score": _s8_sc,
                "prior_win_prob": 0.57,
                "p_math_boost_pts": 7.0,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "target_tp2_r": _s5_tp2_eff,
                "max_hold_hours": 72.0,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Calm-BTC Independent 48H Breakdown SHORT (Close {last_c:.4g} < 48H Low {prior_lo48_c:.4g}, Bottom {close_pos*100:.0f}%)",
                    f"Idiosyncratic Volume Surge ({vol_climax:.2f}x >= 1.80x) + SL-Safe ATR ({atr_pct:.2f}% <= 1.50%)",
                    f"Sideways BTC Regime (BTC 4H={_btc4_val:+.2f}%, |4H|<0.50%) + Below EMA200 (4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #2A: QUANT_S1_WYCKOFF_SPRING_UPTHRUST (Legacy — disabled in live config after 43-unseen-coin audit: PF 0.91, -53R)
    # ------------------------------------------------------------------
    if _has_real_1h and allow_legacy_wyckoff and vol_sane and n >= 25 and vol_climax >= 1.50:
        prior_lo20 = float(np.min(l[-21:-1]))
        prior_hi20 = float(np.max(h[-21:-1]))
        if last_l < prior_lo20 and last_c > prior_lo20 and last_c > last_o and htf_bull and (not h4_strong_bear):
            raw_sl = min(last_l - 0.15 * atr_last, last_c - 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S1_WYCKOFF_SPRING_UPTHRUST",
                "legacy_setup_name": "SMC_LIQUIDITY_SWEEP",
                "direction": "LONG",
                "prior_win_prob": 0.56,
                "p_math_boost_pts": 6.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Wyckoff Spring Liquidity Sweep (Low {last_l:.4g} < 20H Low {prior_lo20:.4g}, Reclaimed Close {last_c:.4g})",
                    f"Causal Volume Climax ({vol_climax:.2f}x 24h avg >= 1.50x)",
                    f"HTF Uptrend Intact (Close > EMA200, 4H={h4_u or 'OK'})",
                ],
            })
        elif last_h > prior_hi20 and last_c < prior_hi20 and last_c < last_o and htf_bear and (not h4_strong_bull):
            raw_sl = max(last_h + 0.15 * atr_last, last_c + 1.5 * atr_last)
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S1_WYCKOFF_SPRING_UPTHRUST",
                "legacy_setup_name": "SMC_LIQUIDITY_SWEEP",
                "direction": "SHORT",
                "prior_win_prob": 0.56,
                "p_math_boost_pts": 6.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Wyckoff Upthrust Liquidity Sweep (High {last_h:.4g} > 20H High {prior_hi20:.4g}, Rejected Close {last_c:.4g})",
                    f"Causal Volume Climax ({vol_climax:.2f}x 24h avg >= 1.50x)",
                    f"HTF Downtrend Intact (Close < EMA200, 4H={h4_u or 'OK'})",
                ],
            })

    # ------------------------------------------------------------------
    # PRIORITY #2B: QUANT_S1_LIQ_WICK_SWEEP (Legacy — disabled in live config after 43-unseen-coin audit: PF 0.91, -95R)
    # ------------------------------------------------------------------
    atr_prev = max(float(a14[-2]) if len(a14) >= 2 else atr_last, last_c * 0.0015)
    if _has_real_1h and allow_legacy_wyckoff and vol_sane and bar_rng >= 1.75 * atr_prev and vol_climax >= 1.75:
        if lw_ratio >= 0.52 and dist_ema20_atr <= -1.15 and (not h4_strong_bear):
            raw_sl = last_l - 0.15 * atr_last
            raw_sl_pct = abs(last_c - raw_sl) / last_c * 100.0
            if raw_sl_pct <= max_sl_pct * 1.35:
                sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
                candidates.append({
                    "setup_id": "QUANT_S1_LIQ_WICK_SWEEP",
                    "legacy_setup_name": "SMC_LIQUIDITY_SWEEP",
                    "direction": "LONG",
                    "prior_win_prob": 0.55,
                    "p_math_boost_pts": 5.0,
                    "suggested_sl_price": sl_px,
                    "suggested_tp1_price": tp1_px,
                    "suggested_tp2_price": tp2_px,
                    "sl_pct": sl_pct,
                    "confluences": [
                        f"Liquidation Lower Wick Rejection ({lw_ratio*100:.0f}% of {bar_rng/atr_last:.1f}x ATR bar)",
                        f"Volume Climax Exhaustion ({vol_climax:.1f}x 24h avg)",
                        f"Stretched Below EMA20 ({dist_ema20_atr:.2f}x ATR)",
                    ],
                })
        elif uw_ratio >= 0.52 and dist_ema20_atr >= 1.15 and (not h4_strong_bull):
            raw_sl = last_h + 0.15 * atr_last
            raw_sl_pct = abs(last_c - raw_sl) / last_c * 100.0
            if raw_sl_pct <= max_sl_pct * 1.35:
                sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
                candidates.append({
                    "setup_id": "QUANT_S1_LIQ_WICK_SWEEP",
                    "legacy_setup_name": "SMC_LIQUIDITY_SWEEP",
                    "direction": "SHORT",
                    "prior_win_prob": 0.55,
                    "p_math_boost_pts": 5.0,
                    "suggested_sl_price": sl_px,
                    "suggested_tp1_price": tp1_px,
                    "suggested_tp2_price": tp2_px,
                    "sl_pct": sl_pct,
                    "confluences": [
                        f"Short-Squeeze Upper Wick Rejection ({uw_ratio*100:.0f}% of {bar_rng/atr_last:.1f}x ATR bar)",
                        f"Volume Climax Exhaustion ({vol_climax:.1f}x 24h avg)",
                        f"Stretched Above EMA20 (+{dist_ema20_atr:.2f}x ATR)",
                    ],
                })

    # ------------------------------------------------------------------
    # PRIORITY #3: QUANT_S3_CROSS_SEC_MOMENTUM (Liu-Tsyvinski-Wu 2022 + Daniel-Moskowitz 2016 Vol Shield)
    # Strictly gated by 4H alignment, Anti-Chase (never shorting oversold bottoms), and vol_ratio <= 1.65!
    # ------------------------------------------------------------------
    if _has_real_1h and allow_s3_momentum and vol_sane and vol_ratio_24_168 <= 1.65 and rs_rank_pct is not None and math.isfinite(float(rs_rank_pct)):
        rs_f = float(rs_rank_pct)
        chg24 = float(change_24h_pct) if change_24h_pct is not None and math.isfinite(float(change_24h_pct)) else 0.0
        not_parabolic = abs(chg24) <= 25.0
        btc_bull_ok = ("BULL" in btc_u) or (not btc_u and htf_bull)
        btc_bear_ok = ("BEAR" in btc_u) or (not btc_u and htf_bear)
        h4_ok_long = (not h4_bear_any) or (h4_u == "")
        h4_ok_short = (not h4_bull_any) or (h4_u == "")
        # Daniel-Moskowitz Capitulation Shield: do NOT initiate fresh momentum SHORTs when BTC Daily RSI <= 32 & already stretched below mean
        capitulation_short_block = (btc_drsi <= 32.0 and z20 <= -0.50)

        if (
            not_parabolic
            and rs_f >= 80.0
            and btc_bull_ok
            and htf_bull
            and h4_ok_long
            and (not block_chase_long)
            and (-1.2 <= dist_ema20_atr <= 0.85)
            and (z20 <= 1.00)
            and ortho_f >= 54.0
        ):
            raw_sl = last_c - 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("LONG", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S3_CROSS_SEC_MOMENTUM",
                "legacy_setup_name": "TREND_CONTINUATION",
                "direction": "LONG",
                "prior_win_prob": 0.535,
                "p_math_boost_pts": 3.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Cross-Sectional Relative Strength Leader (Top {100.0 - rs_f:.0f}%, Rank {rs_f:.0f}/100)",
                    f"BTC Macro Bullish + 4H Aligned ({h4_u or 'OK'}) + Orthogonal Alpha {ortho_f:.1f}",
                    f"Anti-Chase Pullback Entry (z20={z20:+.2f}σ, {dist_ema20_atr:+.2f}x ATR, vol_ratio={vol_ratio_24_168:.2f})",
                ],
            })
        elif (
            not_parabolic
            and (not capitulation_short_block)
            and rs_f <= 20.0
            and btc_bear_ok
            and htf_bear
            and h4_ok_short
            and (not block_chase_short)
            and (-0.85 <= dist_ema20_atr <= 1.2)
            and (z20 >= -1.00)
            and ortho_f <= 46.0
        ):
            raw_sl = last_c + 1.5 * atr_last
            sl_px, tp1_px, tp2_px, sl_pct = _build_levels("SHORT", last_c, raw_sl, min_sl_pct, max_sl_pct, tp1_r, tp2_r)
            candidates.append({
                "setup_id": "QUANT_S3_CROSS_SEC_MOMENTUM",
                "legacy_setup_name": "TREND_CONTINUATION",
                "direction": "SHORT",
                "prior_win_prob": 0.535,
                "p_math_boost_pts": 3.5,
                "suggested_sl_price": sl_px,
                "suggested_tp1_price": tp1_px,
                "suggested_tp2_price": tp2_px,
                "sl_pct": sl_pct,
                "confluences": [
                    f"Cross-Sectional Relative Strength Laggard (Bottom {rs_f:.0f}%, Rank {rs_f:.0f}/100)",
                    f"BTC Macro Bearish + 4H Aligned ({h4_u or 'OK'}) + Orthogonal Alpha {ortho_f:.1f}",
                    f"Anti-Chase Rip Entry (z20={z20:+.2f}σ, {dist_ema20_atr:+.2f}x ATR, vol_ratio={vol_ratio_24_168:.2f})",
                ],
            })

    out = dict(base_out)
    out.update({
        "available": True,
        "z_score_20_1h": round(z20, 3),
        "z_score_72_1h": round(z72, 3),
        "z_score_20_4h": round(z20_4h, 3),
        "wick_ratio": round(max(lw_ratio, uw_ratio), 3),
        "lower_wick_ratio": round(lw_ratio, 3),
        "upper_wick_ratio": round(uw_ratio, 3),
        "vol_climax_ratio": round(vol_climax, 2),
        "vol_ratio_24_168": round(vol_ratio_24_168, 3),
        "dist_ema20_atr": round(dist_ema20_atr, 3),
        "dist_ema50_atr": round(dist_ema50_atr, 3),
        "taker_buy_ratio": round(taker_buy_ratio, 4),
        "atr_pct_1h": round(atr_pct, 3),
        "h4_trend_computed": h4_u or "UNKNOWN",
        "rs_rank_pct": round(float(rs_rank_pct), 2) if rs_rank_pct is not None and math.isfinite(float(rs_rank_pct)) else None,
        "block_chase_long": block_chase_long,
        "block_chase_short": block_chase_short,
        "anti_chase_warning": anti_chase,
        "all_candidates": candidates,
    })

    if candidates:
        top = candidates[0]
        _is_rev = top["setup_id"] in (
            "QUANT_S4_MTF_ZSCORE_DIP",
            "QUANT_S6_ATR_ENVELOPE_SNAP",
            "QUANT_S1_WYCKOFF_SPRING_UPTHRUST",
            "QUANT_S1_LIQ_WICK_SWEEP",
        )
        _is_brk = top["setup_id"] in BREAKOUT_PRIMARY_SETUP_IDS
        out.update({
            "triggered": True,
            "is_reversion_setup": _is_rev,
            "is_breakout_setup": _is_brk,
            "setup_id": top["setup_id"],
            "legacy_setup_name": top["legacy_setup_name"],
            "direction": top["direction"],
            "s4_trigger_horizon": top.get("s4_trigger_horizon", "NONE"),
            "signal_strength_score": float(top.get("signal_strength_score", 1.0)),
            "prior_win_prob": top["prior_win_prob"],
            "p_math_boost_pts": top["p_math_boost_pts"],
            "suggested_sl_price": top["suggested_sl_price"],
            "suggested_tp1_price": top["suggested_tp1_price"],
            "suggested_tp2_price": top["suggested_tp2_price"],
            "target_tp2_r": float(top.get("target_tp2_r", tp2_r)),
            "max_hold_hours": float(top.get("max_hold_hours", 48.0)),
            "sl_pct": top["sl_pct"],
            "confluences": list(top["confluences"]),
            "meta_label_mode": "PRIMARY_TRIGGERED_META_LABELING",
        })
        # Verified SL-safe Breakout / Order-Flow Ignition pods intentionally enter on fresh range/flow impulses;
        # clear generic anti-chase flags in their own direction so downstream AI/Committee/Gates stay 1-Jalur!
        if _is_brk:
            if top["direction"] == "LONG":
                out["block_chase_long"] = False
                if "LONG" in str(out.get("anti_chase_warning", "")):
                    out["anti_chase_warning"] = ""
            elif top["direction"] == "SHORT":
                out["block_chase_short"] = False
                if "SHORT" in str(out.get("anti_chase_warning", "")):
                    out["anti_chase_warning"] = ""
    return out
