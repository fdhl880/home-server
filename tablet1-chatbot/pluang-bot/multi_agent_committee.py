"""
===========================================================================
PYROFUEL MULTI-AGENT COMMITTEE ENGINE v3.0 (ADVERSARIAL VETO-ONLY EDITION)
===========================================================================
Terinspirasi dari:
- TradingAgents (Tauric Research): Multi-agent adversarial LLM framework
- ai-hedge-fund (virattt): Investor-persona agents & conviction synthesis
- Vibe-Trading (HKUDS): Regime & memory-aware risk governance
- LangAlpha (ginlix): Thesis-driven persistent research workspace
- hummingbot: Market making spread calculation

ARSITEKTUR v3.0 (VETO-ONLY, DIRECTION-SYMMETRIC, GEAR & AI-MEMORY AWARE):
  1. Dipanggil HANYA jika Layer 5 Supreme Judge sudah APPROVED (hemat token).
  2. Reuses exact Layer 1 532-factor quant + L2 OBI-20 + Hurst + ADX + RSI15m
     + BTC 4H Macro + AI Trade Memory (ZERO redundant market fetches).
  3. Direction-Symmetric Adversarial Debate:
     - Advocate Researcher (Pro-Setup) membela arah sinyal (LONG atau SHORT)
     - Red-Team Adversary (Bear/Skeptic) mencari jebakan/fakeout/divergensi BTC/
       pola kalah di AI Trade Memory terhadap arah sinyal tersebut
     - Advocate Rebuttal menangkis serangan dengan SL/TP1/RRR struktural
  4. Gear-Aware Risk Officer (Audit-Only):
     - Mengikuti leverage & sizing Sistem Gigi aktif (G1 20x / G2 12x / G3 8x)
     - TIDAK PERNAH menimpa SL/TP/Entry/Direction tervalidasi dari Layer 3/5!
  5. AI Supreme Portfolio Manager (Veto-Only Judge):
     - Menimbang seluruh debat + AI Trade Memory dan memutus APPROVE atau VETO.
===========================================================================
"""
from __future__ import annotations

import json
import math
import os
import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

try:
    from pipeline import call_ai, get_trading_config, RESULTS_DIR
    from market_data import get_market_indicators, convert_usd_to_idr, convert_idr_to_usd
except ImportError:
    def call_ai(p, **kw): return "N/A"
    def get_trading_config(): return {}
    def convert_usd_to_idr(x): return x * 16500
    def convert_idr_to_usd(x): return x / 16500
    def get_market_indicators(s): return {}
    RESULTS_DIR = "results"

try:
    import state_io
except ImportError:
    state_io = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
COMMITTEE_LOG_FILE = os.path.join(RESULTS_DIR, "committee_log.json")
THESIS_FILE = os.path.join(RESULTS_DIR, "active_thesis.json")


def _fmt_price(px: Any) -> float:
    """Dynamic precision rounding so sub-cent coins (1000PEPE, SHIB, XEC) NEVER collapse SL/TP/Entry."""
    try:
        v = float(px or 0.0)
    except (TypeError, ValueError):
        return 0.0
    if v <= 0.0 or not math.isfinite(v):
        return 0.0
    if v < 0.0001:
        return round(v, 10)
    if v < 0.01:
        return round(v, 8)
    if v < 1.0:
        return round(v, 6)
    if v < 100.0:
        return round(v, 4)
    return round(v, 2)


def _fmt_price_str(px: Any) -> str:
    """Non-scientific dynamic price string for committee debate prompts."""
    v = _fmt_price(px)
    if v <= 0.0:
        return "0"
    if v < 0.0001:
        return f"{v:.10f}".rstrip("0").rstrip(".")
    if v < 0.01:
        return f"{v:.8f}".rstrip("0").rstrip(".")
    if v < 1.0:
        return f"{v:.6f}".rstrip("0").rstrip(".")
    if v < 100.0:
        return f"{v:.4f}".rstrip("0").rstrip(".")
    return f"{v:.2f}"


def _normalize_funding_pct(raw_funding: Any) -> float:
    """Normalize funding rate to percentage (e.g., 0.0001 decimal -> 0.01%; already-percent funding_rate_pct kept as-is!)."""
    if isinstance(raw_funding, dict):
        # funding_rate_pct is ALREADY in percentage units (e.g. 0.004 = 0.004%) — NEVER double-multiply by 100!
        if raw_funding.get("funding_rate_pct") is not None:
            try:
                return round(float(raw_funding["funding_rate_pct"]), 4)
            except (TypeError, ValueError):
                pass
        if raw_funding.get("funding_rate_raw") is not None:
            try:
                return round(float(raw_funding["funding_rate_raw"]) * 100.0, 4)
            except (TypeError, ValueError):
                pass
        raw_val = raw_funding.get("rate", raw_funding.get("current_rate", raw_funding.get("funding_rate", 0.0)))
    else:
        raw_val = raw_funding
    try:
        v = float(raw_val or 0.0)
    except (TypeError, ValueError):
        return 0.0
    if 0.0 < abs(v) < 0.005:
        return round(v * 100.0, 4)
    return round(v, 4)


def _extract_json_obj(raw_text: str) -> Optional[Dict[str, Any]]:
    if not isinstance(raw_text, str) or not raw_text.strip():
        return None
    s = raw_text.strip()
    if "```" in s:
        s = re.sub(r"```(?:json)?", "", s).strip()
    try:
        obj = json.loads(s)
        return obj if isinstance(obj, dict) else None
    except Exception:
        pass
    m = re.search(r"\{[\s\S]*\}", s)
    if m:
        try:
            obj = json.loads(m.group(0))
            return obj if isinstance(obj, dict) else None
        except Exception:
            return None
    return None


