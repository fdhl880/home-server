import os
import sys
import tempfile
import unittest
from unittest.mock import MagicMock

import numpy as np

BOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BOT_DIR not in sys.path:
    sys.path.insert(0, BOT_DIR)


def _make_synthetic_universe(n_coins=24, n_bars=210, seed=7, shift_day=0):
    """Build deterministic BTCUSDT + n_coins altcoins with known residual drifts."""
    rng = np.random.default_rng(seed)
    base_ts = 1_750_000_000_000 + shift_day * 24 * 3_600_000
    ts = [base_ts + i * 3_600_000 for i in range(n_bars)]

    btc_rets = rng.normal(0.0002, 0.006, size=n_bars)
    btc_c = 60000.0 * np.cumprod(1.0 + btc_rets)
    out = {"BTCUSDT": {"close_times": ts, "closes": btc_c.tolist()}}

    for idx in range(n_coins):
        sym = f"ALT{idx:02d}USDT"
        # Top indices have positive idiosyncratic drift, bottom indices have negative drift
        alpha = ((idx - (n_coins - 1) / 2.0) / n_coins) * 0.0025
        beta = 0.8 + (idx % 5) * 0.2
        noise_vol = 0.004 if (idx % 2 == 0) else 0.008
        r = beta * btc_rets + alpha + rng.normal(0.0, noise_vol, size=n_bars)
        c = (10.0 + idx) * np.cumprod(1.0 + r)
        out[sym] = {"close_times": ts, "closes": c.tolist()}
    return out


