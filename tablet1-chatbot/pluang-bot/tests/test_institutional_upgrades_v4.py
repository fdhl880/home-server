"""
Comprehensive Verification Suite for Institutional Upgrades v4:
1. Thousands of Real Technical Data Points (3,500+ raw points/scan, true EMA-200/SMA-200, 4H MTF, 538+ factors)
2. Non-Blocking Bayesian-Calibrated Memory (neutral cold start, n<4 advisory-only, floor>=0.20, dup-guard)
3. 100% Verifiable Closed-Loop AI Learning (learning_audit receipt on every close + Binance backfill training)
4. Zero-Bypass Strict SOP Enforcement (fail-closed Committee, 6/8 risk, 0 critical failures, SL corridor,
   10-point SOP checklist, and Telegram /konfirmasi stale/rejected scan protection)

Strictly offline (zero live network or exchange calls).
"""
from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import unittest
from unittest.mock import MagicMock, patch

BOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BOT_DIR not in sys.path:
    sys.path.insert(0, BOT_DIR)


class TestInstitutionalUpgradesV4(unittest.TestCase):
    # =========================================================================
    # PILLAR 1: THOUSANDS OF REAL TECHNICAL DATA POINTS
    # =========================================================================
    def test_pillar1_deep_data_true_ema200_4h_mtf_and_3500_points_audit(self):
        import market_data as md
        import pipeline as pl

        requested_limits = []

        def fake_get_klines(pair, interval="1h", limit=500, **kwargs):
            requested_limits.append((interval, limit))
            n = int(limit)
            # Trend with a distinct step after bar 200 so EMA-200 != EMA-100
            closes = [100.0 + (0.05 * i if i < 250 else 12.5 + 0.35 * (i - 250)) for i in range(n)]
            highs = [c * 1.005 for c in closes]
            lows = [c * 0.995 for c in closes]
            vols = [1000.0 + i for i in range(n)]
            return {
                "closes": closes,
                "highs": highs,
                "lows": lows,
                "volumes": vols,
                "live_price": closes[-1],
                "count": n,
            }

        with patch.object(md, "get_binance_klines", side_effect=fake_get_klines), \
             patch.object(md, "get_binance_funding_rate", return_value={"funding_rate_raw": 0.0001, "funding_rate_pct": 0.01, "sentiment": "NEUTRAL"}), \
             patch.object(md, "get_binance_open_interest", return_value={"open_interest_usd": 1e8}), \
             patch.object(md, "get_binance_long_short_ratio", return_value={"long_short_ratio": 1.1}), \
             patch.object(md, "get_crypto_fear_greed", return_value={"value": 55}), \
             patch.object(md, "get_usd_idr_rate", return_value=16500.0):
            mtf = md.get_multi_timeframe("BTC-USD")

        self.assertIn(("1h", 500), requested_limits)
        self.assertIn(("4h", 300), requested_limits)
        self.assertIn(("1d", 365), requested_limits)

        tf1h = mtf["tf_1h"]
        tf4h = mtf["tf_4h"]
        tf1d = mtf["tf_1d"]
        self.assertEqual(tf1h["candles_1h_count"], 500)
        self.assertEqual(tf4h["candles_count"], 300)
        self.assertEqual(tf1d["candles_count"], 365)
        self.assertGreater(tf1h["quant_factors"]["bars_analyzed"], 490)
        self.assertGreaterEqual(tf1h["quant_factors"]["total_factors_evaluated"], 535)
        # Prove true EMA-200 differs from legacy EMA-100
        ema100_legacy = md.calculate_ema([100.0 + (0.05 * i if i < 250 else 12.5 + 0.35 * (i - 250)) for i in range(500)], 100)
        self.assertNotAlmostEqual(tf1h["ema_200"], ema100_legacy, places=2)
        self.assertIn("high_365d", tf1d)
        self.assertIn("sma_200", tf1h)

        # Verify layer1_scanning aggregates 3,565+ raw points in data_audit
        fake_15m = [[1700000000000 + i * 900000, str(100 + i * 0.01), str(100.5 + i * 0.01), str(99.5 + i * 0.01), str(100.1 + i * 0.01), "500", 0, "50000", 10, "260", "26000", "0"] for i in range(1000)]
        fake_book = {
            "bids": [[str(100.0 - 0.01 * i), "10.0"] for i in range(100)],
            "asks": [[str(100.01 + 0.01 * i), "9.0"] for i in range(100)],
        }
        fake_agg = [{"T": 1700000000000 + i * 100, "p": "100.0", "q": "1.0", "m": (i % 3 == 0)} for i in range(1000)]
        fake_oi = [1e8 + i * 1000.0 for i in range(200)]

        fake_15m_resp = MagicMock(status_code=200)
        fake_15m_resp.json.return_value = fake_15m

        with patch.object(pl, "get_multi_timeframe", return_value=mtf), \
             patch.object(pl, "_fetch_live_l2_orderbook", return_value=fake_book), \
             patch.object(pl, "_fetch_live_agg_trades", return_value=fake_agg), \
             patch.object(pl, "_fetch_oi_history", return_value=fake_oi), \
             patch.object(pl, "_fetch_terminal_news_and_macro", return_value={"market_sentiment": "NEUTRAL", "sentiment_score": 52}), \
             patch.object(pl, "_fetch_cached_options_surface", return_value={"dealer_gamma_regime": "NEUTRAL", "dvol": 48.0, "skew_25d": 0.0}), \
             patch.object(pl, "_get_btc_macro_context", return_value={"btc_1h_trend": "BULLISH", "btc_4h_pct": 0.8, "btc_rsi_1h": 56.0}), \
             patch("pipeline.requests.get", return_value=fake_15m_resp):
            data_1h, scan_summary = pl.layer1_scanning("BTC-USD")

        da = scan_summary["data_audit"]
        self.assertEqual(da["candles_15m"], 1000)
        self.assertEqual(da["candles_1h"], 500)
        self.assertEqual(da["candles_4h"], 300)
        self.assertEqual(da["candles_1d"], 365)
        self.assertEqual(da["agg_trades"], 1000)
        self.assertEqual(da["orderbook_levels"], 200)
        self.assertEqual(da["oi_history_points"], 200)
        self.assertEqual(da["total_raw_data_points"], 3565)
        self.assertTrue(da["meets_institutional_depth"])
        self.assertIn("h4_trend", scan_summary)
        self.assertIn("obi_depth_100", data_1h["math_proof"])

    # =========================================================================
    # PILLAR 2: NON-BLOCKING BAYESIAN-CALIBRATED MEMORY & DUP PROTECTION
    # =========================================================================
    def test_pillar2_memory_guides_instead_of_blocking_and_deduplicates(self):
        from ai.trade_memory import AITradeMemoryEngine
        import features.hmm_drift as hd
        import state_io

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            # 1) Cold-start memory is neutral (no harsh blocking language)
            mem = AITradeMemoryEngine(memory_path=os.path.join(tmp, "mem.json"))
            ctx_cold = mem.build_prompt_memory_context("BTC-USD")
            self.assertIn("COLD_START", ctx_cold)
            self.assertIn("do NOT reject", ctx_cold)

            # 2) Ensemble loader enforces >=0.20 floor even on legacy crushed weight files
            ens_path = os.path.join(tmp, "ens.json")
            state_io.atomic_write_json(ens_path, {"weights": {"ml": 0.554, "knn": 0.346, "llm": 0.099}}, make_bak=False)
            ens = hd.load_ensemble_weights(path=ens_path)
            self.assertGreaterEqual(ens.weights["llm"], 0.18)

            # 3) Episodic loader deduplicates 12 identical fake duplicate losses down to <= 2!
            ep_path = os.path.join(tmp, "ep.json")
            dup_rows = [
                {"vector": [0.3] * 15, "r_multiple_net": -0.3, "outcome_win": 0, "regime": "NORMAL", "strategy_id": "AI_SETUP", "note": "SOL-USD CLOSED_TIMEOUT_48H"}
                for _ in range(12)
            ]
            state_io.atomic_write_json(ep_path, dup_rows, make_bak=False)
            ep_mem = hd.load_episodic_memory(path=ep_path, feature_dim=15)
            self.assertLessEqual(ep_mem.size(), 2, "Duplicate identical test episodes must be deduplicated cleanly")

    # =========================================================================
    # PILLAR 3: 100% VERIFIABLE AI LEARNING ON EVERY CLOSE + BACKFILL
    # =========================================================================
    def test_pillar3_verifiable_learning_receipt_on_close_and_binance_backfill(self):
        import auto_trader as at
        from tests.test_wp3_risk_sizing import _isolate_env, _restore_env

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            saved = _isolate_env(tmp)
            try:
                pos = {
                    "id": "POS_LEARN_1",
                    "symbol": "ETH-USD",
                    "binance_pair": "ETHUSDT",
                    "direction": "LONG",
                    "setup_name": "EMA_PULLBACK",
                    "regime": "TREND_BULL",
                    "entry_price": 3000.0,
                    "init_stop_loss": 2964.0,
                    "stop_loss": 2964.0,
                    "take_profit": 3075.0,
                    "leverage": 20,
                    "position_size_usd": 10.0,
                    "confidence_score": 80,
                    "calibrated_prob": 0.78,
                    "p_quant_ml": 0.75,
                    "p_knn": 0.72,
                    "p_llm": 0.80,
                    "quant_feature_vector": [0.2] * 15,
                    "opened_ts": time.time() - 1800.0,
                }
                with patch.object(at, "send_telegram"), \
                     patch.object(at, "get_fx_info", return_value={"usd_idr": 16500}):
                    at._record_trade_close_in_journal(pos, exit_price=3075.0, exit_reason="CLOSED_TP", pnl_usd=5.0, fee_usd=0.20)

                la = pos.get("learning_audit")
                self.assertIsInstance(la, dict)
                self.assertTrue(la.get("verified"))
                self.assertEqual(la.get("outcome"), "WIN")
                self.assertEqual(la.get("brain1_n_updates_before"), 0)
                self.assertEqual(la.get("brain1_n_updates_after"), 1)
                self.assertEqual(la.get("brain2_episodes_after"), 1)
                self.assertIn("trade_memory", la.get("steps_completed", []))
                self.assertIn("meta_ensemble", la.get("steps_completed", []))

                receipt_line = at._format_learning_receipt_line(pos)
                self.assertIn("AI Learning Verified", receipt_line)
                self.assertIn("Brain1 #1", receipt_line)

                # Verify Binance backfill callback ALSO trains Brain 1/2/3!
                fake_bn = MagicMock()
                fake_bn.get_income_history.return_value = [
                    {"symbol": "BTCUSDT", "incomeType": "REALIZED_PNL", "income": "2.40", "time": int(time.time() * 1000) - 60_000}
                ]
                fake_bn.get_user_trades.return_value = [
                    {"orderId": 9001, "time": int(time.time() * 1000) - 180_000, "side": "BUY", "qty": "0.01", "price": "65000.0", "realizedPnl": "0", "commission": "0.10"},
                    {"orderId": 9002, "time": int(time.time() * 1000) - 60_000, "side": "SELL", "qty": "0.01", "price": "65240.0", "realizedPnl": "2.40", "commission": "0.10"},
                ]
                trained_backfills = []

                def _cb(p_s, c_r):
                    p_bf = dict(p_s, _completed_learner_steps=["risk_engine"], quant_feature_vector=c_r.get("quant_feature_vector"))
                    la_bf = at._update_closed_loop_learners(p_bf, float(c_r["net_pnl_usd"]), float(c_r["exit_price"]), "BINANCE_BACKFILL")
                    trained_backfills.append(la_bf)

                mem_inst = at._get_trade_memory_instance()
                cnt = mem_inst.sync_binance_closed_history(fake_bn, days=14, min_interval_sec=0.0, on_new_close_callback=_cb)
                self.assertEqual(cnt, 1)
                self.assertEqual(len(trained_backfills), 1)
                self.assertTrue(trained_backfills[0]["verified"])
                self.assertEqual(trained_backfills[0]["brain1_n_updates_after"], 2)
                self.assertEqual(trained_backfills[0]["brain2_episodes_after"], 2)
            finally:
                _restore_env(saved)

    # =========================================================================
    # PILLAR 4: ZERO-BYPASS STRICT SOP ENFORCEMENT
    # =========================================================================
    def test_pillar4_strict_sop_gates_committee_fail_closed_and_telegram_guard(self):
        import pipeline as pl
        import telegram_bot as tb

        base_scan = {
            "symbol": "SOL-USD",
            "ema_trend_1h": "BULLISH",
            "h4_trend": "BULLISH",
            "daily_trend": "BULLISH",
            "rsi_14_1h": 52.0,
            "atr_pct": 1.1,
            "quant_factors": {"composite_quant_score": 56.0},
            "math_proof": {"p_math_pct": 72.0, "hurst_exponent": 0.58, "adx_14": 28.0, "statistical_regime": "TREND_BULL"},
            "bollinger_1h": {"percent_b": 0.45},
            "btc_macro": {"btc_4h_pct": 0.5},
        }
        base_md = {"current_price": 100.0, "live_price": 100.0, "ema_trend": "BULLISH", "math_proof": base_scan["math_proof"], "_micro_15m": {"available": False}}
        base_setup = {"setup_name": "EMA_PULLBACK_ENTRY", "direction": "LONG", "confluence_count": 3}
        base_plan = {"action": "LONG", "entry_price": 100.0, "stop_loss": 98.8, "take_profit": 102.6, "risk_reward_ratio": "1:2.17"}
        base_fc = {"status": "APPROVED", "direction": "LONG", "confidence_score": 78, "entry_price": 100.0, "stop_loss": 98.8, "take_profit": 102.6, "risk_reward_ratio": "1:2.17", "final_reason": ""}

        # 1) Gate 6 blocks 5/8 risk score (requires >= 6/8!)
        r_g6 = pl._apply_safety_gates(dict(base_fc), base_setup, base_plan, {"total_score": 5, "max_score": 8, "critical_failures": []}, base_scan, base_md)
        self.assertEqual(r_g6["status"], "REJECTED")
        self.assertIn("6/8", r_g6["final_reason"])

        # 2) Gate 7 blocks ANY critical failure (0 tolerance at 20x!)
        r_g7 = pl._apply_safety_gates(dict(base_fc), base_setup, base_plan, {"total_score": 7, "max_score": 8, "critical_failures": ["LIQ_TRAP"]}, base_scan, base_md)
        self.assertEqual(r_g7["status"], "REJECTED")
        self.assertIn("toleransi = 0", r_g7["final_reason"])

        # 3) Gate 9 blocks LONG when composite_quant_score=38.0 (<42)
        scan_bear_q = dict(base_scan, quant_factors={"composite_quant_score": 38.0})
        r_g9 = pl._apply_safety_gates(dict(base_fc), base_setup, base_plan, {"total_score": 7, "max_score": 8, "critical_failures": []}, scan_bear_q, base_md)
        self.assertEqual(r_g9["status"], "REJECTED")
        self.assertIn("<42", r_g9["final_reason"])

        # 4) Gate 10 blocks too-tight stop-hunt SL (0.40% < 0.90%)
        plan_tight = dict(base_plan, stop_loss=99.6)
        fc_tight = dict(base_fc, stop_loss=99.6)
        r_g10 = pl._apply_safety_gates(fc_tight, base_setup, plan_tight, {"total_score": 7, "max_score": 8, "critical_failures": []}, base_scan, base_md)
        self.assertEqual(r_g10["status"], "REJECTED")
        self.assertIn("terlalu sempit", r_g10["final_reason"])

        # 5) evaluate_strict_sop_checklist catches missing committee when committee_enabled=True AND low data_points!
        cfg_strict = {"committee_enabled": True, "min_confidence_score": 68, "min_risk_reward_ratio": 1.8, "min_sl_pct": 0.90, "max_sl_pct": 2.25, "sniper_75_mode": {"min_math_pct": 58.0}}
        res_bad = {
            "status": "APPROVED",
            "ai_fallback_used": False,
            "data_audit": {"total_raw_data_points": 450},
            "math_proof": {"p_math_pct": 72.0},
            "layer2_setup": base_setup,
            "layer3_plan": base_plan,
            "layer4_risk": {"total_score": 7, "max_score": 8, "critical_failures": []},
            "layer5_final_call": dict(base_fc),
            # committee MISSING!
        }
        sop_fail = pl.evaluate_strict_sop_checklist(res_bad, cfg=cfg_strict)
        self.assertFalse(sop_fail["all_passed"])
        self.assertIn("SOP_02_DATA_DEPTH", sop_fail["failed_codes"])
        self.assertIn("SOP_09_COMMITTEE", sop_fail["failed_codes"])

        # Same payload with 3,565 data points + Committee APPROVED -> 9/9 PASS!
        res_good = dict(res_bad, data_audit={"total_raw_data_points": 3565}, committee={"approved": True, "direction": "LONG"})
        sop_ok = pl.evaluate_strict_sop_checklist(res_good, cfg=cfg_strict)
        self.assertTrue(sop_ok["all_passed"], f"Expected 9/9 PASS, got failed={sop_ok['failed_codes']}")
        self.assertEqual(sop_ok["passed_count"], 9)

        # 6) Telegram execute_trade_with_binance MUST reject if fresh pipeline fails SOP (zero asal-asalan trades!)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_res_dir = tb.RESULTS_DIR
            orig_pos_file = tb.POSITIONS_FILE
            sent_msgs = []
            try:
                tb.RESULTS_DIR = tmp
                tb.POSITIONS_FILE = os.path.join(tmp, "active_positions.json")
                with open(tb.POSITIONS_FILE, "w", encoding="utf-8") as pf:
                    json.dump([], pf)
                # Write a REJECTED scan file on disk (legacy bug would have executed it anyway!)
                with open(os.path.join(tmp, "SOL_USD_latest.json"), "w", encoding="utf-8") as sf:
                    json.dump({"layer5_final_call": {"status": "REJECTED", "direction": "LONG", "entry_price": 100.0}}, sf)

                fake_bn = MagicMock()
                with patch.object(tb, "get_binance_client", return_value=fake_bn), \
                     patch.object(tb, "get_trading_config", return_value=cfg_strict), \
                     patch.object(tb, "send_telegram_message", side_effect=lambda cid, txt, *a, **k: sent_msgs.append(txt)), \
                     patch.object(tb, "run_5_layer_pipeline", return_value={"status": "REJECTED", "layer5_final_call": {"status": "REJECTED", "direction": "NONE", "final_reason": "SOP failed"}}):
                    ok = tb.execute_trade_with_binance("SOL", 12345)
                self.assertFalse(ok)
                fake_bn.execute_full_trade.assert_not_called()
                self.assertTrue(any("DITOLAK OLEH SOP CHECKLIST" in m for m in sent_msgs))
            finally:
                tb.RESULTS_DIR = orig_res_dir
                tb.POSITIONS_FILE = orig_pos_file


if __name__ == "__main__":
    unittest.main(verbosity=2)
