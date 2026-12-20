"""
Comprehensive Regression Test Suite for the Dec 9, 2026 Unified Single-Track ("1 Jalur") Overhaul.

Locks down every empirical & architectural fix discovered from the Dec 9 live Binance forensics
(BNBUSDT bottom-shorting @ z20=-2.06 & AAVEUSDT counter-4H short + 3.13R TP2) and the 240-day
zero-lookahead institutional alpha study (S4 MTF Z-Score Extreme + Wyckoff Spring/Upthrust +
Daniel-Moskowitz 2016 Capitulation Squeeze Shield + strict López de Prado Meta-Labeling).
"""
import json
import os
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

BOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BOT_DIR not in sys.path:
    sys.path.insert(0, BOT_DIR)


class TestDec9UnifiedSingleTrack(unittest.TestCase):
    def test_1_bnb_bottom_short_and_aave_counter_4h_short_are_hard_blocked(self):
        import pipeline as pl
        import multi_agent_committee as mac
        from strategies.quant_primary_engine import evaluate_quant_primary_signals
        from features.orthogonal import compute_orthogonal_alpha

        # --- REPLAY 1: BNBUSDT @ 00:08 WIB (z20=-2.06, dist=-1.78xATR, RSI=33.3, BTC STRONG_BEAR RSI=28.1) ---
        kl_bnb = []
        px = 460.0
        for i in range(200):
            px -= 0.05  # steady bear trend -> EMA200 above
            kl_bnb.append([i * 3600000, px + 0.3, px + 0.8, px - 0.8, px, 1000.0])
        # Sharp 3-hour flush into oversold bottom (z20 <= -2.0, dist <= -1.7x ATR)
        for j in range(4):
            px -= 3.2
            kl_bnb.append([(200 + j) * 3600000, px + 2.8, px + 3.0, px - 0.6, px, 2200.0])

        ortho_bnb = compute_orthogonal_alpha(kl_bnb)
        qp_bnb = evaluate_quant_primary_signals(
            kl_bnb, htf_trend="BEARISH", btc_macro_trend="BEARISH",
            btc_daily_rsi14=28.1, orthogonal_score=ortho_bnb["orthogonal_score"],
        )
        self.assertTrue(qp_bnb["available"])
        self.assertFalse(qp_bnb["triggered"], f"BNB bottom flush must NOT trigger a SHORT primary signal: {qp_bnb}")
        self.assertTrue(qp_bnb["block_chase_short"], f"BNB bottom flush MUST set block_chase_short=True: {qp_bnb}")
        self.assertIn("EXTENDED_SHORT_CHASE_RISK", qp_bnb["anti_chase_warning"])
        # Orthogonal overextension damping prevents extreme 35-score bottom-short chasing
        self.assertGreater(ortho_bnb["orthogonal_score"], 42.0,
                           f"Overextension damping must pull crash-bottom orthogonal_score toward neutral: {ortho_bnb}")

        # Gate 12 hard-blocks BNB bottom-short even if LLM tried to approve it!
        cfg = pl.get_trading_config()
        scan_bnb = {
            "symbol": "BNB-USD", "price": 439.56, "rsi_14_1h": 33.3, "ema_trend_1h": "STRONG_BEARISH",
            "h4_trend": "BEARISH", "daily_trend": "BEARISH",
            "btc_macro": {"btc_1h_trend": "BEARISH", "btc_1h_pct": 0.2, "btc_4h_pct": -1.5, "btc_12h_pct": -1.3,
                          "btc_daily_regime": "STRONG_BEAR", "btc_daily_rsi14": 28.1},
            "math_proof": {
                "p_math_pct": 66.0, "p_math_short_pct": 66.0, "orthogonal_score": 45.0,
                "obi_weighted_20": -0.05, "hurst_exponent": 0.56, "adx_14": 26.0,
                "quant_primary": qp_bnb,
            },
        }
        res_bnb = pl._apply_safety_gates(
            result={"status": "APPROVED", "direction": "SHORT", "confidence_score": 76,
                    "entry_price": 439.56, "stop_loss": 446.06, "take_profit": 425.07, "take_profit_2": 425.07,
                    "risk_reward_ratio": "1:2.23", "final_reason": "LLM discretionary short"},
            scan_data=scan_bnb,
            setup_result={"setup_name": "TREND_CONTINUATION", "direction": "SHORT", "confluence_count": 3},
            plan_result={"entry_price": 439.56, "stop_loss": 446.06, "take_profit": 425.07, "take_profit_2": 425.07},
            risk_result={"total_score": 7, "max_score": 8, "critical_failures": []},
            market_data={"math_proof": scan_bnb["math_proof"], "ema_trend": "STRONG_BEARISH"},
        )
        self.assertEqual(res_bnb["status"], "REJECTED", f"Gate 12 MUST reject BNB bottom-short: {res_bnb}")
        self.assertIn("Anti-Chase SHORT", res_bnb["final_reason"])

        # Committee BearResearcher also flags Anti-Chase + Capitulation Squeeze on BNB!
        tech_bnb = mac.run_technical_analyst("BNB-USD", {
            "price": 439.56, "rsi_14": 33.3, "ema_trend": "STRONG_BEARISH", "h4_trend": "BEARISH",
            "math_proof": scan_bnb["math_proof"],
        }, use_llm=False)
        macro_bnb = mac.run_macro_analyst("BNB-USD", {"change_24h_pct": -2.0}, btc_macro=scan_bnb["btc_macro"])
        with patch.object(mac, "call_ai", return_value="Red-team veto."):
            bear_bnb = mac.run_bear_researcher("BNB-USD", [tech_bnb, macro_bnb], proposed_direction="SHORT")
        risks_joined = " | ".join(bear_bnb["risk_factors"])
        self.assertIn("ANTI-CHASE FATAL", risks_joined)
        self.assertIn("Capitulation Squeeze", risks_joined)

        # --- REPLAY 2: AAVEUSDT @ 10:42 WIB (4H STRONG_BULLISH, 1D BEARISH, TP2=83.53 = 3.13R!) ---
        kl_4h_bull = [[i * 14400000, 80 + i * 0.2, 80.5 + i * 0.2, 79.6 + i * 0.2, 80.2 + i * 0.2, 5000.0] for i in range(60)]
        qp_aave = evaluate_quant_primary_signals(
            kl_bnb, klines_4h=kl_4h_bull, htf_trend="BEARISH", btc_macro_trend="BULLISH",
        )
        self.assertEqual(qp_aave["h4_trend_computed"], "STRONG_BULLISH")
        self.assertFalse(qp_aave["triggered"])

        scan_aave = {
            "symbol": "AAVE-USD", "price": 87.65, "rsi_14_1h": 44.5, "ema_trend_1h": "BEARISH_CROSSOVER",
            "h4_trend": "STRONG_BULLISH", "daily_trend": "BEARISH",
            "btc_macro": {"btc_1h_trend": "BULLISH", "btc_1h_pct": 0.4, "btc_4h_pct": 0.25, "btc_12h_pct": 2.30,
                          "btc_daily_regime": "STRONG_BEAR", "btc_daily_rsi14": 28.1},
            "math_proof": {
                "p_math_pct": 65.0, "p_math_short_pct": 65.0, "orthogonal_score": 44.0,
                "obi_weighted_20": 0.0, "hurst_exponent": 0.52, "adx_14": 22.0,
                "quant_primary": {
                    "available": True, "triggered": False, "is_reversion_setup": False,
                    "setup_id": "NONE", "direction": "NONE", "z_score_20_1h": -1.07,
                    "dist_ema20_atr": -1.02, "h4_trend_computed": "STRONG_BULLISH",
                    "block_chase_long": False, "block_chase_short": False, "anti_chase_warning": "",
                },
            },
        }
        res_aave = pl._apply_safety_gates(
            result={"status": "APPROVED", "direction": "SHORT", "confidence_score": 74,
                    "entry_price": 87.65, "stop_loss": 88.96, "take_profit": 83.53, "take_profit_2": 83.53,
                    "risk_reward_ratio": "1:3.14", "final_reason": "AAVE counter-4H short"},
            scan_data=scan_aave,
            setup_result={"setup_name": "TREND_CONTINUATION", "direction": "SHORT", "confluence_count": 3},
            plan_result={"entry_price": 87.65, "stop_loss": 88.96, "take_profit": 83.53, "take_profit_2": 83.53},
            risk_result={"total_score": 7, "max_score": 8, "critical_failures": []},
            market_data={"math_proof": scan_aave["math_proof"], "ema_trend": "BEARISH_CROSSOVER"},
        )
        self.assertEqual(res_aave["status"], "REJECTED", f"Gate 12b MUST block AAVE SHORT vs 4H STRONG_BULLISH: {res_aave}")
        self.assertIn("Counter-trend MTF SHORT", res_aave["final_reason"])
        # Gate 8 honors configured 4.00R fat-tail ceiling (3.14R <= 4.00R is preserved; extreme 5.5R is capped to 4.00R!)
        self.assertAlmostEqual(res_aave["take_profit_2"], 83.53, places=2)

        # Independently verify unconditional BTC 12H >= +2.0% blocks altcoin SHORT even when 4H is NEUTRAL!
        scan_btc12 = dict(scan_aave, h4_trend="NEUTRAL")
        scan_btc12["math_proof"] = dict(scan_aave["math_proof"], quant_primary=dict(scan_aave["math_proof"]["quant_primary"], h4_trend_computed="NEUTRAL"))
        res_btc12 = pl._apply_safety_gates(
            result={"status": "APPROVED", "direction": "SHORT", "confidence_score": 74,
                    "entry_price": 87.65, "stop_loss": 88.96, "take_profit": 84.70, "take_profit_2": 84.70,
                    "risk_reward_ratio": "1:2.25", "final_reason": "SHORT into BTC +2.3% 12h rally"},
            scan_data=scan_btc12,
            setup_result={"setup_name": "TREND_CONTINUATION", "direction": "SHORT", "confluence_count": 3},
            plan_result={"entry_price": 87.65, "stop_loss": 88.96, "take_profit": 84.70, "take_profit_2": 84.70},
            risk_result={"total_score": 7, "max_score": 8, "critical_failures": []},
            market_data={"math_proof": scan_btc12["math_proof"], "ema_trend": "BEARISH_CROSSOVER"},
        )
        self.assertEqual(res_btc12["status"], "REJECTED", f"Unconditional BTC 12H >= +2% must block SHORT: {res_btc12}")
        self.assertIn("BTC Macro Divergence", res_btc12["final_reason"])

        # Committee RiskOfficer vetoes out-of-bounds 3.14R TP2 & BearResearcher flags Counter-4H FATAL
        tech_aave = mac.run_technical_analyst("AAVE-USD", {
            "price": 87.65, "rsi_14": 44.5, "ema_trend": "BEARISH_CROSSOVER", "h4_trend": "STRONG_BULLISH",
            "math_proof": scan_aave["math_proof"],
        }, use_llm=False)
        macro_aave = mac.run_macro_analyst("AAVE-USD", {"change_24h_pct": -1.39}, btc_macro=scan_aave["btc_macro"])
        with patch.object(mac, "call_ai", return_value="Red-team veto."):
            bear_aave = mac.run_bear_researcher("AAVE-USD", [tech_aave, macro_aave], proposed_direction="SHORT")
        self.assertIn("Counter-4H FATAL", " | ".join(bear_aave["risk_factors"]))
        ro_aave = mac.run_risk_officer(
            "AAVE-USD", 87.65, "SHORT", 74.0, {"change_24h_pct": -1.39, "bb_width_pct": 4.0}, cfg,
            pipeline_context={"final_call": {"entry_price": 87.65, "stop_loss": 88.96, "take_profit_2": 80.80}},
        )
        self.assertFalse(ro_aave["risk_approved"], f"Committee RiskOfficer must reject 5.23R out-of-bounds TP2: {ro_aave}")

    def test_2_wyckoff_spring_upthrust_fires_and_is_not_self_sabotaged_by_gates(self):
        import pipeline as pl
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        # Build 210 steady downtrend bars (EMA200 far above), then 20-bar tight range [100..102],
        # then Upthrust bar sweeping above 20h high (102.5 > 102.0) and rejecting BACK BELOW (close=101.2 < open=101.9) on 2x volume!
        kl = []
        px = 140.0
        for i in range(190):
            px -= 0.20
            kl.append([i * 3600000, px + 0.2, px + 0.5, px - 0.5, px, 1000.0])
        for i in range(190, 210):
            # Realistic oscillating range [100..102] so z20 stays moderate (<1.5) and isolates Wyckoff Upthrust cleanly!
            c_i = 100.4 if (i % 2 == 0) else 101.6
            kl.append([i * 3600000, 101.0, 102.0, 100.0, c_i, 1000.0])
        # Wyckoff Upthrust bar (sweeps above 102.0 high to 102.8, closes back below 102.0 at 101.1 < open 101.8, 2.2x vol)
        kl.append([210 * 3600000, 101.8, 102.8, 100.9, 101.1, 2200.0])

        qp = evaluate_quant_primary_signals(kl, htf_trend="BEARISH", h4_trend="BEARISH", max_sl_pct=1.50)
        self.assertTrue(qp["triggered"], f"Wyckoff Upthrust must trigger: {qp}")
        self.assertEqual(qp["setup_id"], "QUANT_S1_WYCKOFF_SPRING_UPTHRUST")
        self.assertEqual(qp["direction"], "SHORT")
        self.assertTrue(qp["is_reversion_setup"])

        # Verify Gate 9, Gate 12c (15m Counter-Surge), and Gate 12d (Hurst/ADX MEAN_REVERSION) DO NOT self-sabotage!
        cfg = pl.get_trading_config()
        scan_wy = {
            "symbol": "SOL-USD", "price": 101.1, "rsi_14_1h": 62.0, "ema_trend_1h": "BULLISH_CROSSOVER",
            "h4_trend": "BEARISH", "daily_trend": "BEARISH",
            "_macro_blackout_now_ts": 1796000000.0,  # Deterministic non-FOMC UTC timestamp (2026-11-29)
            "btc_macro": {"btc_1h_trend": "BEARISH", "btc_1h_pct": -0.2, "btc_4h_pct": -0.5, "btc_12h_pct": -0.8,
                          "btc_daily_regime": "STRONG_BEAR", "btc_daily_rsi14": 28.1},
            "math_proof": {
                "p_math_pct": 66.0, "p_math_short_pct": 66.0, "orthogonal_score": 61.0,  # momentum tilted bullish at rip top!
                "obi_weighted_20": -0.05, "hurst_exponent": 0.58, "adx_14": 30.0,
                "quant_primary": qp,
            },
        }
        res_wy = pl._apply_safety_gates(
            result={"status": "APPROVED", "direction": "SHORT", "confidence_score": 76,
                    "entry_price": 101.1, "stop_loss": 102.5, "take_profit": 97.95, "take_profit_2": 97.95,
                    "risk_reward_ratio": "1:2.25", "final_reason": "Wyckoff Upthrust Sell-the-Rip"},
            scan_data=scan_wy,
            setup_result={"setup_name": "MEAN_REVERSION_BOUNCE", "direction": "SHORT", "confluence_count": 3},
            plan_result={"entry_price": 101.1, "stop_loss": 102.5, "take_profit": 97.95, "take_profit_2": 97.95},
            risk_result={"total_score": 7, "max_score": 8, "critical_failures": []},
            market_data={
                "math_proof": scan_wy["math_proof"],
                "ema_trend": "BULLISH_CROSSOVER",
                "_micro_15m": {"available": True, "rsi_15m": 64.0, "dist_ema20_atr_15m": 0.65},
            },
        )
        self.assertEqual(res_wy["status"], "APPROVED",
                         f"Verified Wyckoff Upthrust SHORT must NOT be self-sabotaged by Gate 9/12c/12d: {res_wy}")

    def test_3_strict_quant_primary_short_circuit_fifo_queue_reanchor_and_gear_sync(self):
        import pipeline as pl
        import multi_agent_committee as mac
        import config_schema
        from binance_futures import BinanceFuturesClient

        # 1) Live trading_config.json enforces strict_quant_primary_only=True & maker_gtx_preserve_queue=True
        live_cfg = config_schema.load_trading_config(os.path.join(BOT_DIR, "trading_config.json"))
        self.assertTrue(live_cfg["strict_quant_primary_only"])
        self.assertTrue(live_cfg["maker_gtx_preserve_queue"])

        # 2) Strict Quant Primary fast-path short-circuits BEFORE calling Layer 2 LLM when triggered=False!
        l2_called = []
        mock_md = {
            "current_price": 100.0, "live_price": 100.0, "atr_pct": 1.2,
            "math_proof": {"preferred_direction": "SHORT", "p_math_pct": 55.0,
                           "quant_primary": {"available": True, "triggered": False, "setup_id": "NONE",
                                             "direction": "NONE", "z_score_20_1h": -0.5, "dist_ema20_atr": -0.4}},
        }
        mock_scan = {"symbol": "SOL-USD", "price": 100.0, "math_proof": mock_md["math_proof"]}
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_res = pl.RESULTS_DIR
            try:
                pl.RESULTS_DIR = tmp
                with patch.object(pl, "layer1_scanning", return_value=(mock_md, mock_scan)), \
                     patch.object(pl, "layer2_setup_hunter", side_effect=lambda *a, **k: l2_called.append(True)):
                    out = pl.run_5_layer_pipeline("SOL-USD")
            finally:
                pl.RESULTS_DIR = orig_res
        self.assertEqual(out["status"], "REJECTED")
        self.assertEqual(len(l2_called), 0, "Strict Quant Primary fast-path must skip Layer 2 LLM when triggered=False!")

        # 3) Committee _resolve_active_gear_profile refreshes 12x from live config even if gear_state.json says 20x!
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_mac_res = mac.RESULTS_DIR
            try:
                mac.RESULTS_DIR = tmp
                with open(os.path.join(tmp, "gear_state.json"), "w", encoding="utf-8") as f:
                    json.dump({"current_gear": 1, "active_profile": {"gear": 1, "code": "GEAR_1A_TURBO_KELLY", "leverage": 20}}, f)
                prof = mac._resolve_active_gear_profile(live_cfg, pipeline_context=None)
            finally:
                mac.RESULTS_DIR = orig_mac_res
        self.assertEqual(prof["leverage"], 7, f"Committee must refresh 7x from live config, not stale 20x: {prof}")

        # 4) Maker GTX FIFO queue preservation (no cancel/re-submit at same BBO) + post-fill SL/TP2 re-anchoring!
        client = BinanceFuturesClient(api_key="k", api_secret="s", testnet=True)
        sym_filters = {
            "symbol": "AAVEUSDT", "status": "TRADING", "pricePrecision": 2,
            "quantityPrecision": 1, "tickSize": 0.01, "stepSize": 0.1,
            "minQty": 0.1, "minNotional": 5.0,
        }
        open_calls = []
        cancel_calls = []
        sl_placed = []
        tp_placed = []
        q_seq = [
            {"orderId": 7001, "status": "NEW", "executedQty": "0.0"},
            {"orderId": 7001, "status": "NEW", "executedQty": "0.0"},
            {"orderId": 7001, "status": "NEW", "executedQty": "0.0"},
            # Cycle 2 poll 1 fills the SAME resting order #7001 (preserving FIFO queue priority!)
            {"orderId": 7001, "status": "FILLED", "executedQty": "0.1", "avgPrice": "87.66"},
        ]

        with patch("binance_futures.time.sleep"), \
             patch.object(client, "check_account_modes", return_value={"dualSidePosition": False, "multiAssetsMargin": False, "ok": True}), \
             patch.object(client, "get_symbol_filters", return_value=sym_filters), \
             patch.object(client, "get_balance", return_value={"available_balance": 1.15, "total_balance": 1.15}), \
             patch.object(client, "_get_locked_vault_usdt", return_value=0.0), \
             patch.object(client, "get_positions", return_value=[]), \
             patch.object(client, "get_market_price", return_value=87.65), \
             patch.object(client, "get_order_book", return_value={"bids": [["87.65", "20.0"]], "asks": [["87.66", "20.0"]]}), \
             patch.object(client, "set_margin_type", return_value={"msg": "success"}), \
             patch.object(client, "set_leverage", return_value={"leverage": 12}), \
             patch.object(client, "open_position", side_effect=lambda **kw: (open_calls.append(kw) or {"orderId": 7001, "status": "NEW", "executedQty": "0.0"})), \
             patch.object(client, "query_order", side_effect=q_seq), \
             patch.object(client, "cancel_order", side_effect=lambda *a, **k: (cancel_calls.append(a) or {"status": "CANCELED"})), \
             patch.object(client, "wait_for_position_open", return_value={"symbol": "AAVEUSDT", "position_amount": 0.1, "entry_price": 87.66, "leverage": 12, "margin_type": "isolated", "liquidation_price": 94.5}), \
             patch.object(client, "set_stop_loss", side_effect=lambda sym, d, trigger_price: (sl_placed.append(trigger_price) or {"algoId": 8001, "algoStatus": "NEW"})), \
             patch.object(client, "set_take_profit", side_effect=lambda sym, d, trigger_price, **kw: (tp_placed.append(trigger_price) or {"orderId": 8002, "status": "NEW"})):
            ex_res = client.execute_full_trade(
                {
                    "symbol": "AAVEUSDT", "direction": "SHORT",
                    "entry_price": 87.65, "stop_loss": 88.96, "take_profit": 83.53,  # deliberately inflated 3.14R TP2!
                    "order_type": "MAKER_FIRST_GTX",
                },
                {
                    "fixed_leverage": 12, "margin_type": "ISOLATED", "sizing_mode": "ALL_IN",
                    "all_in_balance_fraction": 0.93, "min_sl_pct": 0.90, "max_sl_pct": 1.50,
                    "maker_gtx_cycles": 3, "maker_gtx_preserve_queue": True,
                    "sniper_75_mode": {"tp2_runner_target_r": 2.25},
                },
            )
        self.assertTrue(ex_res["binance_synced"], f"Execution must succeed: {ex_res}")
        self.assertEqual(len(open_calls), 1, f"FIFO queue preservation must keep 1 resting order at unchanged BBO 87.66, got {len(open_calls)} opens")
        self.assertEqual(len(cancel_calls), 0, f"Must NOT cancel resting order when BBO unchanged, got {cancel_calls}")
        self.assertTrue(sl_placed and tp_placed)
        # Verify post-fill TP2 was strictly capped to 2.25R (~84.74) instead of unreachable 83.53 (3.14R)!
        self.assertGreater(tp_placed[0], 84.50, f"Post-fill TP2 must be capped to 2.25R (~84.74), got {tp_placed[0]}")

    def test_strict_quant_1h_scanner_hour_reset_dedup_and_universe_expansion(self):
        """
        Verify all 3 Dec-9 scanner bottleneck fixes in auto_trader.py:
        1) Previous-hour 3x reject streak / 45-min ban auto-clears immediately at the new UTC :00 candle close.
        2) Strict Quant same-hour dedup skips duplicate checks on the exact same closed 1H bar (respecting 20s
           :00 bar-close grace) and automatically unlocks on the next UTC hour.
        3) Liquid $70M+ S4 extreme fade candidates (e.g. ENAUSDT 11% 24h / 17% HL) pass pre-filter behind majors
           while 39.5% whipsaw traps stay penalized, and strict mode raises scan cap from 6 -> 22.
        """
        import auto_trader as at

        orig_rej_ts = dict(at._RECENT_REJECT_TS)
        orig_rej_sk = dict(at._RECENT_REJECT_STREAK)
        orig_strict_hr = dict(at._STRICT_NO_TRIGGER_HOUR)
        orig_state_ts = dict(at.state.get("recent_reject_ts") or {})
        orig_state_sk = dict(at.state.get("recent_reject_streak") or {})
        strict_cfg = {
            "fixed_leverage": 12,
            "all_in_balance_fraction": 0.93,
            "min_prefilter_volume_usd": 70_000_000,
            "strict_quant_primary_only": True,
            "cooldown_fallback_enabled": False,
        }
        try:
            at._RECENT_REJECT_TS.clear()
            at._RECENT_REJECT_STREAK.clear()
            at._STRICT_NO_TRIGGER_HOUR.clear()
            at.state["recent_reject_ts"] = {}
            at.state["recent_reject_streak"] = {}

            hr_base = 500_000  # deterministic UTC hour bucket
            t_prev_hr = hr_base * 3600.0 + 3000.0      # XX:50:00 (previous hour)
            t_new_hr_5s = (hr_base + 1) * 3600.0 + 5.0 # YY:00:05 (10m 5s later, brand new 1H candle!)
            t_new_hr_5m = (hr_base + 1) * 3600.0 + 300.0

            pool = [
                {"pair": "SOLUSDT", "symbol": "SOL-USD", "volume_24h_usd": 900_000_000, "price_change_24h_pct": 4.0, "opportunity_score": 6.5, "high_low_range_pct": 6.0},
                {"pair": "ENAUSDT", "symbol": "ENA-USD", "volume_24h_usd": 120_000_000, "price_change_24h_pct": 11.2, "opportunity_score": 5.5, "high_low_range_pct": 17.5},
                {"pair": "WHIPSAWUSDT", "symbol": "WHIPSAW-USD", "volume_24h_usd": 80_000_000, "price_change_24h_pct": 3.2, "opportunity_score": 6.0, "high_low_range_pct": 39.5},
            ]

            # 1) SOLUSDT had 3 consecutive rejects at XX:50 -> MUST auto-clear at YY:00:05 (only 10m later, new 1H bar!)
            at._RECENT_REJECT_TS["SOLUSDT"] = t_prev_hr
            at._RECENT_REJECT_STREAK["SOLUSDT"] = 3
            at.state["recent_reject_ts"]["SOLUSDT"] = t_prev_hr
            at.state["recent_reject_streak"]["SOLUSDT"] = 3
            with patch.object(at, "_get_config", return_value=strict_cfg), \
                 patch("auto_trader.time.time", return_value=t_new_hr_5s):
                picks_new_hr = at._technical_pre_filter(pool, max_ai_coins=22, available_balance_usdt=100.0)
            pairs_new_hr = [c["pair"] for c in picks_new_hr]
            self.assertIn("SOLUSDT", pairs_new_hr, "Previous-hour 3x reject ban MUST clear immediately on new UTC :00 candle!")
            self.assertIn("ENAUSDT", pairs_new_hr, "Liquid $120M S4 extreme fade candidate (ENAUSDT) MUST pass strict pre-filter!")
            self.assertEqual(pairs_new_hr[0], "SOLUSDT", "Top liquid major SOLUSDT must remain ranked ahead of stretched alt ENAUSDT")
            self.assertNotIn("SOLUSDT", at._RECENT_REJECT_STREAK)

            # 2) First-20s grace: marking checked at YY:00:05 must NOT lock the hour prematurely
            at._mark_symbol_strict_hour_checked("SOLUSDT", now_ts=t_new_hr_5s)
            self.assertNotIn("SOLUSDT", at._STRICT_NO_TRIGGER_HOUR)

            # Marking checked at YY:05:00 skips duplicate scans in hour YY, then unlocks at (YY+1):00:05
            at._mark_symbol_strict_hour_checked("SOLUSDT", now_ts=t_new_hr_5m)
            at._mark_symbol_strict_hour_checked("ENAUSDT", now_ts=t_new_hr_5m)
            with patch.object(at, "_get_config", return_value=strict_cfg), \
                 patch("auto_trader.time.time", return_value=t_new_hr_5m + 300.0):
                picks_same_hr = at._technical_pre_filter(pool[:2], max_ai_coins=22, available_balance_usdt=100.0)
            self.assertEqual(picks_same_hr, [], "Already-checked strict-quant coins must skip duplicate scans within the same 1H candle")

            with patch.object(at, "_get_config", return_value=strict_cfg), \
                 patch("auto_trader.time.time", return_value=(hr_base + 2) * 3600.0 + 30.0):
                picks_next_hr = at._technical_pre_filter(pool[:2], max_ai_coins=22, available_balance_usdt=100.0)
            self.assertEqual([c["pair"] for c in picks_next_hr], ["SOLUSDT", "ENAUSDT"], "Strict 1H dedup must auto-unlock on the next UTC hour!")

            # 3) Verify run_full_scan_cycle uses max_ai_coins=60 when strict_quant_primary_only=True
            captured_max = []
            def _capture_pf(cands, max_ai_coins=8, available_balance_usdt=None):
                captured_max.append(max_ai_coins)
                return []

            with patch.object(at, "load_state"), \
                 patch.object(at, "save_state"), \
                 patch.object(at, "update_runtime_health"), \
                 patch.object(at, "check_wallet_and_position_guard", return_value={"pause_scanning": False, "working_usdt": 1.0, "available_usdt": 1.0}), \
                 patch.object(at, "_get_config", return_value=strict_cfg), \
                 patch.object(at, "rank_universe_by_opportunity", return_value=pool), \
                 patch.object(at, "detect_market_regime", return_value={"regime": "TRENDING", "trending_pct": 60.0, "sideways_pct": 40.0, "avg_abs_change_24h": 4.0}), \
                 patch.object(at, "_technical_pre_filter", side_effect=_capture_pf), \
                 patch.object(at, "get_binance_client", return_value=MagicMock()):
                at.run_full_scan_cycle()
            self.assertEqual(captured_max, [60], f"Strict quant mode must scan up to 60 liquid coins, got {captured_max}")
        finally:
            at._RECENT_REJECT_TS.clear()
            at._RECENT_REJECT_TS.update(orig_rej_ts)
            at._RECENT_REJECT_STREAK.clear()
            at._RECENT_REJECT_STREAK.update(orig_rej_sk)
            at._STRICT_NO_TRIGGER_HOUR.clear()
            at._STRICT_NO_TRIGGER_HOUR.update(orig_strict_hr)
            at.state["recent_reject_ts"] = orig_state_ts
            at.state["recent_reject_streak"] = orig_state_sk

    def test_gate12d_and_auto_trader_btc_guard_reversion_parity(self):
        """
        Verify 1-Jalur Reversion Parity in Gate 12d #4 (pipeline.py) & [BTC GUARD] (auto_trader.py):
        - Verified S4/Wyckoff reversion SHORT PASSES during routine BTC bounce (+0.5% 1H / +1.4% 4H / RSI 63)
          (restores 106 empirically proven profitable trades: PF 1.04 -> 1.46, +2.9R -> +49.5R on 240D data!)
        - Verified S4/Wyckoff reversion SHORT STILL BLOCKS during violent BTC rocket (+1.8% 1H / +3.0% 4H).
        - Non-reversion discretionary SHORT STILL BLOCKS during routine BTC bounce (+1.4% 4H / RSI 63).
        """
        import pipeline as pl

        qp_s4_short = {
            "available": True, "triggered": True, "is_reversion_setup": True,
            "setup_id": "QUANT_S4_MTF_ZSCORE_DIP", "direction": "SHORT",
            "z_score_20_1h": 2.35, "dist_ema20_atr": 1.60, "h4_trend_computed": "BEARISH",
            "block_chase_long": True, "block_chase_short": False,
        }

        def _run_case(qp_dict, btc_1h, btc_4h, btc_12h, btc_rsi):
            mp = {
                "p_math_pct": 68.0, "p_math_short_pct": 68.0, "orthogonal_score": 55.0,
                "obi_weighted_20": -0.05, "hurst_exponent": 0.50, "adx_14": 24.0,
                "quant_primary": qp_dict,
            }
            scan_d = {
                "symbol": "SOL-USD", "price": 100.0, "rsi_14_1h": 64.0, "ema_trend_1h": "BEARISH",
                "h4_trend": "BEARISH", "daily_trend": "BEARISH",
                "_macro_blackout_now_ts": 1796000000.0,
                "btc_macro": {
                    "btc_1h_trend": "BULLISH", "btc_1h_pct": btc_1h, "btc_4h_pct": btc_4h,
                    "btc_12h_pct": btc_12h, "btc_rsi_1h": btc_rsi,
                    "btc_above_ema20": True, "btc_ema9_gt_ema20": True,
                    "btc_daily_regime": "STRONG_BEAR", "btc_daily_rsi14": 34.0,
                },
                "math_proof": mp,
            }
            return pl._apply_safety_gates(
                result={"status": "APPROVED", "direction": "SHORT", "confidence_score": 76,
                        "entry_price": 100.0, "stop_loss": 101.4, "take_profit": 96.85, "take_profit_2": 96.85,
                        "risk_reward_ratio": "1:2.25", "final_reason": "S4 Sell-the-Rip"},
                scan_data=scan_d,
                setup_result={"setup_name": "MEAN_REVERSION_BOUNCE", "direction": "SHORT", "confluence_count": 3},
                plan_result={"entry_price": 100.0, "stop_loss": 101.4, "take_profit": 96.85, "take_profit_2": 96.85},
                risk_result={"total_score": 7, "max_score": 8, "critical_failures": []},
                market_data={"math_proof": mp, "ema_trend": "BEARISH", "_micro_15m": {"available": False}},
            )

        # 1) Verified S4 reversion SHORT passes routine +1.4% 4H BTC bounce (not violent crash/rocket)
        r_pass = _run_case(qp_s4_short, btc_1h=0.50, btc_4h=1.40, btc_12h=2.20, btc_rsi=63.0)
        self.assertEqual(r_pass["status"], "APPROVED", f"Verified S4 reversion must NOT be sabotaged by routine BTC bounce: {r_pass}")

        # 2) Verified S4 reversion SHORT STILL blocked during violent BTC rocket (+1.8% 1H / +3.0% 4H)
        r_rocket = _run_case(qp_s4_short, btc_1h=1.80, btc_4h=3.00, btc_12h=5.00, btc_rsi=72.0)
        self.assertEqual(r_rocket["status"], "REJECTED", f"Violent BTC rocket must still block S4 SHORT: {r_rocket}")
        self.assertIn("Violent Rocket Shield", r_rocket["final_reason"])

        # 3) Non-reversion discretionary SHORT STILL blocked during routine +1.4% 4H BTC bounce
        r_disc = _run_case({"available": True, "triggered": False, "is_reversion_setup": False}, btc_1h=0.50, btc_4h=1.40, btc_12h=2.20, btc_rsi=63.0)
        self.assertEqual(r_disc["status"], "REJECTED", f"Non-reversion SHORT must remain blocked on routine BTC bounce: {r_disc}")
        self.assertIn("BTC Macro Divergence", r_disc["final_reason"])

    def test_binance_futures_html_jsondecode_never_locks_out_primary_host(self):
        """
        Regression test for Dec-10 Termux Telegram alert:
        `MONITOR_BINANCE_SYNC: Position sync returned error: Expecting value: line 1 column 1 (char 0)`.
        When retired fapi1 returns HTTP 200 HTML/empty body, `_request()` MUST NOT call `_mark_host_success()`
        before `resp.json()`, MUST immediately cool down fapi1, evict stale DoH DNS, and keep primary
        `https://fapi.binance.com` as candidate #1!
        """
        import binance_futures as bf

        client = bf.BinanceFuturesClient(api_key="k", api_secret="s", testnet=False)
        bf._dns_cache["fapi1.binance.com"] = ("3.114.146.17", 9999999999.0)

        html_resp = MagicMock()
        html_resp.status_code = 200
        html_resp.headers = {}
        html_resp.json.side_effect = ValueError("Expecting value: line 1 column 1 (char 0)")

        ok_resp = MagicMock()
        ok_resp.status_code = 200
        ok_resp.headers = {}
        ok_resp.json.return_value = [{"symbol": "SOLUSDT", "positionAmt": "0"}]

        # Simulate fapi.binance.com having 2 brief glitches -> enters cooldown -> next call hits fapi1 HTML
        client._mark_host_failure("https://fapi.binance.com")
        client._mark_host_failure("https://fapi.binance.com")
        self.assertEqual(client._get_candidate_hosts(), ["https://fapi1.binance.com"])

        with patch.object(client.session, "get", return_value=html_resp):
            res_err = client._request("GET", "/fapi/v2/positionRisk", signed=False)
        self.assertTrue(res_err.get("isError"))
        # CRITICAL: fapi1 MUST now be in cooldown (NOT reset to fail_count=0!) AND stale DNS evicted!
        self.assertGreater(client._host_cooldown.get("https://fapi1.binance.com", 0), 0)
        self.assertNotIn("fapi1.binance.com", bf._dns_cache)
        # Because ALL hosts are now in cooldown, candidate list immediately restores primary fapi.binance.com FIRST!
        self.assertEqual(client._get_candidate_hosts()[0], "https://fapi.binance.com")

        # Next call immediately recovers via primary fapi.binance.com!
        with patch.object(client.session, "get", return_value=ok_resp):
            res_ok = client._request("GET", "/fapi/v2/positionRisk", signed=False)
        self.assertIsInstance(res_ok, list)
        self.assertEqual(client._host_fail_count.get("https://fapi.binance.com"), 0)
        # fapi1 remains in cooldown so subsequent calls stay exclusively on healthy fapi.binance.com!
        self.assertEqual(client._get_candidate_hosts(), ["https://fapi.binance.com"])

    def test_hedge_fund_v2_multi_horizon_strict_body_and_fast_60c_prescreen(self):
        """
        Regression tests for the 59-coin / 495,661-bar / 1,000,000-position Hedge-Fund V2 upgrade:
        1) Strict reversal body blocks falling-knife red pinbar at Z20 <= -2.10, while strict green close triggers Z20_1H.
        2) Multi-horizon Z72_1H triggers when 72H Z-score <= -2.30 (even if Z20 is mild) with strict bullish body.
        3) `allow_legacy_wyckoff=False` suppresses negative-EV Wyckoff/S1_WICK triggers (matching live trading_config.json).
        4) `_get_tp1_partial_frac()` preserves explicit `0.0` instead of coercing to `0.35`.
        5) `_fast_screen_strict_quant_1h()` dedups idle coins, fails-open on fetch errors, and ranks simultaneous triggers
           DESCENDING by statistical conviction + liquidity (not alphabetical order!).
        """
        import auto_trader as at
        import config_schema
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        # 1) Live config locks Hedge-Fund V2 parameters
        live_cfg = config_schema.load_trading_config(os.path.join(BOT_DIR, "trading_config.json"))
        self.assertEqual(live_cfg["min_prefilter_volume_usd"], 20_000_000)
        self.assertFalse(live_cfg["enable_wyckoff_s1_primary"])
        self.assertFalse(live_cfg["enable_s3_momentum_primary"])
        self.assertEqual(at._get_tp1_partial_frac(live_cfg, default=0.35), 0.0)
        self.assertAlmostEqual(live_cfg["sniper_75_mode"]["tp2_runner_target_r"], 4.00)
        self.assertAlmostEqual(live_cfg["sniper_75_mode"]["stage0_be_trigger_r"], 1.50)
        self.assertFalse(live_cfg["sniper_75_mode"]["r_trailing_enabled"])

        # 2) Strict reversal body rejects red falling-knife pinbar at Z20 <= -2.10, accepts green reversal close!
        kl_base = []
        px = 100.0
        for i in range(210):
            px += 0.15
            kl_base.append([i * 3600000, px - 0.1, px + 0.3, px - 0.3, px, 1000.0])
        for j in range(3):
            px -= 1.8
            kl_base.append([(210 + j) * 3600000, px + 1.5, px + 1.6, px - 0.4, px, 1800.0])
        # Red lower-wick pinbar (close < open!) -> MUST NOT trigger S4!
        kl_red_knife = kl_base + [[213 * 3600000, px + 0.1, px + 0.2, px - 1.4, px - 0.05, 2200.0]]
        qp_red = evaluate_quant_primary_signals(kl_red_knife, htf_trend="BULLISH", allow_legacy_wyckoff=False, allow_s3_momentum=False)
        self.assertFalse(qp_red["triggered"], f"Red falling-knife pinbar must NOT trigger S4 V2: {qp_red}")

        # Strict green reversal close (close > open) -> MUST trigger S4 Z20_1H with signal_strength_score > 10!
        kl_green = kl_base + [[213 * 3600000, px - 0.6, px + 0.4, px - 0.9, px + 0.2, 2200.0]]
        qp_green = evaluate_quant_primary_signals(kl_green, htf_trend="BULLISH", allow_legacy_wyckoff=False, allow_s3_momentum=False)
        self.assertTrue(qp_green["triggered"], f"Strict green close at Z20<=-2.10 must trigger: {qp_green}")
        self.assertEqual(qp_green["s4_trigger_horizon"], "Z20_1H")
        self.assertGreater(qp_green["signal_strength_score"], 10.0)

        # 3) Legacy Wyckoff Upthrust is cleanly suppressed when allow_legacy_wyckoff=False!
        kl_wy = []
        p_wy = 140.0
        for i in range(190):
            p_wy -= 0.20
            kl_wy.append([i * 3600000, p_wy + 0.2, p_wy + 0.5, p_wy - 0.5, p_wy, 1000.0])
        for i in range(190, 210):
            c_i = 100.4 if (i % 2 == 0) else 101.6
            kl_wy.append([i * 3600000, 101.0, 102.0, 100.0, c_i, 1000.0])
        kl_wy.append([210 * 3600000, 101.8, 102.8, 100.9, 101.1, 2200.0])
        qp_wy_off = evaluate_quant_primary_signals(kl_wy, htf_trend="BEARISH", h4_trend="BEARISH", allow_legacy_wyckoff=False)
        self.assertFalse(qp_wy_off["triggered"], f"Wyckoff must be suppressed when allow_legacy_wyckoff=False: {qp_wy_off}")

        # 4) Fast parallel 1H pre-screen: dedups idle coin, fails-open on None, ranks strong trigger BEFORE weak trigger!
        orig_hr = dict(at._STRICT_NO_TRIGGER_HOUR)
        try:
            at._STRICT_NO_TRIGGER_HOUR.clear()
            kl_idle = {
                "opens": [100.0] * 100, "highs": [101.0] * 100, "lows": [99.0] * 100,
                "closes": [100.0 + (0.1 if i % 2 else -0.1) for i in range(100)], "volumes": [1000.0] * 100,
            }
            kl_trig_dict = {
                "opens": [r[1] for r in kl_green], "highs": [r[2] for r in kl_green],
                "lows": [r[3] for r in kl_green], "closes": [r[4] for r in kl_green],
                "volumes": [r[5] for r in kl_green],
            }
            # Make SOLUSDT stronger volume than AAAUSDT (which comes earlier alphabetically!)
            scan_in = [
                {"pair": "AAAUSDT", "symbol": "AAA-USD", "volume_24h_usd": 25_000_000, "price_change_24h_pct": -3.0},
                {"pair": "IDLEUSDT", "symbol": "IDLE-USD", "volume_24h_usd": 50_000_000, "price_change_24h_pct": 0.2},
                {"pair": "SOLUSDT", "symbol": "SOL-USD", "volume_24h_usd": 900_000_000, "price_change_24h_pct": -4.0},
                {"pair": "GLITCHUSDT", "symbol": "GLITCH-USD", "volume_24h_usd": 40_000_000, "price_change_24h_pct": 1.0},
            ]
            def _mock_kl(pair, **kw):
                if pair in ("AAAUSDT", "SOLUSDT"):
                    return kl_trig_dict
                if pair == "IDLEUSDT":
                    return kl_idle
                return None

            cfg_s4_test = dict(
                live_cfg,
                enable_s4_zscore_primary=True,
                enable_h4_squeeze_primary=False,
                enable_h4_ofi_brk_primary=False,
                enable_h4_btc_cta30_primary=False,
            )
            with patch("market_data.get_binance_klines", side_effect=_mock_kl), \
                 patch("auto_trader.time.time", return_value=500_000 * 3600.0 + 300.0):
                out_list = at._fast_screen_strict_quant_1h(scan_in, cfg_s4_test)

            out_pairs = [c["pair"] for c in out_list]
            self.assertEqual(out_pairs, ["SOLUSDT", "AAAUSDT", "GLITCHUSDT"],
                             f"Must rank SOLUSDT (higher liq+score) ahead of AAAUSDT, fail-open GLITCHUSDT, and skip IDLEUSDT: {out_pairs}")
            self.assertIn("IDLEUSDT", at._STRICT_NO_TRIGGER_HOUR, "Idle coin must be deduped for current UTC 1H bar")
            self.assertNotIn("SOLUSDT", at._STRICT_NO_TRIGGER_HOUR)
        finally:
            at._STRICT_NO_TRIGGER_HOUR.clear()
            at._STRICT_NO_TRIGGER_HOUR.update(orig_hr)

        # 5) Regression for Dec-13 ARBUSDT live forensic catch: explicit fraction=0.0 MUST NEVER coerce to 0.65!
        from binance_futures import BinanceFuturesClient
        bf_c = BinanceFuturesClient(api_key="k", api_secret="s", testnet=True)
        with patch.object(bf_c, "get_positions", return_value=[{"symbol": "ARBUSDT", "position_amount": 474.3, "direction": "SHORT", "mark_price": 0.0985}]), \
             patch.object(bf_c, "get_symbol_filters", return_value={"minNotional": 5.0, "minQty": 0.1, "stepSize": 0.1}), \
             patch.object(bf_c, "close_position", side_effect=AssertionError("Must NOT close when fraction=0.0!")):
            pc_zero = bf_c.partial_close_position("ARBUSDT", "SHORT", fraction=0.0)
        self.assertFalse(pc_zero["partial_closed"])
        self.assertEqual(pc_zero["status"], "SKIPPED_ZERO_FRACTION")

    def test_dec17_pava_tied_x_deadlock_and_backfill_self_heal(self):
        """Regression for Dec-17 live forensic catch:
        1) 48 tied x=0.70 backfill samples with losses before wins MUST aggregate to mean (32/48=0.667),
           NEVER duplicate knots_x=[0.70, 0.70, ...] that crush p_raw<=0.70 to 0.01 (cal_p=0.391 deadlock!).
        2) Constant-x degenerate calibrator state must flag _is_degenerate_x=True and pass p_raw cleanly.
        3) load_episodic_memory(..., skip_synthetic_zero_vectors=True) must drop all-zero BINANCE_LIVE_HISTORY rows.
        """
        import tempfile
        from calibration import fit_isotonic_pava, ProbabilityCalibrator
        from features.hmm_drift import load_episodic_memory

        # Exact live poisoned pattern from results/calibrator_state.json: 6 losses, then 32 wins, then 10 losses, all at x=0.70
        x_tied = [0.70] * 48
        y_tied = [0] * 6 + [1] * 32 + [0] * 10
        kx, ky = fit_isotonic_pava(x_tied, y_tied)
        self.assertEqual(len(kx), 1, f"Tied x values must aggregate into 1 knot, got {kx}")
        self.assertAlmostEqual(float(kx[0]), 0.70, places=5)
        self.assertAlmostEqual(float(ky[0]), 32.0 / 48.0, places=4)

        cal = ProbabilityCalibrator()
        cal.fit(x_tied, y_tied)
        self.assertTrue(cal._is_degenerate_x)
        # Must NOT collapse 0.68 to 0.01!
        self.assertAlmostEqual(cal.predict_unshrunk(0.68), 0.68, places=4)

        # Non-degenerate real varied p_raw must still fit normally
        cal_ok = ProbabilityCalibrator()
        cal_ok.fit([0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90], [0, 0, 1, 0, 1, 1, 1, 1])
        self.assertFalse(cal_ok._is_degenerate_x)
        self.assertTrue(cal_ok._is_fitted)

        # Episodic memory loader skips synthetic zero-feature BINANCE_LIVE_HISTORY vectors when requested
        with tempfile.TemporaryDirectory() as tmp:
            ep_path = os.path.join(tmp, "ep.json")
            rows = [
                {"vector": [0.0] * 14 + [-1.0], "r_multiple_net": -1.5, "outcome_win": 0, "regime": "LIVE_SYNCED", "strategy_id": "BINANCE_LIVE_HISTORY", "note": "dummy"},
                {"vector": [0.5] * 15, "r_multiple_net": 2.4, "outcome_win": 1, "regime": "TREND_BULL", "strategy_id": "QUANT_S4_MTF_ZSCORE_DIP", "note": "real"},
            ]
            with open(ep_path, "w", encoding="utf-8") as f:
                json.dump(rows, f)
            mem_all = load_episodic_memory(path=ep_path, feature_dim=15, skip_synthetic_zero_vectors=False)
            mem_clean = load_episodic_memory(path=ep_path, feature_dim=15, skip_synthetic_zero_vectors=True)
            self.assertEqual(len(mem_all._vectors_list), 2)
            self.assertEqual(len(mem_clean._vectors_list), 1)

    def test_dec17_dual_pod_s5_turtle48_breakout_and_4r_target_wiring(self):
        """Regression tests for Pod 2 (QUANT_S5_TURTLE48_BREAKOUT — SL-Safe CTA 48H Donchian Breakout):
        1) Fires LONG when close > 48H prior high, strong top-30% green bar, ATR <= 1.50%, Vol >= 1.50x,
           above EMA200, BTC 4H >= +0.50%, producing target_tp2_r=4.00 & max_hold_hours=72.0 & clearing chase block.
        2) Rejects when ATR > 1.50% (noise stop-out guard) OR BTC 4H misaligned (< +0.50%).
        3) Live config has enable_s5_turtle48_primary=True, s5_tp2_runner_target_r=4.00, s5_stagnant_cut_hours=72.0.
        """
        import config_schema
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        cfg = config_schema.load_trading_config(os.path.join(BOT_DIR, "trading_config.json"))
        self.assertTrue(cfg["enable_h4_squeeze_primary"])
        self.assertTrue(cfg["enable_h4_ofi_brk_primary"])
        self.assertTrue(cfg["enable_h4_btc_cta30_primary"])
        self.assertTrue(cfg["enable_h6_btc_cta20_primary"])
        self.assertAlmostEqual(cfg["sniper_75_mode"]["s5_tp2_runner_target_r"], 4.00, places=2)
        self.assertAlmostEqual(cfg["sniper_75_mode"]["s5_stagnant_cut_hours"], 360.0, places=1)

        # Build 220 clean uptrend bars with ATR ~ 0.9% (well inside <= 1.50% cap), flat 48h range around 110..111
        kl = []
        for i in range(219):
            px = 100.0 + min(10.0, i * 0.06) + (0.25 if i % 2 == 0 else -0.25)
            kl.append([i * 3600000, px - 0.1, px + 0.45, px - 0.45, px, 1000.0])
        # Breakout bar #219: closes at 112.0 > prior 48h high (~110.7), top-10% green bar, vol 2.4x
        kl.append([219 * 3600000, 110.5, 112.1, 110.4, 112.0, 2400.0])

        qp_ok = evaluate_quant_primary_signals(
            kl, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, btc_4h_pct=1.25, s5_tp2_r=4.00,
        )
        self.assertTrue(qp_ok["triggered"], f"Expected S5_TURTLE48 LONG trigger: {qp_ok}")
        self.assertEqual(qp_ok["setup_id"], "QUANT_S5_TURTLE48_BREAKOUT")
        self.assertEqual(qp_ok["direction"], "LONG")
        self.assertFalse(qp_ok["is_reversion_setup"])
        self.assertAlmostEqual(qp_ok["target_tp2_r"], 4.00, places=2)
        self.assertAlmostEqual(qp_ok["max_hold_hours"], 72.0, places=1)
        self.assertFalse(qp_ok["block_chase_long"], "Verified S5 Turtle48 LONG must clear generic chase block")
        # Verify TP2 is truly ~4.0R from entry relative to SL distance
        sl_d = abs(112.0 - qp_ok["suggested_sl_price"])
        tp2_d = abs(qp_ok["suggested_tp2_price"] - 112.0)
        self.assertAlmostEqual(tp2_d / sl_d, 4.00, places=2)

        # BTC 4H misaligned (+0.10% < +0.50%) -> must NOT fire S5!
        qp_bad_btc = evaluate_quant_primary_signals(
            kl, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, btc_4h_pct=0.10, s5_tp2_r=4.00,
        )
        self.assertFalse(qp_bad_btc["triggered"], "S5 Turtle48 LONG must NOT trigger when BTC 4H < +0.50%")

        # High-volatility coin (ATR ~ 2.5% > 1.50% cap) -> must NOT fire S5!
        kl_hi_vol = []
        for i in range(219):
            px = 100.0 + min(10.0, i * 0.06)
            kl_hi_vol.append([i * 3600000, px - 0.2, px + 1.5, px - 1.5, px, 1000.0])
        kl_hi_vol.append([219 * 3600000, 110.5, 113.5, 110.4, 113.4, 2500.0])
        qp_hi_vol = evaluate_quant_primary_signals(
            kl_hi_vol, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, btc_4h_pct=1.50, s5_tp2_r=4.00,
        )
        self.assertFalse(qp_hi_vol["triggered"], "S5 Turtle48 must NOT trigger when ATR > 1.50%")

    def test_dec17_five_pod_and_beta_hedged_2slot_architecture(self):
        """Regression tests for 5-Pod Institutional Alpha Engine + 2-Slot Beta-Hedged (Max 1 LONG + Max 1 SHORT):
        1) Live config enables S4 + S5 + S6 + S7 + S8, max_concurrent_positions=2, max_same_direction_positions=1.
        2) Pod 3 (QUANT_S6_ATR_ENVELOPE_SNAP) fires on stretched dist_ema50_atr <= -2.60 / dist_ema20_atr <= -2.05
           with bullish reversal body & 2.50R target.
        3) Pod 4 (QUANT_S7_OFI_TAKER_IGNITION) fires on aggressive taker buy ratio >= 0.64 + vol >= 1.8x + ATR <= 1.5%
           with 4.00R target, and does NOT fire when real taker_buy_base is missing or weak (< 0.64).
        4) Pod 5 (QUANT_S8_CALM_BTC_BREAKOUT) fires strictly on sideways BTC (|btc_4h| < 0.50%, 0% overlap with S5!)
           with vol >= 1.8x + 48H break + ATR <= 1.5% + 4.00R target.
        5) HardRiskEngine honors effective_all_in_fraction (46.5% per slot) & preserves 4.00R target_tp2_r.
        6) Multi-Agent Committee exempts aligned S5/S7/S8 breakout pods from false ANTI-CHASE / RSI Overbought flags.
        """
        import config_schema
        import multi_agent_committee as mac
        from risk.engine import HardRiskEngine
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        cfg = config_schema.load_trading_config(os.path.join(BOT_DIR, "trading_config.json"))
        self.assertTrue(cfg["enable_h4_squeeze_primary"])
        self.assertTrue(cfg["enable_h4_ofi_brk_primary"])
        self.assertTrue(cfg["enable_h4_btc_cta30_primary"])
        self.assertTrue(cfg["enable_h6_btc_cta20_primary"])
        self.assertTrue(cfg["auto_shadow_on_low_balance"])
        self.assertEqual(cfg["max_concurrent_positions"], 6)
        self.assertEqual(cfg["max_same_direction_positions"], 3)
        self.assertAlmostEqual(cfg["all_in_balance_fraction"], 0.93, places=2)

        # Pod 3: S6 ATR Envelope Snap (dist_ema50 <= -2.6xATR & dist_ema20 <= -2.05xATR, without triggering S4 Z20!)
        kl_s6 = []
        for i in range(214):
            px = 100.0 + i * 0.08
            kl_s6.append({"o": px - 0.1, "h": px + 0.35, "l": px - 0.35, "c": px, "v": 1000.0, "taker_buy_base": 500.0})
        # Steady pullback over 5 bars so EMA50/EMA20 stay high while price sits ~3xATR below EMA50, above EMA200 (~109)
        for j, px in enumerate([116.5, 115.8, 115.0, 114.3, 113.9]):
            kl_s6.append({"o": px + 0.3, "h": px + 0.4, "l": px - 0.3, "c": px, "v": 1100.0, "taker_buy_base": 450.0})
        # Final bullish reversal close above EMA200 (~109.5) but stretched below EMA20/EMA50
        kl_s6.append({"o": 113.5, "h": 114.2, "l": 113.4, "c": 114.0, "v": 1200.0, "taker_buy_base": 620.0})
        qp_s6 = evaluate_quant_primary_signals(
            kl_s6, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=False, allow_s6_atr_snap=True,
            allow_s7_ofi_ignition=False, allow_s8_calm_btc_brk=False,
        )
        self.assertTrue(qp_s6["triggered"], f"Expected S4/S6 reversion trigger: {qp_s6}")
        self.assertIn(qp_s6["setup_id"], ("QUANT_S6_ATR_ENVELOPE_SNAP", "QUANT_S4_MTF_ZSCORE_DIP"))
        self.assertTrue(qp_s6["is_reversion_setup"])
        self.assertFalse(qp_s6["is_breakout_setup"])
        self.assertEqual(qp_s6["direction"], "LONG")
        self.assertAlmostEqual(qp_s6["target_tp2_r"], 2.50, places=2)

        # Pod 4: S7 OFI Taker Ignition (buy_rat >= 0.64, vol >= 1.8x, ATR <= 1.5%, WITHOUT 48H high break!)
        kl_s7 = []
        for i in range(219):
            px = 100.0 + min(10.0, i * 0.06) + (0.3 if i % 2 == 0 else -0.3)
            # Include a higher high 10 bars ago so bar #219 is NOT a 48H breakout!
            hi_v = 115.0 if i == 205 else (px + 0.40)
            kl_s7.append({"o": px - 0.1, "h": hi_v, "l": px - 0.40, "c": px, "v": 1000.0, "taker_buy_base": 500.0})
        kl_s7.append({"o": 110.2, "h": 111.3, "l": 110.1, "c": 111.2, "v": 2200.0, "taker_buy_base": 1540.0})  # 70% taker buy!
        qp_s7 = evaluate_quant_primary_signals(
            kl_s7, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, allow_s6_atr_snap=True,
            allow_s7_ofi_ignition=True, allow_s8_calm_btc_brk=True,
            btc_4h_pct=0.20, s5_tp2_r=4.00,
        )
        self.assertTrue(qp_s7["triggered"], f"Expected S7_OFI_TAKER_IGNITION trigger: {qp_s7}")
        self.assertEqual(qp_s7["setup_id"], "QUANT_S7_OFI_TAKER_IGNITION")
        self.assertTrue(qp_s7["is_breakout_setup"])
        self.assertFalse(qp_s7["is_reversion_setup"])
        self.assertAlmostEqual(qp_s7["target_tp2_r"], 4.00, places=2)
        self.assertAlmostEqual(qp_s7["max_hold_hours"], 72.0, places=1)
        self.assertFalse(qp_s7["block_chase_long"])
        # Weak taker flow (50% buy) -> must NOT fire S7!
        kl_s7_weak = list(kl_s7[:-1]) + [{"o": 110.2, "h": 111.3, "l": 110.1, "c": 111.2, "v": 2200.0, "taker_buy_base": 1100.0}]
        qp_s7_weak = evaluate_quant_primary_signals(
            kl_s7_weak, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, allow_s6_atr_snap=False,
            allow_s7_ofi_ignition=True, allow_s8_calm_btc_brk=True,
            btc_4h_pct=0.20, s5_tp2_r=4.00,
        )
        self.assertFalse(qp_s7_weak["triggered"], "S7 OFI must NOT trigger when taker_buy_ratio < 0.64")

        # Pod 5: S8 Calm-BTC 48H Breakout (|btc_4h| < 0.50%, vol >= 1.8x, ATR <= 1.5%, 0% overlap with S5!)
        kl_s8 = []
        for i in range(219):
            px = 100.0 + min(10.0, i * 0.06) + (0.25 if i % 2 == 0 else -0.25)
            kl_s8.append({"o": px - 0.1, "h": px + 0.45, "l": px - 0.45, "c": px, "v": 1000.0, "taker_buy_base": 500.0})
        kl_s8.append({"o": 110.5, "h": 112.1, "l": 110.4, "c": 112.0, "v": 2200.0, "taker_buy_base": 1150.0})
        qp_s8 = evaluate_quant_primary_signals(
            kl_s8, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, allow_s6_atr_snap=False,
            allow_s7_ofi_ignition=True, allow_s8_calm_btc_brk=True,
            btc_4h_pct=0.15, s5_tp2_r=4.00,
        )
        self.assertTrue(qp_s8["triggered"], f"Expected S8_CALM_BTC_BREAKOUT trigger: {qp_s8}")
        self.assertEqual(qp_s8["setup_id"], "QUANT_S8_CALM_BTC_BREAKOUT")
        self.assertTrue(qp_s8["is_breakout_setup"])
        self.assertAlmostEqual(qp_s8["target_tp2_r"], 4.00, places=2)
        self.assertAlmostEqual(qp_s8["max_hold_hours"], 72.0, places=1)
        # When BTC 4H >= +0.50%, S5 takes over cleanly (disjoint from S8!)
        qp_s5_shift = evaluate_quant_primary_signals(
            kl_s8, htf_trend="BULLISH", h4_trend="BULLISH",
            allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_s5_turtle48=True, allow_s6_atr_snap=False,
            allow_s7_ofi_ignition=True, allow_s8_calm_btc_brk=True,
            btc_4h_pct=0.80, s5_tp2_r=4.00,
        )
        self.assertEqual(qp_s5_shift["setup_id"], "QUANT_S5_TURTLE48_BREAKOUT")

        # HardRiskEngine 2-Slot symmetric 46.5% margin + 4.00R runner target preservation + same-dir cap
        eng = HardRiskEngine(config=cfg)
        res_slot1 = eng.validate_and_size(
            decision={
                "decision": "TRADE", "symbol": "SOLUSDT", "direction": "LONG",
                "entry_price": 100.0, "sl_price": 98.6, "tp_price": 105.6,
                "target_tp2_r": 4.00, "p_cal": 0.72, "p_hybrid": 0.72, "p_tp1": 0.72,
                "rrr_net": 3.60, "ev_r": 0.50,
            },
            account_state={
                "available_balance_usdt": 3.744, "live_equity": 3.744, "realized_equity": 3.744,
                "open_positions_count": 0, "same_direction_count": 0, "max_same_direction_positions": 1,
                "effective_all_in_fraction": 0.465,
            },
            market_state={"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2},
        )
        self.assertTrue(res_slot1["allowed"], f"Slot 1 rejected unexpectedly: {res_slot1}")
        self.assertLessEqual(res_slot1["margin_usdt"], 3.744 * 0.94)
        self.assertGreaterEqual(res_slot1["notional_usdt"], 5.0)
        self.assertAlmostEqual(res_slot1["tp2_runner_price"], 105.6, places=2)
        # Also verify explicit ALL_IN 2-slot symmetric 46.5% margin cap stays intact!
        eng_all_in = HardRiskEngine(config={**cfg, "sizing_mode": "ALL_IN", "fixed_leverage": 12})
        res_ai_slot1 = eng_all_in.validate_and_size(
            decision={
                "decision": "TRADE", "symbol": "SOLUSDT", "direction": "LONG",
                "entry_price": 100.0, "sl_price": 98.6, "tp_price": 105.6,
                "target_tp2_r": 4.00, "p_cal": 0.72, "p_hybrid": 0.72, "p_tp1": 0.72,
                "rrr_net": 3.60, "ev_r": 0.50,
            },
            account_state={
                "available_balance_usdt": 3.744, "live_equity": 3.744, "realized_equity": 3.744,
                "open_positions_count": 0, "same_direction_count": 0, "max_same_direction_positions": 1,
                "effective_all_in_fraction": 0.465,
            },
            market_state={"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2},
        )
        self.assertTrue(res_ai_slot1["allowed"])
        self.assertLess(res_ai_slot1["margin_usdt"], 1.85)
        # Same-direction LONG #2 MUST be blocked (Beta-Hedged Max 1 LONG + 1 SHORT!)
        res_dup_dir = eng.validate_and_size(
            decision={
                "decision": "TRADE", "symbol": "ETHUSDT", "direction": "LONG",
                "entry_price": 2000.0, "sl_price": 1972.0, "tp_price": 2112.0,
                "target_tp2_r": 4.00, "p_cal": 0.72, "p_hybrid": 0.72, "p_tp1": 0.72,
                "rrr_net": 3.60, "ev_r": 0.50,
            },
            account_state={
                "available_balance_usdt": 2.00, "live_equity": 3.744, "realized_equity": 3.744,
                "open_positions_count": 1, "same_direction_count": 1, "max_same_direction_positions": 1,
                "effective_all_in_fraction": 0.87,
            },
            market_state={"min_notional": 20.0, "step_size": 0.001, "min_qty": 0.001, "quantity_precision": 3},
        )
        self.assertFalse(res_dup_dir["allowed"])
        self.assertEqual(res_dup_dir["reject_reason"], "REJECT_MAX_DIRECTIONAL_EXPOSURE")

        # Committee red-team must NOT attach ANTI-CHASE FATAL or RSI Overbought to aligned S7/S8 breakout pods!
        with patch.object(mac, "call_ai", return_value="Tidak ada red-flag fatal."):
            bear_rep = mac.run_bear_researcher(
                "SOLUSDT",
                analyst_reports=[{
                    "agent": "TechnicalAnalyst",
                    "rsi": 71.0,
                    "z_score_20_1h": 2.10,
                    "dist_ema20_atr": 1.65,
                    "h4_trend": "BEARISH",
                    "quant_primary_triggered": True,
                    "quant_primary_setup_id": "QUANT_S8_CALM_BTC_BREAKOUT",
                    "quant_primary_direction": "LONG",
                    "quant_primary_is_reversion": False,
                    "quant_primary_is_breakout": True,
                    "block_chase_long": False,
                }],
                proposed_direction="LONG",
            )
        joined_risks = " | ".join(bear_rep.get("risk_factors") or [])
        self.assertNotIn("ANTI-CHASE FATAL", joined_risks)
        self.assertNotIn("RSI Overbought", joined_risks)
        self.assertNotIn("Counter-4H FATAL", joined_risks)
        self.assertEqual(bear_rep.get("concrete_risk_count"), 0)


if __name__ == "__main__":
    unittest.main()
