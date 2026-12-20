"""
Pyrofuel v7.1 Institutional Anti-Decay, Black-Swan Shock & CPPI Drawdown Shield tests.
100% offline, deterministic, isolated in TemporaryDirectory (zero live exchange calls).
"""
import contextlib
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


class TestInstitutionalShieldsV71(unittest.TestCase):
    def test_cppi_damper_tiers_and_hysteresis(self):
        from risk.shields import evaluate_cppi_drawdown_damper

        with tempfile.TemporaryDirectory() as tmp:
            sp = os.path.join(tmp, "shield_state.json")

            # 1. Healthy equity at HWM -> full 1.00x sprint speed
            r0 = evaluate_cppi_drawdown_damper(100.0, 100.0, 10.0, state_path=sp, persist=True)
            self.assertFalse(r0["active"])
            self.assertEqual(r0["tier"], "NORMAL")
            self.assertAlmostEqual(r0["effective_risk_pct"], 10.0, places=3)

            # 2. Drawdown -16% (>= 15% Tier-1) -> halved to 0.50x (5.0%)
            r1 = evaluate_cppi_drawdown_damper(84.0, 100.0, 10.0, state_path=sp, persist=True)
            self.assertTrue(r1["active"])
            self.assertEqual(r1["tier"], "TIER_1_HALF_RISK")
            self.assertAlmostEqual(r1["multiplier"], 0.50, places=3)
            self.assertAlmostEqual(r1["effective_risk_pct"], 5.0, places=3)

            # 3. Partial rebound to -12% DD (between 10% and 15%) -> hysteresis holds Tier-1
            r2 = evaluate_cppi_drawdown_damper(88.0, 100.0, 10.0, state_path=sp, persist=True)
            self.assertTrue(r2["active"])
            self.assertEqual(r2["tier"], "TIER_1_RECOVERY_HOLD")
            self.assertAlmostEqual(r2["effective_risk_pct"], 5.0, places=3)

            # 4. Severe drawdown -32% (>= 30% Tier-2) -> survival 0.35x (3.5%)
            r3 = evaluate_cppi_drawdown_damper(68.0, 100.0, 10.0, state_path=sp, persist=True)
            self.assertTrue(r3["active"])
            self.assertEqual(r3["tier"], "TIER_2_SURVIVAL")
            self.assertAlmostEqual(r3["multiplier"], 0.35, places=3)
            self.assertAlmostEqual(r3["effective_risk_pct"], 3.5, places=3)

            # 5. Full recovery to -8% DD (< 10% hysteresis threshold) -> returns to NORMAL 1.00x
            r4 = evaluate_cppi_drawdown_damper(92.0, 100.0, 10.0, state_path=sp, persist=True)
            self.assertFalse(r4["active"])
            self.assertEqual(r4["tier"], "NORMAL")
            self.assertAlmostEqual(r4["effective_risk_pct"], 10.0, places=3)

    def test_portfolio_open_risk_cap_and_be_free_roll(self):
        from risk.shields import evaluate_portfolio_open_risk_cap

        # Equity = $100; 2 open positions each risking $8 (8% each -> 16% total vs 22% cap)
        pos_a = {"direction": "LONG", "entry_price": 100.0, "stop_loss": 96.0, "quantity": 2.0}   # $200 * 4% = $8
        pos_b = {"direction": "SHORT", "entry_price": 50.0, "stop_loss": 52.0, "quantity": 4.0}   # $200 * 4% = $8
        pos_c = {"direction": "LONG", "entry_price": 10.0, "stop_loss": 9.45, "quantity": 10.0}   # $100 * 5.5% = $5.50

        # 16% open risk -> 6% remaining out of 22% cap; proposed 10% gets capped to 6.0%
        c1 = evaluate_portfolio_open_risk_cap([pos_a, pos_b], 100.0, 10.0)
        self.assertTrue(c1["allowed"])
        self.assertTrue(c1["capped"])
        self.assertAlmostEqual(c1["existing_open_risk_pct"], 16.0, places=1)
        self.assertAlmostEqual(c1["effective_risk_pct"], 6.0, places=2)

        # 21.5% open risk -> only 0.5% (< 1.0%) remaining -> REJECTED
        c2 = evaluate_portfolio_open_risk_cap([pos_a, pos_b, pos_c], 100.0, 10.0)
        self.assertFalse(c2["allowed"])
        self.assertIn("REJECT_MAX_PORTFOLIO_OPEN_RISK", c2["reason"])

        # Move SL on pos_a & pos_b to breakeven/profit -> their open risk becomes 0%!
        pos_a_be = {**pos_a, "stop_loss": 100.5}
        pos_b_be = {**pos_b, "stop_loss": 49.5}
        c3 = evaluate_portfolio_open_risk_cap([pos_a_be, pos_b_be, pos_c], 100.0, 10.0)
        self.assertTrue(c3["allowed"])
        self.assertFalse(c3["capped"])
        self.assertAlmostEqual(c3["existing_open_risk_pct"], 5.5, places=1)
        self.assertAlmostEqual(c3["effective_risk_pct"], 10.0, places=2)

    def test_hard_risk_engine_honors_effective_risk_pct(self):
        from risk.engine import HardRiskEngine

        eng = HardRiskEngine(
            config={
                "sizing_mode": "RISK_FRACTIONAL",
                "fractional_risk_pct": 10.0,
                "fixed_leverage": 7,
                "max_sl_pct": 6.5,
                "min_sl_pct": 0.5,
                "min_rrr_net": 1.5,
                "min_calibrated_p": 0.35,
                "require_positive_ev": False,
            }
        )
        dec = {
            "decision": "TRADE",
            "symbol": "SOLUSDT",
            "direction": "LONG",
            "entry_price": 100.0,
            "sl_price": 96.0,
            "tp_price": 112.0,
            "p_cal": 0.78,
            "p_tp1": 0.78,
            "p_hybrid": 0.78,
            "ev_r": 0.65,
            "conformal_set": ["WIN"],
        }
        mkt = {"min_notional": 5.0, "step_size": 0.01, "min_qty": 0.01, "quantity_precision": 2}
        acct_full = {"available_balance_usdt": 500.0, "live_equity": 500.0, "effective_risk_pct": 10.0}
        acct_half = {"available_balance_usdt": 500.0, "live_equity": 500.0, "effective_risk_pct": 5.0}

        res_full = eng.validate_and_size(dec, acct_full, mkt)
        res_half = eng.validate_and_size(dec, acct_half, mkt)
        self.assertTrue(res_full["allowed"])
        self.assertTrue(res_half["allowed"])
        self.assertAlmostEqual(res_full["effective_risk_pct"], 10.0, places=2)
        self.assertAlmostEqual(res_half["effective_risk_pct"], 5.0, places=2)
        self.assertAlmostEqual(res_half["notional_usdt"] / res_full["notional_usdt"], 0.50, delta=0.03)

    def test_btc_black_swan_shock_trigger_expiry_and_auto_trader_block(self):
        import auto_trader as at
        from risk.shields import evaluate_btc_black_swan_shock

        with tempfile.TemporaryDirectory() as tmp:
            sp = os.path.join(tmp, "shield_state.json")
            t0 = 1_800_000_000.0

            # Normal calm BTC -> inactive
            r0 = evaluate_btc_black_swan_shock(0.8, 1.2, state_path=sp, now_ts=t0, persist=True)
            self.assertFalse(r0["active"])

            # Flash crash -3.4% in 15m -> triggers 4h freeze
            r1 = evaluate_btc_black_swan_shock(-3.4, -2.1, state_path=sp, now_ts=t0, persist=True)
            self.assertTrue(r1["active"])
            self.assertTrue(r1["triggered_now"])
            self.assertAlmostEqual(r1["remaining_min"], 240.0, places=1)

            # 10m later with quiet BTC -> still frozen, no duplicate alert
            r2 = evaluate_btc_black_swan_shock(0.1, 0.2, state_path=sp, now_ts=t0 + 600.0, persist=True)
            self.assertTrue(r2["active"])
            self.assertFalse(r2["triggered_now"])
            self.assertAlmostEqual(r2["remaining_min"], 230.0, places=1)

            # 4h+1m later -> auto-clears cleanly
            r3 = evaluate_btc_black_swan_shock(0.1, 0.2, state_path=sp, now_ts=t0 + 4 * 3600 + 60, persist=True)
            self.assertFalse(r3["active"])

            # Re-trigger live now and verify record_position() hard-blocks entry!
            evaluate_btc_black_swan_shock(-4.0, -5.0, state_path=sp, now_ts=time.time(), persist=True)
            orig_sh = at.SHIELD_STATE_FILE
            orig_brk = at.RISK_BREAKER_FILE
            try:
                at.SHIELD_STATE_FILE = sp
                at.RISK_BREAKER_FILE = os.path.join(tmp, "risk_breaker_state.json")
                with patch.object(at, "get_binance_client", return_value=None):
                    pos = at.record_position({
                        "symbol": "SOL-USD",
                        "binance_pair": "SOLUSDT",
                        "direction": "LONG",
                        "entry_price": 100.0,
                        "stop_loss": 96.0,
                        "take_profit_2": 112.0,
                    })
                self.assertIsNone(pos)
                self.assertIn("Black-Swan Shock Shield", at._LAST_RECORD_POSITION_REASON)
            finally:
                at.SHIELD_STATE_FILE = orig_sh
                at.RISK_BREAKER_FILE = orig_brk

    def test_resmom_dd_auto_pause_unwinds_live_and_resumes(self):
        from strategies.residual_momentum_engine import ResidualMomentumManager

        with tempfile.TemporaryDirectory() as tmp:
            sp = os.path.join(tmp, "resmom_state.json")
            mgr = ResidualMomentumManager(
                config={"residual_momentum_engine": {"enabled": True, "min_live_equity_usdt": 60.0, "dd_pause_pct": 12.0, "dd_resume_pct": 6.0}},
                state_path=sp,
                persist=True,
            )
            # Pre-seed an open shadow position & live leg that suffers a -15% drop on the next rebalance
            mgr.state["shadow_equity_usdt"] = 100.0
            mgr.state["shadow_peak_equity_usdt"] = 100.0
            mgr.state["shadow_positions"] = {
                "SOLUSDT": {"direction": "LONG", "weight": 0.5, "entry_price": 100.0},
                "AVAXUSDT": {"direction": "SHORT", "weight": -0.5, "entry_price": 50.0},
            }
            mgr.state["live_positions"] = {
                "SOLUSDT": {"direction": "LONG", "quantity": 1.0, "entry_price": 100.0},
            }

            fake_bn = MagicMock()
            fake_bn.cancel_all_orders.return_value = {"ok": True}
            fake_bn.close_position.return_value = {"orderId": 999, "status": "FILLED"}

            # Latest prices: SOL dropped -10% (long loses), AVAX rose +10% (short loses) -> gross ret -10% * 3x = -30% (>12% DD!)
            fake_target = {
                "ok": True,
                "longs": ["ETHUSDT"],
                "shorts": ["DOGEUSDT"],
                "weights": {"ETHUSDT": 0.5, "DOGEUSDT": -0.5},
                "latest_prices": {"SOLUSDT": 90.0, "AVAXUSDT": 55.0, "ETHUSDT": 3000.0, "DOGEUSDT": 0.15},
                "metrics": {},
                "universe_count": 20,
            }
            with patch("strategies.residual_momentum_engine.compute_residual_momentum_targets", return_value=fake_target):
                res = mgr.run_rebalance_cycle(
                    klines_by_symbol={"BTCUSDT": {}},
                    live_equity_usdt=150.0,
                    working_equity_usdt=150.0,
                    bn_client=fake_bn,
                    auto_execute_live=True,
                    force=True,
                )

            self.assertTrue(res["ran"])
            self.assertEqual(res["mode"], "DD_PAUSED_SHADOW")
            self.assertTrue(mgr.state["dd_paused_to_shadow"])
            # Live SOLUSDT leg must have been unwound cleanly!
            fake_bn.close_position.assert_called_once()
            self.assertEqual(mgr.state["live_positions"], {})

            # Now simulate shadow recovery back above 94% of peak (DD <= 6%) -> pause clears
            mgr.state["shadow_equity_usdt"] = 95.0
            mgr.state["shadow_positions"] = {
                "ETHUSDT": {"direction": "LONG", "weight": 0.5, "entry_price": 3000.0},
                "DOGEUSDT": {"direction": "SHORT", "weight": -0.5, "entry_price": 0.15},
            }
            st_rec = mgr._mark_shadow_pnl_and_rebalance(
                {
                    "weights": {"ETHUSDT": 0.5, "DOGEUSDT": -0.5},
                    "latest_prices": {"ETHUSDT": 3000.0, "DOGEUSDT": 0.15},
                    "metrics": {},
                },
                now_ts=time.time(),
            )
            self.assertFalse(st_rec["dd_paused_to_shadow"])
            self.assertLessEqual(st_rec["current_dd_pct"], 6.0)

    def test_per_pod_auto_degradation_isolates_only_degraded_pod(self):
        import auto_trader as at
        import journal

        with tempfile.TemporaryDirectory() as tmp:
            orig_res = at.RESULTS_DIR
            orig_deg = at.DEGRADED_STRAT_FILE
            orig_sh = at.SHIELD_STATE_FILE
            orig_db = journal.DB_PATH
            orig_state = dict(at.state)
            try:
                at.RESULTS_DIR = tmp
                at.DEGRADED_STRAT_FILE = os.path.join(tmp, "degraded_strategies.json")
                at.SHIELD_STATE_FILE = os.path.join(tmp, "shield_state.json")
                journal.DB_PATH = os.path.join(tmp, "journal.db")
                journal.init_db(journal.DB_PATH)
                at.state["recent_signals"] = []
                at.state["signals_approved_count"] = 0
                at.state["signals_rejected_count"] = 0

                # Degrade ONLY QUANT_S4_MEAN_REVERSION (NOT sibling pod QUANT_H6_BTC_REGIME_CTA20)
                with open(at.DEGRADED_STRAT_FILE, "w", encoding="utf-8") as f:
                    json.dump({"QUANT_S4_MEAN_REVERSION": {"degraded": True, "reason": "PF=0.60 < 0.80"}}, f)

                def _make_pipe(qp_id):
                    return {
                        "pipeline_id": f"P_{qp_id}",
                        "layer1_scanning": {"h4_trend": "BULLISH", "math_proof": {"quant_primary": {"setup_id": qp_id}}},
                        "layer2_setup": {"setup_name": "QUANT_PRIMARY_SETUP"},
                        "layer3_plan": {"entry_price": 100.0, "stop_loss": 96.0, "take_profit_1": 106.0, "take_profit_2": 112.0},
                        "layer5_final_call": {
                            "status": "APPROVED",
                            "direction": "LONG",
                            "confidence_score": 82,
                            "quant_primary_id": qp_id,
                            "entry_price": 100.0,
                            "stop_loss": 96.0,
                            "take_profit_1": 106.0,
                            "take_profit_2": 112.0,
                            "calibrated_prob": 0.72,
                            "conformal_set": ["WIN"],
                        },
                        "math_proof": {"statistical_regime": "TREND_UP", "quant_primary": {"setup_id": qp_id}},
                    }

                ranked = [{"symbol": "SOL-USD", "pair": "SOLUSDT", "name": "Solana", "tier": "CORE", "opportunity_score": 85}]
                mock_bn = MagicMock()
                mock_bn.get_positions.return_value = []
                btc_ind = {"rsi_14": 52.0, "current_price": 65000.0, "ema_20": 64800.0, "ema_9": 64900.0, "change_4h_pct": 0.4}
                base_cfg = {
                    "committee_enabled": False,
                    "enforce_backtest_gate": False,
                    "max_budget_idr": 0,
                    "max_concurrent_positions": 4,
                    "max_same_direction_positions": 2,
                    "order_type": "MAKER_FIRST_GTX",
                    "sniper_75_mode": {"conformal_enabled": False},
                }

                # 1. Degraded pod QUANT_S4_MEAN_REVERSION -> blocked LIVE + logged as SHADOW_DEMOTED under its exact pod ID
                mock_rec_s4 = MagicMock(return_value=None)
                with patch.object(at, "load_state"), \
                     patch.object(at, "save_state"), \
                     patch.object(at, "sync_control_flags_from_disk", return_value=True), \
                     patch.object(at, "check_wallet_and_position_guard", return_value={"pause_scanning": False, "working_usdt": 100.0, "available_usdt": 100.0}), \
                     patch.object(at, "_get_config", return_value=base_cfg), \
                     patch.object(at, "rank_universe_by_opportunity", return_value=ranked), \
                     patch.object(at, "detect_market_regime", return_value={"regime": "TREND", "trending_pct": 70.0, "sideways_pct": 30.0, "avg_abs_change_24h": 3.2}), \
                     patch.object(at, "_technical_pre_filter", return_value=ranked), \
                     patch.object(at, "get_binance_client", return_value=mock_bn), \
                     patch.object(at, "_get_effective_open_positions", return_value=([], [], None)), \
                     patch.object(at, "run_5_layer_pipeline", return_value=_make_pipe("QUANT_S4_MEAN_REVERSION")), \
                     patch("pipeline.evaluate_strict_sop_checklist", return_value={"all_passed": True, "passed_count": 7, "total_count": 7}), \
                     patch("market_data.get_market_indicators_fast", return_value=btc_ind), \
                     patch.object(at, "get_fx_info", return_value={"usd_idr": 16500}), \
                     patch.object(at, "record_position", mock_rec_s4), \
                     patch.object(at, "send_telegram"):
                    at.run_full_scan_cycle()

                mock_rec_s4.assert_not_called()
                self.assertEqual(at.state["recent_signals"][0]["status"], "STRATEGY_DEMOTED_SHADOW_ONLY")
                with contextlib.closing(journal.get_db(journal.DB_PATH)) as conn:
                    rows = conn.execute("SELECT strategy_id, ai_decision FROM shadow_trades").fetchall()
                self.assertEqual(len(rows), 1)
                self.assertEqual(rows[0]["strategy_id"], "QUANT_S4_MEAN_REVERSION")
                self.assertEqual(rows[0]["ai_decision"], "SHADOW_DEMOTED")

                # 2. Healthy sibling pod QUANT_H6_BTC_REGIME_CTA20 (same generic setup_name!) -> ALLOWED LIVE!
                mock_rec_h6 = MagicMock(return_value={"id": "POS_H6", "binance_synced": True, "order_id": 123, "entry_price": 100.0, "stop_loss": 96.0, "take_profit_1": 106.0, "take_profit_2": 112.0, "position_size_usd": 20.0, "position_size_idr": 330000, "leverage": 7})
                with patch.object(at, "load_state"), \
                     patch.object(at, "save_state"), \
                     patch.object(at, "sync_control_flags_from_disk", return_value=True), \
                     patch.object(at, "check_wallet_and_position_guard", return_value={"pause_scanning": False, "working_usdt": 100.0, "available_usdt": 100.0}), \
                     patch.object(at, "_get_config", return_value=base_cfg), \
                     patch.object(at, "rank_universe_by_opportunity", return_value=ranked), \
                     patch.object(at, "detect_market_regime", return_value={"regime": "TREND", "trending_pct": 70.0, "sideways_pct": 30.0, "avg_abs_change_24h": 3.2}), \
                     patch.object(at, "_technical_pre_filter", return_value=ranked), \
                     patch.object(at, "get_binance_client", return_value=mock_bn), \
                     patch.object(at, "_get_effective_open_positions", return_value=([], [], None)), \
                     patch.object(at, "run_5_layer_pipeline", return_value=_make_pipe("QUANT_H6_BTC_REGIME_CTA20")), \
                     patch("pipeline.evaluate_strict_sop_checklist", return_value={"all_passed": True, "passed_count": 7, "total_count": 7}), \
                     patch("market_data.get_market_indicators_fast", return_value=btc_ind), \
                     patch.object(at, "get_fx_info", return_value={"usd_idr": 16500}), \
                     patch.object(at, "record_position", mock_rec_h6), \
                     patch.object(at, "send_telegram"):
                    at.run_full_scan_cycle()

                mock_rec_h6.assert_called_once()
                self.assertEqual(at.state["recent_signals"][0]["status"], "APPROVED")
            finally:
                at.RESULTS_DIR = orig_res
                at.DEGRADED_STRAT_FILE = orig_deg
                at.SHIELD_STATE_FILE = orig_sh
                journal.DB_PATH = orig_db
                at.state.clear()
                at.state.update(orig_state)

    def test_config_schema_validates_institutional_shields(self):
        import config_schema

        cfg = config_schema.load_trading_config()
        sh = cfg.get("institutional_shields")
        self.assertIsInstance(sh, dict)
        self.assertTrue(sh.get("enabled"))
        self.assertTrue(sh.get("cppi_damper_enabled"))
        self.assertAlmostEqual(float(sh.get("cppi_tier1_dd_pct")), 15.0, places=2)
        self.assertAlmostEqual(float(sh.get("cppi_tier1_mult")), 0.50, places=2)
        self.assertAlmostEqual(float(sh.get("cppi_tier2_dd_pct")), 30.0, places=2)
        self.assertAlmostEqual(float(sh.get("cppi_tier2_mult")), 0.35, places=2)
        self.assertAlmostEqual(float(sh.get("max_portfolio_open_risk_pct")), 22.0, places=2)
        self.assertTrue(sh.get("black_swan_shield_enabled"))
        self.assertAlmostEqual(float(sh.get("black_swan_btc_15m_pct")), 3.0, places=2)
        self.assertAlmostEqual(float(sh.get("black_swan_btc_1h_pct")), 4.5, places=2)
        rm = cfg.get("residual_momentum_engine")
        self.assertIsInstance(rm, dict)
        self.assertAlmostEqual(float(rm.get("dd_pause_pct")), 12.0, places=2)
        self.assertAlmostEqual(float(rm.get("dd_resume_pct")), 6.0, places=2)


if __name__ == "__main__":
    unittest.main(verbosity=2)
