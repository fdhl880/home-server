"""
KazePlay Automated End-to-End Test Suite (100% offline & isolated in TemporaryDirectory).
Verifies:
  1. Indonesia Event-Aware Calendar Engine (2026-2027 seasonal hero detection)
  2. Strict Ad Moderation Guard (blocks judol/slot obfuscation, scam, phishing; passes legit ads)
  3. Digital Product Factory (valid OOXML .pptx + SVG IG/Poster ZIP + Pillow 1080x1080 PNG)
  4. Tripay HMAC-SHA256 webhook security + Mayar payment.received webhook + Order Reconciliation Worker
  5. Full Web Storefront & Self-Serve Paid Promote checkout -> payment -> ZIP download & live Web Banner
  6. Crash-safe online SQLite backup (`create_consistent_backup`)
"""
import hashlib
import hmac
import json
import os
import sys
import tempfile
import unittest
import zipfile
from datetime import date
from unittest.mock import patch

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)


class TestKazePlayPlatform(unittest.TestCase):
    def test_event_calendar_detects_upcoming_indonesian_events(self):
        from core.events import get_active_event

        ev_dec = get_active_event(date(2026, 12, 20))
        self.assertEqual(ev_dec["event_id"], "NEWYEAR_2027")
        self.assertEqual(ev_dec["days_left"], 12)
        self.assertTrue(ev_dec["is_peak_window"])

        ev_aug = get_active_event(date(2027, 8, 1))
        self.assertEqual(ev_aug["event_id"], "MERDEKA_82")
        self.assertEqual(ev_aug["promo_code"], "MERDEKA82")

    def test_ad_moderation_blocks_judol_and_passes_legit_ads(self):
        from core.moderation import moderate_ad_submission

        bad1 = moderate_ad_submission("Promo S.L.O.T G.A.C.O.R", "Daftar sekarang depo 10k maxwin tiap hari!", "https://example.com")
        self.assertFalse(bad1["approved"])

        bad2 = moderate_ad_submission("Jual Akun", "Link phishing gratis", "ftp://bad-url")
        self.assertFalse(bad2["approved"])

        good = moderate_ad_submission(
            "Open Registration Turnamen MLBB Pelajar 2027",
            "Daftar tim kamu sekarang! Biaya daftar Rp 25.000 per tim, total hadiah Rp 1.500.000 + e-sertifikat.",
            "https://instagram.com/turnamen_mlbb_pelajar",
        )
        self.assertTrue(good["approved"])

    def test_digital_factory_generates_valid_pptx_zip_and_png(self):
        from core.db import KazePlayDB
        from core.digital_factory import ensure_product_packs, generate_promo_card_png

        with tempfile.TemporaryDirectory() as tmp:
            db = KazePlayDB(os.path.join(tmp, "kp.db"))
            paths = ensure_product_packs(db, force_rebuild=True)
            self.assertGreaterEqual(len(paths), 6)

            sample_zip = paths["PACK_NEWYEAR_2027"]
            self.assertTrue(os.path.exists(sample_zip))
            with zipfile.ZipFile(sample_zip, "r") as zf:
                names = zf.namelist()
                self.assertIn("Template_Presentasi_5Slide.pptx", names)
                self.assertIn("EDIT_LANGSUNG_DI_BROWSER.html", names)
                self.assertIn("IG_Feed_1080x1080.svg", names)
                self.assertIn("IG_Story_1080x1920.svg", names)
                self.assertIn("Poster_A4_SiapCetak.svg", names)
                self.assertIn("Preview_Desain.png", names)
                pptx_bytes = zf.read("Template_Presentasi_5Slide.pptx")
                html_studio = zf.read("EDIT_LANGSUNG_DI_BROWSER.html").decode("utf-8")
                self.assertIn("Download PNG HD", html_studio)
            # Validate nested .pptx is a genuine 5-slide OOXML ZIP presentation
            import io
            with zipfile.ZipFile(io.BytesIO(pptx_bytes), "r") as pzf:
                self.assertIn("ppt/presentation.xml", pzf.namelist())
                self.assertIn("ppt/slides/slide1.xml", pzf.namelist())
                self.assertIn("ppt/slides/slide5.xml", pzf.namelist())

            png_path = generate_promo_card_png(
                "Bundel Tahun Baru 2027",
                "Template IG + Poster + PPT siap edit di HP",
                "H-12 TAHUN BARU",
                "RP 19.000",
                out_path=os.path.join(tmp, "promo.png"),
            )
            self.assertTrue(png_path and os.path.exists(png_path))
            self.assertGreater(os.path.getsize(png_path), 5000)

    def test_end_to_end_web_store_ads_tripay_mayar_reconcile_and_backup(self):
        from app import create_app
        from core.config import Settings

        with tempfile.TemporaryDirectory() as tmp:
            db_path = os.path.join(tmp, "kazeplay_test.db")
            cfg = Settings(
                db_path=db_path,
                payment_provider="MOCK_QRIS",
                tripay_private_key="super_secret_tripay_key",
                mayar_webhook_secret="super_secret_mayar_key",
                telegram_bot_token="",
            )
            app = create_app(settings=cfg, start_background=False)
            client = app.test_client()

            # 1. Health & Bootstrap
            h = client.get("/health").get_json()
            self.assertEqual(h["status"], "ok")
            boot = client.get("/api/bootstrap").get_json()
            self.assertGreaterEqual(len(boot["products"]), 6)

            # 2. Digital Product Checkout + Sandbox Mock Pay + ZIP Download
            co = client.post(
                "/api/orders/product",
                json={"sku": "PACK_NEWYEAR_2027", "buyer_name": "Siswa Test", "promo_code": boot["active_event"]["promo_code"]},
            ).get_json()
            self.assertTrue(co["ok"])
            oid = co["order_id"]

            # Unpaid download must be forbidden (403)
            db = app.config["KAZEPLAY_DB"]
            dl_tok = db.get_order(oid)["download_token"]
            self.assertEqual(client.get(f"/api/download/{dl_tok}").status_code, 403)

            # Pay via sandbox -> status DELIVERED -> ZIP download returns 200
            mp = client.post(f"/api/payments/mock-pay/{oid}").get_json()
            self.assertTrue(mp["ok"])
            st = client.get(f"/api/orders/{oid}").get_json()
            self.assertEqual(st["status"], "DELIVERED")
            dl_resp = client.get(st["download_url"])
            self.assertEqual(dl_resp.status_code, 200)
            self.assertGreater(len(dl_resp.data), 1000)
            dl_resp.close()

            # 3. Self-Serve Ad Order: Judol rejected (400), Legit Ad -> Tripay HMAC-SHA256 webhook -> Live Web Banner!
            bad_ad = client.post(
                "/api/orders/ad",
                json={"package_code": "AD_SULTAN_7D", "title": "Slot Gacor Zeus", "body": "Depo 10k langsung maxwin bro!"},
            )
            self.assertEqual(bad_ad.status_code, 400)

            good_ad = client.post(
                "/api/orders/ad",
                json={
                    "package_code": "AD_SULTAN_7D",
                    "advertiser_name": "Panitia Pensi SMA",
                    "title": "Turnamen MLBB Antar Pelajar 2027",
                    "body": "Daftar sekarang! Total hadiah Rp 2 juta, slot terbatas 32 tim.",
                    "target_url": "https://example.com/turnamen",
                },
            ).get_json()
            self.assertTrue(good_ad["ok"])
            ad_oid = good_ad["order_id"]

            # Tampered Tripay signature -> 403
            payload_bytes = json.dumps({"merchant_ref": ad_oid, "status": "PAID"}).encode("utf-8")
            self.assertEqual(
                client.post("/api/webhooks/tripay", data=payload_bytes, headers={"X-Callback-Signature": "bad_sig"}).status_code,
                403,
            )
            # Valid Tripay HMAC-SHA256 signature -> 200 & publishes Sultan Web Banner!
            valid_sig = hmac.new(b"super_secret_tripay_key", payload_bytes, hashlib.sha256).hexdigest()
            ok_wh = client.post("/api/webhooks/tripay", data=payload_bytes, headers={"X-Callback-Signature": valid_sig})
            self.assertEqual(ok_wh.status_code, 200)
            banners = client.get("/api/bootstrap").get_json()["active_web_banners"]
            self.assertEqual(len(banners), 1)
            self.assertEqual(banners[0]["title"], "Turnamen MLBB Antar Pelajar 2027")
            # Test tracked ad redirect `/r/<campaign_id>` increments click_count & Media Kit!
            cid = good_ad["campaign_id"]
            redir = client.get(f"/r/{cid}", follow_redirects=False)
            self.assertEqual(redir.status_code, 302)
            self.assertEqual(redir.headers["Location"], "https://example.com/turnamen")
            mk = client.get("/api/media-kit").get_json()
            self.assertEqual(mk["total_ad_clicks"], 1)

            # 3b. Test Direct Bank Transfer BNI unique-code invoice + EMVCo Dynamic QRIS Converter (CRC16-CCITT)
            from core.payments import convert_static_qris_to_dynamic, qris_crc16_ccitt

            sample_static_qris = "00020101021126570011ID.DANA.WWW011893600915300000000102090000000010303UMI51440014ID.CO.QRIS.WWW0215ID10200000000010303UMI5204549953033605802ID5912TEST MERCHNT6007JAKARTA6105101106304ABCD"
            dyn = convert_static_qris_to_dynamic(sample_static_qris, 19247)
            self.assertIn("010212", dyn)           # Switched Static -> Dynamic
            self.assertIn("5405192475802ID", dyn)  # Tag 54 exact Rupiah inserted before 5802ID
            self.assertEqual(dyn[-4:], qris_crc16_ccitt(dyn[:-4]))  # Exact EMVCo CRC16-CCITT checksum!

            cfg_bni = Settings(
                db_path=os.path.join(tmp, "bni_test.db"),
                payment_provider="BANK_TRANSFER_BNI",
                bank_settlement_name="BNI",
                bank_settlement_account="0012345678",
                bank_settlement_holder="Test Merchant",
            )
            app_bni = create_app(settings=cfg_bni, start_background=False)
            c_bni = app_bni.test_client()
            bni_ord = c_bni.post("/api/orders/product", json={"sku": "PACK_RAMADHAN_2027", "buyer_name": "Rizky"}).get_json()
            self.assertTrue(bni_ord["ok"])
            self.assertEqual(bni_ord["provider"], "BANK_TRANSFER_BNI")
            self.assertIn("BNI 0012345678", bni_ord["qr_string"])
            self.assertIn("Test Merchant", bni_ord["qr_string"])

            # 4. Mayar Webhook `payment.received`
            co2 = client.post("/api/orders/product", json={"sku": "PACK_STUDENT_PPT_CV", "buyer_name": "Ani"}).get_json()
            m_body = json.dumps({"event": "payment.received", "data": {"id": "inv_1", "extraData": {"noCustomer": co2["order_id"]}}}).encode("utf-8")
            m_sig = hmac.new(b"super_secret_mayar_key", m_body, hashlib.sha256).hexdigest()
            self.assertEqual(
                client.post("/api/webhooks/mayar", data=m_body, headers={"X-Mayar-Signature": m_sig}).status_code,
                200,
            )
            self.assertEqual(db.get_order(co2["order_id"])["status"], "DELIVERED")

            # 5. Order Reconciliation Worker recovers missed order after downtime
            co3 = client.post("/api/orders/product", json={"sku": "PACK_ESPORTS_TOURNEY", "buyer_name": "Budi"}).get_json()
            payments = app.config["KAZEPLAY_PAYMENTS"]
            bot = app.config["KAZEPLAY_BOT"]
            with patch.object(payments, "check_remote_payment_status", return_value="PAID"):
                rec = payments.reconcile_pending_orders(bot.deliver_paid_order)
            self.assertEqual(rec, 1)
            self.assertEqual(db.get_order(co3["order_id"])["status"], "DELIVERED")

            # 6. Safe Online SQLite Backup
            bp = db.create_consistent_backup(backup_dir=os.path.join(tmp, "baks"))
            self.assertTrue(os.path.exists(bp))
            self.assertGreater(os.path.getsize(bp), 4096)


if __name__ == "__main__":
    unittest.main(verbosity=2)
