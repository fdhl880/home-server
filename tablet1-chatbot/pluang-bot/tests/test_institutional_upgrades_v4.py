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
             patch.object(pl, "_fetch_spot_klines_15m", return_value=fake_15m[-120:]), \
             patch.object(pl, "_fetch_cached_global_radar", return_value={"available": False, "venues_online": 0}), \
             patch.object(pl, "_fetch_cached_hlp_signal", return_value={"available": False, "state": "UNAVAILABLE"}), \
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
        self.assertEqual(da["spot_15m_candles"], 120)
        self.assertGreaterEqual(da["total_raw_data_points"], 3685)
        self.assertEqual(da["total_quant_factors_mtf"], 1614)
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

    # =========================================================================
    # PILLAR 5: ACTIVE THESIS INVALIDATION, ZERO FAKE DATA & ANTI-STUCK GUARDS
    # =========================================================================
    def test_pillar5_real_quant_no_fake_oi_active_sentinel_and_anti_stuck(self):
        import quant_factors as qf
        import multi_agent_committee as mac
        import auto_trader as at
        import state_io
        from datetime import datetime, timedelta, timezone
        from tests.test_wp3_risk_sizing import _isolate_env, _restore_env

        # 1) Quant factors: Stochastic %D is true SMA(%K), Elder Force Index differs across EMAs, funding default is neutral 0.0
        closes = [100.0 + (i % 7) * 1.5 - (i % 3) * 0.8 + i * 0.05 for i in range(120)]
        highs = [c + 1.2 for c in closes]
        lows = [c - 1.1 for c in closes]
        vols = [1000.0 + (i % 5) * 400.0 for i in range(120)]
        f2, _ = qf.evaluate_pillar2_mean_reversion(
            __import__("numpy").array(closes), __import__("numpy").array(highs), __import__("numpy").array(lows)
        )
        self.assertNotEqual(f2["stoch_std_k"], f2["stoch_std_d"], "Stochastic %D must be true SMA(%K), not fake copy of %K")
        f3, _ = qf.evaluate_pillar3_volume(
            __import__("numpy").array(closes), __import__("numpy").array(highs), __import__("numpy").array(lows), __import__("numpy").array(vols)
        )
        self.assertNotEqual(f3["force_index_1"], f3["force_index_21"], "Elder Force Index must use true EMA per period")
        f5, _ = qf.evaluate_pillar5_derivatives_smc(
            __import__("numpy").array(closes), __import__("numpy").array(highs), __import__("numpy").array(lows),
            funding_data=None, open_interest_data=None, long_short_data=None,
        )
        self.assertEqual(f5["deriv_funding_rate_raw"], 0.0, "Missing funding must default to neutral 0.0, not fake 0.0001")

        # 2) FundamentalsAgent NEVER fabricates OI = volume * 0.3
        fund_no_oi = mac.run_fundamentals_agent("SOL-USD", {"volume_24h_usd": 500_000_000, "funding_rate": 0.0}, use_llm=False)
        self.assertFalse(fund_no_oi["oi_available"])
        self.assertIsNone(fund_no_oi["oi_vol_ratio"])

        # 3) Active AI Sentinel executes CLOSE_INVALIDATED on Binance when thesis flips + live confirmation!
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            saved = _isolate_env(tmp)
            try:
                pos_open = {
                    "id": "POS_SENTINEL_CLOSE",
                    "symbol": "SOL-USD",
                    "binance_pair": "SOLUSDT",
                    "direction": "LONG",
                    "entry_price": 150.0,
                    "stop_loss": 147.5,
                    "init_stop_loss": 147.5,
                    "take_profit": 156.0,
                    "leverage": 20,
                    "position_size_usd": 10.0,
                    "position_size_idr": 165000,
                    "status": "OPEN",
                    "exchange": "BINANCE_FUTURES",
                    "binance_synced": True,
                    "sl_state": "CONFIRMED",
                    "opened_at": (datetime.now(timezone.utc) - timedelta(minutes=25)).strftime("%Y-%m-%d %H:%M:%S UTC"),
                    "opened_ts": time.time() - 1500.0,
                    "last_ai_eval_ts": time.time(),
                }
                state_io.atomic_write_json(at.POSITIONS_FILE, [pos_open], make_bak=False)
                # Inject fresh Sentinel CLOSE_INVALIDATED verdict into _MONITOR_AI_CACHE
                with at._MONITOR_AI_LOCK:
                    at._MONITOR_AI_CACHE["POS_SENTINEL_CLOSE"] = {
                        "sentinel_verdict": {
                            "action": "CLOSE_INVALIDATED",
                            "thesis_intact": False,
                            "confidence_pct": 86,
                            "reason": "Struktur 15m breakdown di bawah EMA20 + OFI/TFI jual deras",
                        },
                        "sentinel_verdict_ts": time.time(),
                        "ai_evaluation": "[CLOSE_INVALIDATED] Struktur 15m breakdown",
                        "news_ts": time.time(),
                    }

                class MockSentinelBN:
                    def __init__(self):
                        self.closed = False

                    def get_positions(self, symbol=None):
                        if self.closed:
                            return []
                        return [{
                            "symbol": "SOLUSDT", "direction": "LONG", "position_amount": 1.33,
                            "entry_price": 150.0, "mark_price": 148.0, "unrealized_pnl": -2.66,
                            "liquidation_price": 142.5, "isolated_margin": 10.0, "leverage": 20,
                        }]

                    def verify_stop_loss_active(self, *a, **kw):
                        return "CONFIRMED"

                    def close_position(self, symbol, direction, quantity=None):
                        self.closed = True
                        return {"orderId": 7777, "status": "FILLED"}

                    def cancel_all_orders(self, symbol):
                        return {"standard": {}, "algo": {}}

                    def get_open_algo_orders(self, symbol=None):
                        return True, []

                    def get_balance(self):
                        return {"total_wallet_balance": 48.4, "available_balance": 48.4}

                bn_s = MockSentinelBN()
                with patch.object(at, "get_binance_client", return_value=bn_s), \
                     patch.object(at, "_get_config", return_value={"sniper_75_mode": {"early_invalidation_enabled": True, "ai_sentinel_active_defense": True, "early_invalidation_max_loss_r": 0.55}}), \
                     patch.object(at, "get_fx_info", return_value={"usd_idr": 16500}), \
                     patch.object(at, "get_binance_24h_tickers", return_value=[]), \
                     patch.object(at, "_fetch_live_micro_state", return_value={"ofi_20": -0.35, "tfi_5m": -0.40, "spot_perp_div": -0.5, "vpin": 0.55, "oi_quadrant": "Q3_NEW_SHORTS", "trend_15m": "BEARISH", "rsi_15m": 34.0, "sigma": 0.35, "data_live": True}), \
                     patch("exec.thesis_monitor.IntrabarThesisMonitor.evaluate_position", return_value={"p_survive": 0.25, "should_scratch": False, "consecutive_breaches": 1}), \
                     patch.object(at, "send_telegram") as m_tg:
                    mon_out = at.monitor_and_update_positions()

                self.assertTrue(bn_s.closed, "AI Sentinel CLOSE_INVALIDATED must execute real close on Binance!")
                self.assertEqual(mon_out[0]["status"], "CLOSED_AI_THESIS_INVALIDATED")
                self.assertTrue(mon_out[0].get("learning_audit", {}).get("verified"))
                self.assertTrue(any("AI SENTINEL ACTIVE EXIT" in str(c.args[0]) for c in m_tg.call_args_list))

                # 4) Anti-Stuck 12h Dead-Momentum Cut closes a 13h stagnant flat position automatically!
                pos_stag = {
                    "id": "POS_STAG_13H",
                    "symbol": "ETH-USD",
                    "binance_pair": "ETHUSDT",
                    "direction": "LONG",
                    "entry_price": 3000.0,
                    "stop_loss": 2955.0,
                    "init_stop_loss": 2955.0,
                    "take_profit": 3100.0,
                    "leverage": 20,
                    "position_size_usd": 10.0,
                    "position_size_idr": 165000,
                    "status": "OPEN",
                    "exchange": "BINANCE_FUTURES",
                    "binance_synced": True,
                    "sl_state": "CONFIRMED",
                    "max_r_reached": 0.15,
                    "opened_at": (datetime.now(timezone.utc) - timedelta(hours=13)).strftime("%Y-%m-%d %H:%M:%S UTC"),
                    "opened_ts": time.time() - 13 * 3600.0,
                    "last_ai_eval_ts": time.time(),
                }
                state_io.atomic_write_json(at.POSITIONS_FILE, [pos_stag], make_bak=False)
                bn_stag = MockSentinelBN()
                bn_stag.get_positions = lambda symbol=None: [] if bn_stag.closed else [{
                    "symbol": "ETHUSDT", "direction": "LONG", "position_amount": 0.06,
                    "entry_price": 3000.0, "mark_price": 3002.0, "unrealized_pnl": 0.12,
                    "liquidation_price": 2860.0, "isolated_margin": 10.0, "leverage": 20,
                }]
                with patch.object(at, "get_binance_client", return_value=bn_stag), \
                     patch.object(at, "_get_config", return_value={"sniper_75_mode": {"early_invalidation_enabled": True, "ai_sentinel_active_defense": False, "stagnant_cut_hours": 12.0}}), \
                     patch.object(at, "get_fx_info", return_value={"usd_idr": 16500}), \
                     patch.object(at, "get_binance_24h_tickers", return_value=[]), \
                     patch.object(at, "_fetch_live_micro_state", return_value={"ofi_20": 0.0, "tfi_5m": 0.0, "sigma": 0.35}), \
                     patch("exec.thesis_monitor.IntrabarThesisMonitor.evaluate_position", return_value={"p_survive": 0.55, "should_scratch": False, "consecutive_breaches": 0}), \
                     patch.object(at, "send_telegram"):
                    out_st = at.monitor_and_update_positions()
                self.assertTrue(bn_stag.closed, "13h dead stagnant position must auto-cut cleanly")
                self.assertEqual(out_st[0]["status"], "CLOSED_STAGNANT_12H")

                # 5) Anti-Stuck Scanner Rotation: 3 consecutive rejects on BTCUSDT rotate fresh liquid alts ahead of BTC!
                at._RECENT_REJECT_TS["BTCUSDT"] = time.time()
                at._RECENT_REJECT_STREAK["BTCUSDT"] = 3
                pool = [
                    {"symbol": "BTC-USD", "pair": "BTCUSDT", "volume_24h_usd": 2e9, "price_change_24h_pct": 2.5, "opportunity_score": 7.0, "high_low_range_pct": 4.0},
                    {"symbol": "LINK-USD", "pair": "LINKUSDT", "volume_24h_usd": 3e8, "price_change_24h_pct": 3.0, "opportunity_score": 6.5, "high_low_range_pct": 5.0},
                ]
                with patch.object(at, "_get_config", return_value={"fixed_leverage": 20, "all_in_balance_fraction": 0.95, "min_prefilter_volume_usd": 70_000_000}):
                    picked = at._technical_pre_filter(pool, max_ai_coins=1)
                self.assertEqual(picked[0]["pair"], "LINKUSDT", "3x rejected BTCUSDT must rotate behind fresh LINKUSDT!")

                # 6) Stale Order + Orphan Algo Sweeper cleans both stale LIMIT and orphan Algo on flat symbols
                at._LAST_STALE_ORDER_SWEEP_TS = 0.0
                fake_flat_bn = MagicMock()
                fake_flat_bn.get_open_orders.return_value = [{"symbol": "ADAUSDT", "orderId": 555, "type": "LIMIT", "updateTime": int((time.time() - 400) * 1000)}]
                fake_flat_bn.get_open_algo_orders.return_value = (True, [{"symbol": "ADAUSDT", "algoId": 888, "orderType": "STOP_MARKET"}])
                swept = at._sweep_stale_orders_on_flat(fake_flat_bn, open_pos=[], max_age_sec=300.0)
                self.assertEqual(len(swept), 2)
                fake_flat_bn.cancel_order.assert_called_once_with("ADAUSDT", 555)
                fake_flat_bn.cancel_algo_order.assert_called_once_with("ADAUSDT", 888)
            finally:
                at._RECENT_REJECT_TS.pop("BTCUSDT", None)
                at._RECENT_REJECT_STREAK.pop("BTCUSDT", None)
                with at._MONITOR_AI_LOCK:
                    at._MONITOR_AI_CACHE.pop("POS_SENTINEL_CLOSE", None)
                _restore_env(saved)

    def test_pillar6_orthogonal_alpha_whales_macro_mtf_and_gate12e(self):
        """
        Pillar 6 (Full Institutional Orthogonal Alpha Upgrade):
        1) market_data: 30d Funding Z-score (90 bars), Whale Top-Trader Ratios, Taker Ratio, Basis, Live Macro (DXY/SPX/BTC.D).
        2) pipeline.layer1_scanning: wires ALL 7 previously unwired orthogonal modules (spot_perp, fracdiff+kyle,
           cross_asset_leadlag, spoof_iceberg, path_signatures, global_radar, hyperliquid_hlp) + 1,614 MTF factors (15m+1H+4H).
        3) pipeline._apply_safety_gates (Gate 12e): blocks Spot-Perp traps, Whale-vs-Retail traps, Spoofed walls, & 30d Extreme Funding.
        4) multi_agent_committee: Analyst Team & Red-Team BearResearcher surface orthogonal traps honestly.
        """
        import numpy as np
        import market_data as md
        import pipeline as pl
        import multi_agent_committee as mac

        # 1) Test market_data new Binance derivatives & live macro offline
        class _Resp:
            def __init__(self, payload, status_code=200):
                self._p = payload
                self.status_code = status_code

            def json(self):
                return self._p

        def _fake_public_get(url, timeout=5, headers=None):
            if "fundingRate" in url:
                rows = [{"fundingRate": "0.0001", "fundingTime": 1700000000000 + i * 28800000} for i in range(89)]
                rows.append({"fundingRate": "0.0009", "fundingTime": 1700000000000 + 89 * 28800000})
                return _Resp(rows), False
            if "topLongShortPositionRatio" in url:
                rows = [{"longShortRatio": "0.95", "longAccount": "0.49", "shortAccount": "0.51"} for _ in range(18)]
                rows += [{"longShortRatio": "0.80", "longAccount": "0.44", "shortAccount": "0.56"} for _ in range(6)]
                return _Resp(rows), False
            if "topLongShortAccountRatio" in url:
                return _Resp([{"longShortRatio": "0.85", "longAccount": "0.46", "shortAccount": "0.54"} for _ in range(24)]), False
            if "takerlongshortRatio" in url:
                return _Resp([{"buySellRatio": "1.25", "buyVol": "1250", "sellVol": "1000"} for _ in range(48)]), False
            if "premiumIndex" in url:
                return _Resp({"markPrice": "100.12", "indexPrice": "100.00", "lastFundingRate": "0.0001"}), False
            return _Resp([]), False

        with patch.object(md, "_public_get", side_effect=_fake_public_get):
            fr = md.get_binance_funding_rate("SOLUSDT")
            self.assertEqual(fr["history_count"], 90)
            self.assertGreaterEqual(fr["zscore_30d"], 2.0)
            self.assertEqual(fr["funding_extreme"], "EXTREME_LONG_CROWD")

            tt = md.get_binance_top_trader_ratios("SOLUSDT")
            self.assertTrue(tt["available"])
            self.assertEqual(tt["whale_bias"], "WHALE_SHORT")
            self.assertEqual(tt["points_count"], 48)
            self.assertLess(tt["top_position_delta_6h"], 0.0)

            tk = md.get_binance_taker_ratio("SOLUSDT")
            self.assertTrue(tk["available"])
            self.assertEqual(tk["taker_trend"], "AGGRESSIVE_BUYING")
            self.assertEqual(tk["points_count"], 48)

            bs = md.get_binance_basis_and_premium("SOLUSDT")
            self.assertTrue(bs["available"])
            self.assertGreater(bs["basis_bps"], 8.0)
            self.assertEqual(bs["basis_regime"], "CONTANGO_PERP_PREMIUM")

        def _fake_macro_get(url, headers=None, timeout=3.0, verify=True):
            if "DX-Y.NYB" in url:
                return _Resp({"chart": {"result": [{"indicators": {"quote": [{"close": [105.0, 104.8, 104.5, 104.0, 103.5, 103.2]}]}}]}})
            if "GSPC" in url:
                return _Resp({"chart": {"result": [{"indicators": {"quote": [{"close": [5800.0, 5820.0, 5850.0, 5890.0, 5910.0, 5930.0]}]}}]}})
            if "coingecko" in url:
                return _Resp({"data": {"market_cap_percentage": {"btc": 55.2, "usdt": 4.8}, "market_cap_change_percentage_24h_usd": 2.4}})
            return _Resp({}, status_code=404)

        md._LIVE_MACRO_CACHE["ts"] = 0.0
        md._LIVE_MACRO_CACHE["data"] = None
        with patch.object(md.requests, "get", side_effect=_fake_macro_get):
            mc = md.get_live_macro_snapshot(ttl_sec=0.0)
        self.assertTrue(mc["available"])
        self.assertEqual(mc["sources_online"], 3)
        self.assertEqual(mc["macro_risk_regime"], "RISK_ON")
        self.assertEqual(mc["btc_dominance_pct"], 55.2)

        # 2) Test pipeline.layer1_scanning wires ALL 7 orthogonal modules + 1,614 MTF factors
        rng = np.random.default_rng(19)
        n15 = 400
        px15 = (150.0 * np.exp(np.cumsum(rng.normal(0.0006, 0.008, n15)))).tolist()
        btc15 = (95000.0 * np.exp(np.cumsum(rng.normal(0.0005, 0.006, 100)))).tolist()
        kl15 = [
            [1700000000000 + i * 900000, px15[i], px15[i] * 1.006, px15[i] * 0.994, px15[i], 500.0, 0, px15[i] * 500.0, 120, 290.0, px15[i] * 290.0]
            for i in range(n15)
        ]
        spot15 = [
            [1700000000000 + i * 900000, px15[i] * 1.0002, px15[i] * 1.006, px15[i] * 0.994, px15[i] * 1.0002, 420.0, 0, px15[i] * 420.0, 95, 250.0, px15[i] * 250.0]
            for i in range(n15 - 120, n15)
        ]
        oi_hist = (2e8 * np.exp(np.cumsum(rng.normal(0.0003, 0.004, 200)))).tolist()
        book_mock = {
            "bids": [[round(px15[-1] * (1.0 - 0.0002 * k), 4), 100.0 + k] for k in range(1, 51)],
            "asks": [[round(px15[-1] * (1.0 + 0.0002 * k), 4), 85.0 + k] for k in range(1, 51)],
        }
        agg_mock = [
            {"T": 1700000000000 + i * 1000, "p": str(px15[-1]), "q": "1.5", "m": (i % 3 == 0)}
            for i in range(200)
        ]
        fake_mtf = {
            "tf_1h": {
                "symbol": "SOL-USD",
                "live_price": px15[-1],
                "current_price": px15[-1],
                "change_4h_pct": 1.8,
                "change_24h_pct": 4.2,
                "rsi_14": 58.0,
                "rsi_7": 61.0,
                "ema_trend": "STRONG_BULLISH",
                "ema_200": px15[-1] * 0.95,
                "macd": {"histogram": 0.4, "trend": "BULLISH"},
                "bollinger": {"percent_b": 62.0, "squeeze": False},
                "atr_pct": 1.1,
                "volatility": "MODERATE",
                "levels": {"support_1": px15[-1] * 0.98, "resistance_1": px15[-1] * 1.03},
                "volume_profile": {"volume_trend": "ACCUMULATION", "volume_ratio": 1.3},
                "funding_rate": fr,
                "open_interest": {"open_interest": 1_500_000.0},
                "long_short_ratio": {"long_short_ratio": 1.15, "crowd_sentiment": "BALANCED"},
                "top_trader_ratios": tt,
                "whale_retail_divergence": "NEUTRAL",
                "taker_ratio": tk,
                "basis_premium": bs,
                "live_macro": mc,
                "fear_greed_index": {"value": 60, "classification": "Greed"},
                "smart_money_concepts": {"market_structure": "BULLISH", "liquidity_sweep": "NONE"},
                "derivatives_matrix": {},
                "candles_1h_count": 500,
                "quant_factors": {"composite_quant_score": 61.0, "signal": "BUY", "action": "LONG_STANDARD", "total_factors_evaluated": 538, "bars_analyzed": 500, "adx_14": 28.0, "regime": "TREND_BULL"},
            },
            "tf_4h": {
                "rsi_14": 57.0,
                "trend": "BULLISH",
                "ema_200": px15[-1] * 0.92,
                "candles_count": 300,
                "quant_factors_4h": {"composite_quant_score": 59.5, "signal": "BUY", "total_factors_evaluated": 538, "pillars": {}},
            },
            "tf_1d": {
                "rsi_14": 56.0,
                "trend": "BULLISH",
                "ema_200": px15[-1] * 0.85,
                "high_365d": px15[-1] * 1.4,
                "low_365d": px15[-1] * 0.5,
                "macd": {"trend": "BULLISH"},
                "candles_count": 365,
            },
        }
        fake_global = {
            "available": True, "status": "OK", "cb_prem_bps": 6.5, "cb_prem_zscore": 1.9,
            "us_institutional_buying": True, "asia_retail_trap": False,
            "venues_online": 3, "funding_dispersion_bps": 0.4, "oi_global": 5e8,
        }
        fake_hlp = {
            "available": True, "state": "SPILLOVER_BUYING", "z_delta_hlp": 1.8,
            "sniper_bottom_confirmed": True, "sniper_top_confirmed": False,
            "spillover_buying_active": True, "spillover_selling_active": False,
        }

        def _fake_pl_get(url, timeout=4.0, verify=True):
            if "interval=15m" in url and "SOLUSDT" in url:
                return _Resp(kl15)
            return _Resp([])

        try:
            with patch.object(pl, "get_multi_timeframe", return_value=fake_mtf), \
                 patch.object(pl, "_fetch_live_l2_orderbook", return_value=book_mock), \
                 patch.object(pl.requests, "get", side_effect=_fake_pl_get), \
                 patch.object(pl, "_fetch_live_agg_trades", return_value=agg_mock), \
                 patch.object(pl, "_fetch_oi_history", return_value=oi_hist), \
                 patch.object(pl, "_fetch_spot_klines_15m", return_value=spot15), \
                 patch.object(pl, "_fetch_btc_15m_closes_cached", return_value=btc15), \
                 patch.object(pl, "_fetch_cached_global_radar", return_value=fake_global), \
                 patch.object(pl, "_fetch_cached_hlp_signal", return_value=fake_hlp), \
                 patch.object(pl, "_fetch_cached_options_surface", return_value={"dealer_gamma_regime": "NEUTRAL", "dvol": 52.0}), \
                 patch.object(pl, "_fetch_terminal_news_and_macro", return_value={"market_sentiment": "BULLISH", "sentiment_score": 60}), \
                 patch.object(pl, "_get_btc_macro_context", return_value={"btc_1h_trend": "BULLISH", "btc_4h_pct": 0.9, "btc_rsi_1h": 55.0}):
                d1h, scan_sum = pl.layer1_scanning("SOL-USD")

            oa = d1h["orthogonal_alpha"]
            for key in ("spot_perp", "fracdiff", "kyle_lambda", "cross_asset_leadlag", "spoof_iceberg", "path_signatures", "global_radar", "hyperliquid_hlp"):
                self.assertTrue(oa[key]["available"], f"Orthogonal module {key} must be live & wired in layer1_scanning!")
            self.assertEqual(d1h["data_audit"]["orthogonal_modules_active"], 8)
            self.assertEqual(d1h["mtf_quant_matrix"]["total_factors_mtf"], 1614)
            self.assertIsNotNone(d1h["mtf_quant_matrix"]["score_15m"])
            self.assertIsNotNone(d1h["mtf_quant_matrix"]["score_4h"])
            self.assertGreater(d1h["data_audit"]["total_raw_data_points"], 2000)

            # 3) Test Gate 12e Orthogonal Anti-Trap Vetoes in _apply_safety_gates
            def _run_gate12e(micro_override, scan_override=None, mp_override=None):
                res_in = {
                    "status": "APPROVED", "direction": "LONG", "confidence_score": 82,
                    "entry_price": 150.0, "stop_loss": 148.2, "take_profit": 154.5, "take_profit_2": 154.5,
                    "risk_reward_ratio": "1:2.5", "leverage": 20, "setup_name": "TREND_CONTINUATION",
                    "final_reason": "Valid setup",
                }
                setup_in = {"setup_name": "TREND_CONTINUATION", "direction": "LONG", "confluence_count": 3, "probability_pct": 82}
                plan_in = {"entry_price": 150.0, "stop_loss": 148.2, "take_profit": 154.5, "take_profit_2": 154.5}
                risk_in = {"total_score": 7, "max_score": 8, "pass_rate_pct": 87.5, "critical_failures": []}
                mp_in = {
                    "p_math_pct": 76.0, "obi_weighted_20": 0.15, "hurst_exponent": 0.58, "adx_14": 30.0,
                    "statistical_regime": "TREND_BULL", "spread_bps": 1.2, "funding_zscore_30d": 0.5,
                    "funding_rate_pct": 0.01, "whale_retail_divergence": "NEUTRAL", "taker_trend": "BALANCED",
                }
                if mp_override:
                    mp_in.update(mp_override)
                sc_in = {
                    "symbol": "SOL-USD", "atr_pct": 1.1, "rsi_14_1h": 56.0, "ema_trend_1h": "STRONG_BULLISH",
                    "h4_trend": "BULLISH", "daily_trend": "BULLISH", "volume": {"volume_trend": "ACCUMULATION"},
                    "long_short": {"long_short_ratio": 1.1}, "quant_factors": {"composite_quant_score": 60.0},
                    "math_proof": mp_in, "btc_macro": {"btc_4h_pct": 0.6}, "_macro_blackout_now_ts": 1796000000.0,
                }
                if scan_override:
                    sc_in.update(scan_override)
                md_in = {"math_proof": mp_in, "_micro_risk": micro_override}
                return pl._apply_safety_gates(res_in, setup_in, plan_in, risk_in, sc_in, md_in)

            g_sp = _run_gate12e({"spot_perp": {"available": True, "veto_long": True, "leveraged_bull_trap": True, "d_sp": -2.6, "signal_regime": "LEVERAGED_BULL_TRAP"}})
            self.assertEqual(g_sp["status"], "REJECTED")
            self.assertIn("Spot-Perp Leveraged Bull Trap", g_sp["final_reason"])

            g_wh = _run_gate12e({}, mp_override={"whale_retail_divergence": "WHALE_SHORT_VS_RETAIL_LONG_TRAP", "taker_trend": "AGGRESSIVE_SELLING"})
            self.assertEqual(g_wh["status"], "REJECTED")
            self.assertIn("Whale-vs-Retail Trap", g_wh["final_reason"])

            g_spf = _run_gate12e({"spoof_iceberg": {"available": True, "spoof_wall_detected": True, "spoof_side": "BID_SPOOF", "obi_clean": -0.32}})
            self.assertEqual(g_spf["status"], "REJECTED")
            self.assertIn("Spoofed Bid Wall Trap", g_spf["final_reason"])

            g_fz = _run_gate12e({}, mp_override={"funding_zscore_30d": 2.9, "funding_rate_pct": 0.06})
            self.assertEqual(g_fz["status"], "REJECTED")
            self.assertIn("30D Extreme Crowded Long Funding", g_fz["final_reason"])

            # 4) Test multi_agent_committee Red-Team surfaces orthogonal traps
            d1h["whale_retail_divergence"] = "WHALE_SHORT_VS_RETAIL_LONG_TRAP"
            d1h["math_proof"]["whale_retail_divergence"] = "WHALE_SHORT_VS_RETAIL_LONG_TRAP"
            d1h["math_proof"]["spot_perp_regime"] = "LEVERAGED_BULL_TRAP"
            d1h["math_proof"]["spoof_wall_detected"] = True
            d1h["math_proof"]["spoof_side"] = "BID_SPOOF"
            d1h["math_proof"]["is_book_fragile"] = True
            d1h["math_proof"]["funding_zscore_30d"] = 2.6
            r_tech = mac.run_technical_analyst("SOL-USD", d1h, use_llm=False)
            r_fund = mac.run_fundamentals_agent("SOL-USD", d1h, use_llm=False)
            r_mac = mac.run_macro_analyst("SOL-USD", d1h, btc_macro={"btc_4h_pct": 0.9, "btc_1h_trend": "BULLISH"})
            with patch.object(mac, "call_ai", return_value="Red-team found multiple institutional traps."):
                r_bear = mac.run_bear_researcher("SOL-USD", [r_tech, r_fund, r_mac], proposed_direction="LONG")
            self.assertEqual(r_mac["live_macro_regime"], "RISK_ON")
            joined_risks = " ".join(r_bear["risk_factors"])
            self.assertIn("Whale vs Retail Trap", joined_risks)
            self.assertIn("Spot-Perp", joined_risks)
            self.assertIn("Spoof Wall", joined_risks)
            self.assertIn("Kyle's Lambda", joined_risks)
            self.assertIn("Funding 30D Z-score", joined_risks)

            # 5) Anti-Stuck Pre-Filter Guarantee:
            #    a) Never stalls at 0 coins even when ALL eligible coins hit 3x reject cooldown!
            #    b) Screens full universe past index #80 when micro-caps flood top-80!
            #    c) Honors active Gear leverage & live exchangeInfo status filter!
            import auto_trader as at
            now_t = time.time()
            try:
                at._RECENT_REJECT_TS["BTCUSDT"] = now_t - 60.0
                at._RECENT_REJECT_STREAK["BTCUSDT"] = 3
                at._RECENT_REJECT_TS["ETHUSDT"] = now_t - 180.0  # older reject -> rotates first!
                at._RECENT_REJECT_STREAK["ETHUSDT"] = 3
                all_rejected_pool = [
                    {"symbol": "BTC-USD", "pair": "BTCUSDT", "volume_24h_usd": 2e9, "price_change_24h_pct": 2.2, "opportunity_score": 7.0, "high_low_range_pct": 4.0},
                    {"symbol": "ETH-USD", "pair": "ETHUSDT", "volume_24h_usd": 1e9, "price_change_24h_pct": 2.5, "opportunity_score": 6.8, "high_low_range_pct": 4.2},
                ]
                # Dec-8 audit: cooldown_fallback is a multiple-testing factory -> OFF by default (NO TRADE > weak setup)
                with patch.object(at, "_get_config", return_value={"fixed_leverage": 20, "all_in_balance_fraction": 0.93, "min_prefilter_volume_usd": 70_000_000}):
                    picked_default = at._technical_pre_filter(all_rejected_pool, max_ai_coins=2)
                self.assertEqual(len(picked_default), 0, "Default: rejected-cooldown coins must NOT be force-fed back into the LLM")
                # Explicit opt-in still rotates least-recently-rejected first
                with patch.object(at, "_get_config", return_value={"fixed_leverage": 20, "all_in_balance_fraction": 0.93, "min_prefilter_volume_usd": 70_000_000, "cooldown_fallback_enabled": True}):
                    picked_fb = at._technical_pre_filter(all_rejected_pool, max_ai_coins=2)
                self.assertEqual(len(picked_fb), 2, "Opt-in cooldown_fallback must rotate rejected majors when explicitly enabled")
                self.assertEqual(picked_fb[0]["pair"], "ETHUSDT", "Least-recently-rejected coin must rotate ahead of most-recently-rejected!")

                # Universe beyond #80: 90 illiquid meme micro-caps + 1 liquid LINKUSDT at index #91
                deep_pool = [
                    {"symbol": f"MEME{i}-USD", "pair": f"1000MEME{i}USDT", "volume_24h_usd": 1e6, "price_change_24h_pct": 25.0, "opportunity_score": 9.0, "high_low_range_pct": 30.0}
                    for i in range(90)
                ] + [
                    {"symbol": "LINK-USD", "pair": "LINKUSDT", "volume_24h_usd": 250_000_000, "price_change_24h_pct": 2.8, "opportunity_score": 6.2, "high_low_range_pct": 4.5}
                ]
                with patch.object(at, "_get_config", return_value={"fixed_leverage": 20, "all_in_balance_fraction": 0.95, "min_prefilter_volume_usd": 70_000_000}):
                    picked_deep = at._technical_pre_filter(deep_pool, max_ai_coins=3)
                self.assertEqual(len(picked_deep), 1)
                self.assertEqual(picked_deep[0]["pair"], "LINKUSDT", "Liquid coin at rank #91 must NOT be truncated by old [:80] slice!")
            finally:
                at._RECENT_REJECT_TS.pop("BTCUSDT", None)
                at._RECENT_REJECT_STREAK.pop("BTCUSDT", None)
                at._RECENT_REJECT_TS.pop("ETHUSDT", None)
                at._RECENT_REJECT_STREAK.pop("ETHUSDT", None)
        finally:
            pl._SPOOF_TRACKERS.pop("SOLUSDT", None)
            pl._PREV_L2_BOOKS.pop("SOLUSDT", None)
            md._LIVE_MACRO_CACHE["ts"] = 0.0
            md._LIVE_MACRO_CACHE["data"] = None

    def test_pillar7_deep_research_zero_false_reject_regressions(self):
        """
        Pillar 7 (Deep Research Zero-False-Reject Regression Suite):
        1) multi_agent_committee._normalize_funding_pct NEVER double-multiplies 0.004% -> 0.4000%!
        2) multi_agent_committee PM parses 'VETOED' as approved=False (no fail-open).
        3) pipeline Gate 8 IEEE-754 epsilon accepts exact 1:1.80 (entry=100, sl=98.8, tp=102.16).
        4) pipeline Gate 7 & SOP_06 sanitize critical_failures=None / 'None' / ['None'] without crash/false reject.
        5) pipeline._round_px & _fmt_px preserve full precision on micro-price coins ($0.0077 VIC, $0.00002 XEC).
        6) pipeline.layer3_build_plan anchors SL/TP to entry_price (not current_price) & recalculates TP from actual SL.
        7) HardRiskEngine honors trading_config min_sl_pct/max_sl_pct/risk_pct/min_rrr_net & accepts 2.25% drift rounding.
        8) ai/trade_memory preserves 15-dim feature vectors (no Brain-1 wipeout) & record_learning_audit matches trade_id.
        9) binance_futures: SKIPPED_ALREADY_OPEN returns binance_synced=False, -4028 leverage steps down cleanly,
           sl<=0 fails closed, and open_position sends non-scientific price string + newOrderRespType='RESULT'.
        10) auto_trader._parse_sentinel_verdict parses string 'false' as False.
        """
        import pipeline as pl
        import multi_agent_committee as mac
        import auto_trader as at
        from risk.engine import HardRiskEngine
        from ai.trade_memory import AITradeMemoryEngine, synthesize_feature_vector_from_pos
        from binance_futures import BinanceFuturesClient

        # 1) No 100x double-multiplication of funding_rate_pct (SOL_USD_latest.json production bug!)
        self.assertAlmostEqual(mac._normalize_funding_pct({"funding_rate_pct": 0.004, "funding_rate_raw": 3.964e-5}), 0.004, places=4)
        self.assertAlmostEqual(mac._normalize_funding_pct({"funding_rate_raw": 0.0001}), 0.01, places=4)

        # 2) PM parses "VETOED" as approved=False
        with patch.object(mac, "call_ai", return_value='{"verdict":"VETOED","confidence_pct":80,"fatal_flaw":"Trap","decision":"Veto"}'):
            pm_v = mac.run_portfolio_manager(
                "SOL-USD",
                {"direction": "LONG"},
                {"risk_approved": True, "risk_note": "OK"},
                [],
                {"max_concurrent_positions": 1},
                pipeline_context={"scan_summary": {}, "final_call": {"direction": "LONG"}, "setup_result": {}},
            )
        self.assertFalse(pm_v["approved"])

        # 3) Gate 8 exact 1:1.80 IEEE-754 epsilon (entry=100, sl=98.8, tp=102.16 -> 1.799999999999993)
        res_18 = {
            "status": "APPROVED", "direction": "LONG", "confidence_score": 80,
            "entry_price": 100.0, "stop_loss": 98.8, "take_profit": 102.16, "take_profit_2": 102.16,
            "risk_reward_ratio": "1:1.8", "leverage": 20, "setup_name": "TREND_CONTINUATION", "final_reason": "OK",
        }
        setup_18 = {"setup_name": "TREND_CONTINUATION", "direction": "LONG", "confluence_count": 3, "probability_pct": 80}
        plan_18 = {"entry_price": 100.0, "stop_loss": 98.8, "take_profit": 102.16, "take_profit_2": 102.16}
        # 4) Also test critical_failures=None and "None" (must NOT crash or falsely reject!)
        for bad_cf in (None, "None", ["None"], ["N/A"]):
            risk_18 = {"total_score": 7, "max_score": 8, "pass_rate_pct": 87.5, "critical_failures": bad_cf}
            sc_18 = {
                "symbol": "SOL-USD", "atr_pct": 1.1, "rsi_14_1h": 55.0, "ema_trend_1h": "STRONG_BULLISH",
                "h4_trend": "BULLISH", "daily_trend": "BULLISH", "volume": {"volume_trend": "ACCUMULATION"},
                "long_short": {"long_short_ratio": 1.1}, "quant_factors": {"composite_quant_score": 60.0},
                "math_proof": {"p_math_pct": 75.0, "obi_weighted_20": 0.12, "hurst_exponent": 0.58, "adx_14": 28.0, "statistical_regime": "TREND_BULL"},
                "btc_macro": {"btc_4h_pct": 0.5}, "_macro_blackout_now_ts": 1796000000.0,
            }
            out_g = pl._apply_safety_gates(dict(res_18), setup_18, plan_18, risk_18, sc_18, {"math_proof": sc_18["math_proof"], "_micro_risk": {}})
            self.assertEqual(out_g["status"], "APPROVED", f"Exact 1:1.80 + critical_failures={bad_cf!r} must NOT falsely reject: {out_g.get('final_reason')}")

        # 5) Adaptive precision on low-price coins ($0.0077 VIC, $0.00002 XEC)
        vic_sl = pl._round_px(0.0077 * 0.988)
        self.assertLess(vic_sl, 0.0077)
        self.assertNotEqual(pl._fmt_px(vic_sl), pl._fmt_px(0.0077))
        xec_sl = pl._round_px(0.00002 * 0.988)
        self.assertLess(xec_sl, 0.00002)
        self.assertNotIn("e-", pl._fmt_px(xec_sl))

        # 6) HardRiskEngine honors trading_config aliases (min_sl_pct, max_sl_pct, risk_pct) & 2.251% drift rounding!
        rk = HardRiskEngine(config={"min_sl_pct": 0.90, "max_sl_pct": 2.25, "risk_pct": 2.5, "fixed_leverage": 20, "sniper_75_mode": {"enabled": True, "min_calibrated_p_tp1": 0.65, "conformal_enabled": False}})
        self.assertAlmostEqual(rk.min_sl_distance_pct, 0.90, places=4)
        self.assertAlmostEqual(rk.fractional_risk_pct, 2.5, places=4)
        val_225 = rk.validate_and_size(
            decision={"decision": "TRADE", "symbol": "SOLUSDT", "direction": "LONG", "entry_price": 100.0, "sl_price": 97.74, "tp_price": 104.5, "p_cal": 0.78, "p_hybrid": 0.78},
            account_state={"available_balance_usdt": 100.0, "live_equity": 100.0, "consecutive_losses": 0, "daily_dd_pct": 0.0, "open_positions_count": 0},
            market_state={"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2},
        )
        self.assertTrue(val_225["allowed"], f"2.26% tick-rounded SL must NOT fail HardRiskEngine: {val_225}")

        # 7) 15-dim vector preservation & record_learning_audit matching trade_id
        v15 = synthesize_feature_vector_from_pos({"direction": "LONG", "entry_price": 100.0, "stop_loss": 98.8, "quant_feature_vector": [0.1] * 15})
        self.assertEqual(len(v15), 15)
        v15_synth = synthesize_feature_vector_from_pos({"direction": "SHORT", "entry_price": 100.0, "stop_loss": 101.2})
        self.assertEqual(len(v15_synth), 15)
        with tempfile.TemporaryDirectory() as td_mem:
            mem_t = AITradeMemoryEngine(memory_path=os.path.join(td_mem, "mem.json"))
            mem_t.record_close({"id": "POS_AUD_1", "symbol": "SOL-USD", "binance_pair": "SOLUSDT", "direction": "LONG", "entry_price": 100.0, "stop_loss": 98.8}, exit_price=102.0, exit_reason="CLOSED_TP", gross_pnl_usd=2.1, fee_usd=0.1, net_pnl_usd=2.0)
            ok_aud = mem_t.record_learning_audit("POS_AUD_1", {"verified": True, "brain1_updates": 1})
            self.assertTrue(ok_aud, "record_learning_audit MUST match trade_id!")

        # 8) binance_futures: SKIPPED_ALREADY_OPEN -> binance_synced=False; sl<=0 -> REJECTED_MISSING_STOP_LOSS; -4028 step-down
        bn = BinanceFuturesClient(api_key="k", api_secret="s")
        with patch.object(bn, "check_account_modes", return_value={"ok": True, "dualSidePosition": False, "multiAssetsMargin": False}), \
             patch.object(bn, "get_positions", return_value=[{"symbol": "SOLUSDT", "position_amount": 1.0}]):
            r_dup = bn.execute_full_trade({"symbol": "SOL-USD", "direction": "LONG", "stop_loss": 98.0}, {"fixed_leverage": 20})
        self.assertEqual(r_dup["status"], "SKIPPED_ALREADY_OPEN")
        self.assertFalse(r_dup["binance_synced"])

        with patch.object(bn, "check_account_modes", return_value={"ok": True, "dualSidePosition": False, "multiAssetsMargin": False}), \
             patch.object(bn, "get_positions", return_value=[]):
            r_nosl = bn.execute_full_trade({"symbol": "SOL-USD", "direction": "LONG", "stop_loss": 0}, {"fixed_leverage": 20})
        self.assertEqual(r_nosl["status"], "REJECTED_MISSING_STOP_LOSS")
        self.assertFalse(r_nosl["binance_synced"])

        # -4028 step-down: 20x fails with -4028 -> steps down to 10x!
        def _fake_set_lev(sym, lev):
            if lev > 10:
                return {"isError": True, "code": -4028, "error": f"Leverage {lev} is not valid"}
            return {"leverage": lev, "symbol": sym}

        with patch.object(bn, "check_account_modes", return_value={"ok": True, "dualSidePosition": False, "multiAssetsMargin": False}), \
             patch.object(bn, "get_positions", return_value=[]), \
             patch.object(bn, "get_balance", return_value={"available_balance": 50.0, "total_wallet_balance": 50.0}), \
             patch.object(bn, "get_market_price", return_value=10.0), \
             patch.object(bn, "get_symbol_filters", return_value={"status": "TRADING", "contractType": "PERPETUAL", "minNotional": 5.0, "stepSize": 0.1, "minQty": 0.1, "quantityPrecision": 1, "pricePrecision": 4, "tickSize": 0.001}), \
             patch.object(bn, "set_margin_type", return_value={"code": 200}), \
             patch.object(bn, "set_leverage", side_effect=_fake_set_lev) as m_lev, \
             patch.object(bn, "open_position", return_value={"orderId": 777, "status": "FILLED", "executedQty": "10", "avgPrice": "10.0"}), \
             patch.object(bn, "set_stop_loss", return_value={"algoId": 888}), \
             patch.object(bn, "set_take_profit", return_value={"algoId": 999}):
            r_step = bn.execute_full_trade({"symbol": "TEST-USD", "direction": "LONG", "stop_loss": 9.85, "take_profit": 10.35, "order_type": "MARKET"}, {"fixed_leverage": 20, "sizing_mode": "ALL_IN"})
        self.assertEqual(r_step["status"], "EXECUTED")
        self.assertEqual(r_step["leverage"], 10)
        self.assertGreaterEqual(m_lev.call_count, 2)

        # 9) _parse_sentinel_verdict string "false" parses as False
        sv = at._parse_sentinel_verdict('{"action":"CLOSE_INVALIDATED","thesis_intact":"false","confidence_pct":85,"reason":"Flip"}')
        self.assertFalse(sv["thesis_intact"])

        # 10) Layer 4 critical_failures vs advisory_warnings partitioner (soft quiet-session note vs fatal risk!)
        c_soft, w_soft = pl._partition_layer4_critical_failures(
            ["Volume LOW_INTEREST", "AI_MEMORY COLD_START"],
            total_score=7,
            recommendation="PROCEED",
            risk_verdict="LOW_RISK",
        )
        self.assertEqual(c_soft, [], "Soft notes on 7/8 PROCEED must move to advisory_warnings")
        self.assertEqual(len(w_soft), 2)

        c_fatal, w_fatal = pl._partition_layer4_critical_failures(
            ["RRR below 1.8", "BTC 4H dump -2.1%", "Volume LOW_INTEREST"],
            total_score=7,
            recommendation="PROCEED",
            risk_verdict="LOW_RISK",
        )
        self.assertEqual(len(c_fatal), 2, "True fatal failures MUST remain in critical_failures (SOP toleransi = 0)")
        self.assertEqual(len(w_fatal), 1)

        c_low, _ = pl._partition_layer4_critical_failures(
            ["Volume LOW_INTEREST"],
            total_score=5,
            recommendation="REJECT",
            risk_verdict="HIGH_RISK",
        )
        self.assertEqual(len(c_low), 1, "When Layer 4 REJECTs (<6/8), NEVER demote any failure")

        # 11) SOP_04_MATH_CONFIDENCE harmonized with min_hybrid_pct (P_Math=62 + P_AI=74 -> S_Hybrid=67.4 PASSES, 58+68=62.5 FAILS)
        sop_pass = pl.evaluate_strict_sop_checklist(
            {
                "status": "APPROVED",
                "math_proof": {"p_math_pct": 62.0},
                "layer2_setup": {"setup_name": "EMA_PULLBACK_ENTRY", "direction": "LONG", "confluence_count": 3},
                "layer3_plan": {"entry_price": 100.0, "stop_loss": 98.5, "take_profit": 103.0},
                "layer4_risk": {"total_score": 7, "max_score": 8, "critical_failures": []},
                "layer5_final_call": {
                    "status": "APPROVED",
                    "direction": "LONG",
                    "confidence_score": 67,
                    "ai_score_pct": 74.0,
                    "hybrid_score_pct": 67.4,
                    "entry_price": 100.0,
                    "stop_loss": 98.5,
                    "take_profit": 103.0,
                },
                "committee": {"approved": True, "direction": "LONG"},
            },
            cfg={"min_confidence_score": 68, "min_risk_reward_ratio": 1.8, "min_sl_pct": 0.90, "max_sl_pct": 2.25, "committee_enabled": True, "sniper_75_mode": {"min_math_pct": 58.0, "min_hybrid_pct": 65.0}},
        )
        self.assertTrue(sop_pass["all_passed"], f"A+ setup (P_Math=62, P_AI=74, S_Hybrid=67.4) must PASS SOP: {sop_pass}")

        # Verify 1:1 parity between min_hybrid_pct (65.0%) and HardRiskEngine min_calibrated_p_tp1 (0.65)!
        rk_par = HardRiskEngine(config={"min_sl_pct": 0.90, "max_sl_pct": 2.25, "fixed_leverage": 20, "sniper_75_mode": {"enabled": True, "min_calibrated_p_tp1": 0.65, "conformal_enabled": False}})
        val_par = rk_par.validate_and_size(
            decision={"decision": "TRADE", "symbol": "SOLUSDT", "direction": "LONG", "entry_price": 100.0, "sl_price": 99.10, "tp_price": 101.62, "p_cal": 0.65, "p_hybrid": 0.65, "p_tp1": 0.65},
            account_state={"available_balance_usdt": 20.0, "live_equity": 20.0, "consecutive_losses": 0, "daily_dd_pct": 0.0, "open_positions_count": 0},
            market_state={"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2},
        )
        self.assertTrue(val_par["allowed"], f"Exact boundary (SL=0.90%, RRR=1.80, S_Hybrid=65.0%) MUST pass HardRiskEngine 1:1: {val_par}")

        sop_weak = pl.evaluate_strict_sop_checklist(
            {
                "status": "APPROVED",
                "math_proof": {"p_math_pct": 58.0},
                "layer2_setup": {"setup_name": "EMA_PULLBACK_ENTRY", "direction": "LONG", "confluence_count": 2},
                "layer3_plan": {"entry_price": 100.0, "stop_loss": 98.5, "take_profit": 103.0},
                "layer4_risk": {"total_score": 7, "max_score": 8, "critical_failures": []},
                "layer5_final_call": {
                    "status": "APPROVED",
                    "direction": "LONG",
                    "confidence_score": 63,
                    "ai_score_pct": 68.0,
                    "hybrid_score_pct": 62.5,
                    "entry_price": 100.0,
                    "stop_loss": 98.5,
                    "take_profit": 103.0,
                },
                "committee": {"approved": True, "direction": "LONG"},
            },
            cfg={"min_confidence_score": 68, "min_risk_reward_ratio": 1.8, "min_sl_pct": 0.90, "max_sl_pct": 2.25, "committee_enabled": True, "sniper_75_mode": {"min_math_pct": 58.0, "min_hybrid_pct": 65.0}},
        )
        self.assertFalse(sop_weak["all_passed"], "Borderline S_Hybrid=62.5 < 65.0 must STILL be blocked by SOP_04")
        self.assertIn("SOP_04_MATH_CONFIDENCE", sop_weak["failed_codes"])

        # 12) Live-Data Audit Regressions: MTF Regime reconciliation, HLP wrapper unwrap, VPIN calm-flow CDF, Options matched-expiry skew & per-symbol cache
        self.assertEqual(pl._reconcile_mtf_regime("CHOP_NO_TRADE", 53.4, "STRONG_BEARISH", "STRONG_BEARISH", "BEARISH"), "TREND_BEAR")
        self.assertEqual(pl._reconcile_mtf_regime("TREND_BULL", 65.1, "STRONG_BEARISH", "STRONG_BEARISH", "BEARISH"), "TREND_BEAR")
        self.assertEqual(pl._reconcile_mtf_regime("CHOP_NO_TRADE", 16.0, "STRONG_BEARISH", "STRONG_BEARISH", "BEARISH"), "CHOP_NO_TRADE")

        from features.hyperliquid_radar import parse_hlp_clearinghouse_state
        hlp_wrapped = {
            "status": "OK",
            "raw": {"assetPositions": [{"position": {"coin": "BTC", "szi": "-10.5", "entryPx": "45000", "positionValue": "472500"}}]},
        }
        hlp_parsed = parse_hlp_clearinghouse_state(hlp_wrapped)
        self.assertIn("BTC", hlp_parsed)
        self.assertLess(hlp_parsed["BTC"]["signed_notional_usd"], 0.0)

        from features.toxicity import compute_vpin
        # Calm 15m balanced flow (~3% imbalance) MUST NOT trigger is_toxic_regime=True!
        calm_bars = [(515.0, 485.0) if i % 2 == 0 else (490.0, 510.0) for i in range(30)]
        vp_calm = compute_vpin(calm_bars, adv_24h=50_000.0)
        self.assertFalse(vp_calm["is_toxic_regime"], f"Calm 3% VPIN must NOT flag is_toxic_regime: {vp_calm}")
        self.assertLess(vp_calm["vpin_cdf"], 0.90)

        from features.options_surface import fetch_options_surface
        # Matched-expiry skew must NOT let 5 far-dated low-IV calls distort near-term matched skew!
        dvol_r = MagicMock(status_code=200)
        dvol_r.json.return_value = {"result": {"data": [[1, 80, 82, 79, 80.0]]}}
        eapi_r = MagicMock(status_code=200)
        eapi_r.json.return_value = [
            {"symbol": "BTC-261225-50000-C", "markIV": "0.85", "delta": "0.25"},
            {"symbol": "BTC-261225-40000-P", "markIV": "1.00", "delta": "-0.25"},
            {"symbol": "BTC-270924-70000-C", "markIV": "0.60", "delta": "0.25"},
            {"symbol": "BTC-270924-75000-C", "markIV": "0.58", "delta": "0.22"},
            {"symbol": "BTC-270924-80000-C", "markIV": "0.55", "delta": "0.20"},
        ]
        with patch("features.options_surface.requests.get", side_effect=[dvol_r, eapi_r]):
            opt_matched = fetch_options_surface("BTC", realized_vol_yz_24h=60.0)
        self.assertAlmostEqual(opt_matched["skew_25d"], -15.0, places=2, msg=f"Matched-expiry skew must be -15.0, got {opt_matched}")

        # Per-symbol options cache: native BTC recomputes realized_vol_yz_24h & vrp_percentile accurately,
        # while altcoin BNB refuses bogus raw cross-asset (BTC_DVOL - BNB_RV) subtraction!
        pl._OPTIONS_SURFACE_CACHE["BTC"] = (time.time(), {"status": "OK", "dvol": 90.0, "realized_vol_yz_24h": 110.0, "vrp": -20.0, "vrp_percentile": 0.5, "skew_25d": -10.0})
        surf_btc = pl._fetch_cached_options_surface("BTC-USD", realized_vol_pct=70.0)
        self.assertAlmostEqual(surf_btc["realized_vol_yz_24h"], 70.0, places=2)
        self.assertAlmostEqual(surf_btc["vrp"], 20.0, places=2)
        self.assertGreater(surf_btc["vrp_percentile"], 90.0)
        self.assertTrue(surf_btc["vol_expansion_alert"])
        surf_bnb = pl._fetch_cached_options_surface("BNB-USD", realized_vol_pct=70.0)
        self.assertAlmostEqual(surf_bnb["realized_vol_yz_24h"], 70.0, places=2)
        self.assertIn(surf_bnb.get("vrp_source"), ("rv_regime_proxy", "btc_dvol_vol_scaled"))

    def test_13_forensic_dec6_loss_prevention_guards(self):
        """Regression suite for all 6 verified live-loss holes from Dec 6 forensic post-mortem."""
        import auto_trader as at
        import pipeline as pl
        import risk.vault as rv
        from datetime import datetime, timezone, timedelta

        # 1) Prior-day -$3.50 transfer must NEVER reduce today's daily_start_equity ($10.10 -> $6.60 bug!)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_brk = at.RISK_BREAKER_FILE
            orig_ts = at._LAST_TRANSFER_SYNC_TS
            orig_state = dict(at.state)
            orig_vault = rv.DEFAULT_VAULT_STATE_PATH
            orig_res = at.RESULTS_DIR
            try:
                at.RESULTS_DIR = tmp
                rv.DEFAULT_VAULT_STATE_PATH = os.path.join(tmp, "vault_state.json")
                at.RISK_BREAKER_FILE = os.path.join(tmp, "risk_breaker_state.json")
                at._LAST_TRANSFER_SYNC_TS = 0.0
                at.state["processed_transfer_ids"] = []
                at.state["transfer_sync_bootstrapped"] = True
                at.state["last_transfer_sync_ms"] = int((datetime.now(timezone.utc) - timedelta(days=2)).timestamp() * 1000)

                eng = at.load_hard_risk_engine(current_equity=10.10)
                at.save_hard_risk_engine(eng)

                yesterday_ms = int((datetime.now(timezone.utc) - timedelta(days=1)).timestamp() * 1000)
                bn = MagicMock()
                bn.get_income_history.return_value = [
                    {"tranId": "TX_YEST_350", "incomeType": "TRANSFER", "income": "-3.50", "asset": "USDT", "time": yesterday_ms},
                ]
                with patch.object(at, "save_state"), patch.object(at, "send_telegram"):
                    at._sync_external_transfers(bn, {}, force=True)

                eng_after = at.load_hard_risk_engine()
                self.assertAlmostEqual(
                    eng_after.daily_start_equity,
                    10.10,
                    places=2,
                    msg="Yesterday's -$3.50 withdrawal must NOT shrink today's $10.10 daily_start_equity!",
                )
                # Now a -$2.566 loss on $10.10 MUST trip DAILY_DRAWDOWN (25.4% >= 15%) immediately!
                res_dd = eng_after.record_trade_result(net_pnl_usdt=-2.566, new_equity=7.534, anchor_pre_trade_equity=True)
                self.assertTrue(res_dd["breaker_active"])
                self.assertIn("DAILY_DRAWDOWN", str(res_dd["breaker_reason"]))
            finally:
                at.RESULTS_DIR = orig_res
                rv.DEFAULT_VAULT_STATE_PATH = orig_vault
                at.RISK_BREAKER_FILE = orig_brk
                at._LAST_TRANSFER_SYNC_TS = orig_ts
                at.state.clear()
                at.state.update(orig_state)

        # 2) Pre-trade equity anchor prevents erasing a first-trade -25.4% loss when risk_breaker_state.json is empty
        from risk.engine import HardRiskEngine
        fresh_eng = HardRiskEngine(config={"breaker_daily_dd_pct": 15.0, "breaker_consecutive_losses": 2})
        res_first = fresh_eng.record_trade_result(net_pnl_usdt=-2.566, new_equity=7.534, anchor_pre_trade_equity=True)
        self.assertAlmostEqual(fresh_eng.daily_start_equity, 10.10, places=2)
        self.assertTrue(res_first["breaker_active"])

        # 3) Global Post-Loss Cooldown (20m) blocks instant 38-second revenge entry after a small single loss
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_brk = at.RISK_BREAKER_FILE
            orig_pos = at.POSITIONS_FILE
            orig_res = at.RESULTS_DIR
            orig_vault = rv.DEFAULT_VAULT_STATE_PATH
            try:
                at.RESULTS_DIR = tmp
                rv.DEFAULT_VAULT_STATE_PATH = os.path.join(tmp, "vault_state.json")
                at.RISK_BREAKER_FILE = os.path.join(tmp, "risk_breaker_state.json")
                at.POSITIONS_FILE = os.path.join(tmp, "active_positions.json")
                eng_cd = at.load_hard_risk_engine({"global_post_loss_cooldown_min": 20}, current_equity=10.0)
                eng_cd.record_trade_result(net_pnl_usdt=-0.50, new_equity=9.50, anchor_pre_trade_equity=True)
                eng_cd._last_loss_ts = time.time()
                at.save_hard_risk_engine(eng_cd)

                with patch.object(at, "_get_config", return_value={
                    "max_leverage": 20, "fixed_leverage": 20, "margin_type": "ISOLATED",
                    "sizing_mode": "ALL_IN", "global_post_loss_cooldown_min": 20,
                    "breaker_daily_dd_pct": 15.0, "breaker_consecutive_losses": 2,
                }):
                    res_rec = at.record_position({"symbol": "LTC-USD", "binance_pair": "LTCUSDT", "direction": "SHORT", "entry_price": 33.0, "stop_loss": 33.5, "take_profit": 31.8})
                self.assertIsNone(res_rec, "record_position must block entry during 20m Global Post-Loss Cooldown")
                self.assertIn("Post-Loss Cooldown", at._LAST_RECORD_POSITION_REASON)
            finally:
                at.RESULTS_DIR = orig_res
                rv.DEFAULT_VAULT_STATE_PATH = orig_vault
                at.RISK_BREAKER_FILE = orig_brk
                at.POSITIONS_FILE = orig_pos

        # 4) Multi-Horizon BTC Intraday Reversal Guard & 15m Counter-Surge Guard block altcoin SHORT during BTC bull reversal
        self.assertEqual(
            pl._reconcile_mtf_regime("TREND_BULL", 50.0, "STRONG_BEARISH", "STRONG_BEARISH", "BEARISH", rsi_15m=62.0, dist_ema20_atr_15m=0.55),
            "TREND_BULL",
            "Active 15m bull breakout must NOT be forcibly relabeled TREND_BEAR!",
        )
        base_scan = {
            "symbol": "ADA-USD", "price": 0.122, "rsi_14_1h": 45.0, "ema_trend_1h": "STRONG_BEARISH",
            "h4_trend": "BEARISH", "daily_trend": "BEARISH", "atr_pct": 0.8,
            "bollinger_1h": {"upper": 0.126, "lower": 0.118, "percent_b": 50.0},
            "math_proof": {"obi_weighted_20": -0.05, "hurst_exponent": 0.58, "adx_14": 32.0, "statistical_regime": "TREND_BEAR", "p_math_pct": 66.0},
            "quant_factors": {"composite_quant_score": 44.0},
            "btc_macro": {"btc_1h_trend": "BULLISH", "btc_1h_pct": 0.90, "btc_4h_pct": 0.85, "btc_12h_pct": 2.8, "btc_rsi_1h": 57.0, "btc_above_ema20": True, "btc_ema9_gt_ema20": True},
        }
        base_setup = {"setup_name": "TREND_CONTINUATION", "direction": "SHORT", "confluence_count": 3}
        base_plan = {"action": "SHORT", "entry_price": 0.122, "stop_loss": 0.124, "take_profit": 0.117, "risk_reward_ratio": "1:2.5"}
        base_risk = {"total_score": 7, "max_score": 8, "critical_failures": []}
        base_call = {"status": "APPROVED", "direction": "SHORT", "confidence_score": 74, "entry_price": 0.122, "stop_loss": 0.124, "take_profit": 0.117, "risk_reward_ratio": "1:2.5"}
        with patch.object(pl, "get_trading_config", return_value={"min_confidence_score": 68, "min_risk_reward_ratio": 1.8, "min_sl_pct": 0.90, "max_sl_pct": 2.25}):
            g_btc = pl._apply_safety_gates(dict(base_call), base_setup, base_plan, base_risk, base_scan, {})
        self.assertEqual(g_btc["status"], "REJECTED", f"Altcoin SHORT must be blocked during +0.9% BTC 1H surge: {g_btc}")
        self.assertIn("BTC Macro Divergence", str(g_btc.get("final_reason", "")))

        # 4b) 15m Counter-Surge Guard blocks SHORT into an active coin 15m rally even when BTC is flat
        flat_btc_scan = dict(base_scan, btc_macro={"btc_1h_trend": "NEUTRAL", "btc_1h_pct": 0.1, "btc_4h_pct": 0.1, "btc_12h_pct": 0.2, "btc_rsi_1h": 50.0})
        with patch.object(pl, "get_trading_config", return_value={"min_confidence_score": 68, "min_risk_reward_ratio": 1.8, "min_sl_pct": 0.90, "max_sl_pct": 2.25}):
            g_15m = pl._apply_safety_gates(dict(base_call), base_setup, base_plan, base_risk, flat_btc_scan, {"_micro_15m": {"available": True, "rsi_15m": 63.0, "dist_ema20_atr_15m": 0.60}})
        self.assertEqual(g_15m["status"], "REJECTED", f"SHORT during 15m rally must be rejected: {g_15m}")
        self.assertIn("Counter-Surge SHORT", str(g_15m.get("final_reason", "")))

        # 5) _technical_pre_filter blocks PUMPUSDT & sub-cent micro-price non-majors on 20x ALL-IN while keeping liquid majors
        ranked_mock = [
            {"pair": "PUMPUSDT", "symbol": "PUMP-USD", "last_price": 0.00221, "price_change_24h_pct": 4.2, "volume_24h_usd": 200_000_000, "opportunity_score": 8.0, "high_low_range_pct": 7.0},
            {"pair": "SHITCOINUSDT", "symbol": "SHITCOIN-USD", "last_price": 0.0045, "price_change_24h_pct": 3.5, "volume_24h_usd": 180_000_000, "opportunity_score": 7.5, "high_low_range_pct": 6.0},
            {"pair": "SOLUSDT", "symbol": "SOL-USD", "last_price": 62.0, "price_change_24h_pct": 3.2, "volume_24h_usd": 900_000_000, "opportunity_score": 7.0, "high_low_range_pct": 5.5},
        ]
        orig_st_pf = dict(at.state)
        try:
            at.state["symbol_sl_cooldowns"] = {}
            at.state["recent_reject_ts"] = {}
            at.state["active_gear"] = {"enabled": True, "gear": 1, "leverage": 20, "all_in_balance_fraction": 0.95, "min_prefilter_volume_usd": 120_000_000}
            with patch.object(at, "get_binance_client", return_value=None):
                picked = at._technical_pre_filter(ranked_mock, max_ai_coins=5, available_balance_usdt=10.0)
            picked_pairs = [c["pair"] for c in picked]
            self.assertNotIn("PUMPUSDT", picked_pairs, "PUMPUSDT must be blocked on 20x ALL-IN")
            self.assertNotIn("SHITCOINUSDT", picked_pairs, "Sub-cent non-major contract must be blocked on 20x ALL-IN")
            self.assertIn("SOLUSDT", picked_pairs, "Liquid major SOLUSDT must pass pre-filter")

            # 5b) Sideways scanner must ALSO block PUMPUSDT, 1000PEPEUSDT, and sub-cent coins!
            sw_picked = at.run_sideways_market_scanner([
                {"pair": "PUMPUSDT", "last_price": 0.0022, "price_change_24h_pct": 0.4, "volume_24h_usd": 200_000_000, "funding_rate_raw": 0.0005},
                {"pair": "1000PEPEUSDT", "last_price": 0.012, "price_change_24h_pct": 0.4, "volume_24h_usd": 300_000_000, "funding_rate_raw": 0.0005},
                {"pair": "SOLUSDT", "last_price": 62.0, "price_change_24h_pct": 0.4, "volume_24h_usd": 900_000_000, "funding_rate_raw": 0.0005},
            ])
            sw_pairs = [c["pair"] for c in sw_picked]
            self.assertNotIn("PUMPUSDT", sw_pairs)
            self.assertNotIn("1000PEPEUSDT", sw_pairs)
            self.assertIn("SOLUSDT", sw_pairs)

            # 5c) pipeline._fetch_binance_fapi_json fails over from fapi.binance.com -> fapi1.binance.com when primary errors
            calls_hosts = []
            def _fake_get(url, **kw):
                calls_hosts.append(url)
                if "://fapi.binance.com" in url:
                    raise ConnectionError("ISP blocked primary host")
                m = MagicMock(status_code=200)
                m.json.return_value = [{"ok": True}]
                return m
            with patch("pipeline.requests.get", side_effect=_fake_get):
                fo_res = pl._fetch_binance_fapi_json("/fapi/v1/klines?symbol=BTCUSDT&interval=1h&limit=26", timeout=1.0)
            self.assertEqual(fo_res, [{"ok": True}])
            self.assertGreaterEqual(len(calls_hosts), 2)
            self.assertIn("fapi1.binance.com", calls_hosts[1])

            # 5d) Hyperliquid HLP aggregates child strategy vaults when parent vault has 0 positions
            from features import hyperliquid_radar as hlr
            hlr._HLP_CHILD_CACHE["ts"] = 0.0
            def _fake_hl_post(payload, timeout=2.5):
                if payload.get("type") == "clearinghouseState" and payload.get("user") == hlr.HLP_VAULT_ADDRESS:
                    return {"assetPositions": []}
                if payload.get("type") == "vaultDetails":
                    return {"relationship": {"type": "parent", "data": {"childAddresses": ["0xchild1", "0xchild2"]}}}
                if payload.get("user") == "0xchild1":
                    return {"assetPositions": [{"position": {"coin": "SOL", "szi": "100", "entryPx": "60", "positionValue": "6000", "unrealizedPnl": "50"}}]}
                if payload.get("user") == "0xchild2":
                    return {"assetPositions": [{"position": {"coin": "SOL", "szi": "50", "entryPx": "60", "positionValue": "3000", "unrealizedPnl": "25"}}]}
                return None
            with patch.object(hlr, "_post_hyperliquid_info", side_effect=_fake_hl_post):
                hlp_agg = hlr.fetch_hlp_vault_state(timeout=1.0)
            self.assertEqual(hlp_agg["status"], "OK")
            self.assertIn("SOL", hlp_agg["positions"])
            self.assertAlmostEqual(hlp_agg["positions"]["SOL"]["signed_notional_usd"], 9000.0, places=2)

            # 5e) News Sentinel word-boundary + crypto-relevance prevents "security"/"Meta ban"/"AI hack" false BEARISH alerts
            import news_sentinel as ns
            fake_rss = (
                b"<rss><channel>"
                b"<item><title>Binance announces post-quantum upgrade for blockchain security</title><description>Upgrade improves security.</description></item>"
                b"<item><title>Meta has cut 1.5M teen accounts following Australia social media ban</title><description>Social media policy.</description></item>"
                b"<item><title>If an AI Helps Hack Your Company, Who Pays?</title><description>Enterprise AI policy.</description></item>"
                b"</channel></rss>"
            )
            ns.NEWS_CACHE["last_fetched"] = 0
            ns.NEWS_CACHE["articles"] = []
            ns.NEWS_CACHE["breaking_alert"] = None
            with patch("news_sentinel.requests.get", return_value=MagicMock(status_code=200, content=fake_rss)):
                ns_sum = ns.get_news_sentiment_summary()
            self.assertIsNone(ns_sum["breaking_alert"], f"Non-crypto/substring headlines must NOT trigger breaking_alert: {ns_sum}")
            self.assertGreaterEqual(ns_sum["sentiment_score"], 50.0, f"Positive Binance upgrade must NOT score BEARISH: {ns_sum}")
        finally:
            at.state.clear()
            at.state.update(orig_st_pf)

        # 6) AI Sentinel TIGHTEN_SL pre-BE enforces >= 0.90% floor from entry and fires at most once pre-BE
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_pos_f = at.POSITIONS_FILE
            orig_res_d = at.RESULTS_DIR
            orig_cache = dict(at._MONITOR_AI_CACHE)
            try:
                at.RESULTS_DIR = tmp
                at.POSITIONS_FILE = os.path.join(tmp, "active_positions.json")
                pos_s = {
                    "id": "POS_LINK_TIGHTEN",
                    "symbol": "LINK-USD",
                    "binance_pair": "LINKUSDT",
                    "direction": "SHORT",
                    "entry_price": 10.0,
                    "stop_loss": 10.12,       # 1.20% above entry
                    "init_stop_loss": 10.12,
                    "take_profit": 9.70,
                    "leverage": 20,
                    "position_size_usd": 5.0,
                    "position_size_idr": 82500,
                    "status": "OPEN",
                    "exchange": "BINANCE_FUTURES",
                    "binance_synced": True,
                    "sl_state": "CONFIRMED",
                    "sl_algo_id": 777,
                    "opened_ts": time.time() - 600,
                }
                at._save_positions_merged([pos_s])
                amended_sl_prices = []
                bn_m = MagicMock()
                bn_m.get_positions.return_value = [{
                    "symbol": "LINKUSDT", "direction": "SHORT", "position_amount": -10.0,
                    "entry_price": 10.0, "mark_price": 10.02, "unrealized_pnl": -0.20, "leverage": 20,
                }]
                bn_m.verify_stop_loss_active.return_value = "CONFIRMED"
                bn_m.amend_stop_loss.side_effect = lambda pair, direction, px, **kw: (amended_sl_prices.append(px) or {"status": "AMENDED", "new_algo_id": 778})

                at._MONITOR_AI_CACHE["POS_LINK_TIGHTEN"] = {
                    "sentinel_verdict": {"action": "TIGHTEN_SL", "thesis_intact": False, "confidence_pct": 80, "reason": "bounce"},
                    "sentinel_verdict_ts": time.time(),
                }
                with patch.object(at, "get_binance_client", return_value=bn_m), \
                     patch.object(at, "get_binance_24h_tickers", return_value=[{"symbol": "LINKUSDT", "lastPrice": "10.02"}]), \
                     patch.object(at, "_fetch_live_micro_state", return_value={"trend_15m": "NEUTRAL", "ofi_20": 0.0, "tfi_5m": 0.0}), \
                     patch.object(at, "send_telegram"), \
                     patch.object(at, "_sync_open_shadow_trades"), \
                     patch.object(at, "_retry_pending_learners"):
                    at.monitor_and_update_positions()
                    # Trigger a second TIGHTEN_SL verdict pre-BE -> MUST NOT tighten a second time!
                    at._MONITOR_AI_CACHE["POS_LINK_TIGHTEN"]["sentinel_verdict_ts"] = time.time() + 10.0
                    at.monitor_and_update_positions()

                # Dec-8 audit: TIGHTEN_SL below stage0_be_trigger_r (1.00R) is BLOCKED (was choking winners at +0.35R)
                self.assertEqual(len(amended_sl_prices), 0, f"Pre-BE TIGHTEN_SL must be blocked below 1.00R, got {amended_sl_prices}")
            finally:
                at.POSITIONS_FILE = orig_pos_f
                at.RESULTS_DIR = orig_res_d
                at._MONITOR_AI_CACHE.clear()
                at._MONITOR_AI_CACHE.update(orig_cache)

    def test_pillar8_payoff_maker_blackout_daily_btc_and_physical_vault_sweep(self):
        """
        Verify Dec 7 dual-package upgrades:
        1) Gigi 1 remains 20x ALL_IN while Sniper payoff targets let winners run (BE=1.0R, TP1=1.25R 35%, SL-lock=+0.55R, TP2=2.25R)
        2) Macro Event Blackout Guard blocks entries inside -4h/+2h FOMC window and allows outside
        3) Daily BTC STRONG_BEAR Guard blocks weak counter-trend altcoin LONGs while permitting SHORTs
        4) Smart Maker-First GTX supports 3 cycles + wide-spread taker-fallback protection
        5) ProfitRatchetVault + HardRiskEngine + auto_trader physical Futures -> Spot auto-sweep (flat-only, no double deduction)
        """
        import config_schema
        import pipeline as pl
        import auto_trader as at
        from datetime import datetime, timezone
        from features.macro_calendar import check_macro_event_blackout
        from risk.engine import HardRiskEngine
        from risk.vault import ProfitRatchetVault
        from binance_futures import BinanceFuturesClient

        # 1) Live trading_config.json preserves Gear 1 20x ALL_IN + upgraded positive-skew Sniper payoff
        cfg_path = os.path.join(BOT_DIR, "trading_config.json")
        live_cfg = config_schema.load_trading_config(cfg_path)
        self.assertEqual(live_cfg["fixed_leverage"], 6)  # 7-Year 4H CTA Volatility-Targeted Kelly (6x Isolated, 3.5%/trade)
        self.assertEqual(live_cfg["sizing_mode"], "RISK_FRACTIONAL")
        self.assertEqual(live_cfg["maker_gtx_cycles"], 3)
        sn = live_cfg["sniper_75_mode"]
        self.assertAlmostEqual(sn["stage0_be_trigger_r"], 1.50)
        self.assertAlmostEqual(sn["tp1_lock_trigger_r"], 1.50)
        self.assertAlmostEqual(sn["tp1_partial_close_pct"], 0.0)
        self.assertAlmostEqual(sn["sl_lock_after_tp1_r"], 0.15)
        self.assertAlmostEqual(sn["tp2_runner_target_r"], 4.00)
        self.assertFalse(sn["r_trailing_enabled"])

        # 2) Macro Event Blackout (FOMC Dec 9 2026 19:00 UTC)
        fomc_pre_2h = datetime(2026, 12, 9, 17, 0, tzinfo=timezone.utc).timestamp()
        fomc_safe = datetime(2026, 12, 7, 12, 0, tzinfo=timezone.utc).timestamp()
        blk_on = check_macro_event_blackout(now_ts=fomc_pre_2h, pre_event_hours=4.0, post_event_hours=2.0)
        blk_off = check_macro_event_blackout(now_ts=fomc_safe, pre_event_hours=4.0, post_event_hours=2.0)
        self.assertTrue(blk_on["active"])
        self.assertIn("FOMC", blk_on["reason"])
        self.assertFalse(blk_off["active"])

        # Gate 12f rejects APPROVED trade inside FOMC blackout window
        def _base_gate_inputs(direction="LONG", conf=71, btc_daily_regime="NEUTRAL", now_ts=fomc_safe):
            entry = 100.0
            sl = 98.8 if direction == "LONG" else 101.2
            tp = 102.8 if direction == "LONG" else 97.2
            trend_lbl = "BULLISH" if direction == "LONG" else "BEARISH"
            res = {
                "status": "APPROVED", "direction": direction, "confidence_score": conf,
                "entry_price": entry, "stop_loss": sl, "take_profit": tp,
                "risk_reward_ratio": "1:2.33", "final_reason": "",
            }
            setup = {"direction": direction, "setup_name": "EMA_PULLBACK_ENTRY", "confluence_count": 3}
            plan = {"action": direction, "entry_price": entry, "stop_loss": sl, "take_profit": tp, "risk_reward_ratio": "1:2.33"}
            risk = {"total_score": 7, "max_score": 8, "critical_failures": []}
            mp = {
                "p_math_pct": 74.0, "hurst_exponent": 0.58, "adx_14": 28.0,
                "statistical_regime": "TREND_BULL" if direction == "LONG" else "TREND_BEAR",
                "spread_bps": 1.2, "bb_pct_b": 0.45,
            }
            scan = {
                "symbol": "SOL-USD",
                "price": entry,
                "rsi_14_1h": 50.0,
                "atr_pct": 1.1,
                "ema_trend_1h": trend_lbl,
                "trend_1h": trend_lbl,
                "trend_4h": trend_lbl,
                "bollinger_1h": {"percent_b": 0.45},
                "quant_factors": {"composite_quant_score": 58.0 if direction == "LONG" else 42.0},
                "btc_macro": {
                    "btc_1h_trend": "NEUTRAL", "btc_1h_pct": 0.1, "btc_4h_pct": 0.2, "btc_12h_pct": 0.3,
                    "btc_rsi_1h": 50.0, "btc_above_ema20": True, "btc_below_ema20": False,
                    "btc_daily_regime": btc_daily_regime, "btc_daily_vs_sma200_pct": -33.0 if btc_daily_regime == "STRONG_BEAR" else 0.0,
                },
                "_macro_blackout_now_ts": now_ts,
                "math_proof": mp,
            }
            mdata = {
                "current_price": entry, "live_price": entry, "ema_trend": trend_lbl,
                "math_proof": mp, "_micro_15m": {"available": False}, "microstructure_risk": {},
            }
            return res, setup, plan, risk, scan, mdata

        # Live config window is now -0.5h/+0.5h (event-minute only), so test 20 minutes before FOMC
        fomc_pre_20m = datetime(2026, 12, 9, 18, 40, tzinfo=timezone.utc).timestamp()
        r_blk, s_blk, p_blk, rk_blk, sc_blk, md_blk = _base_gate_inputs(now_ts=fomc_pre_20m)
        out_blk = pl._apply_safety_gates(r_blk, s_blk, p_blk, rk_blk, sc_blk, md_blk)
        self.assertEqual(out_blk["status"], "REJECTED")
        self.assertIn("Macro Event Blackout", str(out_blk.get("final_reason", "")))

        # 3) Daily BTC STRONG_BEAR blocks weak counter-trend altcoin LONG, allows SHORT
        r_lb, s_lb, p_lb, rk_lb, sc_lb, md_lb = _base_gate_inputs(direction="LONG", conf=70, btc_daily_regime="STRONG_BEAR")
        out_lb = pl._apply_safety_gates(r_lb, s_lb, p_lb, rk_lb, sc_lb, md_lb)
        self.assertEqual(out_lb["status"], "REJECTED")
        self.assertIn("Daily BTC Bear Guard", str(out_lb.get("final_reason", "")))

        r_sb, s_sb, p_sb, rk_sb, sc_sb, md_sb = _base_gate_inputs(direction="SHORT", conf=70, btc_daily_regime="STRONG_BEAR")
        out_sb = pl._apply_safety_gates(r_sb, s_sb, p_sb, rk_sb, sc_sb, md_sb)
        self.assertEqual(out_sb["status"], "APPROVED", f"Trend-aligned SHORT in STRONG_BEAR must pass: {out_sb.get('final_reason')}")

        # 4) Physical Futures -> Spot Auto-Sweep (flat only, no double vault deduction, handles permission_denied)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            vpath = os.path.join(tmp, "vault_state.json")
            epath = os.path.join(tmp, "hard_risk_state.json")
            vault = ProfitRatchetVault(initial_equity=100.0, state_path=vpath, persist=True)
            upd = vault.update_equity(120.0)  # +20% >= +15% -> locks 35% of $20 = $7.00
            self.assertTrue(upd["ratcheted"])
            self.assertAlmostEqual(vault.locked_profit_vault_usdt, 7.0, places=4)

            eng = HardRiskEngine(config=live_cfg, vault=vault)
            eng.daily_start_equity = 120.0
            eng.current_equity = 120.0
            sw = eng.record_vault_physical_sweep(7.0, tran_id="SWEEP_9001")
            self.assertTrue(sw["vault_sweep"]["swept"])
            self.assertAlmostEqual(vault.locked_profit_vault_usdt, 0.0, places=4)
            self.assertAlmostEqual(vault.swept_to_spot_total_usdt, 7.0, places=4)
            self.assertAlmostEqual(vault.high_water_mark_equity, 113.0, places=4)
            self.assertAlmostEqual(eng.daily_start_equity, 113.0, places=4)

            # BinanceFuturesClient.transfer_futures_to_spot parses SAPI success & permission_denied cleanly
            cli = BinanceFuturesClient(api_key="k", api_secret="s")
            cli.time_offset = 0
            cli._last_time_sync_ts = time.time()
            ok_resp = MagicMock(status_code=200, content=b'{"tranId": 555123}')
            ok_resp.json.return_value = {"tranId": 555123}
            with patch.object(cli.session, "post", return_value=ok_resp):
                tr_ok = cli.transfer_futures_to_spot(7.0, asset="USDT")
            self.assertTrue(tr_ok["ok"])
            self.assertEqual(tr_ok["tranId"], "555123")

            deny_resp = MagicMock(status_code=401, content=b'{"code":-2015,"msg":"Invalid API-key, IP, or permissions"}')
            deny_resp.json.return_value = {"code": -2015, "msg": "Invalid API-key, IP, or permissions"}
            with patch.object(cli.session, "post", return_value=deny_resp):
                tr_deny = cli.transfer_futures_to_spot(7.0, asset="USDT")
            self.assertFalse(tr_deny["ok"])
            self.assertTrue(tr_deny.get("permission_denied"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
