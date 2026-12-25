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
        from core.events import INDONESIAN_EVENTS, get_active_event, get_upcoming_events

        self.assertGreaterEqual(len(INDONESIAN_EVENTS), 17)
        ev_dec = get_active_event(date(2026, 12, 20))
        self.assertEqual(ev_dec["event_id"], "NEWYEAR_2027")
        self.assertEqual(ev_dec["days_left"], 12)
        self.assertTrue(ev_dec["is_peak_window"])

        ev_aug = get_active_event(date(2027, 8, 1))
        self.assertEqual(ev_aug["event_id"], "MERDEKA_82")
        self.assertEqual(ev_aug["promo_code"], "MERDEKA82")

        ev_feb = get_active_event(date(2027, 2, 1))
        self.assertEqual(ev_feb["event_id"], "IMLEK_2027")

        all_ev = get_upcoming_events(date(2026, 12, 20), limit=25)
        self.assertEqual(len(all_ev), len(INDONESIAN_EVENTS))
        self.assertGreaterEqual(len(INDONESIAN_EVENTS), 21)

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
            self.assertGreaterEqual(len(paths), 37)

            # Verify Monthly Auto-Evolving Design Refresh Engine
            from core.design_evolver import evolve_monthly_designs_if_due
            ev_res = evolve_monthly_designs_if_due(db, force=False, today=date(2027, 2, 1))
            self.assertTrue(ev_res["evolved"])
            self.assertEqual(ev_res["edition"]["edition_code"], "v2027.02")
            ev_skip = evolve_monthly_designs_if_due(db, force=False, today=date(2027, 2, 15))
            self.assertFalse(ev_skip["evolved"])

            # Verify 9:16 Vertical TikTok/Reels Ad Generator
            from core.digital_factory import generate_vertical_reel_ad_png
            reel_p = generate_vertical_reel_ad_png("Turnamen MLBB", "Prize Pool Rp 3 Juta", out_path=os.path.join(tmp, "reel.png"))
            self.assertTrue(reel_p and os.path.exists(reel_p) and os.path.getsize(reel_p) > 20000)

            sample_zip = paths["PACK_NEWYEAR_2027"]
            self.assertTrue(os.path.exists(sample_zip))
            with zipfile.ZipFile(sample_zip, "r") as zf:
                names = zf.namelist()
                self.assertIn("01_Deck_Presentasi_8Slide_Agency.pptx", names)
                self.assertIn("00_BUKA_EDITOR_STUDIO_PRO.html", names)
                self.assertIn("02_IG_Feed_Bento_1080x1080.svg", names)
                self.assertIn("03_IG_Story_TikTok_1080x1920.svg", names)
                self.assertIn("03_Poster_A4_SiapCetak.svg", names)
                self.assertIn("06_Siap_Upload_IG_Feed_1080x1080.png", names)
                self.assertIn("07_Siap_Upload_Story_TikTok_1080x1920.png", names)
                pptx_bytes = zf.read("01_Deck_Presentasi_8Slide_Agency.pptx")
                html_studio = zf.read("00_BUKA_EDITOR_STUDIO_PRO.html").decode("utf-8")
                self.assertIn("downloadPng()", html_studio)
            # Validate nested .pptx is a genuine 8-slide OOXML ZIP presentation
            import io
            with zipfile.ZipFile(io.BytesIO(pptx_bytes), "r") as pzf:
                self.assertIn("ppt/presentation.xml", pzf.namelist())
                self.assertIn("ppt/slides/slide1.xml", pzf.namelist())
                self.assertIn("ppt/slides/slide8.xml", pzf.namelist())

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
            self.assertGreaterEqual(len(boot["products"]), 37)
            self.assertGreaterEqual(len(boot["upcoming_events"]), 17)
            self.assertTrue(boot["products"][0]["artwork_url"].startswith("/assets/templates/"))
            self.assertIn("edition_code", boot.get("design_edition", {}))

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

            # 7. Virtual Office HQ, Android PWA Manifest & Monthly Financial Reports (CSV + HTML PDF)
            for route in ("/hq", "/manifest.json", "/sw.js"):
                with client.get(route) as resp:
                    self.assertEqual(resp.status_code, 200)
            # HQ overview requires Admin Key
            self.assertEqual(client.get("/api/hq/overview").status_code, 401)
            hq = client.get("/api/hq/overview", headers={"X-Admin-Key": cfg.admin_api_key}).get_json()
            self.assertTrue(hq["ok"])
            self.assertEqual(len(hq["workers"]), 4)
            rep = hq["monthly_report"]
            self.assertGreater(rep["financials"]["gross_revenue_idr"], 0)
            self.assertGreater(rep["financials"]["founder_allocation"]["uang_makan_65pct_idr"], 0)
            ym = rep["month"]
            csv_r = client.get(f"/api/hq/report/{ym}.csv?key={cfg.admin_api_key}")
            self.assertEqual(csv_r.status_code, 200)
            self.assertIn("LAPORAN KEUANGAN", csv_r.data.decode("utf-8"))
            html_r = client.get(f"/api/hq/report/{ym}.html?key={cfg.admin_api_key}")
            self.assertEqual(html_r.status_code, 200)
            self.assertIn("Laporan Keuangan", html_r.data.decode("utf-8"))

            # 8. Comprehensive Security Hardening Audit Checks
            from core.moderation import validate_safe_public_url
            self.assertFalse(validate_safe_public_url("http://127.0.0.1:8090/admin")[0])
            self.assertFalse(validate_safe_public_url("http://169.254.169.254/latest/meta-data")[0])
            self.assertFalse(validate_safe_public_url("javascript:alert(1)")[0])
            self.assertTrue(validate_safe_public_url("https://instagram.com/kazeplay")[0])

            # Safe ad image upload rejects fake binary & accepts real PNG while re-encoding clean JPEG
            import io
            from PIL import Image
            bad_up = client.post("/api/ads/upload", data={"banner": (io.BytesIO(b"not-an-image"), "evil.php")})
            self.assertEqual(bad_up.status_code, 400)
            buf = io.BytesIO()
            Image.new("RGB", (400, 300), (30, 80, 180)).save(buf, format="PNG")
            buf.seek(0)
            ok_up = client.post("/api/ads/upload", data={"banner": (buf, "promo.png")})
            self.assertEqual(ok_up.status_code, 200)
            self.assertTrue(ok_up.get_json()["banner_url"].startswith("/media/ad_banner_"))

            # Multi-method checkout choice (BCAVA + ALFAMART + manual transfer confirm)
            va_ord = client.post(
                "/api/orders/product",
                json={"sku": "PACK_WEB_UMKM_CAFE", "buyer_name": "=CMD|'/C calc'!A0", "payment_method": "BCAVA"},
            ).get_json()
            self.assertTrue(va_ord["ok"])
            self.assertEqual(va_ord["payment_method"], "BCAVA")
            self.assertTrue(bool(va_ord.get("va_number")))
            cf = client.post(f"/api/orders/{va_ord['order_id']}/confirm-transfer", json={"note": "Sudah bayar via BCA"})
            self.assertEqual(cf.status_code, 400)  # proof image is now mandatory
            import io as _io
            from PIL import Image as _Img
            _pb = _io.BytesIO(); _Img.new("RGB", (320, 480), (20, 120, 60)).save(_pb, format="PNG"); _png = _pb.getvalue()
            ok_cf = client.post(f"/api/orders/{va_ord['order_id']}/confirm-transfer", data={"note": "Sudah bayar", "proof": (_io.BytesIO(_png), "bukti.png")})
            self.assertEqual(ok_cf.status_code, 200)
            dup_cf = client.post(f"/api/orders/{va_ord['order_id']}/confirm-transfer", data={"note": "lagi", "proof": (_io.BytesIO(_png), "bukti.png")})
            self.assertEqual(dup_cf.status_code, 409)
            # Test Official Saweria HMAC-SHA256 Webhook (tampered -> 403, underpayment -> rejected, exact -> DELIVERED!)
            os.environ["SAWERIA_STREAM_KEY"] = "test_saweria_key_2027"
            saw_ord = client.post("/api/orders/product", json={"sku": "PACK_CV_ATS_PRO", "buyer_name": "Saweria Buyer"}).get_json()
            saw_payload = {
                "version": "2022.01",
                "id": "saw_tx_99",
                "amount_raw": 22000,
                "donator_name": "Saweria Buyer",
                "donator_email": "buyer@example.com",
                "message": f"Bayar {saw_ord['order_id']}",
            }
            self.assertEqual(client.post("/api/webhooks/saweria", json=saw_payload, headers={"Saweria-Callback-Signature": "bad"}).status_code, 403)
            saw_msg = "".join(str(saw_payload[k]) for k in ("version", "id", "amount_raw", "donator_name", "donator_email")).encode("utf-8")
            saw_sig = hmac.new(b"test_saweria_key_2027", saw_msg, hashlib.sha256).hexdigest()
            saw_ok = client.post("/api/webhooks/saweria", json=saw_payload, headers={"Saweria-Callback-Signature": saw_sig})
            self.assertEqual(saw_ok.status_code, 200)
            self.assertTrue(saw_ok.get_json()["matched"])
            self.assertEqual(db.get_order(saw_ord["order_id"])["status"], "DELIVERED")
            # Pay the formula-name order & verify CSV formula injection neutralization!
            client.post(f"/api/payments/mock-pay/{va_ord['order_id']}")
            csv_safe = client.get(f"/api/hq/report/{ym}.csv", headers={"X-Admin-Key": cfg.admin_api_key}).data.decode("utf-8")
            self.assertIn("'=CMD|", csv_safe)

            # Commercial storefront MUST have zero links/mentions of /hq or Kantor Bot
            with client.get("/") as idx_r:
                idx_html = idx_r.data.decode("utf-8")
                self.assertNotIn("/hq", idx_html)
                self.assertNotIn("Kantor Bot", idx_html)
                self.assertEqual(idx_r.headers.get("X-Content-Type-Options"), "nosniff")

            # 9. Test 6-Step HP Server Auto-Mutation Engine (Regex + Debit Guard + HMAC Webhook -> Auto-Lunas!)
            from termux_notif_listener import extract_rupiah_amount, is_incoming_payment_notification

            self.assertEqual(extract_rupiah_amount("DANA: Rp 50.012 berhasil diterima dari Budi"), 50012)
            self.assertEqual(extract_rupiah_amount("wondr by BNI: Uang masuk sebesar IDR 29.317,00"), 29317)
            self.assertEqual(extract_rupiah_amount("GoPay Merchant: Pembayaran QRIS Rp115.420 diterima"), 115420)
            self.assertTrue(is_incoming_payment_notification("id.dana", "DANA", "Rp 50.012 berhasil diterima"))
            self.assertFalse(is_incoming_payment_notification("id.dana", "DANA", "Kamu berhasil mengirim Rp 50.012 ke Budi"))
            self.assertFalse(is_incoming_payment_notification("com.whatsapp", "Chat", "Beli kopi Rp 25.000 diterima"))

            # Create real BNI unique-nominal order -> test bad secret (403) -> fire HMAC mutation webhook -> DELIVERED!
            m_ord = c_bni.post("/api/orders/product", json={"sku": "PACK_IMLEK_2027", "buyer_name": "AutoLunas Buyer"}).get_json()
            self.assertTrue(m_ord["ok"])
            exact_nom = int(m_ord["amount_idr"])
            self.assertGreater(exact_nom, 19000)
            self.assertLess(exact_nom, 20000)
            mut_body = json.dumps({"app": "id.dana", "nominal": exact_nom, "text": f"Rp {exact_nom:,} berhasil diterima"}).encode("utf-8")
            self.assertEqual(
                c_bni.post("/api/webhooks/mutation", data=mut_body, headers={"X-Mutation-Signature": "wrong"}).status_code,
                403,
            )
            m_secret = cfg_bni.admin_api_key.encode("utf-8")
            m_hmac = hmac.new(m_secret, mut_body, hashlib.sha256).hexdigest()
            ok_mut = c_bni.post("/api/webhooks/mutation", data=mut_body, headers={"X-Mutation-Signature": m_hmac})
            self.assertEqual(ok_mut.status_code, 200)
            mut_json = ok_mut.get_json()
            self.assertTrue(mut_json["matched"])
            self.assertEqual(mut_json["order_id"], m_ord["order_id"])
            self.assertEqual(mut_json["status"], "DELIVERED")
            # Confirm buyer polling endpoint immediately sees DELIVERED + download_url!
            polled = c_bni.get(f"/api/orders/{m_ord['order_id']}").get_json()
            self.assertEqual(polled["status"], "DELIVERED")
            self.assertTrue(polled.get("download_url", "").startswith("/api/download/"))

            # HQ PIN brute-force protection locks IP after 8 total wrong attempts (1 earlier + 7 here -> HTTP 429)
            for _ in range(7):
                r_bad = client.get("/api/hq/overview", headers={"X-Admin-Key": "wrong_pin"})
                self.assertEqual(r_bad.status_code, 401)
            r_locked = client.get("/api/hq/overview", headers={"X-Admin-Key": cfg.admin_api_key})
            self.assertEqual(r_locked.status_code, 429)

    def test_trend_researcher_classification_and_brand_safety(self):
        from core.trend_researcher import _classify_trend_to_drop, _is_brand_safe, format_telegram_trend_brief

        self.assertFalse(_is_brand_safe("Kasus Korupsi Pejabat & Slot Gacor"))
        self.assertFalse(_is_brand_safe("Situs Nonton Film Ilegal LK21"))
        self.assertTrue(_is_brand_safe("Film Horor Bioskop Indonesia Viral Minggu Ini"))

        film_drop = _classify_trend_to_drop("Film Bioskop Horor Pulang Tembus 5 Juta Penonton", "film", 1)
        self.assertIsNotNone(film_drop)
        self.assertEqual(film_drop["layout_mode"], "a24_cinema")

        cpns_drop = _classify_trend_to_drop("Formasi CPNS 2026 Resmi Dibuka", "gtrends", 2)
        self.assertIsNotNone(cpns_drop)
        self.assertEqual(cpns_drop["layout_mode"], "apple_minimal")

        brief = format_telegram_trend_brief({"sources_ok": ["film", "gtrends"], "drops": [film_drop, cpns_drop]})
        self.assertIn("TREND RESEARCHER", brief)

    def test_social_hub_strips_all_code_and_html_from_ads(self):
        from core.social_hub import SocialHub

        dirty = "<b>Promo</b> <code>PACK_NEWYEAR_2027</code> &amp; <i>Klik /iklan!</i> ```json {}```"
        plain = SocialHub._plain_text(dirty)
        disc = SocialHub._discord_markdown(dirty)
        tg = SocialHub._telegram_clean_html(dirty)
        for bad in ("<b>", "</b>", "<code>", "</code>", "<i>", "&amp;", "PACK_", "/iklan", "```", "`"):
            self.assertNotIn(bad, plain)
            self.assertNotIn(bad, disc)
        self.assertIn("**Promo**", disc)
        self.assertNotIn("<code>", tg)
        self.assertNotIn("PACK_", tg)

    def test_pro_pass_30_day_expiry_and_buffer_x_channel(self):
        import time as _time
        from app import create_app
        from core.config import Settings
        from core.social_hub import SocialHub

        with tempfile.TemporaryDirectory() as tmp:
            cfg = Settings(
                db_path=os.path.join(tmp, "pass_test.db"),
                payment_provider="MOCK_QRIS",
                buffer_api_key="buf_test_key",
                buffer_org_id="buf_org_1",
                buffer_tiktok_channel_id="ch_tt",
                buffer_x_channel_id="ch_x",
            )
            app = create_app(settings=cfg, start_background=False)
            client = app.test_client()
            db = app.config["KAZEPLAY_DB"]

            # 1. Buffer X + TikTok both detected as active connected platforms
            social = SocialHub(cfg, db)
            plats = social.connected_platforms()
            self.assertIn("tiktok", plats)
            self.assertIn("twitter", plats)

            # 2. Pro Pass price is Rp 49.000 / 30 days & enforces real 30-day window
            prod = db.get_product("PACK_SULTAN_ALL_ACCESS")
            self.assertEqual(int(prod["price_idr"]), 49000)

            co = client.post(
                "/api/orders/product",
                json={"sku": "PACK_SULTAN_ALL_ACCESS", "buyer_name": "ProPass User"},
            ).get_json()
            self.assertTrue(co["ok"])
            oid = co["order_id"]
            client.post(f"/api/payments/mock-pay/{oid}")

            # Active within 30 days
            st_active = client.get(f"/api/orders/{oid}").get_json()
            self.assertTrue(st_active["is_pro_pass"])
            self.assertFalse(st_active["expired"])
            self.assertEqual(st_active["pass_duration_days"], 30)
            self.assertGreaterEqual(st_active["days_remaining"], 29)

            # Backdate paid_at by 31 days -> strictly expired!
            import contextlib as _cl
            with _cl.closing(db.connect()) as conn:
                conn.execute("UPDATE orders SET paid_at = ? WHERE order_id = ?", (int(_time.time()) - 31 * 86400, oid))
                conn.commit()
            st_exp = client.get(f"/api/orders/{oid}").get_json()
            self.assertFalse(st_exp["is_pro_pass"])
            self.assertTrue(st_exp["expired"])
            self.assertEqual(st_exp["days_remaining"], 0)

    def test_five_year_calendar_vault_fb_and_motion_presets(self):
        from core.config import Settings
        from core.db import KazePlayDB
        from core.events import FIVE_YEAR_LUNAR_SCHEDULE, get_five_year_roadmap
        from core.social_hub import SocialHub
        from core.vault_engine import get_sku_vault_info, list_sold_archive, mark_edition_sold_and_restock
        from core.video_factory import MOTION_PRESETS

        # 1. 5-Year Roadmap (2027-2031) including 2030 Double Ramadhan & distinct art directions
        rm = get_five_year_roadmap()
        self.assertEqual(len(rm), 5)
        self.assertEqual(FIVE_YEAR_LUNAR_SCHEDULE[2030]["RAMADHAN"], "2030-01-05")
        self.assertEqual(FIVE_YEAR_LUNAR_SCHEDULE[2030]["RAMADHAN_2"], "2030-12-26")
        self.assertEqual(FIVE_YEAR_LUNAR_SCHEDULE[2031]["hut_ri"], 86)
        self.assertEqual(len({r["art_direction"] for r in rm}), 5)

        # 2. 1-of-1 Sold-Out & Auto-Restock Vault
        with tempfile.TemporaryDirectory() as tmp:
            db = KazePlayDB(os.path.join(tmp, "vault.db"))
            v0 = get_sku_vault_info(db, "PACK_MERDEKA_82")
            self.assertEqual(v0["edition_code"], "ED-27A")
            self.assertTrue(v0["exclusive_mode"])
            res = mark_edition_sold_and_restock(db, sku="PACK_MERDEKA_82", order_id="KP27TEST01", buyer_name="Kolektor 1")
            self.assertTrue(res["restocked"])
            self.assertEqual(res["sold_edition"]["edition_code"], "ED-27A")
            self.assertEqual(res["promoted_edition"]["edition_code"], "ED-28B")
            v1 = get_sku_vault_info(db, "PACK_MERDEKA_82")
            self.assertEqual(v1["edition_code"], "ED-28B")
            self.assertEqual(len(list_sold_archive(db)), 1)

            # 3. Facebook Page Token Auto-Exchange from User Token via /v21.0/me/accounts
            cfg = Settings(db_path=os.path.join(tmp, "vault.db"), fb_access_token="USER_TOK_TEST", fb_page_id="")
            social = SocialHub(cfg, db)
            fake_resp = type("R", (), {"status_code": 200, "json": staticmethod(lambda: {"data": [{"id": "123456789", "name": "KazePlay Page", "access_token": "PAGE_TOK_LIVE"}]})})()
            with patch("core.social_hub.requests.get", return_value=fake_resp):
                pid, ptok = social._resolve_facebook_page_credentials()
            self.assertEqual(pid, "123456789")
            self.assertEqual(ptok, "PAGE_TOK_LIVE")

        # 4. 9 Corporate & Signature Motion Graphics Presets (all 5 Full HD showcase films!) + prime WIB schedule
        self.assertTrue(
            {"keynote_commerce", "kazeplay_kinetic", "picasso_gallery", "bhinneka_heritage", "agency_monolith", "apple_kinetic", "dumbar_grid", "linear_3d", "editorial_film"}.issubset(
                set(MOTION_PRESETS.keys())
            )
        )
        self.assertEqual(Settings().promo_hours_wib, [9, 13, 19])

    def test_telegram_acc_tolak_buttons_and_stereo_hd_audio(self):
        import wave
        from app import create_app
        from core.config import Settings
        from core.video_films_hd import synth_studio_mastered_wav

        with tempfile.TemporaryDirectory() as tmp:
            cfg = Settings(
                db_path=os.path.join(tmp, "tg_acc.db"),
                payment_provider="MOCK_QRIS",
                telegram_bot_token="123456:FAKE_TOKEN_FOR_TEST_999",
                telegram_admin_chat_id="777888999",
                admin_api_key="AdminSecretKeyTest2027",
            )
            app = create_app(settings=cfg, start_background=False)
            client = app.test_client()
            db = app.config["KAZEPLAY_DB"]
            bot = app.config["KAZEPLAY_BOT"]

            calls = []
            def fake_call(method, payload=None, files=None, timeout=20):
                calls.append((method, payload or {}))
                return {"ok": True, "result": {"message_id": 101}}

            bot._call = fake_call

            # 1. Create order -> simulate tapping Telegram inline button KPACC:<OID>:<SKU> (from Vercel checkout!)
            co1 = client.post("/api/orders/product", json={"sku": "PACK_IDUL_ADHA_SANTRI", "buyer_name": "Budi"}).get_json()
            oid1 = co1["order_id"]
            bot.handle_update({
                "callback_query": {
                    "id": "cq_acc_1",
                    "from": {"id": 777888999, "first_name": "Owner"},
                    "message": {"message_id": 55, "chat": {"id": 777888999}},
                    "data": f"KPACC:{oid1}:PACK_IDUL_ADHA_SANTRI",
                }
            })
            self.assertEqual(db.get_order(oid1)["status"], "DELIVERED")
            methods = [m for m, _ in calls]
            self.assertIn("answerCallbackQuery", methods)
            self.assertIn("editMessageReplyMarkup", methods)
            sent_texts = " ".join(str(p.get("text", "")) for m, p in calls if m == "sendMessage")
            self.assertIn("KAZE1.", sent_texts)

            # 2. Simulate tapping Telegram inline button KPREJ:<OID> -> marks REJECTED & locks button!
            co2 = client.post("/api/orders/product", json={"sku": "PACK_HARBOLNAS_SALE", "buyer_name": "Siti"}).get_json()
            oid2 = co2["order_id"]
            bot.handle_update({
                "callback_query": {
                    "id": "cq_rej_2",
                    "from": {"id": 777888999, "first_name": "Owner"},
                    "message": {"message_id": 56, "chat": {"id": 777888999}},
                    "data": f"KPREJ:{oid2}",
                }
            })
            self.assertEqual(db.get_order(oid2)["status"], "REJECTED")

            # 3. Cloud-only KPACC (order not in local SQLite) still issues valid KAZE1.* license token!
            calls.clear()
            bot.handle_update({
                "callback_query": {
                    "id": "cq_cloud_3",
                    "from": {"id": 777888999, "first_name": "Owner"},
                    "message": {"message_id": 57, "chat": {"id": 777888999}},
                    "data": "KPACC:KP261225CLOUD9:PACK_SULTAN_ALL_ACCESS",
                }
            })
            cloud_txt = " ".join(str(p.get("text", "")) for m, p in calls if m == "sendMessage")
            self.assertIn("KAZE1.", cloud_txt)

            # 4. HQ action reject_order works via Admin API
            co3 = client.post("/api/orders/product", json={"sku": "PACK_NATAL_YEAREND", "buyer_name": "Rina"}).get_json()
            r_rej = client.post("/api/hq/action", json={"action": "reject_order", "order_id": co3["order_id"]}, headers={"X-Admin-Key": "AdminSecretKeyTest2027"})
            self.assertEqual(r_rej.status_code, 200)
            self.assertEqual(db.get_order(co3["order_id"])["status"], "REJECTED")

            # 5. Studio-Mastered Stereo Audio WAV check (44.1kHz 2-channel stereo!)
            wav_p = synth_studio_mastered_wav(os.path.join(tmp, "studio.wav"), duration_sec=2.0, preset="keynote_commerce")
            self.assertTrue(os.path.exists(wav_p))
            with wave.open(wav_p, "rb") as wf:
                self.assertEqual(wf.getnchannels(), 2)
                self.assertEqual(wf.getframerate(), 44100)
                self.assertGreater(wf.getnframes(), 80000)


if __name__ == "__main__":
    unittest.main(verbosity=2)
