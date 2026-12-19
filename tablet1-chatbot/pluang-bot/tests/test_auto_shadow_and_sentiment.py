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
            se = ShadowEngine(db_path=os.path.join(tmp, "s.db"), leverage=10)
            # TP1 (1.5R) touched but not TP2, close above lock -> unresolved, lock moved to +0.15R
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
    def test_real_fg_overrides_proxy(self):
        import multi_agent_committee as mac
        out = mac.run_sentiment_analyst("BTC-USD", {"change_24h_pct": 9.0, "fear_greed_index": 12}, use_llm=False)
        text = json.dumps(out, default=str)
        self.assertIn("real F&G", text)
        self.assertIn("EXTREME_FEAR", text)

    def test_proxy_when_missing(self):
        import multi_agent_committee as mac
        out = mac.run_sentiment_analyst("BTC-USD", {"change_24h_pct": 9.0}, use_llm=False)
        self.assertIn("proxy 24h", json.dumps(out, default=str))


class TestAutoShadowLowBalance(unittest.TestCase):
    def test_register_and_caps(self):
        import auto_trader as at
        import journal
        sig = {"symbol": "ZZZ-USD", "binance_pair": "ZZZUSDT", "direction": "LONG", "entry_price": 10.0,
               "stop_loss": 9.6, "take_profit_1": 10.6, "take_profit_2": 11.6, "setup_name": "TEST_POD"}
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
                cfg = {"auto_shadow_on_low_balance": True, "max_concurrent_positions": 2, "max_same_direction_positions": 1,
                       "fixed_leverage": 8, "sniper_75_mode": {"sl_lock_after_tp1_r": 0.15, "tp1_partial_close_pct": 0.0}}
                sid = at.register_auto_shadow_trade(sig, "test", cfg)
                self.assertTrue(sid)
                self.assertTrue(sent)
                # same symbol and same direction both blocked
                self.assertIsNone(at.register_auto_shadow_trade(sig, "dup", cfg))
                sig2 = dict(sig, symbol="YYY-USD", binance_pair="YYYUSDT")
                self.assertIsNone(at.register_auto_shadow_trade(sig2, "same-dir", cfg))
                # disabled flag
                self.assertIsNone(at.register_auto_shadow_trade(dict(sig, symbol="Q-USD", binance_pair="QUSDT", direction="SHORT", stop_loss=10.4, take_profit_1=9.4, take_profit_2=8.4),
                                                                "off", {"auto_shadow_on_low_balance": False}))
            finally:
                se_mod.ShadowEngine.__init__ = orig_init
                journal.get_db = orig_get_db
                at.send_telegram = orig_tg


if __name__ == "__main__":
    unittest.main()
