import json
import os
import tempfile
import unittest


class TestShadowLiveParity(unittest.TestCase):
    def _row(self, meta):
        return {
            "direction": "LONG", "entry_price": 100.0, "sl_price": 98.0, "current_sl_price": 98.0,
            "tp1_price": 103.0, "tp2_price": 108.0, "sl_distance_pct": 2.0, "sniper_mode": 1,
            "tp1_hit": 0, "bars_elapsed": 0, "vertical_barrier_bars": 100, "opened_at": 1_000_000,
            "features_json": json.dumps({"_exec_meta": meta}),
        }

    def test_custom_lock_and_partial_honored(self):
        from shadow.engine import ShadowEngine
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            se = ShadowEngine(db_path=os.path.join(tmp, "s.db"), leverage=6)
            res = se.resolve_bar(
                self._row({"sl_lock_r": 0.15, "tp1_partial_weight": 0.0}),
                {"open": 100.0, "high": 103.5, "low": 100.0, "close": 103.0},
            )
            self.assertFalse(res["resolved"])
            self.assertTrue(res["tp1_hit"])
            self.assertAlmostEqual(res["active_sl"], 100.0 + 0.15 * 2.0, places=4)

    def test_legacy_lock_unchanged(self):
        from shadow.engine import ShadowEngine
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            se = ShadowEngine(db_path=os.path.join(tmp, "s.db"), leverage=10)
            res = se.resolve_bar(
                self._row({}),
                {"open": 100.0, "high": 103.5, "low": 100.0, "close": 103.0},
            )
            self.assertAlmostEqual(res["active_sl"], 100.0 + 0.38 * 2.0, places=4)


class TestSentimentRealFearGreed(unittest.TestCase):
    def test_real_fg_overrides_proxy_both_keys(self):
        import multi_agent_committee as mac
        out1 = mac.run_sentiment_analyst("BTC-USD", {"change_24h_pct": 9.0, "fear_greed_index": 12}, use_llm=False)
        self.assertIn("real F&G", json.dumps(out1, default=str))
        self.assertIn("EXTREME_FEAR", json.dumps(out1, default=str))

        out2 = mac.run_sentiment_analyst("BTC-USD", {"change_24h_pct": -9.0, "fear_greed": {"value": 81}}, use_llm=False)
        self.assertIn("real F&G", json.dumps(out2, default=str))
        self.assertIn("EXTREME_BULLISH", json.dumps(out2, default=str))

    def test_proxy_when_missing(self):
        import multi_agent_committee as mac
        out = mac.run_sentiment_analyst("BTC-USD", {"change_24h_pct": 9.0}, use_llm=False)
        self.assertIn("proxy 24h", json.dumps(out, default=str))


