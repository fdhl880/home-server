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

    def test_h6_btc_regime_cta20_pure_6h_long_short_and_btc_guard(self):
        from strategies.quant_primary_engine import evaluate_quant_primary_signals

        bars6_l = self._build_4h_bars("LONG", squeeze=False, taker_ratio=0.50)
        res6_l = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=None, klines_6h=bars6_l, min_sl_pct=0.90, max_sl_pct=6.50,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h6_btc_cta20=True, btc_6h_above_ema200=True, h6_tp2_r=4.00, h6_max_hold_hours=360.0,
        )
        self.assertTrue(res6_l["triggered"], f"Expected H6 BTC CTA20 LONG: {res6_l}")
        self.assertEqual(res6_l["setup_id"], "QUANT_H6_BTC_REGIME_CTA20")
        self.assertEqual(res6_l["direction"], "LONG")
        self.assertTrue(res6_l["is_breakout_setup"])
        self.assertGreaterEqual(res6_l["sl_pct"], 1.50)
        self.assertLessEqual(res6_l["sl_pct"], 6.50)
        self.assertAlmostEqual(res6_l["target_tp2_r"], 4.00, places=2)
        self.assertAlmostEqual(res6_l["max_hold_hours"], 360.0, places=1)

        bars6_s = self._build_4h_bars("SHORT", squeeze=False, taker_ratio=0.50)
        res6_s = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=None, klines_6h=bars6_s, min_sl_pct=0.90, max_sl_pct=6.50,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h6_btc_cta20=True, btc_6h_above_ema200=False,
        )
        self.assertTrue(res6_s["triggered"], f"Expected H6 BTC CTA20 SHORT: {res6_s}")
        self.assertEqual(res6_s["setup_id"], "QUANT_H6_BTC_REGIME_CTA20")
        self.assertEqual(res6_s["direction"], "SHORT")

        # Misaligned BTC 6H regime must block SHORT
        res6_blk = evaluate_quant_primary_signals(
            klines_1h=None, klines_4h=None, klines_6h=bars6_s, min_sl_pct=0.90, max_sl_pct=6.50,
            allow_s4_zscore=False, allow_legacy_wyckoff=False, allow_s3_momentum=False,
            allow_h6_btc_cta20=True, btc_6h_above_ema200=True,
        )
        self.assertFalse(res6_blk["triggered"])

    def test_hard_risk_engine_7x_barbell_650sl_liq_ratio_and_shadow_threshold(self):
        import config_schema
        from risk.engine import HardRiskEngine

        cfg = config_schema.load_trading_config()
        eng = HardRiskEngine(config=cfg)
        dec = {
            "decision": "TRADE", "symbol": "ETHUSDT", "direction": "LONG",
            "entry_price": 3000.0, "sl_price": 2805.0, "tp_price": 3780.0,  # widest 6.50% 6H SL, 4.0R TP
            "target_tp2_r": 4.0, "p_cal": 0.72, "p_hybrid": 0.72, "conformal_set": ["WIN"],
        }
        mkt = {"min_notional": 5.0, "step_size": 0.001, "min_qty": 0.001, "quantity_precision": 3}

        # $3.74 & $10.70 at 7x Isolated RISK_FRACTIONAL -> 6.50% SL clears liq_to_sl_ratio >= 2.0 (~2.14x)!
        ok_374 = eng.validate_and_size(dec, {"available_balance_usdt": 3.74, "live_equity": 3.74, "realized_equity": 3.74}, mkt)
        self.assertTrue(ok_374["allowed"], f"Expected $3.74 micro bridge allowed at 7x: {ok_374}")
        self.assertGreaterEqual(ok_374["notional_usdt"], 5.0)
        self.assertGreaterEqual(ok_374["liq_to_sl_ratio"], 2.0)

        ok_1070 = eng.validate_and_size(dec, {"available_balance_usdt": 10.70, "live_equity": 10.70, "realized_equity": 10.70}, mkt)
        self.assertTrue(ok_1070["allowed"], f"Expected $10.70 Barbell sprint allowed at 7x: {ok_1070}")
        self.assertGreaterEqual(ok_1070["liq_to_sl_ratio"], 2.0)

        # $0.70 wallet -> too small even at 7x -> cleanly rejects SKIP_MIN_NOTIONAL (hands off to Auto-Shadow!)
        rej_070 = eng.validate_and_size(dec, {"available_balance_usdt": 0.70, "live_equity": 0.70, "realized_equity": 0.70}, mkt)
        self.assertFalse(rej_070["allowed"])
        self.assertEqual(rej_070["reject_reason"], "SKIP_MIN_NOTIONAL")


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

    def test_auto_shadow_6slot_and_virtual_gear_parity(self):
        import auto_trader as at
        import config_schema
        import journal

        live_cfg = config_schema.load_trading_config()
        self.assertEqual(live_cfg["max_concurrent_positions"], 6)
        self.assertEqual(live_cfg["max_same_direction_positions"], 3)
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            db = os.path.join(tmp, "j6.db")
            journal.init_db(db)
            orig_get_db = journal.get_db
            journal.get_db = lambda path=None: orig_get_db(db)
            orig_tg = at.send_telegram
            sent = []
            at.send_telegram = lambda *a, **k: sent.append(a[0] if a else "")
            try:
                import shadow.engine as se_mod
                orig_init = se_mod.ShadowEngine.__init__
                se_mod.ShadowEngine.__init__ = lambda self, db_path=None, leverage=20, mmr=0.004: orig_init(self, db_path=db, leverage=leverage, mmr=mmr)
                # 3 LONG + 3 SHORT allowed = 6 total; 4th LONG blocked!
                for idx in range(3):
                    s_l = {
                        "symbol": f"L{idx}-USD", "binance_pair": f"L{idx}USDT", "direction": "LONG",
                        "entry_price": 10.0, "stop_loss": 9.5, "take_profit_1": 10.75, "take_profit_2": 12.0,
                        "quant_primary_id": "QUANT_H6_BTC_REGIME_CTA20", "max_hold_hours": 360.0,
                    }
                    self.assertTrue(at.register_auto_shadow_trade(s_l, "low_bal", live_cfg))
                # 4th LONG blocked by max_same_direction_positions=3
                s_l4 = {
                    "symbol": "L3-USD", "binance_pair": "L3USDT", "direction": "LONG",
                    "entry_price": 10.0, "stop_loss": 9.5, "take_profit_1": 10.75, "take_profit_2": 12.0,
                    "quant_primary_id": "QUANT_H4_OFI_BREAKOUT",
                }
                self.assertIsNone(at.register_auto_shadow_trade(s_l4, "low_bal", live_cfg))
                # 3 SHORTs succeed (total = 6/6)
                for idx in range(3):
                    s_s = {
                        "symbol": f"S{idx}-USD", "binance_pair": f"S{idx}USDT", "direction": "SHORT",
                        "entry_price": 10.0, "stop_loss": 10.5, "take_profit_1": 9.25, "take_profit_2": 8.0,
                        "quant_primary_id": "QUANT_H4_SQUEEZE_BREAKOUT", "max_hold_hours": 240.0,
                    }
                    self.assertTrue(at.register_auto_shadow_trade(s_s, "low_bal", live_cfg))
                # Virtual $100 equity resolves Gear 2 (5.0% risk = $5.00/1R) in Telegram alert & DB features!
                self.assertTrue(any("Risk 5.0%" in msg for msg in sent), f"Expected Gear-2 5.0% virtual risk in {sent}")
                with journal.get_db() as conn:
                    r0 = conn.execute("SELECT vertical_barrier_bars FROM shadow_trades WHERE symbol='L0-USD'").fetchone()
                    self.assertEqual(int(r0["vertical_barrier_bars"]), 360 * 4)
            finally:
                se_mod.ShadowEngine.__init__ = orig_init
                journal.get_db = orig_get_db
                at.send_telegram = orig_tg


if __name__ == "__main__":
    unittest.main()
