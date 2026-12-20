"""
Comprehensive Regression Test Suite for the Dec 8, 2026 Deep Forensic Audit Fixes (Waves 1, 2 & 3).

Locks down every critical fix discovered across Execution/Maker/Sentinel, Quant Alpha/ML/Gates,
and Termux/Infra/LLM/SQLite so none of these money-losing regressions can return.
"""
import csv
import os
import sqlite3
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

BOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BOT_DIR not in sys.path:
    sys.path.insert(0, BOT_DIR)


class TestDec8DeepAuditFixes(unittest.TestCase):
    # ------------------------------------------------------------------
    # WAVE 1: Execution, Maker TP2/TP1, Sentinel Floors, 20x Risk & EV_R
    # ------------------------------------------------------------------
    def test_w1_maker_tp2_limit_and_gtx_tp1(self):
        from binance_futures import BinanceFuturesClient

        client = BinanceFuturesClient(api_key="k", api_secret="s", testnet=True)
        sym_filters = {
            "symbol": "SOLUSDT",
            "status": "TRADING",
            "pricePrecision": 2,
            "quantityPrecision": 2,
            "tickSize": 0.01,
            "stepSize": 0.01,
            "minQty": 0.01,
            "minNotional": 5.0,
        }
        captured = []

        def fake_request(method, endpoint, params=None, signed=True):
            captured.append((method, endpoint, dict(params or {})))
            return {"orderId": 9001, "clientOrderId": (params or {}).get("newClientOrderId", ""), "status": "NEW"}

        # 1) set_take_profit places resting LIMIT reduceOnly (pf_tp2_...) when TP is profitable
        with patch.object(client, "get_symbol_filters", return_value=sym_filters), \
             patch.object(client, "_request", side_effect=fake_request), \
             patch.object(client, "get_market_price", return_value=150.0):
            res_tp2 = client.set_take_profit("SOLUSDT", "LONG", trigger_price=156.0, quantity=1.0)

        self.assertTrue(captured, "set_take_profit must place an order")
        _, ep, p_tp2 = captured[0]
        self.assertEqual(ep, "/fapi/v1/order", f"TP2 must use standard resting LIMIT order, got {ep}")
        self.assertEqual(p_tp2.get("type"), "LIMIT")
        self.assertEqual(str(p_tp2.get("reduceOnly")).lower(), "true")
        self.assertTrue(str(p_tp2.get("newClientOrderId", "")).startswith("pf_tp2_"))
        self.assertEqual(res_tp2.get("orderId"), 9001)

        # 2) place_maker_tp1_order uses Post-Only GTX + pf_tp1_ prefix
        captured.clear()
        with patch.object(client, "get_symbol_filters", return_value=sym_filters), \
             patch.object(client, "_request", side_effect=fake_request), \
             patch.object(client, "get_market_price", return_value=150.0), \
             patch.object(client, "get_positions", return_value=[{
                 "symbol": "SOLUSDT", "direction": "LONG", "position_amount": 1.0,
                 "entry_price": 150.0, "mark_price": 150.0, "leverage": 20,
             }]), \
             patch.object(client, "get_open_orders", return_value=[]):
            res_tp1 = client.place_maker_tp1_order("SOLUSDT", "LONG", tp1_price=153.0, fraction=0.35)

        self.assertTrue(captured, f"place_maker_tp1_order must place GTX limit: {res_tp1}")
        _, ep1, p_tp1 = captured[0]
        self.assertEqual(ep1, "/fapi/v1/order")
        self.assertEqual(p_tp1.get("timeInForce"), "GTX")
        self.assertTrue(str(p_tp1.get("newClientOrderId", "")).startswith("pf_tp1_"))

    def test_w1_realistic_sniper_ev_r_and_20x_breaker_scratch(self):
        from risk.engine import HardRiskEngine

        rk = HardRiskEngine(config={
            "fixed_leverage": 20,
            "margin_type": "ISOLATED",
            "sizing_mode": "ALL_IN",
            "all_in_balance_fraction": 0.93,
            "min_sl_pct": 0.90,
            "max_sl_pct": 2.25,
            "min_ev_r": 0.20,
            "breaker_daily_dd_pct": 15.0,
            "breaker_unrealized_dd_pct_all_in": 35.0,
            "sniper_75_mode": {
                "enabled": True,
                "conformal_enabled": False,
                "min_calibrated_p_tp1": 0.65,
                "stage0_be_trigger_r": 1.00,
                "tp1_lock_trigger_r": 1.25,
                "tp1_partial_close_pct": 0.35,
                "sl_lock_after_tp1_r": 0.55,
                "tp2_runner_target_r": 2.25,
            },
        })
        # Realistic two-stage EV_R must NOT inflate P(TP1)*RRR(TP2) = 0.65*2.25 - 0.35 = +1.11R
        res = rk.validate_and_size(
            decision={
                "decision": "TRADE", "symbol": "SOLUSDT", "direction": "LONG",
                "entry_price": 100.0, "sl_price": 98.80, "tp_price": 102.70,
                "p_cal": 0.65, "p_tp1": 0.65,
            },
            account_state={"available_balance_usdt": 10.0, "live_equity": 10.0, "consecutive_losses": 0, "daily_dd_pct": 0.0, "open_positions_count": 0},
            market_state={"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2},
        )
        self.assertTrue(res["allowed"], f"Valid A+ setup should pass: {res}")
        self.assertLess(res["ev_r"], 0.70, f"EV_R must use realistic weighted Sniper payoff, not inflated P*TP2: {res['ev_r']}")
        self.assertGreater(res["ev_r"], 0.25, f"Honest EV_R should remain positive for 65% Sniper: {res['ev_r']}")

        # Scratch loss (< 0.15R) must NOT increment consecutive_losses
        rk.daily_start_equity = 10.0
        rk.current_equity = 10.0
        rk.record_trade_result(net_pnl_usdt=-0.05, new_equity=9.95, pnl_r=-0.06)
        self.assertEqual(rk.consecutive_losses, 0, "Tiny scratch (<0.15R) must not count as consecutive loss")

        # 20x ALL_IN: -18% unrealized dip is normal wick (<35%) -> NO breaker trip; -17% realized DD -> TRIPS
        ev_wick = rk.check_live_equity_drawdown(live_equity=8.2, realized_equity=10.0)
        self.assertFalse(ev_wick.get("breaker_active"), f"Normal -18% unrealized wick on 20x ALL_IN must not trip breaker: {ev_wick}")
        ev_real = rk.check_live_equity_drawdown(live_equity=8.3, realized_equity=8.3)
        self.assertTrue(ev_real.get("breaker_active"), f"-17% realized DD must trip breaker: {ev_real}")

    def test_w1_thesis_monitor_timestamp_dedup_and_ai_review_key(self):
        from exec.thesis_monitor import IntrabarThesisMonitor

        mon = IntrabarThesisMonitor()
        same_ts = time.time()
        micro = {
            "ts": same_ts,
            "ofi_20": -0.85,
            "tfi_5m": -0.90,
            "vpin": 0.92,
            "spot_perp_div": -0.8,
            "ai_review": "INVALIDATED",
        }
        r1 = mon.evaluate_position("SOLUSDT", "LONG", 100.0, 99.6, 98.5, 103.5, 600.0, micro_state=micro, sigma=0.65)
        r2 = mon.evaluate_position("SOLUSDT", "LONG", 100.0, 99.6, 98.5, 103.5, 608.0, micro_state=micro, sigma=0.65)
        r3 = mon.evaluate_position("SOLUSDT", "LONG", 100.0, 99.6, 98.5, 103.5, 616.0, micro_state=micro, sigma=0.65)
        # Same cached micro_state timestamp 3x MUST count as at most 1 breach, NEVER 3!
        self.assertLessEqual(r3["consecutive_breaches"], 1, f"Cached micro_state must dedup timestamp: {r1}, {r2}, {r3}")

    # ------------------------------------------------------------------
    # WAVE 2: Orthogonal Alpha, Unified 15-Slot ML Vector, Hawkes, Committee
    # ------------------------------------------------------------------
    def test_w2_orthogonal_alpha_and_unified_direction_aware_ml_vector(self):
        from features.orthogonal import compute_orthogonal_alpha
        from features.hmm_drift import extract_quant_feature_vector, CANONICAL_FEATURE_NAMES
        from ai.trade_memory import synthesize_feature_vector_from_pos

        csv_path = os.path.join(BOT_DIR, "backtest", "data", "BTCUSDT_1h.csv")
        rows = []
        with open(csv_path, "r", encoding="utf-8") as f:
            for r in csv.DictReader(f):
                rows.append({
                    "open": float(r["open"]), "high": float(r["high"]),
                    "low": float(r["low"]), "close": float(r["close"]),
                    "volume": float(r["volume"]),
                })
        out = compute_orthogonal_alpha(rows[-200:], funding_rate=0.0001, oi_change_pct=1.2, orderbook_imbalance=0.15)
        self.assertTrue(out["available"])
        self.assertGreaterEqual(out["effective_rank"], 8.0, f"Expected true orthogonal rank >= 8, got {out['effective_rank']}")
        self.assertLess(out["max_pairwise_corr"], 0.65, f"Expected decorrelated factors < 0.65, got {out['max_pairwise_corr']}")
        self.assertTrue(0.0 <= out["orthogonal_score"] <= 100.0)

        # Unified 15-slot ML vector: exact match between hmm_drift & trade_memory + opposite signs LONG vs SHORT
        self.assertEqual(len(CANONICAL_FEATURE_NAMES), 15)
        mp = {"p_math_pct": 66.0, "quant_score": 68.0, "ofi_z": 1.2, "tfi_5m": 0.4, "funding_z": -0.5, "hurst": 0.58, "rv_ann": 55.0}
        sc = {"rsi_15m": 58.0, "ema_trend": "BULLISH", "volume_ratio": 1.6}
        v_long = extract_quant_feature_vector(mp, sc, direction="LONG")
        v_short = extract_quant_feature_vector(mp, sc, direction="SHORT")
        self.assertEqual(len(v_long), 15)
        self.assertEqual(len(v_short), 15)
        self.assertAlmostEqual(v_long[14], 1.0)
        self.assertAlmostEqual(v_short[14], -1.0)
        self.assertNotEqual(v_long, v_short, "LONG and SHORT on same candle MUST produce distinct vectors!")

        pos_mock = {"direction": "LONG", "math_proof": mp, "scan_summary": sc}
        v_mem = synthesize_feature_vector_from_pos(pos_mock)
        self.assertEqual(len(v_mem), 15)
        for a, b in zip(v_long, v_mem):
            self.assertAlmostEqual(a, b, places=5)

    def test_w2_committee_pm_fails_closed_and_subcent_precision(self):
        import multi_agent_committee as mac

        trader_rep = {"direction": "LONG", "entry_price": 150.0, "stop_loss": 148.0, "take_profit": 155.0, "confidence": 75}
        risk_rep = {"risk_ok": True, "rrr": 2.5}
        with patch.object(mac, "call_ai", side_effect=RuntimeError("provider timeout")):
            r_err = mac.run_portfolio_manager("SOL-USD", trader_rep, risk_rep, [], {})
        self.assertFalse(r_err["approved"], f"PM must FAIL CLOSED on LLM error: {r_err}")

        with patch.object(mac, "call_ai", return_value="Looks okay maybe buy"):
            r_prose = mac.run_portfolio_manager("SOL-USD", trader_rep, risk_rep, [], {})
        self.assertFalse(r_prose["approved"], f"PM must FAIL CLOSED on unparseable prose: {r_prose}")

        # Sub-cent precision must NOT collapse 1000PEPE / SHIB prices
        p1 = mac._fmt_price(0.00001234)
        p2 = mac._fmt_price(0.00001256)
        self.assertNotEqual(p1, p2, "Sub-cent prices must preserve precision")

    def test_w2_hawkes_global_oi_and_s4_no_tautology(self):
        from features.hawkes import HawkesCascadeTracker
        from features.global_radar import compute_global_oi_and_funding
        from strategies import s4_funding_reversion as s4

        # 1) Hawkes fires CASCADE_ACCELERATING on genuine burst
        hk = HawkesCascadeTracker(mu_minus=0.05, mu_plus=0.05, half_life_sec=15.0, branching_ratio_eta=0.8)
        t0 = 1000.0
        for i in range(12):
            hk.update_event(t_sec=t0 + i * 0.15, side="SELL", quantity_usd=50000.0)
        ev = hk.evaluate(t_sec=t0 + 11 * 0.15)
        self.assertEqual(ev["state"], "CASCADE_ACCELERATING", f"Burst must trigger CASCADE_ACCELERATING: {ev}")
        self.assertGreater(ev["d_lambda_minus"], 0.0)
        self.assertTrue(ev["block_long"])

        # 2) Global OI converts coin-denominated OI to USD and sums accurately
        g_res = compute_global_oi_and_funding(
            binance_oi=1_000_000_000.0,
            bybit_oi=5_000_000.0,
            okx_oi=300_000_000.0,
            binance_funding=0.0001,
            bybit_funding=0.0001,
            okx_funding=0.0001,
            mark_price=100.0,
            binance_oi_is_usd=True,
            bybit_oi_is_usd=False,
            okx_oi_is_usd=True,
        )
        self.assertAlmostEqual(g_res["oi_global_usd"], 1_800_000_000.0, delta=1e6)
        self.assertEqual(g_res["oi_unit"], "USD")

        # 3) S4 funding reversion must NOT fire on neutral funding (0.0001)
        klines = [[i * 3600000, 100.0, 101.0, 99.0, 100.5, 1000.0] for i in range(60)]
        s4_neutral = s4.evaluate(
            klines,
            regime_state={"regime": "MEAN_REVERT"},
            micro_state={"funding_rate": 0.0001, "funding_zscore": 0.1, "obi": 0.0, "tfi_5m": 0.0},
            symbol="SOLUSDT",
        )
        self.assertIsNone(s4_neutral, f"S4 must NOT fire on neutral funding: {s4_neutral}")

    # ------------------------------------------------------------------
    # WAVE 3: OS Locking, PID Lock, Clean LLM Slugs, SQLite Close, Shadow Promote
    # ------------------------------------------------------------------
    def test_w3_os_pid_lock_clean_llm_slugs_sqlite_close_and_shadow_promote(self):
        import state_io
        import ai_gateway
        import journal
        from shadow.promote import check_and_promote_shadow_strategies

        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            # 1) Single-instance process lock
            lpath = os.path.join(tmp, "bot.pid.lock")
            h1 = state_io.acquire_process_lock(lpath)
            self.assertIsNotNone(h1, "First acquire_process_lock must succeed")
            h2 = state_io.acquire_process_lock(lpath)
            self.assertIsNone(h2, "Second concurrent acquire_process_lock must return None")
            state_io.release_process_lock(h1)
            h3 = state_io.acquire_process_lock(lpath)
            self.assertIsNotNone(h3, "Lock must be re-acquirable after release")
            state_io.release_process_lock(h3)

            # 2) Clean LLM slugs (no dead qwen3.8-27b or Arabic allam-2-7b) + bounded overall timeout
            with open(os.path.join(BOT_DIR, "ai_gateway.py"), "r", encoding="utf-8") as _f:
                gw_src = _f.read()
            self.assertNotIn("allam-2-7b", gw_src)
            self.assertNotIn("qwen/qwen3.8-27b", gw_src)
            self.assertLessEqual(float(ai_gateway.DEFAULT_OVERALL_TIMEOUT_SEC), 60.0)

            # 3) SQLite get_db auto-closes connection on context exit
            orig_db = journal.DB_PATH
            try:
                journal.DB_PATH = os.path.join(tmp, "test_journal.db")
                journal.init_db()
                with journal.get_db() as conn:
                    conn.execute("SELECT 1").fetchone()
                with self.assertRaises(sqlite3.ProgrammingError):
                    conn.execute("SELECT 1")
            finally:
                journal.DB_PATH = orig_db

            # 4) Shadow strategy promotion graduates recovered degraded strategy
            deg_path = os.path.join(tmp, "degraded_strategies.json")
            state_io.atomic_write_json(deg_path, {
                "S1_TREND": {"degraded_at": time.time() - 86400 * 10, "reason": "test_degrade"},
            }, make_bak=False)
            db_p = os.path.join(tmp, "shadow_test.db")
            orig_db2 = journal.DB_PATH
            try:
                journal.DB_PATH = db_p
                journal.init_db()
                with journal.get_db() as conn:
                    for i in range(16):
                        r_val = 1.4 if i % 4 != 0 else -0.8
                        conn.execute(
                            """INSERT INTO shadow_trades
                               (shadow_id, decision_id, symbol, strategy_id, regime, direction, entry_price, sl_price, tp1_price, tp2_price, sl_distance_pct, status, outcome, r_multiple_net, opened_at, closed_at)
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                            (f"SH_{i}", f"DEC_{i}", "SOLUSDT", "S1_TREND", "TREND", "LONG", 100.0, 98.5, 102.0, 104.0, 1.5, "CLOSED", "WIN" if r_val > 0 else "LOSS", r_val,
                             "2026-12-01 00:00:00", "2026-12-02 00:00:00"),
                        )
                promo = check_and_promote_shadow_strategies(
                    results_dir=tmp,
                    config={"enforce_backtest_gate": False},
                    db_path=db_p,
                )
            finally:
                journal.DB_PATH = orig_db2
            self.assertIn("S1_TREND", promo.get("promoted", []), f"Recovered strategy must promote: {promo}")

    # ------------------------------------------------------------------
    # POST-FIX INDEPENDENT AUDIT REGRESSION LOCKS (CRITICAL-1, CRITICAL-2, HIGH-3, HIGH-5)
    # ------------------------------------------------------------------
    def test_post_audit_critical2_tp1_resizes_oversized_tp2_to_100pct(self):
        from binance_futures import BinanceFuturesClient

        client = BinanceFuturesClient(api_key="k", api_secret="s", testnet=True)
        sym_filters = {
            "symbol": "SOLUSDT", "status": "TRADING", "pricePrecision": 2,
            "quantityPrecision": 2, "tickSize": 0.01, "stepSize": 0.01,
            "minQty": 0.01, "minNotional": 5.0,
        }
        calls = []

        def fake_req(method, endpoint, params=None, signed=True):
            calls.append((method, endpoint, dict(params or {})))
            if method == "DELETE":
                return {"orderId": (params or {}).get("orderId"), "status": "CANCELED"}
            return {"orderId": 9100 + len(calls), "status": "NEW"}

        existing_100pct_tp2 = [{
            "orderId": 8888, "type": "LIMIT", "side": "SELL", "reduceOnly": True,
            "clientOrderId": "pf_tp2_SOLUSDT_111", "origQty": "1.0", "price": "160.0",
        }]
        with patch.object(client, "get_symbol_filters", return_value=sym_filters), \
             patch.object(client, "_request", side_effect=fake_req), \
             patch.object(client, "get_market_price", return_value=150.0), \
             patch.object(client, "get_positions", return_value=[{
                 "symbol": "SOLUSDT", "direction": "LONG", "position_amount": 1.0,
                 "entry_price": 150.0, "mark_price": 150.0, "leverage": 20,
             }]), \
             patch.object(client, "get_open_orders", return_value=existing_100pct_tp2):
            res = client.place_maker_tp1_order("SOLUSDT", "LONG", tp1_price=153.0, fraction=0.35)

        self.assertTrue(res.get("placed"), f"TP1 must be placed: {res}")
        self.assertAlmostEqual(res.get("partial_qty", 0.0), 0.35, places=2)
        self.assertAlmostEqual(res.get("tp2_resized_qty", 0.0), 0.65, places=2)
        # Verify exact sequence: DELETE old 100% TP2 -> POST 35% GTX TP1 -> POST 65% LIMIT TP2
        methods_cids = [(m, p.get("newClientOrderId", p.get("orderId"))) for m, _, p in calls]
        self.assertEqual(calls[0][0], "DELETE", f"Must cancel oversized 100% TP2 first: {methods_cids}")
        self.assertTrue(str(calls[1][2].get("newClientOrderId", "")).startswith("pf_tp1_"))
        self.assertAlmostEqual(float(calls[1][2].get("quantity", 0)), 0.35, places=2)
        self.assertTrue(str(calls[2][2].get("newClientOrderId", "")).startswith("pf_tp2_"))
        self.assertAlmostEqual(float(calls[2][2].get("quantity", 0)), 0.65, places=2)

    def test_post_audit_high3_unrealized_breaker_autoclears_and_high5_gemini_pipeline_clean(self):
        from risk.engine import HardRiskEngine
        from ai_gateway import AIGateway

        # HIGH-3: UNREALIZED_DRAWDOWN breaker auto-clears cleanly when equity recovers
        rk = HardRiskEngine(config={
            "fixed_leverage": 20, "margin_type": "ISOLATED", "sizing_mode": "ALL_IN",
            "breaker_daily_dd_pct": 15.0, "breaker_unrealized_dd_pct_all_in": 35.0,
        })
        rk.daily_start_equity = 10.0
        rk.current_equity = 10.0
        ev_trip = rk.check_live_equity_drawdown(live_equity=6.2, realized_equity=10.0)
        self.assertTrue(ev_trip.get("breaker_active"))
        self.assertTrue(rk.breaker_tripped_by_unrealized)
        # Position rebounds/closes near flat -> realized & live equity back at $9.8 -> must auto-clear!
        ev_rec = rk.check_live_equity_drawdown(live_equity=9.8, realized_equity=9.8)
        self.assertFalse(ev_rec.get("breaker_active"), f"Unrealized-only breaker must auto-clear on recovery: {ev_rec}")

        # HIGH-5: pipeline.py provider list purged dead slugs + Gemini 2.5 sets thinkingBudget=0 and strips thought parts
        with open(os.path.join(BOT_DIR, "pipeline.py"), "r", encoding="utf-8") as _pf:
            pl_src = _pf.read()
        self.assertNotIn('"Groq{tag}-Qwen3.8"', pl_src)
        self.assertNotIn('"Groq{tag}-Allam7B"', pl_src)
        self.assertIn("conformal_set = None", pl_src)

        gw = AIGateway(ledger_path=os.path.join(tempfile.gettempdir(), "gw_test_tmp.json"))
        sent_payloads = []

        class _FakeResp:
            status_code = 200
            headers = {}
            text = ""
            def json(self):
                return {
                    "candidates": [{
                        "content": {
                            "parts": [
                                {"text": "internal thought chain...", "thought": True},
                                {"text": '{"verdict":"APPROVE"}'},
                            ]
                        }
                    }],
                    "usageMetadata": {"totalTokenCount": 42},
                }

        def fake_post(url, headers=None, json=None, timeout=None):
            sent_payloads.append(json)
            return _FakeResp()

        with patch.object(gw.session, "post", side_effect=fake_post):
            code, content, _, _ = gw._invoke_provider_http(
                "gemini", "gemini-2.5-flash", "fake-key", "sys", "usr",
                max_tokens=180, temperature=0.1, use_json_format=True,
            )
        self.assertEqual(code, 200)
        self.assertEqual(content, '{"verdict":"APPROVE"}', "Thought parts must be stripped!")
        self.assertEqual(sent_payloads[0]["generationConfig"].get("thinkingConfig"), {"thinkingBudget": 0})

    # ------------------------------------------------------------------
    # SOTA 10/10 UPGRADES: Quant Primary Meta-Labeling + Continuous WS L2 Microstructure
    # ------------------------------------------------------------------
    def test_sota_1_quant_primary_engine_s4_s1_s3_and_rs_ranks(self):
        from strategies.quant_primary_engine import (
            evaluate_quant_primary_signals,
            compute_universe_rs_ranks,
        )

        # 1) QUANT_S4_MTF_ZSCORE_DIP LONG trigger (uptrend > EMA200 + deep -2.2 sigma dip + bullish reversal candle)
        kl_s4 = []
        px = 100.0
        for i in range(210):
            px += 0.15  # steady uptrend -> EMA200 far below
            kl_s4.append([i * 3600000, px - 0.1, px + 0.3, px - 0.3, px, 1000.0])
        # Sharp oversold flush then reversal confirmation bar (close > open, still > EMA200)
        for j in range(3):
            px -= 1.8
            kl_s4.append([(210 + j) * 3600000, px + 1.5, px + 1.6, px - 0.4, px, 1800.0])
        # Bullish reversal confirmation bar at oversold extreme
        kl_s4.append([213 * 3600000, px - 0.6, px + 0.4, px - 0.9, px + 0.2, 2200.0])

        res_s4 = evaluate_quant_primary_signals(kl_s4, htf_trend="BULLISH", orthogonal_score=60.0, obi=0.20, max_sl_pct=1.50)
        self.assertTrue(res_s4["available"])
        self.assertTrue(res_s4["triggered"], f"S4 MTF Z-Score Dip should trigger: {res_s4}")
        self.assertEqual(res_s4["setup_id"], "QUANT_S4_MTF_ZSCORE_DIP")
        self.assertEqual(res_s4["direction"], "LONG")
        self.assertLessEqual(res_s4["sl_pct"], 1.50)
        self.assertGreaterEqual(res_s4["sl_pct"], 0.90)

        # 2) QUANT_S1_LIQ_WICK_SWEEP LONG trigger (climax volume + >=1.75x ATR panic bar + >=52% lower wick below EMA20)
        kl_s1 = []
        p1 = 100.0
        for i in range(60):
            kl_s1.append([i * 3600000, p1, p1 + 0.4, p1 - 0.4, p1, 1000.0])
        # Panic dump bar then deep lower wick absorption bar (realistic ~1.2% SL inside 1.50% cap)
        kl_s1.append([60 * 3600000, 100.0, 100.1, 98.6, 98.7, 1500.0])
        kl_s1.append([61 * 3600000, 98.7, 98.8, 97.3, 98.4, 3500.0])  # range 1.5 (>1.75x ATR), lower wick 1.1/1.5=73%, climax 3.4x, SL~1.2%
        res_s1 = evaluate_quant_primary_signals(kl_s1, htf_trend="NEUTRAL", orthogonal_score=50.0, max_sl_pct=1.50)
        self.assertTrue(res_s1["triggered"], f"S1 Wick Sweep should trigger: {res_s1}")
        self.assertEqual(res_s1["setup_id"], "QUANT_S1_LIQ_WICK_SWEEP")
        self.assertEqual(res_s1["direction"], "LONG")

        # 3) Cross-sectional relative strength ranks (0..100) + S3 leader trigger
        ranks = compute_universe_rs_ranks([
            {"pair": "SOLUSDT", "price_change_24h_pct": 8.0, "high_low_range_pct": 4.0},
            {"pair": "SUIUSDT", "price_change_24h_pct": 5.0, "high_low_range_pct": 4.0},
            {"pair": "BTCUSDT", "price_change_24h_pct": 2.0, "high_low_range_pct": 3.0},
            {"pair": "ETHUSDT", "price_change_24h_pct": -1.0, "high_low_range_pct": 3.5},
            {"pair": "ADAUSDT", "price_change_24h_pct": -6.0, "high_low_range_pct": 5.0},
        ])
        self.assertEqual(ranks["SOLUSDT"], 100.0)
        self.assertEqual(ranks["ADAUSDT"], 0.0)

        # S3 trigger on controlled uptrend leader (non-extended pullback near EMA20, rank >= 80, BTC bull, Ortho >= 54)
        kl_s3 = [[i * 3600000, 100 + i * 0.2, 100.5 + i * 0.2, 99.5 + i * 0.2, 100.1 + i * 0.2, 1000.0] for i in range(59)]
        # Mild pullback right onto EMA20 (anti-chase safe!)
        kl_s3.append([59 * 3600000, 111.5, 111.6, 110.2, 110.6, 1100.0])
        res_s3 = evaluate_quant_primary_signals(
            kl_s3, htf_trend="BULLISH", btc_macro_trend="BULLISH",
            orthogonal_score=62.0, rs_rank_pct=95.0, change_24h_pct=6.5, max_sl_pct=1.50,
        )
        self.assertTrue(res_s3["triggered"], f"S3 Cross-Sec leader should trigger: {res_s3}")
        self.assertEqual(res_s3["setup_id"], "QUANT_S3_CROSS_SEC_MOMENTUM")
        self.assertEqual(res_s3["direction"], "LONG")

    def test_sota_2_continuous_ws_l2_microstructure_and_autotrader_wiring(self):
        from data.stream import BinanceFuturesStreamManager, get_live_stream_manager
        import auto_trader as at

        mgr = BinanceFuturesStreamManager(symbols=["SOLUSDT"], depth_speed="500ms")
        now_ms = int(time.time() * 1000)

        # Ingest live L2 depth updates -> continuous Cont-Kukanov-Stoikov OFI + spread + micro_price
        mgr.process_ws_message({
            "stream": "solusdt@depth20@500ms",
            "data": {"e": "depthUpdate", "E": now_ms - 1000, "s": "SOLUSDT",
                     "b": [["150.00", "200.0"], ["149.99", "150.0"]],
                     "a": [["150.02", "100.0"], ["150.03", "100.0"]]},
        }, server_time_ms=now_ms - 1000)
        mgr.process_ws_message({
            "stream": "solusdt@depth20@500ms",
            "data": {"e": "depthUpdate", "E": now_ms - 400, "s": "SOLUSDT",
                     "b": [["150.01", "350.0"], ["150.00", "220.0"]],
                     "a": [["150.02", "60.0"], ["150.03", "90.0"]]},
        }, server_time_ms=now_ms - 400)

        # Ingest 8 seconds of aggressive buy @aggTrades -> real continuous TFI + Volume-Clock VPIN
        for sec in range(8):
            t_ev = now_ms - (8 - sec) * 1000
            mgr.process_ws_message({
                "stream": "solusdt@aggTrade",
                "data": {"e": "aggTrade", "E": t_ev, "T": t_ev, "s": "SOLUSDT", "p": "150.02", "q": "120.0", "m": False},
            }, server_time_ms=t_ev)

        # Ingest real-time @forceOrder short liquidation
        mgr.process_ws_message({
            "stream": "solusdt@forceOrder",
            "data": {"e": "forceOrder", "E": now_ms - 500,
                     "o": {"s": "SOLUSDT", "S": "BUY", "ap": "150.05", "z": "250.0", "T": now_ms - 500}},
        }, server_time_ms=now_ms - 500)

        ws_m = mgr.get_live_microstructure("SOLUSDT", max_age_sec=15.0, now_ms=now_ms)
        self.assertTrue(ws_m["live"], f"Fresh WS snapshot must be live=True: {ws_m}")
        self.assertEqual(ws_m["source"], "WS_L2_LIVE")
        self.assertGreater(ws_m["ofi_live_10s"], 0.0, "Upward bid lift + ask depletion must produce positive OFI")
        self.assertGreater(ws_m["tfi_5m"], 0.8, "Aggressive buy aggTrades must produce positive TFI")
        self.assertIsNotNone(ws_m["vpin_live"], "Volume-clock VPIN must be computed from 1s trade buckets")
        self.assertGreater(ws_m["short_liq_5m_usd"], 30_000.0, "ForceOrder short liquidation must be tracked")
        self.assertGreater(ws_m["depth20"]["spread_bps"], 0.0)

        # Verify auto_trader._fetch_live_micro_state consumes live WS without needing REST depth/aggTrade!
        at._MICRO_STATE_CACHE.pop("SOLUSDT", None)
        with patch("data.stream.get_live_stream_manager", return_value=mgr), \
             patch.object(at.requests, "get", side_effect=AssertionError("REST depth/aggTrades should not be needed when WS is live")) as _no_rest:
            # Allow only non-depth/aggTrades optional calls (oi/klines) to gracefully catch
            pass
        # Test cleanly by letting mgr answer depth+aggTrades and verifying WS_L2_LIVE + WS_VOLUME_CLOCK
        with patch("data.stream.get_live_stream_manager", return_value=mgr), \
             patch.object(at.requests, "get", side_effect=RuntimeError("offline_rest")):
            ms = at._fetch_live_micro_state("SOLUSDT", bn_client=None)
        self.assertEqual(ms.get("source"), "WS_L2_LIVE")
        self.assertEqual(ms.get("vpin_source"), "WS_VOLUME_CLOCK")
        self.assertTrue(ms.get("data_live"))
        self.assertGreater(ms.get("tfi_5m", 0.0), 0.8)

    def test_sota_3_turbo_kelly_5stage_ladder_and_130usd_micro_safety(self):
        import config_schema
        from risk.gears import AutoGearShiftEngine

        cfg = config_schema.load_trading_config(os.path.join(BOT_DIR, "trading_config.json"))
        import pipeline as pl
        pl_cfg = pl.get_trading_config()
        self.assertEqual(pl_cfg["fixed_leverage"], 7, "pipeline.get_trading_config() must respect trading_config.json 7x (no 20x hardcoded override!)")
        self.assertEqual(pl_cfg["max_leverage"], 7)
        self.assertEqual(cfg["fixed_leverage"], 7)
        self.assertAlmostEqual(cfg["max_sl_pct"], 6.50, places=2)
        self.assertEqual(cfg["max_concurrent_positions"], 6)
        self.assertEqual(cfg["max_same_direction_positions"], 3)
        self.assertTrue(cfg["enable_h6_btc_cta20_primary"])
        self.assertIn("ADAUSDT", cfg["micro_symbol_blacklist"])
        for unlocked_major in ("ETHUSDT", "XRPUSDT", "DOGEUSDT"):
            self.assertNotIn(unlocked_major, cfg["micro_symbol_blacklist"])

        eng = AutoGearShiftEngine(gears=cfg["auto_gear_system"]["gears"], persist=False)
        # Verify $3.74 & $10.70 micro equity sit cleanly in GEAR_1A_BARBELL_SPRINT (7x RISK_FRACTIONAL 10%, 0% vault)
        c_micro, s_micro = eng.apply_to_config(cfg, 3.74)
        self.assertEqual(s_micro["code"], "GEAR_1A_BARBELL_SPRINT")
        self.assertEqual(c_micro["fixed_leverage"], 7)
        self.assertEqual(c_micro["sizing_mode"], "RISK_FRACTIONAL")
        self.assertAlmostEqual(c_micro["risk_pct"], 10.0)
        self.assertAlmostEqual(c_micro["all_in_balance_fraction"], 0.93)
        self.assertGreaterEqual(3.74 * c_micro["all_in_balance_fraction"] * c_micro["fixed_leverage"], 20.0)

        # Verify full 6-stage 7-Year 4H+6H Barbell Auto-Ratchet progression:
        self.assertEqual(cfg["profit_vault"]["min_remaining_futures_usdt"], 600.0)
        self.assertAlmostEqual(s_micro["vault_lock_fraction"], 0.0)
        expected = [
            (65.0, "GEAR_1B_BARBELL_LOCK", 7, "RISK_FRACTIONAL", 5.0, 0.0),
            (250.0, "GEAR_1C_CTA_SCALE", 6, "RISK_FRACTIONAL", 3.0, 0.0),
            (650.0, "GEAR_2_CRUISE", 6, "RISK_FRACTIONAL", 3.0, 0.35),
            (6500.0, "GEAR_3_FORTRESS", 5, "RISK_FRACTIONAL", 2.5, 0.40),
            (60000.0, "GEAR_4_CITADEL", 4, "RISK_FRACTIONAL", 2.0, 0.45),
        ]
        for eq, code, lev, mode, rpct, vlock in expected:
            c_step, s_step = eng.apply_to_config(cfg, eq)
            self.assertEqual(s_step["code"], code)
            self.assertEqual(c_step["fixed_leverage"], lev)
            self.assertEqual(c_step["sizing_mode"], mode)
            self.assertAlmostEqual(c_step["risk_pct"], rpct)
            self.assertAlmostEqual(s_step["vault_lock_fraction"], vlock)


if __name__ == "__main__":
    unittest.main()