def _resolve_active_gear_profile(config: Dict[str, Any], pipeline_context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    if isinstance(pipeline_context, dict) and isinstance(pipeline_context.get("active_gear"), dict):
        return dict(pipeline_context["active_gear"])
    _cfg_gears = ((config.get("auto_gear_system") or {}).get("gears")) if isinstance(config, dict) else None
    try:
        g_path = os.path.join(RESULTS_DIR, "gear_state.json")
        if state_io is not None and os.path.exists(g_path):
            gd = state_io.read_json_safe(g_path, default=None, strict_on_corrupt=False, expected_type=dict)
            if isinstance(gd, dict) and isinstance(gd.get("active_profile"), dict):
                prof = dict(gd["active_profile"])
                prof.setdefault("gear", gd.get("current_gear", 1))
                # Refresh gear leverage/sizing from live trading_config.json so stale 20x gear_state never overrides 12x!
                if isinstance(_cfg_gears, list) and _cfg_gears:
                    _g_num = int(prof.get("gear", 1) or 1)
                    _g_code = str(prof.get("code") or "")
                    _match = next(
                        (g for g in _cfg_gears if isinstance(g, dict) and (g.get("code") == _g_code or int(g.get("gear", -1) or -1) == _g_num)),
                        None,
                    )
                    if isinstance(_match, dict):
                        prof.update(_match)
                return prof
    except Exception:
        pass
    if isinstance(_cfg_gears, list) and _cfg_gears and isinstance(_cfg_gears[0], dict):
        return dict(_cfg_gears[0])
    return {
        "gear": 1,
        "code": "GEAR_1A_TURBO_KELLY",
        "leverage": int(config.get("fixed_leverage", 12) or 12),
        "sizing_mode": str(config.get("sizing_mode", "ALL_IN")).upper(),
        "all_in_balance_fraction": float(config.get("all_in_balance_fraction", 0.93) or 0.93),
        "risk_pct": float(config.get("risk_pct", 5.0) or 5.0),
    }


# ============================================================
# ANALYST TEAM (Round 1 — uses live Layer 1 quant/micro data!)
# ============================================================

def run_technical_analyst(symbol: str, market_data: dict, use_llm: bool = True):
    price = float(market_data.get("live_price") or market_data.get("price") or market_data.get("current_price") or 0)
    rsi = float(market_data.get("rsi_14", 50) or 50)
    ema_trend = str(market_data.get("ema_trend") or "NEUTRAL").upper()
    ema20 = float(market_data.get("ema_20", price) or price)
    ema50 = float(market_data.get("ema_50", price) or price)
    change_24h = float(market_data.get("change_24h_pct", 0) or 0)
    volume = float(market_data.get("volume_24h_usd", 0) or 0)
    high_24h = float(market_data.get("high_24h", price * 1.02) or (price * 1.02))
    low_24h = float(market_data.get("low_24h", price * 0.98) or (price * 0.98))
    bb_width = (high_24h - low_24h) / price * 100 if price > 0 else 5.0

    mp = market_data.get("math_proof") if isinstance(market_data.get("math_proof"), dict) else {}
    qp = mp.get("quant_primary") if isinstance(mp.get("quant_primary"), dict) else {}
    hurst = float(mp.get("hurst_exponent", 0.50) or 0.50)
    adx14 = float(mp.get("adx_14", 0.0) or 0.0)
    obi20 = float(mp.get("obi_clean_spoof_filtered") if mp.get("obi_clean_spoof_filtered") is not None else (mp.get("obi_weighted_20", 0.0) or 0.0))
    p_math = float(mp.get("p_math_pct", 50.0) or 50.0)
    stat_reg = str(mp.get("statistical_regime", "NORMAL") or "NORMAL")
    mtf_q = mp.get("mtf_quant_matrix") or market_data.get("mtf_quant_matrix") or {}
    mtf_cons = str(mtf_q.get("consensus") or "N/A")
    path_cause = str(mp.get("path_causality") or "UNAVAILABLE")
    spoof_wall = bool(mp.get("spoof_wall_detected", False))
    spoof_side = str(mp.get("spoof_side") or "NONE")
    book_fragile = bool(mp.get("is_book_fragile", False))
    h4_trend = str(market_data.get("h4_trend") or qp.get("h4_trend_computed") or "UNKNOWN").upper()
    daily_trend = str(market_data.get("daily_trend") or "UNKNOWN").upper()
    z20_1h = float(qp.get("z_score_20_1h") or 0.0) if qp.get("available") else None
    dist_atr_1h = float(qp.get("dist_ema20_atr") or 0.0) if qp.get("available") else None
    qp_triggered = bool(qp.get("triggered", False))
    qp_setup_id = str(qp.get("setup_id") or "NONE")
    qp_dir = str(qp.get("direction") or "NONE").upper()
    qp_is_rev = bool(qp.get("is_reversion_setup", False))
    qp_is_brk = bool(
        qp.get("is_breakout_setup", False)
        or qp_setup_id.upper() in (
            "QUANT_H4_OFI_BREAKOUT",
            "QUANT_H4_SQUEEZE_BREAKOUT",
            "QUANT_H4_BTC_REGIME_CTA30",
            "QUANT_H6_BTC_REGIME_CTA20",
            "QUANT_S5_TURTLE48_BREAKOUT",
            "QUANT_S7_OFI_TAKER_IGNITION",
            "QUANT_S8_CALM_BTC_BREAKOUT",
        )
    )
    block_chase_long = bool(qp.get("block_chase_long", False))
    block_chase_short = bool(qp.get("block_chase_short", False))
    anti_chase_warn = str(qp.get("anti_chase_warning") or "")

    trend_score = 0
    signals: List[str] = []
    if "BULL" in ema_trend or price > ema20:
        trend_score += 1
        signals.append("Struktur EMA Bullish")
    elif "BEAR" in ema_trend or price < ema20:
        trend_score -= 1
        signals.append("Struktur EMA Bearish")
    if ema20 > ema50:
        trend_score += 1
    elif ema20 < ema50:
        trend_score -= 1
    if rsi < 35:
        trend_score += 2
        signals.append(f"RSI {rsi:.1f} Oversold")
    elif rsi > 65:
        trend_score -= 2
        signals.append(f"RSI {rsi:.1f} Overbought")
    if obi20 >= 0.15:
        trend_score += 1
        signals.append(f"OBI-Clean Beli ({obi20:+.2f})")
    elif obi20 <= -0.15:
        trend_score -= 1
        signals.append(f"OBI-Clean Jual ({obi20:+.2f})")
    if mtf_cons == "ALIGNED_BULL":
        trend_score += 1
        signals.append("MTF 15m+1H+4H Quant ALIGNED_BULL")
    elif mtf_cons == "ALIGNED_BEAR":
        trend_score -= 1
        signals.append("MTF 15m+1H+4H Quant ALIGNED_BEAR")
    if spoof_wall:
        signals.append(f"Spoof Wall ({spoof_side})")
    if book_fragile:
        signals.append(f"Kyle Book Fragile (z={float(mp.get('kyle_lambda_zscore', 0.0)):.2f})")
    if volume > 250_000_000:
        signals.append(f"Likuiditas Kuat (${volume/1e6:.0f}M)")
    signals.append(f"Regime={stat_reg} (H={hurst:.2f}, ADX={adx14:.1f}, P_Math={p_math:.1f}%, Path={path_cause})")

    verdict = "BULLISH" if trend_score >= 2 else ("BEARISH" if trend_score <= -2 else "NEUTRAL")
    analysis = f"Trend {verdict}. RSI={rsi:.1f}, EMA={ema_trend}, OBI={obi20:+.2f}, MTF-Quant={mtf_cons}, Path={path_cause}, Regime={stat_reg}."
    if use_llm:
        try:
            prompt = (
                f"Technical Analyst crypto futures. {symbol}: Harga=${price:,.4f}, RSI={rsi:.1f}, "
                f"EMA={ema_trend}, OBI_Clean={obi20:+.2f}, MTF_Quant={mtf_cons}, Path={path_cause}, "
                f"Spoof={spoof_side}, Fragile={book_fragile}, Hurst={hurst:.2f}, ADX={adx14:.1f}, Regime={stat_reg}. "
                f"Analisis teknikal 2 kalimat padat, Bahasa Indonesia."
            )
            analysis = call_ai(
                prompt,
                system_prompt="You are a professional crypto technical analyst. Answer concisely in Indonesian.",
                max_tokens=160,
                is_json=False,
            )
        except Exception as e:
            print(f"[Committee] TechnicalAnalyst AI error: {e}", flush=True)

    return {
        "agent": "TechnicalAnalyst",
        "verdict": verdict,
        "trend_score": trend_score,
        "signals": signals,
        "rsi": rsi,
        "bb_width_pct": round(bb_width, 2),
        "obi_20": obi20,
        "spoof_wall_detected": spoof_wall,
        "spoof_side": spoof_side,
        "is_book_fragile": book_fragile,
        "path_causality": path_cause,
        "mtf_quant_consensus": mtf_cons,
        "hurst": hurst,
        "adx_14": adx14,
        "stat_regime": stat_reg,
        "h4_trend": h4_trend,
        "daily_trend": daily_trend,
        "z_score_20_1h": z20_1h,
        "dist_ema20_atr": dist_atr_1h,
        "quant_primary_triggered": qp_triggered,
        "quant_primary_setup_id": qp_setup_id,
        "quant_primary_direction": qp_dir,
        "quant_primary_is_reversion": qp_is_rev,
        "quant_primary_is_breakout": qp_is_brk,
        "block_chase_long": block_chase_long,
        "block_chase_short": block_chase_short,
        "anti_chase_warning": anti_chase_warn,
        "analysis": analysis,
    }


def run_sentiment_analyst(symbol: str, market_data: dict, use_llm: bool = True):
    change_24h = float(market_data.get("change_24h_pct", 0) or 0)
    volume = float(market_data.get("volume_24h_usd", 0) or 0)
    news_m = market_data.get("news_macro") if isinstance(market_data.get("news_macro"), dict) else {}
    news_sent = str(news_m.get("market_sentiment", "NEUTRAL")).upper()

    if change_24h > 8:
        sentiment, fg = "EXTREME_BULLISH", 82
    elif change_24h > 3:
        sentiment, fg = "BULLISH", 66
    elif change_24h > 0:
        sentiment, fg = "SLIGHTLY_BULLISH", 54
    elif change_24h > -3:
        sentiment, fg = "SLIGHTLY_BEARISH", 44
    elif change_24h > -8:
        sentiment, fg = "BEARISH", 32
    else:
        sentiment, fg = "EXTREME_FEAR", 18

    fg_src = "proxy 24h"
    try:
        real_fg = market_data.get("fear_greed_index")
        if real_fg is None:
            real_fg = market_data.get("fear_greed")
        if isinstance(real_fg, dict):
            if str(real_fg.get("signal", "")).upper() == "UNAVAILABLE":
                real_fg = None
            else:
                real_fg = real_fg.get("value")
        if real_fg is not None:
            real_fg = float(real_fg)
            if 0.0 <= real_fg <= 100.0:
                fg = int(round(real_fg))
                fg_src = "real F&G"
                if fg >= 75:
                    sentiment = "EXTREME_BULLISH"
                elif fg >= 60:
                    sentiment = "BULLISH"
                elif fg >= 50:
                    sentiment = "SLIGHTLY_BULLISH"
                elif fg >= 40:
                    sentiment = "SLIGHTLY_BEARISH"
                elif fg >= 25:
                    sentiment = "BEARISH"
                else:
                    sentiment = "EXTREME_FEAR"
    except (TypeError, ValueError):
        pass

    analysis = f"Sentimen {sentiment.replace('_', ' ').title()} (24h {change_24h:+.2f}%), News={news_sent}, F&G ~{fg}/100 ({fg_src})."
    if use_llm:
        try:
            prompt = (
                f"Sentiment Analyst crypto. {symbol}: Change 24h={change_24h:+.2f}%, "
                f"Vol=${volume/1e6:.0f}M, News={news_sent}, Proxy={sentiment} (F&G~{fg}). "
                f"Analisis sentimen 2 kalimat padat, Bahasa Indonesia."
            )
            analysis = call_ai(
                prompt,
                system_prompt="You are a professional crypto sentiment analyst. Answer concisely in Indonesian.",
                max_tokens=150,
                is_json=False,
            )
        except Exception as e:
            print(f"[Committee] SentimentAnalyst AI error: {e}", flush=True)

    return {
        "agent": "SentimentAnalyst",
        "sentiment": sentiment,
        "news_sentiment": news_sent,
        "fear_greed": fg,
        "change_24h": change_24h,
        "analysis": analysis,
    }


def run_fundamentals_agent(symbol: str, market_data: dict, use_llm: bool = True):
    volume = float(market_data.get("volume_24h_usd", 0) or 0)
    oi_raw = market_data.get("open_interest_usd")
    if oi_raw is None and isinstance(market_data.get("open_interest"), dict):
        oi_d = market_data["open_interest"]
        oi_raw = oi_d.get("open_interest_usd")
        if oi_raw is None and oi_d.get("open_interest"):
            px_f = float(market_data.get("live_price") or market_data.get("current_price") or 0.0)
            oi_raw = float(oi_d["open_interest"]) * px_f if px_f > 0 else 0.0
    oi = float(oi_raw or 0.0)
    oi_available = oi > 0.0
    funding_pct = _normalize_funding_pct(market_data.get("funding_rate", 0.0))

    if funding_pct >= 0.05:
        bias, fsig = "BEARISH", f"Longs terlalu padat (+{funding_pct:.4f}% — risiko long squeeze)"
    elif funding_pct >= 0.015:
        bias, fsig = "NEUTRAL_BULLISH", f"Funding positif terkendali (+{funding_pct:.4f}%)"
    elif funding_pct <= -0.05:
        bias, fsig = "BULLISH", f"Shorts terlalu padat ({funding_pct:.4f}% — potensi short squeeze)"
    elif funding_pct <= -0.015:
        bias, fsig = "NEUTRAL_BEARISH", f"Funding negatif terkendali ({funding_pct:.4f}%)"
    else:
        bias, fsig = "NEUTRAL", f"Funding seimbang ({funding_pct:+.4f}%)"

    oi_vol = round(oi / volume, 3) if (oi_available and volume > 0) else None
    oi_str = f"OI/Vol={oi_vol:.2f}" if oi_vol is not None else "OI=N/A"
    mp_f = market_data.get("math_proof") if isinstance(market_data.get("math_proof"), dict) else {}
    whale_div = str(market_data.get("whale_retail_divergence") or mp_f.get("whale_retail_divergence") or "UNAVAILABLE")
    taker_tr = str((market_data.get("taker_ratio") or {}).get("taker_trend") or mp_f.get("taker_trend") or "UNAVAILABLE")
    spot_perp_reg = str(mp_f.get("spot_perp_regime") or "UNAVAILABLE")
    fr_z30d = float(mp_f.get("funding_zscore_30d", 0.0) or 0.0)
    basis_bps = mp_f.get("basis_bps")
    cb_prem = mp_f.get("coinbase_prem_bps")
    hlp_st = str(mp_f.get("hlp_state") or "UNAVAILABLE")

    extra_deriv = f"WhaleDiv={whale_div}, Taker={taker_tr}, SpotPerp={spot_perp_reg}, FundZ30d={fr_z30d:+.2f}"
    if basis_bps is not None:
        extra_deriv += f", Basis={basis_bps:+.1f}bps"
    if cb_prem is not None:
        extra_deriv += f", CBPrem={cb_prem:+.1f}bps"
    if hlp_st != "UNAVAILABLE":
        extra_deriv += f", HLP={hlp_st}"

    analysis = f"Funding {funding_pct:+.4f}% — {fsig}. {oi_str}, {extra_deriv}, Bias={bias}."
    if use_llm:
        try:
            prompt = (
                f"On-Chain & Derivatives Analyst crypto futures. {symbol}: Vol=${volume/1e6:.0f}M, "
                f"{oi_str}, Funding={funding_pct:+.4f}% ({fsig}), {extra_deriv}. "
                f"Analisis derivatif 2 kalimat padat, Bahasa Indonesia."
            )
            analysis = call_ai(
                prompt,
                system_prompt="You are a professional on-chain and derivatives analyst. Answer concisely in Indonesian.",
                max_tokens=150,
                is_json=False,
            )
        except Exception as e:
            print(f"[Committee] FundamentalsAgent AI error: {e}", flush=True)

    return {
        "agent": "FundamentalsAgent",
        "fundamental_bias": bias,
        "funding_rate": funding_pct,
        "funding_rate_pct": funding_pct,
        "funding_zscore_30d": fr_z30d,
        "funding_signal": fsig,
        "oi_available": oi_available,
        "oi_vol_ratio": oi_vol,
        "whale_retail_divergence": whale_div,
        "taker_trend": taker_tr,
        "spot_perp_regime": spot_perp_reg,
        "basis_bps": basis_bps,
        "coinbase_prem_bps": cb_prem,
        "hlp_state": hlp_st,
        "analysis": analysis,
    }


def run_macro_analyst(symbol: str, market_data: dict, btc_macro: Optional[dict] = None):
    change_24h = float(market_data.get("change_24h_pct", 0) or 0)
    btc_m = btc_macro if isinstance(btc_macro, dict) else {}
    btc_4h = float(btc_m.get("btc_4h_pct", 0.0) or 0.0)
    btc_12h = float(btc_m.get("btc_12h_pct", 0.0) or 0.0)
    btc_tr = str(btc_m.get("btc_1h_trend", "UNKNOWN")).upper()
    btc_daily_reg = str(btc_m.get("btc_daily_regime", "UNKNOWN")).upper()
    btc_daily_rsi = float(btc_m.get("btc_daily_rsi14", 50.0) if btc_m.get("btc_daily_rsi14") is not None else 50.0)

    if abs(btc_4h) >= 1.6:
        regime = "RISK_ON" if btc_4h > 0 else "RISK_OFF"
        note = f"BTC 4H impulse kuat ({btc_4h:+.2f}%, {btc_tr}) — altcoin wajib searah BTC"
    elif abs(change_24h) > 6.5:
        regime, note = "HIGH_VOLATILITY", f"Volatilitas tinggi (24h {change_24h:+.1f}%) — waspada fakeout wick"
    elif change_24h > 2:
        regime, note = "RISK_ON", f"Risk-on moderat (BTC 4H {btc_4h:+.2f}%)"
    elif change_24h < -2:
        regime, note = "RISK_OFF", f"Risk-off moderat (BTC 4H {btc_4h:+.2f}%)"
    else:
        regime, note = "CONSOLIDATION", f"Konsolidasi / range (BTC 4H {btc_4h:+.2f}%)"

    coin = symbol.replace("-USD", "").replace("USDT", "").upper()
    is_major = coin in {"BTC", "ETH", "BNB", "SOL", "XRP", "ADA", "AVAX", "LINK", "SUI", "LTC"}
    live_mc = market_data.get("live_macro") if isinstance(market_data.get("live_macro"), dict) else {}
    mp_mc = market_data.get("math_proof") if isinstance(market_data.get("math_proof"), dict) else {}
    if live_mc.get("available"):
        mc_parts = []
        if live_mc.get("dxy_change_5d_pct") is not None:
            mc_parts.append(f"DXY 5d {live_mc['dxy_change_5d_pct']:+.2f}%")
        if live_mc.get("spx_change_5d_pct") is not None:
            mc_parts.append(f"SPX 5d {live_mc['spx_change_5d_pct']:+.2f}%")
        if live_mc.get("btc_dominance_pct") is not None:
            mc_parts.append(f"BTC.D {live_mc['btc_dominance_pct']:.1f}%")
        if mc_parts:
            note += f" | Global Macro ({live_mc.get('macro_risk_regime')}): {', '.join(mc_parts)}"
    if mp_mc.get("leadlag_beta") is not None and not is_major:
        note += f" | BTC LeadLag beta={mp_mc.get('leadlag_beta')}"
    macro_score = 1 if regime == "RISK_ON" else (-1 if regime == "RISK_OFF" else 0)
    return {
        "agent": "MacroAnalyst",
        "macro_regime": regime,
        "macro_score": macro_score,
        "btc_4h_pct": btc_4h,
        "btc_12h_pct": btc_12h,
        "btc_trend": btc_tr,
        "btc_daily_regime": btc_daily_reg,
        "btc_daily_rsi14": btc_daily_rsi,
        "live_macro_regime": live_mc.get("macro_risk_regime", "UNAVAILABLE"),
        "dxy_change_5d_pct": live_mc.get("dxy_change_5d_pct"),
        "btc_dominance_pct": live_mc.get("btc_dominance_pct"),
        "is_major_coin": is_major,
        "analysis": note,
    }


# ============================================================
# RESEARCHER TEAM (Direction-Symmetric Pro vs Red-Team Debate)
# ============================================================

def run_bull_researcher(
    symbol: str,
    analyst_reports: list,
    proposed_direction: str = "LONG",
    setup_name: str = "AI_SETUP",
    memory_context: str = "",
):
    """Advocate Researcher defending the proposed setup direction (LONG or SHORT)."""
    dir_u = str(proposed_direction or "LONG").upper()
    if dir_u not in ("LONG", "SHORT"):
        dir_u = "LONG"

    align_tokens = ("BULL", "OVERSOLD", "RISK_ON") if dir_u == "LONG" else ("BEAR", "OVERBOUGHT", "RISK_OFF")
    opp_tokens = ("BEAR", "OVERBOUGHT", "RISK_OFF") if dir_u == "LONG" else ("BULL", "OVERSOLD", "RISK_ON")

    pro_sigs = [
        f"[{r.get('agent')}] {r.get('verdict', '') or r.get('sentiment', '') or r.get('fundamental_bias', '') or r.get('macro_regime', '')}"
        for r in analyst_reports
        if any(x in str(r.get("verdict", "") or r.get("sentiment", "") or r.get("fundamental_bias", "") or r.get("macro_regime", "")) for x in align_tokens)
    ]
    opp_sigs = [
        r for r in analyst_reports
        if any(x in str(r.get("verdict", "") or r.get("sentiment", "") or r.get("fundamental_bias", "") or r.get("macro_regime", "")) for x in opp_tokens)
    ]
    advocate_strength = max(0.35, min(0.95, (len(pro_sigs) + 1) / max(len(analyst_reports) + 1, 2)))
    ctx = " | ".join([str(r.get("analysis", ""))[:95] for r in analyst_reports])
    mem_snippet = f" Memori AI: {memory_context[:140]}." if memory_context else ""

    try:
        prompt = (
            f"Advocate Researcher ({'Bull' if dir_u == 'LONG' else 'Short'} Thesis): "
            f"Argumentasikan secara objektif kenapa {dir_u} {symbol} ({setup_name}) punya edge kuat. "
            f"Konfluensi searah: {pro_sigs or ['Layer1-5 Approved']}. Kontra: {len(opp_sigs)}. "
            f"Data: {ctx[:260]}.{mem_snippet} "
            f"Tulis 2-3 kalimat padat berbasis data. Bahasa Indonesia."
        )
        argument = call_ai(
            prompt,
            system_prompt=f"You are an institutional trading advocate evaluating a {dir_u} futures setup. Be concise and factual in Indonesian.",
            max_tokens=180,
            is_json=False,
        )
    except Exception as e:
        print(f"[Committee] AdvocateResearcher AI error: {e}", flush=True)
        argument = f"Setup {setup_name} ({dir_u}) didukung {len(pro_sigs)} konfluensi analis dengan kekuatan {advocate_strength:.0%}."

    return {
        "agent": "BullResearcher",
        "advocate_direction": dir_u,
        "bull_strength": round(advocate_strength, 2),
        "bullish_signals": pro_sigs,
        "argument": argument,
    }


def run_bear_researcher(
    symbol: str,
    analyst_reports: list,
    bull_report: Optional[dict] = None,
    proposed_direction: str = "LONG",
    memory_context: str = "",
):
    """Red-Team Adversary hunting real structural traps/fakeouts against proposed_direction."""
    dir_u = str(proposed_direction or "LONG").upper()
    risks: List[str] = []
    for r in analyst_reports:
        rsi_v = float(r.get("rsi", 50) or 50)
        qp_tr_r = bool(r.get("quant_primary_triggered", False))
        qp_dir_r = str(r.get("quant_primary_direction") or "NONE").upper()
        qp_rev_r = bool(r.get("quant_primary_is_reversion", False) and qp_tr_r and qp_dir_r == dir_u)
        qp_brk_r = bool(
            (
                r.get("quant_primary_is_breakout", False)
                or str(r.get("quant_primary_setup_id") or "").upper() in (
                    "QUANT_H4_OFI_BREAKOUT",
                    "QUANT_H4_SQUEEZE_BREAKOUT",
                    "QUANT_H4_BTC_REGIME_CTA30",
                    "QUANT_H6_BTC_REGIME_CTA20",
                    "QUANT_S5_TURTLE48_BREAKOUT",
                    "QUANT_S7_OFI_TAKER_IGNITION",
                    "QUANT_S8_CALM_BTC_BREAKOUT",
                )
            )
            and qp_tr_r
            and qp_dir_r == dir_u
        )

        if dir_u == "LONG" and rsi_v > 64 and not (qp_rev_r or qp_brk_r):
            risks.append(f"RSI Overbought ({rsi_v:.1f}) rawan koreksi / kejar puncak")
        elif dir_u == "SHORT" and rsi_v < 36 and not (qp_rev_r or qp_brk_r):
            risks.append(f"RSI Oversold ({rsi_v:.1f}) rawan short-cover bounce di lantai")

        # Unified 1-Track Anti-Chase & 4H Structural Alignment Red-Team Checks
        # Verified SL-safe Breakout / OFI pods (S5/S7/S8) intentionally break out of ranges -> exempt from Z20 chase flag!
        z20_r = r.get("z_score_20_1h")
        dist_r = r.get("dist_ema20_atr")
        if (not qp_brk_r) and dir_u == "SHORT" and (r.get("block_chase_short") or (z20_r is not None and float(z20_r) <= -1.35) or (dist_r is not None and float(dist_r) <= -1.30)):
            risks.append(f"ANTI-CHASE FATAL: SHORT di dasar oversold (Z20={z20_r}, DistEMA20={dist_r}xATR) — rawan short squeeze!")
        elif (not qp_brk_r) and dir_u == "LONG" and (r.get("block_chase_long") or (z20_r is not None and float(z20_r) >= 1.35) or (dist_r is not None and float(dist_r) >= 1.30)):
            risks.append(f"ANTI-CHASE FATAL: LONG di puncak overbought (Z20={z20_r}, DistEMA20={dist_r}xATR) — rawan flush!")

        h4_r = str(r.get("h4_trend") or "").upper()
        if dir_u == "SHORT" and (("STRONG_BULL" in h4_r) or ("BULL" in h4_r and not (qp_rev_r or qp_brk_r))):
            if not qp_rev_r:
                risks.append(f"Counter-4H FATAL: SHORT melawan tren 4H {h4_r}")
        elif dir_u == "LONG" and (("STRONG_BEAR" in h4_r) or ("BEAR" in h4_r and not (qp_rev_r or qp_brk_r))):
            if not qp_rev_r:
                risks.append(f"Counter-4H FATAL: LONG melawan tren 4H {h4_r}")

        if r.get("agent") == "TechnicalAnalyst" and not qp_tr_r:
            risks.append("Non-Primary Discretionary Setup: Quant Primary Engine (5-Pod S4/S5/S6/S7/S8) tidak terpicu")

        fb = str(r.get("fundamental_bias", ""))
        if dir_u == "LONG" and fb == "BEARISH":
            risks.append("Funding sangat positif — risiko long squeeze")
        elif dir_u == "SHORT" and fb == "BULLISH":
            risks.append("Funding sangat negatif — risiko short squeeze")

        btc_4h = float(r.get("btc_4h_pct", 0.0) or 0.0)
        btc_12h = float(r.get("btc_12h_pct", 0.0) or 0.0)
        btc_d_reg = str(r.get("btc_daily_regime") or "").upper()
        btc_d_rsi = float(r.get("btc_daily_rsi14", 50.0) if r.get("btc_daily_rsi14") is not None else 50.0)
        if not str(symbol or "").upper().startswith("BTC"):
            if dir_u == "LONG" and (btc_4h <= -1.5 or btc_12h <= -2.0):
                risks.append(f"BTC Macro melemah (4H={btc_4h:+.2f}%, 12H={btc_12h:+.2f}%) — headwind untuk LONG")
            elif dir_u == "SHORT" and (btc_4h >= 1.5 or btc_12h >= 2.0):
                risks.append(f"BTC Macro menguat (4H={btc_4h:+.2f}%, 12H={btc_12h:+.2f}%) — headwind untuk SHORT")
        if dir_u == "SHORT" and btc_d_reg == "STRONG_BEAR" and btc_d_rsi <= 32.0 and not qp_rev_r:
            risks.append(f"Daniel-Moskowitz Capitulation Squeeze Risk: BTC Daily RSI={btc_d_rsi:.1f} sangat oversold")

        if float(r.get("bb_width_pct", 0) or 0) > 14:
            risks.append("Volatilitas 24h ekstrem (>14%) — risiko wick stop-hunt")

        # Orthogonal Institutional Red-Team Trap Checks (direction-aware!)
        w_div = str(r.get("whale_retail_divergence") or "")
        if dir_u == "LONG" and w_div == "WHALE_SHORT_VS_RETAIL_LONG_TRAP":
            risks.append("Whale vs Retail Trap: Top Trader SHORT sementara Retail crowded LONG")
        elif dir_u == "SHORT" and w_div == "WHALE_ACCUMULATION_VS_RETAIL_SHORT":
            risks.append("Whale vs Retail Trap: Top Trader akumulasi LONG sementara Retail crowded SHORT")

        sp_reg = str(r.get("spot_perp_regime") or "").upper()
        if dir_u == "LONG" and "TRAP" in sp_reg:
            risks.append(f"Spot-Perp Divergence Trap ({sp_reg}): rally futures tanpa dukungan spot")
        elif dir_u == "SHORT" and "ACCUM" in sp_reg:
            risks.append(f"Spot-Perp Stealth Accumulation ({sp_reg}): berbahaya melawan beli spot")

        if r.get("spoof_wall_detected"):
            sp_side = str(r.get("spoof_side") or "").upper()
            if (dir_u == "LONG" and "BID" in sp_side) or (dir_u == "SHORT" and "ASK" in sp_side) or (sp_side in ("BOTH", "ALL")):
                risks.append(f"Orderbook Spoof Wall terdeteksi ({sp_side})")
        if r.get("is_book_fragile"):
            risks.append("Kyle's Lambda mendeteksi orderbook tipis/fragile — risiko slippage tinggi")
        if "EXHAUSTION" in str(r.get("path_causality") or "").upper():
            risks.append("Rough Path Signature menunjukkan pola exhaustion trap")
        fr_z = float(r.get("funding_zscore_30d", 0.0) or 0.0)
        if dir_u == "LONG" and fr_z >= 2.2:
            risks.append(f"Funding 30D Z-score ekstrem tinggi ({fr_z:+.2f}) — rawan long flush")
        elif dir_u == "SHORT" and fr_z <= -2.2:
            risks.append(f"Funding 30D Z-score ekstrem negatif ({fr_z:+.2f}) — rawan short squeeze")

    if memory_context and ("ADVISORY_CAUTION" in memory_context or "CAUTION: poor history on this coin" in memory_context):
        risks.append("AI Trade Memory mencatat performa lemah berulang di koin ini (n>=4 — evaluasi SL & konfluensi ekstra)")

    concrete_risk_count = len(risks)
    if not risks:
        risks = ["Tidak ada red-flag fatal mayor; perhatikan disiplin SL dan eksekusi maker"]

    ctx = " | ".join([str(r.get("analysis", ""))[:85] for r in analyst_reports])
    adv_arg = (bull_report.get("argument", "")[:140]) if isinstance(bull_report, dict) else ""
    mem_snippet = f" AI_MEMORY: {memory_context[:160]}." if memory_context else ""

    try:
        prompt = (
            f"Red-Team Adversary (Risk Skeptic): Uji ketat rencana {dir_u} {symbol}. "
            f"Tesis Pro: '{adv_arg}'. "
            f"Temuan risiko nyata: {risks}. Data analis: {ctx[:220]}.{mem_snippet} "
            f"Jelaskan risiko jebakan paling nyata (atau nyatakan jika tidak ada cacat fatal) dalam 2-3 kalimat. Bahasa Indonesia."
        )
        argument = call_ai(
            prompt,
            system_prompt="You are an adversarial crypto risk skeptic stress-testing a futures trade. Distinguish real fatal flaws from minor noise. Answer concisely in Indonesian.",
            max_tokens=180,
            is_json=False,
        )
    except Exception as e:
        print(f"[Committee] RedTeamAdversary AI error: {e}", flush=True)
        argument = f"Audit Red-Team untuk {dir_u}: {'; '.join(risks[:3])}."

    bear_strength = round(min(concrete_risk_count / 4.0, 1.0), 2) if concrete_risk_count > 0 else 0.25
    return {
        "agent": "BearResearcher",
        "signal": "BEARISH" if dir_u == "LONG" else "BULLISH",
        "bias": "ADVERSARIAL_SKEPTIC",
        "confidence_pct": round(bear_strength * 100, 1),
        "bear_strength": bear_strength,
        "concrete_risk_count": concrete_risk_count,
        "risk_factors": risks,
        "argument": argument,
        "core_thesis": argument,
    }


def run_bull_rebuttal(
    symbol: str,
    bull_report: dict,
    bear_report: dict,
    proposed_direction: str = "LONG",
    plan_summary: str = "",
):
    bear_arg = (bear_report.get("argument", "")[:150]) if isinstance(bear_report, dict) else ""
    plan_note = f" Rencana: {plan_summary}." if plan_summary else ""
    try:
        prompt = (
            f"Advocate Rebuttal ({proposed_direction} {symbol}): Red-Team menyatakan '{bear_arg}'.{plan_note} "
            f"Tangkis secara konkret dengan level invalidasi SL, TP1 profit-lock, dan struktur pasar dalam 1-2 kalimat. Bahasa Indonesia."
        )
        rebuttal = call_ai(
            prompt,
            system_prompt="You are a disciplined trading advocate rebutting risk objections using exact SL/TP structure. Answer concisely in Indonesian.",
            max_tokens=140,
            is_json=False,
        )
    except Exception as e:
        print(f"[Committee] AdvocateRebuttal AI error: {e}", flush=True)
        rebuttal = f"Risiko Red-Team dimitigasi oleh SL struktural ketat dan TP1 profit-lock (+0.90R) sesuai rencana Layer 3."
    return rebuttal


# ============================================================
# TRADER AGENT (Tactical Mediator — preserves Layer 5 direction)
# ============================================================

def run_trader_agent(
    symbol: str,
    price: float,
    bull_report: dict,
    bear_report: dict,
    rebuttal: str,
    analyst_reports: list,
    proposed_direction: Optional[str] = None,
    layer5_conf: Optional[float] = None,
):
    bs = float(bull_report.get("bull_strength", 0.5) or 0.5)
    br = float(bear_report.get("bear_strength", 0.35) or 0.35)
    net_conviction = bs - br * 0.70

    if proposed_direction in ("LONG", "SHORT"):
        # Veto-only mode: NEVER flip LONG<->SHORT! Let Supreme PM LLM weigh 1-3 risks; only hard-SKIP at >=4 concrete flaws (br>=0.95) or conf<55.
        base_c = float(layer5_conf) if layer5_conf is not None else 75.0
        adj = (bs - br) * 15.0
        confidence = round(max(40.0, min(95.0, base_c + adj)), 1)
        direction = proposed_direction if (confidence >= 55.0 and br < 0.95) else "SKIP"
    else:
        confidence = round(max(35.0, min(95.0, 50.0 + net_conviction * 45.0)), 1)
        if confidence >= 50 and bs >= br:
            direction = "LONG"
        elif confidence >= 50 and br > bs:
            direction = "SHORT"
        else:
            direction = "SKIP"

    decision = (
        f"Sintesis taktis: Pertahankan {direction} {symbol} @ ${price:,.4f} "
        f"(keyakinan {confidence:.0f}%, Pro={bs:.2f} vs RedTeam={br:.2f})."
    )
    if proposed_direction is None:
        try:
            prompt = (
                f"Trader Agent: Simpulkan perdebatan {symbol} @ ${price:,.4f}. "
                f"Pro: {bull_report.get('argument', '')[:100]} | Kontra: {bear_report.get('argument', '')[:100]} | "
                f"Rebuttal: {rebuttal[:100]} | Arah: {direction} ({confidence:.0f}%). "
                f"Sintesis taktis 2 kalimat, Bahasa Indonesia."
            )
            decision = call_ai(
                prompt,
                system_prompt="You are the Chief Trader Agent mediating adversarial debate. Answer concisely in Indonesian.",
                max_tokens=140,
                is_json=False,
            )
        except Exception as e:
            print(f"[Committee] TraderAgent AI error: {e}", flush=True)

    return {
        "agent": "TraderAgent",
        "signal": direction,
        "direction": direction,
        "confidence_pct": confidence,
        "net_conviction": round(net_conviction, 3),
        "decision": decision,
        "rebuttal_accepted": True,
    }


# ============================================================
# RISK OFFICER (Gear-Aware & Audit-Only — never rewrites Layer 3 SL/TP!)
# ============================================================

def run_risk_officer(
    symbol: str,
    price: float,
    direction: str,
    confidence: float,
    market_data: dict,
    config: dict,
    pipeline_context: Optional[Dict[str, Any]] = None,
):
    """
    Gear-Aware Audit-Only Risk Officer:
    - When `pipeline_context` provides Layer 3/5 plan_result, audits its exact
      entry/SL/TP1/TP2 geometry against active config & Gear 1/2/3 WITHOUT
      re-fetching Binance balance or inventing conflicting SL/TP prices!
    """
    gear_prof = _resolve_active_gear_profile(config, pipeline_context)
    leverage = int(gear_prof.get("leverage") or config.get("fixed_leverage", 12) or 12)
    sizing_mode = str(gear_prof.get("sizing_mode") or config.get("sizing_mode", "ALL_IN")).upper()
    min_rrr = float(config.get("min_risk_reward_ratio", 1.8) or 1.8)
    min_sl_pct = float(config.get("min_sl_pct", 0.90) or 0.90)
    max_sl_pct = float(config.get("max_sl_pct", 2.25) or 2.25)
    _sn_ro = config.get("sniper_75_mode") if isinstance(config.get("sniper_75_mode"), dict) else {}
    _tp1_r_ro = float(_sn_ro.get("tp1_lock_trigger_r", 1.25) or 1.25)
    _tp2_r_ro = float(_sn_ro.get("tp2_runner_target_r", 2.25) or 2.25)
    max_rrr_ro = max(min_rrr + 0.25, _tp2_r_ro + 0.30)

    change_24h = abs(float(market_data.get("change_24h_pct", 3) or 3))
    bb_width = float(market_data.get("bb_width_pct", 5) or 5)
    volatility = (change_24h + bb_width) / 2.0

    fc = (pipeline_context or {}).get("final_call") if isinstance(pipeline_context, dict) else None
    plan = (pipeline_context or {}).get("plan_result") if isinstance(pipeline_context, dict) else None

    if isinstance(fc, dict) or isinstance(plan, dict):
        src = fc if (isinstance(fc, dict) and float(fc.get("stop_loss") or 0) > 0) else (plan or {})
        entry_px = float(src.get("entry_price") or price or 0)
        sl = float(src.get("stop_loss") or 0)
        tp1 = float(src.get("take_profit_1") or 0)
        tp2 = float(src.get("take_profit_2") or src.get("take_profit") or 0)
        sl_dist_pct = (abs(entry_px - sl) / entry_px * 100.0) if (entry_px > 0 and sl > 0) else 0.0
        risk_pp = abs(entry_px - sl)
        reward_pp = abs(tp2 - entry_px) if tp2 > 0 else abs(tp1 - entry_px)
        actual_rrr = (reward_pp / risk_pp) if risk_pp > 1e-12 else 0.0
        sl_ok = (max(0.35, min_sl_pct - 0.03)) <= sl_dist_pct <= (max_sl_pct + 0.03)
        rrr_ok = (min_rrr - 0.05) <= actual_rrr <= max_rrr_ro
        risk_approved = bool(sl_ok and rrr_ok and direction in ("LONG", "SHORT") and confidence >= 55.0)
        budget_idr = int(src.get("position_size_idr") or 0)
        available_usdt = 0.0
        time_horizon = ((plan or {}).get("tp_time_prediction") or {}).get("eta_label", "N/A")
        var95 = round(max(0.0, volatility * 0.1 * leverage), 2)
        risk_note = (
            f"Audit-Only Gear {gear_prof.get('gear', 1)} ({leverage}x {sizing_mode}): "
            f"SL={sl_dist_pct:.2f}% ({'OK' if sl_ok else 'OUT_OF_CORRIDOR'}), "
            f"RRR=1:{actual_rrr:.2f} ({'OK' if rrr_ok else 'OUT_OF_BOUNDS'})"
        )
    else:
        # Standalone committee call fallback (non-pipeline)
        available_usdt = 0.0
        fx_rate = convert_usd_to_idr(1.0)
        budget_idr = int(config.get("max_budget_idr") or 0)
        atr_pct = max(0.95, min(2.0, volatility * 0.5))
        if direction == "LONG":
            sl = price * (1.0 - atr_pct / 100.0)
            tp1 = price * (1.0 + atr_pct / 100.0 * _tp1_r_ro)
            tp2 = price * (1.0 + atr_pct / 100.0 * max(_tp2_r_ro, min_rrr))
        elif direction == "SHORT":
            sl = price * (1.0 + atr_pct / 100.0)
            tp1 = price * (1.0 - atr_pct / 100.0 * _tp1_r_ro)
            tp2 = price * (1.0 - atr_pct / 100.0 * max(_tp2_r_ro, min_rrr))
        else:
            sl = tp1 = tp2 = price
        risk_pp = abs(price - sl)
        reward_pp = abs(tp2 - price)
        actual_rrr = (reward_pp / risk_pp) if risk_pp > 1e-12 else 0.0
        risk_approved = bool(actual_rrr >= min_rrr and confidence >= 50.0 and direction in ("LONG", "SHORT"))
        var95 = round(convert_idr_to_usd(budget_idr or 50000) * leverage * volatility / 100.0 * 1.65, 2)
        time_horizon = "~2-6 jam (Intraday)"
        risk_note = f"Standalone Audit Gear {gear_prof.get('gear', 1)} ({leverage}x {sizing_mode}): RRR=1:{actual_rrr:.2f}, Vol={volatility:.1f}%"

    return {
        "agent": "RiskOfficer",
        "signal": "APPROVED" if risk_approved else "VETOED",
        "risk_approved": risk_approved,
        "confidence_pct": round(confidence, 1),
        "wallet_usdt_available": round(available_usdt, 4),
        "recommended_budget_idr": budget_idr,
        "recommended_leverage": leverage,
        "leverage": leverage,
        "gear_code": gear_prof.get("code", "GEAR_1_TURBO"),
        "sizing_mode": sizing_mode,
        "sl_price": _fmt_price(sl),
        "tp1_price": _fmt_price(tp1),
        "tp2_price": _fmt_price(tp2),
        "actual_rrr": round(actual_rrr, 2),
        "var_95_usd": round(var95, 2),
        "volatility_pct": round(volatility, 2),
        "estimated_time_horizon": time_horizon,
        "risk_note": risk_note,
    }


# ============================================================
# PORTFOLIO MANAGER (AI Supreme Veto-Only Judge)
# ============================================================

def run_portfolio_manager(
    symbol: str,
    trader_report: dict,
    risk_report: dict,
    existing_positions: list,
    config: dict,
    bull_report: Optional[dict] = None,
    bear_report: Optional[dict] = None,
    rebuttal: str = "",
    memory_context: str = "",
    pipeline_context: Optional[Dict[str, Any]] = None,
):
    max_concurrent = int(config.get("max_concurrent_positions", 1) or 1)
    open_pos = [p for p in (existing_positions or []) if isinstance(p, dict) and p.get("status") == "OPEN"]
    rejections: List[str] = []

    if trader_report.get("direction") not in ("LONG", "SHORT"):
        rejections.append("Trader merekomendasikan SKIP (conviction tidak cukup)")
    if not risk_report.get("risk_approved"):
        rejections.append(f"Risk Officer Veto: {risk_report.get('risk_note', 'risk parameter invalid')}")
    if len(open_pos) >= max_concurrent:
        rejections.append(f"Kapasitas portofolio penuh ({len(open_pos)}/{max_concurrent})")
    if symbol in [p.get("symbol") for p in open_pos]:
        rejections.append(f"{symbol} sudah memiliki posisi terbuka")

    if rejections:
        decision = f"VETOED: {'; '.join(rejections[:2])}"
        return {
            "agent": "PortfolioManager",
            "signal": "REJECTED",
            "approved": False,
            "rejection_reasons": rejections,
            "open_count": len(open_pos),
            "decision": decision,
            "executive_summary": decision,
        }

    # AI Supreme PM Adversarial Veto Check — STRICTLY FAIL-CLOSED!
    # NEVER default `approved = True`; require explicit valid JSON verdict=="APPROVE" from LLM.
    approved = False
    fatal_flaw = ""
    decision = f"VETOED: PM_FAIL_CLOSED_NO_VERDICT ({symbol})"

    ctx = pipeline_context if isinstance(pipeline_context, dict) else {}
    sc_pm = ctx.get("scan_summary") or {}
    mp = sc_pm.get("math_proof") or {}
    qp_pm = mp.get("quant_primary") or {}
    btc_m = sc_pm.get("btc_macro") or {}
    fc = ctx.get("final_call") or {}
    dir_u = str(fc.get("direction") or trader_report.get("direction") or "LONG").upper()
    setup_u = str((ctx.get("setup_result") or {}).get("setup_name") or fc.get("setup_name") or "AI_SETUP")

    sys_pm = (
        "You are the Supreme Portfolio Manager (Veto-Only Judge) of a crypto futures desk.\n"
        "This setup ALREADY passed 5 quant+AI layers, math gates, and SL/RRR validation.\n"
        "Your job: review the Advocate vs Red-Team debate, Quant Primary trigger, 4H trend, Z-Score anti-chase, BTC macro, microstructure, and AI_MEMORY.\n"
        "RULES:\n"
        "- Output APPROVE unless there is a CONCRETE, live price-action/orderflow FATAL FLAW (clear fakeout trap, "
        "bottom-shorting/top-longing anti-chase violation, counter-4H trend clash, strong opposite BTC 4H/12H impulse, severe exhaustion, OR AI_MEMORY flags '[ADVISORY_CAUTION' with >=4 live trades AND <35% WR AND live confluence is weak).\n"
        "- NEVER veto simply because AI_MEMORY is COLD_START (0 trades), small sample (n<4), or minor past stop-hunts when live SOP is strong.\n"
        "- Respond ONLY in JSON: {\"verdict\":\"APPROVE\" or \"VETO\",\"confidence_pct\":78,\"fatal_flaw\":\"\",\"decision\":\"1 sentence in Indonesian\"}"
    )
    usr_pm = (
        f"Candidate: {dir_u} {symbol} ({setup_u}), QP={qp_pm.get('setup_id', 'NONE')}/{qp_pm.get('direction', 'NONE')} "
        f"(triggered={bool(qp_pm.get('triggered'))}), H4={sc_pm.get('h4_trend') or qp_pm.get('h4_trend_computed', 'N/A')}, "
        f"Z20={qp_pm.get('z_score_20_1h', 0)}, DistEMA20={qp_pm.get('dist_ema20_atr', 0)}xATR, "
        f"AntiChase={qp_pm.get('anti_chase_warning') or 'CLEAR'}, "
        f"Layer5Conf={fc.get('confidence_score', trader_report.get('confidence_pct', 70))}%, "
        f"P_Math={mp.get('p_math_pct', 50)}%, OrthoScore={mp.get('orthogonal_score', 'N/A')}, OBI20={mp.get('obi_weighted_20', 0)}, "
        f"Hurst={mp.get('hurst_exponent', 0.5)}, Regime={mp.get('statistical_regime', 'NORMAL')}, "
        f"BTC_4H={btc_m.get('btc_4h_pct', 0)}% BTC_12H={btc_m.get('btc_12h_pct', 0)}% ({btc_m.get('btc_1h_trend', 'UNKNOWN')}), "
        f"BTC_Daily={btc_m.get('btc_daily_regime', 'UNKNOWN')}(RSI={btc_m.get('btc_daily_rsi14', 50)}).\n"
        f"RiskAudit: {risk_report.get('risk_note', 'OK')}\n"
        f"ProAdvocate: {(bull_report or {}).get('argument', '')[:180]}\n"
        f"RedTeamAdversary: {(bear_report or {}).get('argument', '')[:180]}\n"
        f"Rebuttal: {str(rebuttal)[:140]}\n"
        f"AI_MEMORY: {memory_context[:200] if memory_context else 'None'}\n"
        f"Verdict JSON only:"
    )
    try:
        raw_pm = call_ai(usr_pm, system_prompt=sys_pm, max_tokens=180, is_json=True)
        if not isinstance(raw_pm, str) or not raw_pm.strip():
            approved = False
            fatal_flaw = "PM_FAIL_CLOSED_PARSE_ERROR: empty LLM response"
            rejections.append(fatal_flaw)
            decision = f"VETOED: {fatal_flaw}"
        else:
            parsed = _extract_json_obj(raw_pm)
            if not isinstance(parsed, dict) or "verdict" not in parsed:
                approved = False
                fatal_flaw = "PM_FAIL_CLOSED_PARSE_ERROR: unparseable non-JSON PM output"
                rejections.append(fatal_flaw)
                decision = f"VETOED: {fatal_flaw}"
            else:
                v_str = str(parsed.get("verdict") or "").upper().strip()
                dec_str = str(parsed.get("decision") or "").strip()
                flaw_str = str(parsed.get("fatal_flaw") or "").strip()
                if v_str in ("APPROVE", "APPROVED"):
                    approved = True
                    decision = dec_str or f"APPROVED (Konsensus Sidang 9-Agent tercapai untuk {dir_u} {symbol})"
                elif v_str in ("VETO", "VETOED", "REJECT", "REJECTED"):
                    approved = False
                    fatal_flaw = flaw_str or dec_str or "Fatal trap terdeteksi oleh Sidang 9-Agent"
                    rejections.append(fatal_flaw)
                    decision = f"VETOED: {fatal_flaw}"
                else:
                    approved = False
                    fatal_flaw = f"PM_FAIL_CLOSED_PARSE_ERROR: unrecognized verdict '{v_str}'"
                    rejections.append(fatal_flaw)
                    decision = f"VETOED: {fatal_flaw}"
    except Exception as exc:
        approved = False
        fatal_flaw = f"PM_FAIL_CLOSED_LLM_ERROR: {str(exc)[:120]}"
        rejections.append(fatal_flaw)
        decision = f"VETOED: {fatal_flaw}"
        print(f"[Committee] Supreme PM FAIL-CLOSED (LLM error): {exc}", flush=True)

    return {
        "agent": "PortfolioManager",
        "signal": "APPROVED" if approved else "REJECTED",
        "approved": approved,
        "fatal_flaw": fatal_flaw,
        "rejection_reasons": rejections,
        "open_count": len(open_pos),
        "decision": decision,
        "executive_summary": decision,
    }


# ============================================================
# MARKET MAKING (hummingbot-inspired spread calculator)
# ============================================================

def calculate_optimal_spread(symbol, price, volatility, volume):
    base = {"BTC-USD": 0.05, "ETH-USD": 0.08, "BNB-USD": 0.12, "SOL-USD": 0.15}.get(symbol, 0.20)
    vol_mult = 1 + (volatility / 10)
    vol_disc = 0.7 if volume > 1e9 else (0.85 if volume > 1e8 else 1.0)
    spread = max(0.05, min(1.0, base * vol_mult * vol_disc))
    return {
        "spread_pct": round(spread, 3),
        "bid_price": _fmt_price(price * (1 - spread / 100)),
        "ask_price": _fmt_price(price * (1 + spread / 100)),
        "midpoint": _fmt_price(price),
    }


# ============================================================
# THESIS ENGINE (LangAlpha persistent workspace — atomic I/O)
# ============================================================

def save_thesis(symbol, result):
    thesis = {}
    if state_io is not None:
        thesis = state_io.read_json_safe(THESIS_FILE, default={}, strict_on_corrupt=False, expected_type=dict) or {}
    elif os.path.exists(THESIS_FILE):
        try:
            with open(THESIS_FILE, "r", encoding="utf-8") as f:
                thesis = json.load(f)
        except Exception:
            thesis = {}

    consensus = result.get("consensus", {})
    thesis[symbol] = {
        "symbol": symbol,
        "direction": consensus.get("action", result.get("direction")),
        "confidence": consensus.get("confidence_pct", result.get("confidence_pct")),
        "approved": result.get("approved"),
        "bull_arg": result.get("bull_researcher", {}).get("argument", "")[:220],
        "bear_arg": result.get("bear_researcher", {}).get("argument", "")[:220],
        "rebuttal": str(result.get("bull_rebuttal", ""))[:180],
        "trader_decision": result.get("trader_agent", {}).get("decision", "")[:220],
        "risk": result.get("risk_officer", {}),
        "trade_plan": result.get("trade_plan", {}),
        "collaboration_transcript": result.get("collaboration_transcript", []),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        if state_io is not None:
            state_io.atomic_write_json(THESIS_FILE, thesis, make_bak=False)
        else:
            with open(THESIS_FILE, "w", encoding="utf-8") as f:
                json.dump(thesis, f, indent=2, ensure_ascii=False)
    except Exception:
        pass


def get_active_thesis(symbol):
    if state_io is not None:
        data = state_io.read_json_safe(THESIS_FILE, default={}, strict_on_corrupt=False, expected_type=dict) or {}
        return data.get(symbol)
    if not os.path.exists(THESIS_FILE):
        return None
    try:
        with open(THESIS_FILE, "r", encoding="utf-8") as f:
            return json.load(f).get(symbol)
    except Exception:
        return None


# ============================================================
# MAIN COMMITTEE ORCHESTRATOR
# ============================================================

def run_multi_agent_committee(
    symbol: str,
    existing_positions=None,
    active_positions=None,
    pipeline_context: Optional[Dict[str, Any]] = None,
):
    """
    Jalankan Sidang 9-Agent Adversarial Veto-Only Committee secara terstruktur.
    Jika dipanggil dari pipeline (`pipeline_context` terisi), seluruh data Layer 1-5
    + AI Trade Memory + Sistem Gigi digunakan ulang tanpa fetch ganda dan TANPA
    menimpa parameter SL/TP/Direction/Leverage Layer 3-5.
    """
    if existing_positions is None:
        existing_positions = active_positions or []
    config = get_trading_config()
    t0 = time.time()
    is_pipeline_mode = isinstance(pipeline_context, dict) and bool(pipeline_context)
    print(f"\n[Committee] Memulai Sidang 9-Agent Adversarial Veto-Only untuk {symbol}...", flush=True)

    scan_summary = (pipeline_context or {}).get("scan_summary") if is_pipeline_mode else None
    market_data = dict((pipeline_context or {}).get("market_data") or {}) if is_pipeline_mode else {}
    if not market_data:
        try:
            market_data = get_market_indicators(symbol) or {}
        except Exception as e:
            print(f"[Committee] Market data error: {e}", flush=True)
            market_data = {}

    if isinstance(scan_summary, dict):
        if "math_proof" in scan_summary and "math_proof" not in market_data:
            market_data["math_proof"] = scan_summary["math_proof"]
        if "news_macro" in scan_summary and "news_macro" not in market_data:
            market_data["news_macro"] = scan_summary["news_macro"]
        if scan_summary.get("h4_trend") and "h4_trend" not in market_data:
            market_data["h4_trend"] = scan_summary["h4_trend"]
        if scan_summary.get("daily_trend") and "daily_trend" not in market_data:
            market_data["daily_trend"] = scan_summary["daily_trend"]

    price = float(
        ((pipeline_context or {}).get("final_call") or {}).get("entry_price")
        or market_data.get("live_price")
        or market_data.get("price")
        or market_data.get("current_price")
        or 0
    )
    if not price:
        return {"symbol": symbol, "error": "No market data", "approved": False, "direction": "SKIP"}

    if "bb_width_pct" not in market_data:
        h = float(market_data.get("high_24h", price * 1.02) or (price * 1.02))
        l = float(market_data.get("low_24h", price * 0.98) or (price * 0.98))
        market_data["bb_width_pct"] = (h - l) / price * 100.0 if price > 0 else 5.0

    volatility = abs(float(market_data.get("change_24h_pct", 3) or 3))
    volume = float(market_data.get("volume_24h_usd", 0) or 0)
    spread_info = calculate_optimal_spread(symbol, price, volatility, volume)

    fc_in = (pipeline_context or {}).get("final_call") or {}
    setup_in = (pipeline_context or {}).get("setup_result") or {}
    proposed_dir = str(fc_in.get("direction") or setup_in.get("direction") or "").upper()
    if proposed_dir not in ("LONG", "SHORT"):
        proposed_dir = None
    setup_name = str(setup_in.get("setup_name") or fc_in.get("setup_name") or "AI_SETUP")
    memory_context = str((pipeline_context or {}).get("memory_context") or "")
    btc_macro = (scan_summary or {}).get("btc_macro") if isinstance(scan_summary, dict) else {}

    # ------------------------------------------------------------
    # ROUND 1: 4 SPECIALIST ANALYSTS (deterministic in pipeline mode -> saves ~4,500 tokens!)
    # ------------------------------------------------------------
    use_r1_llm = not is_pipeline_mode
    analyst_map: Dict[str, Any] = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        futures = {
            ex.submit(run_technical_analyst, symbol, market_data, use_r1_llm): "technical",
            ex.submit(run_sentiment_analyst, symbol, market_data, use_r1_llm): "sentiment",
            ex.submit(run_fundamentals_agent, symbol, market_data, use_r1_llm): "fundamentals",
            ex.submit(run_macro_analyst, symbol, market_data, btc_macro): "macro",
        }
        for fut in as_completed(futures):
            k = futures[fut]
            try:
                analyst_map[k] = fut.result()
            except Exception as e:
                analyst_map[k] = {"agent": k, "error": str(e), "analysis": "Error"}

    reports = list(analyst_map.values())

    # ------------------------------------------------------------
    # ROUND 2, 3, 4: DIRECTION-SYMMETRIC ADVERSARIAL DEBATE
    # ------------------------------------------------------------
    debate_dir = proposed_dir or "LONG"
    bull = run_bull_researcher(symbol, reports, proposed_direction=debate_dir, setup_name=setup_name, memory_context=memory_context)
    bear = run_bear_researcher(symbol, reports, bull, proposed_direction=debate_dir, memory_context=memory_context)

    plan_summary = ""
    if is_pipeline_mode and fc_in:
        plan_summary = (
            f"Entry=${_fmt_price_str(fc_in.get('entry_price') or price)}, "
            f"SL=${_fmt_price_str(fc_in.get('stop_loss') or 0)}, "
            f"TP1=${_fmt_price_str(fc_in.get('take_profit_1') or 0)}, "
            f"TP2=${_fmt_price_str(fc_in.get('take_profit_2') or fc_in.get('take_profit') or 0)}, "
            f"RRR={fc_in.get('risk_reward_ratio', '1:2.0')}"
        )
    rebuttal = run_bull_rebuttal(symbol, bull, bear, proposed_direction=debate_dir, plan_summary=plan_summary)

    # ------------------------------------------------------------
    # ROUND 5: TRADER AGENT MEDIATION
    # ------------------------------------------------------------
    l5_conf = float(fc_in.get("confidence_score")) if (is_pipeline_mode and fc_in.get("confidence_score") is not None) else None
    trader = run_trader_agent(
        symbol, price, bull, bear, rebuttal, reports,
        proposed_direction=proposed_dir,
        layer5_conf=l5_conf,
    )

    # ------------------------------------------------------------
    # ROUND 6: GEAR-AWARE AUDIT-ONLY RISK OFFICER
    # ------------------------------------------------------------
    risk = run_risk_officer(
        symbol, price, trader["direction"], trader["confidence_pct"], market_data, config,
        pipeline_context=pipeline_context,
    )

    # ------------------------------------------------------------
    # ROUND 7: AI SUPREME PORTFOLIO MANAGER (VETO-ONLY VERDICT)
    # ------------------------------------------------------------
    pm = run_portfolio_manager(
        symbol, trader, risk, existing_positions, config,
        bull_report=bull,
        bear_report=bear,
        rebuttal=rebuttal,
        memory_context=memory_context,
        pipeline_context=pipeline_context,
    )

    elapsed = round(time.time() - t0, 2)
    final_dir = (proposed_dir or trader["direction"]) if pm["approved"] else "SKIP"
    final_act = "BUY" if final_dir == "LONG" else ("SELL" if final_dir == "SHORT" else "HOLD")

    transcript = [
        {
            "round": 1,
            "speaker": "Analyst Team",
            "role": "Quant & Macro Brief",
            "content": (
                f"Tech: {analyst_map.get('technical', {}).get('verdict', '-')}, "
                f"Sent: {analyst_map.get('sentiment', {}).get('sentiment', '-')}, "
                f"Deriv: {analyst_map.get('fundamentals', {}).get('funding_signal', '-')}, "
                f"Macro: {analyst_map.get('macro', {}).get('macro_regime', '-')}"
            ),
        },
        {"round": 2, "speaker": f"Advocate Researcher ({debate_dir})", "role": "Pro-Setup Thesis", "content": bull.get("argument", "")},
        {"round": 3, "speaker": "Red-Team Adversary", "role": "Trap & Fakeout Hunter", "content": bear.get("argument", "")},
        {"round": 4, "speaker": "Advocate Rebuttal", "role": "Structural Defense", "content": rebuttal},
        {"round": 5, "speaker": "Trader Agent", "role": "Tactical Mediation", "content": trader.get("decision", "")},
        {
            "round": 6,
            "speaker": "Risk Officer",
            "role": f"Gear-Aware Audit ({risk.get('gear_code', 'G1')})",
            "content": f"Status: {risk.get('signal')} | {risk.get('risk_note', '')}",
        },
        {"round": 7, "speaker": "Portfolio Manager", "role": "Supreme Veto-Only Verdict", "content": pm.get("decision", "")},
    ]

    time_horizon = risk.get("estimated_time_horizon", "N/A")
    trade_plan = {
        "direction": final_dir,
        "entry_price": price,
        "position_size_idr": risk["recommended_budget_idr"],
        "leverage": risk["recommended_leverage"],
        "sl_price": risk["sl_price"],
        "tp1_price": risk["tp1_price"],
        "tp2_price": risk["tp2_price"],
        "actual_rrr": risk["actual_rrr"],
        "var_95_usd": risk["var_95_usd"],
        "estimated_time_horizon": time_horizon,
    } if pm["approved"] else None

    result = {
        "symbol": symbol,
        "mode": "VETO_ONLY_ADVERSARIAL" if is_pipeline_mode else "STANDALONE",
        "price": price,
        "price_idr": convert_usd_to_idr(price),
        "direction": final_dir,
        "approved": pm["approved"],
        "confidence_pct": trader["confidence_pct"],
        "elapsed_sec": elapsed,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "estimated_time_horizon": time_horizon,
        "spread_info": spread_info,
        "consensus": {
            "action": final_act,
            "direction": final_dir,
            "confidence_pct": trader["confidence_pct"],
            "approved": pm["approved"],
            "risk_reward_ratio": f"1:{risk.get('actual_rrr', 2.0):.2f}",
            "executive_summary": pm["decision"],
            "summary": pm["decision"],
        },
        "agents": {
            "technical": analyst_map.get("technical", {}),
            "sentiment": analyst_map.get("sentiment", {}),
            "fundamentals": analyst_map.get("fundamentals", {}),
            "macro": analyst_map.get("macro", {}),
            "bull_researcher": bull,
            "bear_researcher": bear,
            "trader": trader,
            "risk_officer": risk,
            "portfolio_manager": pm,
        },
        "collaboration_transcript": transcript,
        "bull_rebuttal": rebuttal,
        "trade_plan": trade_plan,
        "trade_params": trade_plan,
        "technical_analyst": analyst_map.get("technical", {}),
        "sentiment_analyst": analyst_map.get("sentiment", {}),
        "fundamentals_agent": analyst_map.get("fundamentals", {}),
        "macro_analyst": analyst_map.get("macro", {}),
        "bull_researcher": bull,
        "bear_researcher": bear,
        "trader_agent": trader,
        "risk_officer": risk,
        "portfolio_manager": pm,
    }

    save_thesis(symbol, result)
    _log_result(result)
    print(f"[Committee] {'APPROVED' if pm['approved'] else 'VETOED'} ({final_dir}) — {elapsed}s", flush=True)
    return result


def _log_result(result):
    logs = []
    if state_io is not None:
        logs = state_io.read_json_safe(COMMITTEE_LOG_FILE, default=[], strict_on_corrupt=False, expected_type=list) or []
    elif os.path.exists(COMMITTEE_LOG_FILE):
        try:
            with open(COMMITTEE_LOG_FILE, "r", encoding="utf-8") as f:
                logs = json.load(f)
        except Exception:
            logs = []
    logs.insert(0, {
        "symbol": result.get("symbol"),
        "direction": result.get("direction"),
        "approved": result.get("approved"),
        "confidence": result.get("confidence_pct"),
        "mode": result.get("mode", "STANDALONE"),
        "elapsed": result.get("elapsed_sec"),
        "ts": result.get("timestamp"),
    })
    try:
        if state_io is not None:
            state_io.atomic_write_json(COMMITTEE_LOG_FILE, logs[:100], make_bak=False)
        else:
            with open(COMMITTEE_LOG_FILE, "w", encoding="utf-8") as f:
                json.dump(logs[:100], f, indent=2, ensure_ascii=False)
    except Exception:
        pass


def run_quick_committee(symbol, market_data):
    """Versi cepat rule-based tanpa AI — untuk screening massal."""
    price = float(market_data.get("price", market_data.get("last_price", 0)) or 0)
    rsi = float(market_data.get("rsi_14", 50) or 50)
    change_24h = float(market_data.get("change_24h_pct", market_data.get("price_change_24h_pct", 0)) or 0)
    volume = float(market_data.get("volume_24h_usd", 0) or 0)

    score = 0
    signals = []
    if rsi < 35:
        score += 2
        signals.append("RSI oversold")
    elif rsi > 65:
        score -= 1
        signals.append("RSI overbought")
    if change_24h > 3:
        score += 1
        signals.append("Momentum positif")
    elif change_24h < -8:
        score -= 2
        signals.append("Downtrend kuat")
    if volume > 5e8:
        score += 1
        signals.append("Volume tinggi")

    if score >= 2:
        direction, confidence = "LONG", min(85, 50 + score * 8)
    elif score <= -2:
        direction, confidence = "SHORT", min(85, 50 + abs(score) * 8)
    else:
        direction, confidence = "SKIP", 40

    return {
        "symbol": symbol,
        "quick_score": score,
        "direction": direction,
        "confidence_pct": confidence,
        "signals": signals,
        "price": price,
        "rsi": rsi,
        "change_24h": change_24h,
        "volume_m": round(volume / 1e6, 1),
        "quick_mode": True,
    }