class TestSevenYear4HCTAPodsAndSizing(unittest.TestCase):
    @staticmethod
    def _build_4h_bars(direction="LONG", squeeze=False, taker_ratio=0.50):
        """Construct 220 deterministic closed 4H candles with realistic trend, optional squeeze, and final breakout."""
        rows = []
        base = 100.0
        for i in range(219):
            if direction == "LONG":
                # Smooth uptrend above EMA200 with wider swings earlier and tight coil at end if squeeze=True
                trend = base + i * 0.20
                amp = 4.5 if (squeeze and i < 185) else (0.35 if squeeze else 1.2)
                osc = amp if (i % 2 == 0) else -amp
                px = trend + osc
                hi = px + (0.45 if squeeze and i >= 185 else 1.4)
                lo = px - (0.45 if squeeze and i >= 185 else 1.4)
            else:
                trend = 250.0 - i * 0.25
                amp = 4.5 if (squeeze and i < 185) else (0.35 if squeeze else 1.2)
                osc = amp if (i % 2 == 0) else -amp
                px = trend + osc
                hi = px + (0.45 if squeeze and i >= 185 else 1.4)
                lo = px - (0.45 if squeeze and i >= 185 else 1.4)
            rows.append({
                "o": px - 0.1, "h": hi, "l": lo, "c": px,
                "v": 1000.0, "taker_buy_base": 500.0,
            })
        if direction == "LONG":
            prev_hi = max(r["h"] for r in rows[-30:])
            o_last = prev_hi - 0.5
            c_last = prev_hi + 3.0
            rows.append({
                "o": o_last, "h": c_last + 0.3, "l": o_last - 0.2, "c": c_last,
                "v": 1800.0, "taker_buy_base": 1800.0 * taker_ratio,
            })
        else:
            prev_lo = min(r["l"] for r in rows[-30:])
            o_last = prev_lo + 0.5
            c_last = prev_lo - 3.0
            rows.append({
                "o": o_last, "h": o_last + 0.2, "l": c_last - 0.3, "c": c_last,
                "v": 1800.0, "taker_buy_base": 1800.0 * taker_ratio,
            })
        return rows

    def test_h4_ofi_breakout_long_and_short_pure_4h(self):
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        bars_l = self._build_4h_bars("LONG", squeeze=False, taker_ratio=0.63)
        res_l = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_l, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_ofi_brk=True, h4_tp2_r=4.00, h4_max_hold_hours=240.0,
        )
        self.assertTrue(res_l["triggered"], f"Expected H4 OFI LONG: {res_l}")
        self.assertEqual(res_l["setup_id"], "QUANT_H4_OFI_BREAKOUT")
        self.assertEqual(res_l["direction"], "LONG")
        self.assertTrue(res_l["is_breakout_setup"])
        self.assertGreaterEqual(res_l["sl_pct"], 1.50)
        self.assertLessEqual(res_l["sl_pct"], 6.00)
        self.assertAlmostEqual(res_l["target_tp2_r"], 4.00, places=2)
        self.assertAlmostEqual(res_l["max_hold_hours"], 240.0, places=1)

        bars_s = self._build_4h_bars("SHORT", squeeze=False, taker_ratio=0.35)
        res_s = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_s, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_ofi_brk=True,
        )
        self.assertTrue(res_s["triggered"])
        self.assertEqual(res_s["setup_id"], "QUANT_H4_OFI_BREAKOUT")
        self.assertEqual(res_s["direction"], "SHORT")

        # Weak taker flow (0.50) must NOT fire H4 OFI
        bars_weak = self._build_4h_bars("LONG", squeeze=False, taker_ratio=0.50)
        res_w = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_weak, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_ofi_brk=True,
        )
        self.assertFalse(res_w["triggered"])

    def test_h4_squeeze_and_btc_regime_cta30_pods(self):
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        bars_sqz = self._build_4h_bars("LONG", squeeze=True, taker_ratio=0.52)
        res_sqz = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_sqz, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_squeeze=True,
        )
        self.assertTrue(res_sqz["triggered"], f"Expected H4 SQUEEZE LONG: {res_sqz}")
        self.assertEqual(res_sqz["setup_id"], "QUANT_H4_SQUEEZE_BREAKOUT")
        self.assertEqual(res_sqz["direction"], "LONG")

        bars_cta = self._build_4h_bars("SHORT", squeeze=False, taker_ratio=0.50)
        res_cta_ok = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_cta, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_btc_cta30=True, btc_4h_above_ema200=False,
        )
        self.assertTrue(res_cta_ok["triggered"], f"Expected H4 BTC CTA30 SHORT: {res_cta_ok}")
        self.assertEqual(res_cta_ok["setup_id"], "QUANT_H4_BTC_REGIME_CTA30")
        self.assertEqual(res_cta_ok["direction"], "SHORT")

        # Misaligned BTC regime (BTC > 4H EMA200) must block SHORT CTA30
        res_cta_blk = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=bars_cta, min_sl_pct=0.90, max_sl_pct=6.00,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h4_btc_cta30=True, btc_4h_above_ema200=True,
        )
        self.assertFalse(res_cta_blk["triggered"])

    def test_hard_risk_engine_6x_fractional_micro_bridge_and_shadow_threshold(self):
        import config_schema
        from risk.engine import HardRiskEngine

        cfg = config_schema.load_trading_config()
        eng = HardRiskEngine(config=cfg)
        dec = {
            "decision": "TRADE", "symbol": "ETHUSDT", "direction": "LONG",
            "entry_price": 3000.0, "sl_price": 2865.0, "tp_price": 3540.0,  # 4.5% SL, 4.0R TP
            "target_tp2_r": 4.0, "p_cal": 0.72, "p_hybrid": 0.72, "conformal_set": ["WIN"],
        }
        mkt = {"min_notional": 5.0, "step_size": 0.001, "min_qty": 0.001, "quantity_precision": 3}

        # $3.74 micro bridge at 6x RISK_FRACTIONAL -> safely clears $5 minNotional with bounded risk!
        ok_374 = eng.validate_and_size(dec, {"available_balance_usdt": 3.74, "live_equity": 3.74, "realized_equity": 3.74}, mkt)
        self.assertTrue(ok_374["allowed"], f"Expected $3.74 micro bridge allowed at 6x: {ok_374}")
        self.assertGreaterEqual(ok_374["notional_usdt"], 5.0)
        self.assertGreaterEqual(ok_374["liq_to_sl_ratio"], 2.0)

        # $0.80 wallet -> too small even at 6x -> cleanly rejects SKIP_MIN_NOTIONAL (hands off to Auto-Shadow!)
        rej_080 = eng.validate_and_size(dec, {"available_balance_usdt": 0.80, "live_equity": 0.80, "realized_equity": 0.80}, mkt)
        self.assertFalse(rej_080["allowed"])
        self.assertEqual(rej_080["reject_reason"], "SKIP_MIN_NOTIONAL")