class TestResidualMomentumEngine(unittest.TestCase):
    def test_pure_0beta_dollar_neutral_inv_vol_and_rank_buffer(self):
        from strategies.residual_momentum_engine import compute_residual_momentum_targets

        uni = _make_synthetic_universe(n_coins=24, n_bars=210, seed=42)
        res = compute_residual_momentum_targets(
            uni,
            exclude_symbols={"ALT23USDT"},  # simulate Engine #1 CTA holding ALT23USDT
            k_per_side=5,
            exit_rank_buffer=12,
        )
        self.assertTrue(res["ok"], f"Expected OK target: {res}")
        self.assertEqual(len(res["longs"]), 5)
        self.assertEqual(len(res["shorts"]), 5)
        self.assertNotIn("ALT23USDT", res["weights"])
        # Strictly disjoint LONG & SHORT sets
        self.assertEqual(set(res["longs"]) & set(res["shorts"]), set())
        # Strict dollar-neutrality (+0.50 Long / -0.50 Short -> Net 0.00, Gross 1.00)
        long_sum = sum(v for v in res["weights"].values() if v > 0)
        short_sum = sum(v for v in res["weights"].values() if v < 0)
        self.assertAlmostEqual(long_sum, 0.50, places=4)
        self.assertAlmostEqual(short_sum, -0.50, places=4)
        self.assertAlmostEqual(res["net_weight"], 0.0, places=4)
        self.assertAlmostEqual(res["gross_weight"], 1.0, places=4)

        # Rank buffer must retain incumbent longs still inside top-12
        incumbent_long = res["longs"][-1]
        res2 = compute_residual_momentum_targets(
            uni,
            current_longs=[incumbent_long],
            current_shorts=res["shorts"],
            exclude_symbols={"ALT23USDT"},
            k_per_side=5,
            exit_rank_buffer=12,
        )
        self.assertIn(incumbent_long, res2["longs"])

    def test_shadow_mode_multiday_accounting_and_zero_binance_calls(self):
        from strategies.residual_momentum_engine import ResidualMomentumManager

        uni1 = _make_synthetic_universe(n_coins=20, n_bars=210, seed=11, shift_day=0)
        uni2 = _make_synthetic_universe(n_coins=20, n_bars=210, seed=11, shift_day=1)
        # Boost long winners on Day 2 so mark-to-market produces clean positive PnL
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            sp = os.path.join(tmp, "resmom_state.json")
            mgr = ResidualMomentumManager(config={"residual_momentum_engine": {"min_live_equity_usdt": 60.0}}, state_path=sp, persist=True)
            fake_bn = MagicMock()
            alerts = []

            t0 = 1_760_000_000.0
            r1 = mgr.run_rebalance_cycle(
                klines_by_symbol=uni1,
                live_equity_usdt=10.70,  # below $60 -> MUST stay Shadow!
                bn_client=fake_bn,
                auto_execute_live=True,
                now_ts=t0,
                notify_fn=alerts.append,
            )
            self.assertTrue(r1["ran"])
            self.assertEqual(r1["mode"], "SHADOW")
            fake_bn.open_position.assert_not_called()
            self.assertEqual(len(alerts), 1)
            self.assertIn("SHADOW PAPER", alerts[0])

            # 1 hour later -> NOT_DUE
            r_early = mgr.run_rebalance_cycle(klines_by_symbol=uni1, live_equity_usdt=10.70, now_ts=t0 + 3600.0)
            self.assertFalse(r_early["ran"])
            self.assertEqual(r_early["reason"], "NOT_DUE")

            # Push Day 2 prices +5% on held longs, -5% on held shorts
            for s in r1["target"]["longs"]:
                uni2[s]["closes"][-1] = r1["target"]["latest_prices"][s] * 1.05
            for s in r1["target"]["shorts"]:
                uni2[s]["closes"][-1] = r1["target"]["latest_prices"][s] * 0.95

            r2 = mgr.run_rebalance_cycle(
                klines_by_symbol=uni2,
                live_equity_usdt=10.70,
                bn_client=fake_bn,
                auto_execute_live=True,
                now_ts=t0 + 24.5 * 3600.0,
            )
            self.assertTrue(r2["ran"])
            self.assertEqual(r2["mode"], "SHADOW")
            self.assertGreater(r2["shadow"]["new_equity_usdt"], r1["shadow"]["new_equity_usdt"])
            fake_bn.open_position.assert_not_called()

    def test_live_graduation_at_60usd_emergency_sl_and_panic_block(self):
        from strategies.residual_momentum_engine import ResidualMomentumManager, get_resmom_live_symbols, clear_resmom_live_positions

        uni = _make_synthetic_universe(n_coins=20, n_bars=210, seed=19)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            sp = os.path.join(tmp, "resmom_state.json")
            mgr = ResidualMomentumManager(
                config={"residual_momentum_engine": {"min_live_equity_usdt": 60.0, "leverage": 3, "allocation_fraction": 0.35, "emergency_sl_pct": 15.0}},
                state_path=sp,
                persist=True,
            )
            fake_bn = MagicMock()
            fake_bn.get_symbol_filters.return_value = {"minNotional": 5.0, "stepSize": 0.01, "minQty": 0.01}
            fake_bn.get_market_price.side_effect = lambda sym: uni[sym]["closes"][-1]
            fake_bn.format_quantity.side_effect = lambda sym, qty, order_type="MARKET": round(qty, 3)
            fake_bn.format_price.side_effect = lambda sym, px: round(px, 4)
            fake_bn.get_order_book.return_value = {}  # fall back cleanly to MARKET
            fake_bn.open_position.return_value = {"orderId": 1001, "status": "FILLED"}
            fake_bn.set_stop_loss.return_value = {"algoId": 7001}

            # Panic/breaker active even with $100 equity -> MUST stay SHADOW!
            r_blk = mgr.run_rebalance_cycle(
                klines_by_symbol=uni, live_equity_usdt=100.0, working_equity_usdt=100.0,
                bn_client=fake_bn, auto_execute_live=True, panic_or_breaker_active=True, force=True, now_ts=1_760_000_000.0,
            )
            self.assertEqual(r_blk["mode"], "SHADOW")
            fake_bn.open_position.assert_not_called()

            # Clear panic + equity=$100 -> graduates to LIVE, opens 10 legs with 15% emergency SL!
            r_live = mgr.run_rebalance_cycle(
                klines_by_symbol=uni, live_equity_usdt=100.0, working_equity_usdt=100.0,
                bn_client=fake_bn, auto_execute_live=True, panic_or_breaker_active=False, force=True, now_ts=1_760_100_000.0,
            )
            self.assertEqual(r_live["mode"], "LIVE")
            self.assertEqual(r_live["live"]["active_live_count"], 10)
            self.assertEqual(fake_bn.open_position.call_count, 10)
            self.assertEqual(fake_bn.set_stop_loss.call_count, 10)
            live_syms = get_resmom_live_symbols(sp)
            self.assertEqual(len(live_syms), 10)
            # /panic clear removes tracked live positions atomically
            self.assertTrue(clear_resmom_live_positions(sp, reason="TEST_PANIC"))
            self.assertEqual(get_resmom_live_symbols(sp), set())

    def test_engine1_cta_isolation_and_config_schema(self):
        import auto_trader as at
        import config_schema
        from strategies.residual_momentum_engine import ResidualMomentumManager

        cfg = config_schema.load_trading_config()
        rm = cfg["residual_momentum_engine"]
        self.assertTrue(rm["enabled"])
        self.assertTrue(rm["allow_live"])
        self.assertAlmostEqual(rm["min_live_equity_usdt"], 60.0)
        self.assertEqual(rm["k_per_side"], 5)
        self.assertEqual(rm["leverage"], 3)

        # Verify _get_effective_open_positions ignores Engine #2 live legs!
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            orig_res_dir = at.RESULTS_DIR
            at.RESULTS_DIR = tmp
            try:
                sp = os.path.join(tmp, "resmom_state.json")
                mgr = ResidualMomentumManager(config=cfg, state_path=sp, persist=True)
                mgr.state["live_positions"] = {
                    "RESAUSDT": {"direction": "LONG", "quantity": 10.0},
                    "RESBUSDT": {"direction": "SHORT", "quantity": 10.0},
                }
                mgr._save_state()

                fake_bn = MagicMock()
                fake_bn.get_positions.return_value = [
                    {"symbol": "RESAUSDT", "position_amount": 10.0, "direction": "LONG"},
                    {"symbol": "RESBUSDT", "position_amount": -10.0, "direction": "SHORT"},
                    {"symbol": "SOLUSDT", "position_amount": 1.5, "direction": "LONG"},
                ]
                eff, live_act, err = at._get_effective_open_positions([], fake_bn)
                self.assertIsNone(err)
                # Only SOLUSDT (Engine #1 CTA) counted; Engine #2's 2 legs are isolated!
                self.assertEqual([p["symbol"] for p in eff], ["SOLUSDT"])
                self.assertEqual([p["symbol"] for p in live_act], ["SOLUSDT"])
            finally:
                at.RESULTS_DIR = orig_res_dir


if __name__ == "__main__":
    unittest.main()