class TestAutoShadowLowBalance(unittest.TestCase):
    def test_register_and_caps(self):
        import auto_trader as at
        import journal
        sig = {
            "symbol": "ZZZ-USD", "binance_pair": "ZZZUSDT", "direction": "LONG", "entry_price": 10.0,
            "stop_loss": 9.6, "take_profit_1": 10.6, "take_profit_2": 11.6, "setup_name": "TEST_POD",
            "quant_primary_id": "QUANT_H4_SQUEEZE_BREAKOUT",
        }
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            db = os.path.join(tmp, "j.db")
            journal.init_db(db)
            orig_get_db = journal.get_db
            journal.get_db = lambda path=None: orig_get_db(db)
            orig_tg = at.send_telegram
            sent = []
            at.send_telegram = lambda *a, **k: sent.append(a)
            try:
                import shadow.engine as se_mod
                orig_init = se_mod.ShadowEngine.__init__
                se_mod.ShadowEngine.__init__ = lambda self, db_path=None, leverage=20, mmr=0.004: orig_init(self, db_path=db, leverage=leverage, mmr=mmr)
                cfg = {
                    "auto_shadow_on_low_balance": True, "shadow_virtual_equity_usdt": 100.0, "risk_pct": 3.5,
                    "max_concurrent_positions": 2, "max_same_direction_positions": 1,
                    "fixed_leverage": 6, "sniper_75_mode": {"sl_lock_after_tp1_r": 0.15, "tp1_partial_close_pct": 0.0},
                }
                sid = at.register_auto_shadow_trade(sig, "test", cfg)
                self.assertTrue(sid)
                self.assertEqual(sig.get("_auto_shadow_id"), sid)
                self.assertTrue(sig.get("_shadow_registered"))
                self.assertTrue(sent)
                # Same symbol and same direction both blocked
                self.assertIsNone(at.register_auto_shadow_trade(dict(sig), "dup", cfg))
                sig2 = dict(sig, symbol="YYY-USD", binance_pair="YYYUSDT")
                self.assertIsNone(at.register_auto_shadow_trade(sig2, "same-dir", cfg))
                # Opposite direction allowed (2-Slot 1L+1S!)
                sig_short = dict(sig, symbol="AAA-USD", binance_pair="AAAUSDT", direction="SHORT", stop_loss=10.4, take_profit_1=9.4, take_profit_2=8.4)
                sid_s = at.register_auto_shadow_trade(sig_short, "hedge", cfg)
                self.assertTrue(sid_s)
                # Disabled flag
                self.assertIsNone(
                    at.register_auto_shadow_trade(
                        dict(sig, symbol="Q-USD", binance_pair="QUSDT", direction="SHORT", stop_loss=10.4, take_profit_1=9.4, take_profit_2=8.4),
                        "off", {"auto_shadow_on_low_balance": False},
                    )
                )
            finally:
                se_mod.ShadowEngine.__init__ = orig_init
                journal.get_db = orig_get_db
                at.send_telegram = orig_tg


if __name__ == "__main__":
    unittest.main()
