"""
KazePlay SQLite WAL Database Layer — crash-safe, thread-safe, zero external DB needed.
Includes native online `sqlite3.backup()` for zero-downtime daily cloud backups to Telegram.
"""
from __future__ import annotations

import contextlib
import json
import os
import secrets
import sqlite3
import threading
import time
from typing import Any, Dict, List, Optional

from core.config import BACKUPS_DIR, DATA_DIR, DB_PATH

_DB_LOCK = threading.RLock()


DEFAULT_PRODUCTS: List[Dict[str, Any]] = [
    {
        "sku": "PACK_SULTAN_ALL_ACCESS",
        "name": "KazePlay Pro Pass — Akses Penuh 30 Hari (Semua 41+ Karya Seni, 21 Event, 4 Website & 9 Pro Tools)",
        "category": "BUNDLE_SULTAN",
        "event_id": "NEWYEAR_2027",
        "price_idr": 49000,
        "original_price_idr": 129000,
        "format_label": "Pass 30 Hari • Semua 41+ Karya Seni + 21 Event + 4 Website + 9 Pro Tools",
        "description": "Satu pass bulanan tanpa perpanjangan otomatis — buka seluruh 41+ karya seni dunia (21 event Indonesia), 4 website siap online, 9 otomatisasi pro, dan drop tren harian lintas HP & laptop selama 30 hari penuh.",
        "accent_color": "#D4B886",
        "canva_url": "",
    },
    {
        "sku": "PACK_AGENCY_WHITELABEL",
        "name": "KazePlay Agency White-Label Pass (30 Hari · Bebas Branding KazePlay di /u, /m & PDF)",
        "category": "BUNDLE_SULTAN",
        "event_id": "NEWYEAR_2027",
        "price_idr": 149000,
        "original_price_idr": 299000,
        "format_label": "B2B White-Label 30 Hari • Semua Fitur Pro Pass + Hapus Kredit KazePlay di /u, /m & PDF",
        "description": "Dirancang untuk agensi kreatif, percetakan, dan freelancer: hapus seluruh credit KazePlay pada link Undangan /u, QR Menu /m, CV ATS, dan seluruh export PDF/PPTX klien selama 30 hari.",
        "accent_color": "#0E0E10",
        "canva_url": "",
    },
    {
        "sku": "PACK_FREE_STARTER",
        "name": "Starter Edition Gratis (Sampel Editorial 35mm Siap Edit di Browser)",
        "category": "FREE_STARTER",
        "event_id": "NEWYEAR_2027",
        "price_idr": 0,
        "original_price_idr": 25000,
        "format_label": "Rp 0 GRATIS • Uji Kualitas Studio Editor & Export HD Tanpa Login",
        "description": "Buktikan kualitas KAZEPLAY tanpa biaya — edit teks, tipografi, warna & logo langsung di browser lalu export poster HD bebas watermark.",
        "accent_color": "#0A0A0B",
        "canva_url": "",
    },
    {
        "sku": "PACK_NEWYEAR_2027",
        "name": "Luxury Tahun Baru 2027 — Art Deco Gold (IG + Story + Poster + PPT)",
        "category": "EVENT_SEASONAL",
        "event_id": "NEWYEAR_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Editor Web Instan + PPTX 5 Slide + IG Feed/Story HD + Poster A4",
        "description": "Desain Midnight Navy & Champagne Gold kembang api elegan untuk promo awal tahun, cafe, brand & ucapan instansi. Bisa langsung diedit di website!",
        "accent_color": "#D4AF37",
        "canva_url": "",
    },
    {
        "sku": "PACK_RAMADHAN_2027",
        "name": "Royal Ramadhan & Imsakiyah 1448H (Hampers + Bukber + PPT Kajian)",
        "category": "EVENT_SEASONAL",
        "event_id": "RAMADHAN_2027",
        "price_idr": 29000,
        "original_price_idr": 55000,
        "format_label": "Editor Web Instan + Katalog Hampers + Imsakiyah A4 + PPTX",
        "description": "Nuansa Emerald Silk & Lentera Emas Islami mewah. Cocok untuk jualan hampers, jadwal imsakiyah, poster kajian & undangan buka bersama.",
        "accent_color": "#059669",
        "canva_url": "",
    },
    {
        "sku": "PACK_LEBARAN_2027",
        "name": "Idul Fitri 1448H & Parcel Lebaran Luxury Pack",
        "category": "EVENT_SEASONAL",
        "event_id": "LEBARAN_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Kartu Ucapan + Katalog Parcel + Info Libur Toko + Story",
        "description": "Kartu ucapan Idul Fitri profesional, pengumuman libur/buka toko, katalog parcel & undangan Halal Bihalal siap ganti logo dalam 1 menit.",
        "accent_color": "#10B981",
        "canva_url": "",
    },
    {
        "sku": "PACK_IMLEK_2027",
        "name": "Imperial Imlek 2578 & Angpao Sale (Vermilion Red & Gold)",
        "category": "EVENT_SEASONAL",
        "event_id": "IMLEK_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "IG Feed + IG Story + Poster Promo Imlek + Voucher Angpao",
        "description": "Artwork merah imperial & kembang api emas kelas butik untuk promo Imlek, hampers kue keranjang, restoran & flash sale Februari.",
        "accent_color": "#DC2626",
        "canva_url": "",
    },
    {
        "sku": "PACK_VALENTINE_2027",
        "name": "Valentine & Florist Rose Botanical Promo Kit",
        "category": "EVENT_SEASONAL",
        "event_id": "VALENTINE_2027",
        "price_idr": 17000,
        "original_price_idr": 35000,
        "format_label": "Katalog Buket + Promo Couple Cafe + IG Story + Kartu Ucapan",
        "description": "Estetika floral blush rose lembut untuk florist, toko kue, cafe couple promo & gift box spesial Februari.",
        "accent_color": "#EC4899",
        "canva_url": "",
    },
    {
        "sku": "PACK_MERDEKA_82",
        "name": "Kit Panitia 17 Agustus HUT RI ke-82 (Poster Lomba + Promo + LPJ)",
        "category": "EVENT_SEASONAL",
        "event_id": "MERDEKA_82",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Poster Lomba A4 + Banner Merdeka Sale + PPT Proposal & LPJ",
        "description": "Desain pita merah putih satin di atas kertas gading editorial — lengkap untuk Karang Taruna, RT/RW, sekolah & promo diskon 17-an.",
        "accent_color": "#DC2626",
        "canva_url": "",
    },
    {
        "sku": "PACK_IDUL_ADHA_SANTRI",
        "name": "Idul Adha, Panitia Qurban & Hari Santri / Maulid Editorial Kit",
        "category": "EVENT_SEASONAL",
        "event_id": "IDUL_ADHA_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Poster Qurban Masjid + Daftar Harga Hewan + Kajian + PPT",
        "description": "Perpaduan terracotta hangat, teal & lentera klasik berkelas untuk panitia Qurban, takmir masjid, kajian Maulid & Hari Santri Nasional.",
        "accent_color": "#0F766E",
        "canva_url": "",
    },
    {
        "sku": "PACK_KARTINI_GURU_IBU",
        "name": "Batik Kawung Botanical Pack — Hari Kartini, Hari Guru & Hari Ibu",
        "category": "EVENT_SEASONAL",
        "event_id": "KARTINI_2027",
        "price_idr": 17000,
        "original_price_idr": 35000,
        "format_label": "3-in-1 Event Nasional (Kartini + Guru + Ibu) + Promo Fashion",
        "description": "Ilustrasi melati cat air & motif Batik Kawung emas modern untuk ucapan resmi instansi, sekolah, UMKM fashion & toko kado.",
        "accent_color": "#DB2777",
        "canva_url": "",
    },
    {
        "sku": "PACK_WISUDA_GRAD",
        "name": "Royal Graduation & Wisuda 2027 (Ucapan + Buket + Undangan)",
        "category": "EVENT_SEASONAL",
        "event_id": "WISUDA_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Poster Wisuda + Katalog Buket + Slide Sidang + Story",
        "description": "Pita satin navy & daun laurel emas di atas linen ivory untuk ucapan wisuda, jasa buket bunga, foto studio & perpisahan sekolah.",
        "accent_color": "#1E3A8A",
        "canva_url": "",
    },
    {
        "sku": "PACK_PENSI_PEMUDA",
        "name": "Sumpah Pemuda, Pensi Sekolah & Konser Musik (Liquid Chrome)",
        "category": "EVENT_SEASONAL",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "Poster Pensi + Lineup Guest Star + Tiket + PPT Sponsor",
        "description": "Visual liquid chrome & neon vapor kekinian untuk panitia Pensi SMA/kampus, Sumpah Pemuda, festival musik & acara komunitas.",
        "accent_color": "#7C3AED",
        "canva_url": "",
    },
    {
        "sku": "PACK_HARBOLNAS_SALE",
        "name": "Harbolnas 11.11 / 12.12 & Mega Flash Sale 3D Commerce Pack",
        "category": "EVENT_SEASONAL",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 24000,
        "original_price_idr": 49000,
        "format_label": "Banner Marketplace + IG Flash Sale + Voucher + Story",
        "description": "Artwork 3D shopping studio kelas marketplace besar untuk ledakkan konversi olshop, Shopee/Tokopedia banner & tanggal kembar.",
        "accent_color": "#EA580C",
        "canva_url": "",
    },
    {
        "sku": "PACK_NATAL_YEAREND",
        "name": "Selamat Hari Natal & Year-End Clearance Sale (Polaris Op-Art Gold)",
        "category": "EVENT_SEASONAL",
        "event_id": "NATAL_YEAREND_2027",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "Ucapan Selamat Natal + Katalog Hampers + Year-End Sale + PPTX",
        "description": "Seni 72-garis Bintang Polaris Swiss Op-Art di atas hijau pinus & emas untuk ucapan Natal resmi, hampers & promo akhir tahun.",
        "accent_color": "#E0C382",
        "canva_url": "",
    },
    {
        "sku": "PACK_DEEPAVALI_DIWALI",
        "name": "Happy Deepavali / Diwali — Festival of Lights (Rangoli Mandala & Diya)",
        "category": "EVENT_SEASONAL",
        "event_id": "DEEPAVALI_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Ucapan Deepavali + Promo Hampers + Poster Acara + Canva PPTX",
        "description": "Mandala geometri Rangoli 16 kelopak & pelita Diya emas 24K di atas royal maroon — simbol kemenangan cahaya atas kegelapan.",
        "accent_color": "#F2B738",
        "canva_url": "",
    },
    {
        "sku": "PACK_NYEPI_GALUNGAN",
        "name": "Hari Raya Nyepi 1949 Saka, Galungan & Kuningan (Cakra Surya & Poleng)",
        "category": "EVENT_SEASONAL",
        "event_id": "NYEPI_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Ucapan Nyepi + Galungan Kuningan + Info Tutup Toko + Story",
        "description": "Geometri suci Cakra Surya Majapahit, lengkung Penjor & anyaman Poleng Bali — simbol Tri Hita Karana & harmoni hening.",
        "accent_color": "#C9A45C",
        "canva_url": "",
    },
    {
        "sku": "PACK_WAISAK_VESAK",
        "name": "Hari Raya Tri Suci Waisak 2571 BE (Borobudur Stupa & Padma Lotus)",
        "category": "EVENT_SEASONAL",
        "event_id": "WAISAK_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Ucapan Waisak + Poster Lampion + Slide Vihara + Canva PPTX",
        "description": "Siluet geometris Stupa Borobudur, teratai Padma 8 kelopak & lampion emas langit malam — simbol pencerahan & kedamaian.",
        "accent_color": "#E5C675",
        "canva_url": "",
    },
    {
        "sku": "PACK_PASKAH_EASTER",
        "name": "Hari Raya Paskah & Kenaikan (Dawn Cross & Picasso Botanical Lily)",
        "category": "EVENT_SEASONAL",
        "event_id": "PASKAH_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Poster Ibadah Paskah + Ucapan Gereja + Hampers + Story",
        "description": "Fajar emas & salib ruang negatif arsitektural berpadu bunga bakung garis tunggal Picasso — simbol pembaruan & pengharapan.",
        "accent_color": "#C8A45C",
        "canva_url": "",
    },
    {
        "sku": "PACK_UMKM_CAFE",
        "name": "Artisan Cafe, Coffee Shop & Kuliner UMKM Menu Pack",
        "category": "UMKM_EVERGREEN",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "Fotografi Editorial + Pricelist Menu + Promo + Story",
        "description": "Berbasis fotografi kopi & croissant sunlit asli — tinggal ganti harga & nama menu kedai kamu langsung di website!",
        "accent_color": "#B45309",
        "canva_url": "",
    },
    {
        "sku": "PACK_ESPORTS_TOURNEY",
        "name": "AAA Esports Championship Kit (MLBB / FF / Valorant / PUBG)",
        "category": "GAMING_EVERGREEN",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Poster Open Reg + Bracket + Matchday HUD + PPT Sponsor",
        "description": "Visual arena cyber obsidian dengan sorotan neon crimson & cyan — bikin turnamen sekolah/komunitas kelihatan sekelas MPL!",
        "accent_color": "#EF4444",
        "canva_url": "",
    },
    {
        "sku": "PACK_STUDENT_PPT_CV",
        "name": "Campus & Student Minimalist Pack (PPT Tugas + Skripsi + CV ATS + PPDB)",
        "category": "STUDENT_EVERGREEN",
        "event_id": "HARDIKNAS_UTBK_2027",
        "price_idr": 15000,
        "original_price_idr": 32000,
        "format_label": "PPTX Aesthetic 16:9 + CV ATS HRD + Poster PPDB/MPLS",
        "description": "Estetika frosted glass Skandinavia super rapi untuk presentasi kuliah, skripsi, lomba OSIS, MPLS/PPDB & CV magang.",
        "accent_color": "#6366F1",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_UMKM_CAFE",
        "name": "Template Website UMKM, Cafe & Toko Online + Order WA (Edit di Tempat!)",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 39000,
        "original_price_idr": 79000,
        "format_label": "Full Source HTML/CSS/JS + Editor Live di Web + Panduan Hosting Rp 0",
        "description": "Edit nama toko, warna, nomor WA & daftar menu langsung di website ini, preview versi Desktop/HP, lalu download file siap online GRATIS di Vercel/Netlify!",
        "accent_color": "#0F766E",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_PORTFOLIO_EVENT",
        "name": "Template Website Portofolio Pro + Undangan Digital Event (2-in-1)",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "WISUDA_2027",
        "price_idr": 35000,
        "original_price_idr": 69000,
        "format_label": "2 Website Utuh + RSVP WhatsApp + Editor Live + Panduan Deploy Rp 0",
        "description": "Edit nama, bio, jadwal acara & kontak WA langsung di website! Dapat 2 website responsif sekaligus: Web Portofolio Kreator + Web Undangan Digital.",
        "accent_color": "#1D4ED8",
        "canva_url": "",
    },
    {
        "sku": "PACK_UNDANGAN_NIKAH",
        "name": "Undangan Pernikahan & Lamaran Digital Mewah (Ivory Gold Floral + RSVP WA)",
        "category": "UNDANGAN_ACARA",
        "event_id": "WISUDA_2027",
        "price_idr": 29000,
        "original_price_idr": 59000,
        "format_label": "IG Story Undangan + Poster Cetak + Save The Date + HTML RSVP WA",
        "description": "Paling laris di Indonesia! Desain kertas gading linen dengan bingkai daun emas & pita satin mewah untuk undangan nikah, tunangan & akad.",
        "accent_color": "#B45309",
        "canva_url": "",
    },
    {
        "sku": "PACK_AQIQAH_KHITANAN",
        "name": "Undangan Aqiqah, Khitanan, Tasyakuran & Pengajian Keluarga",
        "category": "UNDANGAN_ACARA",
        "event_id": "RAMADHAN_2027",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "Kartu Ucapan Box Nasi + Undangan WA + Poster Acara + Story",
        "description": "Lengkap untuk acara keluarga Indonesia: stiker kotak nasi aqiqah, undangan khitanan siap sebar grup WA & kartu doa tasyakuran.",
        "accent_color": "#059669",
        "canva_url": "",
    },
    {
        "sku": "PACK_ULANG_TAHUN_PARTY",
        "name": "Undangan Ulang Tahun, Sweet 17 & Kids Birthday Party Pack",
        "category": "UNDANGAN_ACARA",
        "event_id": "VALENTINE_2027",
        "price_idr": 19000,
        "original_price_idr": 39000,
        "format_label": "Undangan Digital WA + Banner Backdrop + IG Story + Thank You Card",
        "description": "Desain ceria & aesthetic untuk undangan ulang tahun anak, Sweet Seventeen, bridal shower & acara kumpul komunitas.",
        "accent_color": "#EC4899",
        "canva_url": "",
    },
    {
        "sku": "PACK_BEAUTY_SKINCARE",
        "name": "Beauty Salon, Skincare, Makeup Artist & Fashion Lookbook Kit",
        "category": "UMKM_EVERGREEN",
        "event_id": "KARTINI_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Pricelist Treatment + Before/After Feed + Promo Skincare + Story",
        "description": "Estetika floral rose lembut kelas klinik kecantikan untuk MUA, salon, eyelash, skincare reseller & brand hijab/fashion.",
        "accent_color": "#DB2777",
        "canva_url": "",
    },
    {
        "sku": "PACK_BARBER_DISTRO",
        "name": "Barbershop, Thrift Shop & Streetwear Distro Promo Pack",
        "category": "UMKM_EVERGREEN",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 24000,
        "original_price_idr": 48000,
        "format_label": "Pricelist Potong Rambut + Drop Katalog Kaos + Promo + Story",
        "description": "Gaya bold editorial maskulin untuk barbershop lokal, toko thrift, distro streetwear, vape store & coffee bar.",
        "accent_color": "#E11D48",
        "canva_url": "",
    },
    {
        "sku": "PACK_PROPERTI_KOS",
        "name": "Agen Properti, Kost Eksklusif, Rental Mobil & Jasa Travel / Umroh",
        "category": "UMKM_EVERGREEN",
        "event_id": "IDUL_ADHA_2027",
        "price_idr": 29000,
        "original_price_idr": 59000,
        "format_label": "Brosur Unit + Pricelist Sewa + Paket Umroh/Tour + PPT Penawaran",
        "description": "Tampilan korporat emerald mewah yang menaikkan kepercayaan pembeli properti, sewa kos eksklusif, rental mobil & agen travel.",
        "accent_color": "#0F766E",
        "canva_url": "",
    },
    {
        "sku": "PACK_OTOMOTIF_BENGKEL",
        "name": "Bengkel Motor/Mobil, Cuci Steam, Detailing & Aksesoris Otomotif",
        "category": "UMKM_EVERGREEN",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 24000,
        "original_price_idr": 48000,
        "format_label": "Daftar Harga Servis + Promo Ganti Oli + Poster Cuci Mobil + Story",
        "description": "Desain tegas & kontras tinggi untuk bengkel servis, detailing mobil, jual beli motor bekas & toko sparepart.",
        "accent_color": "#EA580C",
        "canva_url": "",
    },
    {
        "sku": "PACK_BRAND_KIT_UMKM",
        "name": "Brand Kit UMKM Komplit (Logo Starter + Kartu Nama + Stiker + Invoice)",
        "category": "UMKM_EVERGREEN",
        "event_id": "NEWYEAR_2027",
        "price_idr": 35000,
        "original_price_idr": 69000,
        "format_label": "Template Logo + Kartu Nama + Stiker Kemasan + Nota/Invoice + Bio",
        "description": "Bangun identitas brand profesional dalam 10 menit! Cocok untuk UMKM baru yang ingin naik kelas tanpa bayar agensi jutaan.",
        "accent_color": "#B45309",
        "canva_url": "",
    },
    {
        "sku": "PACK_SHOPEE_TIKTOK_FRAME",
        "name": "Bingkai Produk Shopee, Tokopedia & TikTok Shop Live Overlay",
        "category": "CREATOR_COMMERCE",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Frame Foto Produk 1:1 + Badge Gratis Ongkir + Overlay Live 9:16",
        "description": "Bikin etalase Shopee & siaran TikTok Live langsung kelihatan seperti Official Mall! Tinggal ganti harga coret & voucher promo.",
        "accent_color": "#06B6D4",
        "canva_url": "",
    },
    {
        "sku": "PACK_YOUTUBE_THUMBNAIL",
        "name": "YouTube Thumbnail & TikTok / IG Reels Cover Viral Creator Pack",
        "category": "CREATOR_COMMERCE",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Thumbnail 16:9 High-CTR + Cover Reels/TikTok 9:16 + Channel Banner",
        "description": "Layout tipografi besar high-CTR ala kreator jutaan subscriber untuk gaming, edukasi, vlog, review produk & channel faceless.",
        "accent_color": "#A3E635",
        "canva_url": "",
    },
    {
        "sku": "PACK_MEDIA_KIT_INFLUENCER",
        "name": "Media Kit & Rate Card Influencer / Affiliate Kreator (Biar Dilirik Brand!)",
        "category": "CREATOR_COMMERCE",
        "event_id": "NEWYEAR_2027",
        "price_idr": 27000,
        "original_price_idr": 55000,
        "format_label": "PPTX Rate Card 5 Slide + Statistik Followers + Paket Endorse",
        "description": "Kirim penawaran endorsement & affiliate profesional ke brand besar dengan Media Kit & Rate Card rapi siap edit di HP.",
        "accent_color": "#8B5CF6",
        "canva_url": "",
    },
    {
        "sku": "PACK_CV_ATS_PRO",
        "name": "CV ATS-Friendly + Surat Lamaran + Portfolio Kerja (Lolos Screening HRD)",
        "category": "STUDENT_EVERGREEN",
        "event_id": "WISUDA_2027",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "CV ATS Modern + Cover Letter + Slide Portfolio Kerja + Tips HRD",
        "description": "Best-seller untuk fresh graduate, siswa SMK/SMA & pencari kerja! Format bersih terbaca mesin ATS perusahaan besar & BUMN.",
        "accent_color": "#2563EB",
        "canva_url": "",
    },
    {
        "sku": "PACK_PROPOSAL_SPONSOR",
        "name": "Proposal Sponsorship OSIS/BEM, LPJ Kegiatan & Startup Pitch Deck",
        "category": "STUDENT_EVERGREEN",
        "event_id": "HARDIKNAS_UTBK_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "PPTX 5 Slide Investor/Sponsor + RAB Anggaran + Paket Benefit Mitra",
        "description": "Bikin sponsor gampang ACC dana acara sekolah, kampus, karang taruna atau presentasi bisnis lomba kewirausahaan!",
        "accent_color": "#1D4ED8",
        "canva_url": "",
    },
    {
        "sku": "PACK_WORKSHEET_ANAK",
        "name": "Worksheet & Flashcard Edukasi Anak PAUD/TK Siap Cetak (Printable A4)",
        "category": "STUDENT_EVERGREEN",
        "event_id": "BACK_TO_SCHOOL_2027",
        "price_idr": 25000,
        "original_price_idr": 49000,
        "format_label": "Lembar Menulis Huruf/Angka + Berhitung + Mewarnai + Flashcard A4",
        "description": "Produk digital terlaris di Shopee & Lynk.id! Siap cetak untuk orang tua, guru PAUD/TK & bimbingan belajar anak usia dini.",
        "accent_color": "#F59E0B",
        "canva_url": "",
    },
    {
        "sku": "PACK_BUDGET_PLANNER",
        "name": "Budget Planner, Tracker Keuangan & Jadwal Kuliah / Habit Aesthetic",
        "category": "STUDENT_EVERGREEN",
        "event_id": "NEWYEAR_2027",
        "price_idr": 22000,
        "original_price_idr": 45000,
        "format_label": "Monthly Budget Sheet + Target Tabungan + Jadwal Kuliah + Habit A4",
        "description": "Atur uang saku, target tabungan, jadwal belajar & proyek harian pakai template planner aesthetic siap cetak atau diedit digital.",
        "accent_color": "#0EA5E9",
        "canva_url": "",
    },
    {
        "sku": "PACK_BIMBEL_WEBINAR",
        "name": "Poster Webinar, Seminar, Kursus, Bimbel & E-Sertifikat Panitia",
        "category": "STUDENT_EVERGREEN",
        "event_id": "HARDIKNAS_UTBK_2027",
        "price_idr": 24000,
        "original_price_idr": 48000,
        "format_label": "Poster Pembicara + E-Sertifikat Resmi + Virtual Background + Story",
        "description": "Paket lengkap untuk panitia webinar, bimbel UTBK, lembaga kursus & organisasi mahasiswa — tinggal ganti foto pembicara!",
        "accent_color": "#4F46E5",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_ESPORTS_HUB",
        "name": "Template Website Turnamen Esports & Registrasi Tim + Auto WA",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 39000,
        "original_price_idr": 79000,
        "format_label": "Web Registrasi Turnamen + Prize Pool + Jadwal Match + Form WA",
        "description": "Website khusus panitia turnamen MLBB/FF/Valorant: tampilkan prize pool, slot tim, jadwal bracket & formulir daftar tim otomatis kirim ke WA panitia!",
        "accent_color": "#E11D48",
        "canva_url": "",
    },
    {
        "sku": "PACK_WEB_LINK_BIO",
        "name": "Template Website Link-in-Bio Pro (Pengganti Linktree & Lynk.id Sendiri!)",
        "category": "WEBSITE_TEMPLATE",
        "event_id": "NEWYEAR_2027",
        "price_idr": 29000,
        "original_price_idr": 59000,
        "format_label": "Web Link-Bio Responsif + Katalog Produk + Tombol WA/IG/TikTok + Deploy Rp 0",
        "description": "Punya halaman Link-in-Bio sendiri tanpa watermark & tanpa biaya bulanan! Edit tombol, foto profil & link jualan langsung di website.",
        "accent_color": "#7C3AED",
        "canva_url": "",
    },
    {
        "sku": "SVC_BULK_CERT",
        "name": "Layanan Pro: Generator E-Sertifikat Massal Panitia (Hingga 300 PDF .ZIP)",
        "category": "PRO_SERVICE",
        "event_id": "HARDIKNAS_UTBK_2027",
        "price_idr": 25000,
        "original_price_idr": 59000,
        "format_label": "Generate Otomatis 1–300 Sertifikat PDF A4 Landscape dalam 1 ZIP",
        "description": "Paste daftar nama peserta acara/webinar/turnamen -> otomatis buat seluruh sertifikat PDF A4 tanpa watermark dalam hitungan detik!",
        "accent_color": "#B45309",
        "canva_url": "",
    },
    {
        "sku": "SVC_WEB_INVITE",
        "name": "Layanan Pro: Pembuat Undangan Web Interaktif Custom Link (/u) + RSVP WA",
        "category": "PRO_SERVICE",
        "event_id": "WISUDA_2027",
        "price_idr": 59000,
        "original_price_idr": 129000,
        "format_label": "Link Undangan Live + Countdown + Google Maps + Amplop Digital + RSVP WA",
        "description": "Aktifkan link undangan digital mewah tanpa watermark langsung online di kazeplay.vercel.app/u — tinggal sebar ke seluruh tamu WhatsApp!",
        "accent_color": "#059669",
        "canva_url": "",
    },
    {
        "sku": "SVC_AI_CALENDAR",
        "name": "Layanan Pro: AI Copywriter & Kalender Konten 30 Hari UMKM (CSV + TXT)",
        "category": "PRO_SERVICE",
        "event_id": "NEWYEAR_2027",
        "price_idr": 39000,
        "original_price_idr": 99000,
        "format_label": "Full 30 Hari Hook TikTok + Caption IG + Ide Visual + Hashtag + Export Excel CSV",
        "description": "Strategi konten 30 hari penuh siap posting khusus UMKM Indonesia, lengkap dengan export Excel/CSV & TXT siap copy-paste!",
        "accent_color": "#2563EB",
        "canva_url": "",
    },
    {
        "sku": "SVC_BULK_FRAME",
        "name": "Layanan Pro: Bingkai & Watermark Massal Foto Produk Shopee/TikTok (.ZIP)",
        "category": "PRO_SERVICE",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 19000,
        "original_price_idr": 49000,
        "format_label": "Proses Hingga 25 Foto Produk 1080x1080 HD Sekaligus dalam 1 ZIP",
        "description": "Upload banyak foto produk sekaligus -> otomatis tempel bingkai promo Official Mall, badge diskon & watermark nama toko kamu!",
        "accent_color": "#EE4D2D",
        "canva_url": "",
    },
    {
        "sku": "SVC_UMKM_PRINT_KIT",
        "name": "Layanan Pro: Kit Cetak Kasir UMKM (Standee QRIS A5 + Thank-You + Stiker + Invoice WA)",
        "category": "PRO_SERVICE",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 29000,
        "original_price_idr": 69000,
        "format_label": "Standee QRIS A5 PDF + Kartu Ucapan Paket + Stiker Kemasan + Nota Lunas WA",
        "description": "Upload QRIS toko & logo sekali klik -> otomatis jadi 4 materi cetak kasir & paket UMKM siap print di kertas A4/A5!",
        "accent_color": "#0F766E",
        "canva_url": "",
    },
    {
        "sku": "SVC_QR_MENU",
        "name": "Layanan Pro: Interactive QR Menu & Keranjang Order WA (/m) + Poster Meja PDF",
        "category": "PRO_SERVICE",
        "event_id": "HARBOLNAS_1111",
        "price_idr": 49000,
        "original_price_idr": 119000,
        "format_label": "Web Menu Live /m (HMAC-Signed) + Keranjang Order WA + Poster QR Meja A5 PDF",
        "description": "Pelanggan scan QR di meja -> pilih menu & jumlah -> pesanan langsung masuk ke WhatsApp kasir! Lengkap dengan poster QR meja siap cetak.",
        "accent_color": "#B45309",
        "canva_url": "",
    },
    {
        "sku": "SVC_EVENT_PASS_KIT",
        "name": "Layanan Pro: Generator ID Card Panitia & Tiket QR Unik Massal (8-up A4)",
        "category": "PRO_SERVICE",
        "event_id": "SUMPAH_PEMUDA_2027",
        "price_idr": 39000,
        "original_price_idr": 89000,
        "format_label": "Hingga 200 ID Card / Nametag / Tiket QR Unik dalam PDF A4 (8 Kartu/Lembar + Crop Marks)",
        "description": "Paste daftar Nama | Divisi panitia/peserta -> otomatis terbit PDF A4 siap potong lengkap dengan kode QR verifikasi unik di tiap kartu.",
        "accent_color": "#1D4ED8",
        "canva_url": "",
    },
    {
        "sku": "SVC_CV_ATS_BUILDER",
        "name": "Layanan Pro: CV ATS True-Text PDF Builder (Lolos Mesin HRD) + Cover Letter ID/EN",
        "category": "PRO_SERVICE",
        "event_id": "WISUDA_2027",
        "price_idr": 25000,
        "original_price_idr": 59000,
        "format_label": "PDF 1.4 Teks Asli (Bukan Gambar · 100% Terbaca ATS BUMN/Korporat) + Surat Lamaran ID/EN",
        "description": "Isi data diri, pengalaman & keahlian -> export PDF teks asli yang bisa di-select & dibaca sempurna oleh sistem ATS HRD perusahaan besar.",
        "accent_color": "#111112",
        "canva_url": "",
    },
    {
        "sku": "SVC_CAROUSEL_PRO",
        "name": "Layanan Pro: Carousel Editorial 7-Slide Otomatis (Canva Multi-Slide .PPTX + ZIP PNG)",
        "category": "PRO_SERVICE",
        "event_id": "NEWYEAR_2027",
        "price_idr": 29000,
        "original_price_idr": 69000,
        "format_label": "7 Slide IG/LinkedIn Editorial (Hook -> 5 Poin -> CTA) + Export Canva .PPTX & ZIP PNG HD",
        "description": "Tulis topik & poin utama sekali -> otomatis tersusun 7 slide carousel editorial siap upload ke Instagram/LinkedIn atau edit lanjutan di Canva.",
        "accent_color": "#9A7640",
        "canva_url": "",
    },
]


DEFAULT_AD_PACKAGES: List[Dict[str, Any]] = [
    {
        "code": "AD_BASIC_TG",
        "name": "Starter Broadcast (Telegram + Discord + Bluesky)",
        "price_idr": 25000,
        "duration_hours": 24,
        "channels": ["telegram", "discord", "bluesky"],
        "pin_post": False,
        "web_banner": False,
        "description": "1x Auto-Post poster editorial & link terlacak ke Telegram, Discord Partner & Bluesky + laporan klik.",
    },
    {
        "code": "AD_PRO_SOCIAL",
        "name": "All-Media Campaign (7 Kanal: TikTok Video 9:16 + X + IG + FB + Telegram Pin + Discord + Bluesky)",
        "price_idr": 59000,
        "duration_hours": 24,
        "channels": ["telegram", "discord", "tiktok", "instagram", "threads", "facebook", "bluesky", "twitter", "whatsapp"],
        "pin_post": True,
        "web_banner": False,
        "description": "Distribusi serentak ke seluruh jaringan media KAZEPLAY termasuk Video 9:16 TikTok & X + PIN 24 jam Telegram + laporan klik real-time.",
    },
    {
        "code": "AD_SULTAN_7D",
        "name": "Editorial Spotlight 7 Hari (Semua Kanal + Video 9:16 + Banner Web 7 Hari)",
        "price_idr": 129000,
        "duration_hours": 168,
        "channels": ["telegram", "discord", "tiktok", "instagram", "threads", "facebook", "bluesky", "twitter", "pinterest", "linkedin", "whatsapp"],
        "pin_post": True,
        "web_banner": True,
        "description": "Eksposur maksimal di seluruh jaringan media + Video 9:16 TikTok + PIN Telegram + Banner Spotlight eksklusif 7 hari di Website KAZEPLAY.",
    },
]


class KazePlayDB:
    def __init__(self, db_path: str = DB_PATH):
        self.db_path = db_path
        os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)
        self.init_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=20.0, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("PRAGMA busy_timeout=15000;")
        return conn

    def init_schema(self) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    telegram_id TEXT PRIMARY KEY,
                    username TEXT DEFAULT '',
                    full_name TEXT DEFAULT '',
                    referred_by TEXT DEFAULT '',
                    referral_points INTEGER DEFAULT 0,
                    created_at INTEGER NOT NULL,
                    last_seen_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS products (
                    sku TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    event_id TEXT DEFAULT '',
                    price_idr INTEGER NOT NULL,
                    original_price_idr INTEGER NOT NULL,
                    format_label TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    accent_color TEXT DEFAULT '#6366f1',
                    pack_file_path TEXT DEFAULT '',
                    canva_url TEXT DEFAULT '',
                    active INTEGER DEFAULT 1,
                    sold_count INTEGER DEFAULT 0,
                    updated_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS orders (
                    order_id TEXT PRIMARY KEY,
                    order_type TEXT NOT NULL,
                    sku_or_pkg TEXT NOT NULL,
                    item_name TEXT NOT NULL,
                    amount_idr INTEGER NOT NULL,
                    buyer_telegram_id TEXT DEFAULT '',
                    buyer_name TEXT DEFAULT '',
                    buyer_email TEXT DEFAULT '',
                    promo_code TEXT DEFAULT '',
                    provider TEXT NOT NULL,
                    provider_ref TEXT DEFAULT '',
                    payment_url TEXT DEFAULT '',
                    qr_string TEXT DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'PENDING',
                    download_token TEXT DEFAULT '',
                    meta_json TEXT DEFAULT '{}',
                    created_at INTEGER NOT NULL,
                    paid_at INTEGER DEFAULT 0,
                    delivered_at INTEGER DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS ad_campaigns (
                    campaign_id TEXT PRIMARY KEY,
                    order_id TEXT NOT NULL,
                    package_code TEXT NOT NULL,
                    advertiser_telegram_id TEXT DEFAULT '',
                    advertiser_name TEXT DEFAULT '',
                    title TEXT NOT NULL,
                    body TEXT NOT NULL,
                    target_url TEXT DEFAULT '',
                    channels_json TEXT DEFAULT '[]',
                    pin_post INTEGER DEFAULT 0,
                    web_banner INTEGER DEFAULT 0,
                    duration_hours INTEGER DEFAULT 24,
                    status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
                    moderation_notes TEXT DEFAULT '',
                    published_at INTEGER DEFAULT 0,
                    expires_at INTEGER DEFAULT 0,
                    telegram_message_id INTEGER DEFAULT 0,
                    click_count INTEGER DEFAULT 0,
                    dispatch_results_json TEXT DEFAULT '{}',
                    created_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS metrics_kv (
                    k TEXT PRIMARY KEY,
                    v INTEGER DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS runtime_kv (
                    k TEXT PRIMARY KEY,
                    v TEXT NOT NULL DEFAULT '',
                    updated_at INTEGER NOT NULL DEFAULT 0
                );

                CREATE TABLE IF NOT EXISTS social_posts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    post_type TEXT NOT NULL,
                    platform TEXT NOT NULL,
                    title TEXT DEFAULT '',
                    content TEXT NOT NULL,
                    status TEXT NOT NULL,
                    external_id TEXT DEFAULT '',
                    error_msg TEXT DEFAULT '',
                    created_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS giveaways_seen (
                    giveaway_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    platform TEXT DEFAULT '',
                    worth TEXT DEFAULT '',
                    open_url TEXT DEFAULT '',
                    image_url TEXT DEFAULT '',
                    posted_at INTEGER NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
                CREATE INDEX IF NOT EXISTS idx_ads_status ON ad_campaigns(status);
                CREATE INDEX IF NOT EXISTS idx_social_created ON social_posts(created_at DESC);
                """
            )
            now = int(time.time())
            for prod in DEFAULT_PRODUCTS:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO products
                    (sku, name, category, event_id, price_idr, original_price_idr, format_label,
                     description, accent_color, canva_url, active, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                    """,
                    (
                        prod["sku"],
                        prod["name"],
                        prod["category"],
                        prod["event_id"],
                        int(prod["price_idr"]),
                        int(prod["original_price_idr"]),
                        prod["format_label"],
                        prod["description"],
                        prod["accent_color"],
                        prod.get("canva_url", ""),
                        now,
                    ),
                )
            # Sync Pro Pass 30-day pricing migration seamlessly on existing databases
            pro_pass = DEFAULT_PRODUCTS[0]
            conn.execute(
                """
                UPDATE products
                SET name = ?, price_idr = ?, original_price_idr = ?, format_label = ?, description = ?, accent_color = ?
                WHERE sku = 'PACK_SULTAN_ALL_ACCESS' AND price_idr = 99000
                """,
                (
                    pro_pass["name"],
                    int(pro_pass["price_idr"]),
                    int(pro_pass["original_price_idr"]),
                    pro_pass["format_label"],
                    pro_pass["description"],
                    pro_pass["accent_color"],
                ),
            )
            conn.commit()
            cols = {r[1] for r in conn.execute("PRAGMA table_info(ad_campaigns)").fetchall()}
            if "click_count" not in cols:
                conn.execute("ALTER TABLE ad_campaigns ADD COLUMN click_count INTEGER DEFAULT 0")
            if "banner_image_url" not in cols:
                conn.execute("ALTER TABLE ad_campaigns ADD COLUMN banner_image_url TEXT DEFAULT ''")
            if "motion_preset" not in cols:
                conn.execute("ALTER TABLE ad_campaigns ADD COLUMN motion_preset TEXT DEFAULT 'client_keynote'")
            if "accent_hex" not in cols:
                conn.execute("ALTER TABLE ad_campaigns ADD COLUMN accent_hex TEXT DEFAULT '#9A7640'")
            ord_cols = {r[1] for r in conn.execute("PRAGMA table_info(orders)").fetchall()}
            if "exact_amount_idr" not in ord_cols:
                conn.execute("ALTER TABLE orders ADD COLUMN exact_amount_idr INTEGER DEFAULT 0")
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS web_accounts (
                    email TEXT PRIMARY KEY,
                    name TEXT DEFAULT '',
                    password_hash TEXT NOT NULL,
                    profile_json TEXT DEFAULT '{}',
                    created_at INTEGER DEFAULT 0,
                    updated_at INTEGER DEFAULT 0
                )
                """
            )
            conn.commit()

    # ---------- Users & Referrals ----------
    def upsert_user(
        self,
        telegram_id: str,
        username: str = "",
        full_name: str = "",
        referred_by: str = "",
    ) -> Dict[str, Any]:
        now = int(time.time())
        tid = str(telegram_id)
        ref = str(referred_by or "").strip()
        if ref == tid:
            ref = ""
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM users WHERE telegram_id = ?", (tid,)).fetchone()
            if row is None:
                conn.execute(
                    """
                    INSERT INTO users (telegram_id, username, full_name, referred_by, referral_points, created_at, last_seen_at)
                    VALUES (?, ?, ?, ?, 0, ?, ?)
                    """,
                    (tid, username or "", full_name or "", ref, now, now),
                )
                if ref:
                    conn.execute(
                        "UPDATE users SET referral_points = referral_points + 1 WHERE telegram_id = ?",
                        (ref,),
                    )
            else:
                conn.execute(
                    "UPDATE users SET username = ?, full_name = ?, last_seen_at = ? WHERE telegram_id = ?",
                    (username or row["username"], full_name or row["full_name"], now, tid),
                )
            conn.commit()
            out = conn.execute("SELECT * FROM users WHERE telegram_id = ?", (tid,)).fetchone()
            return dict(out) if out else {}

    # ---------- Products ----------
    def list_products(self, active_only: bool = True) -> List[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            q = "SELECT * FROM products WHERE active = 1 ORDER BY sold_count DESC, price_idr ASC" if active_only else "SELECT * FROM products ORDER BY sku ASC"
            return [dict(r) for r in conn.execute(q).fetchall()]

    def get_product(self, sku: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM products WHERE sku = ?", (sku,)).fetchone()
            return dict(row) if row else None

    def set_product_pack_path(self, sku: str, pack_path: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE products SET pack_file_path = ?, updated_at = ? WHERE sku = ?",
                (pack_path, int(time.time()), sku),
            )
            conn.commit()

    def update_product_canva_url(self, sku: str, canva_url: str) -> bool:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            cur = conn.execute(
                "UPDATE products SET canva_url = ?, updated_at = ? WHERE sku = ?",
                (canva_url.strip(), int(time.time()), sku),
            )
            conn.commit()
            return cur.rowcount > 0

    # ---------- Orders ----------
    def create_order(
        self,
        *,
        order_type: str,
        sku_or_pkg: str,
        item_name: str,
        amount_idr: int,
        provider: str,
        buyer_telegram_id: str = "",
        buyer_name: str = "",
        buyer_email: str = "",
        promo_code: str = "",
        meta: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        now = int(time.time())
        order_id = f"KP{time.strftime('%y%m%d')}{secrets.token_hex(3).upper()}"
        dl_token = secrets.token_urlsafe(18)
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO orders
                (order_id, order_type, sku_or_pkg, item_name, amount_idr, buyer_telegram_id,
                 buyer_name, buyer_email, promo_code, provider, status, download_token, meta_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)
                """,
                (
                    order_id,
                    order_type,
                    sku_or_pkg,
                    item_name,
                    int(amount_idr),
                    str(buyer_telegram_id or ""),
                    buyer_name or "Customer",
                    buyer_email or "",
                    promo_code or "",
                    provider,
                    dl_token,
                    json.dumps(meta or {}, ensure_ascii=False),
                    now,
                ),
            )
            conn.commit()
            return dict(conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone())

    def attach_payment_details(
        self, order_id: str, provider_ref: str, payment_url: str, qr_string: str = "", exact_amount_idr: int = 0
    ) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE orders SET provider_ref = ?, payment_url = ?, qr_string = ?, exact_amount_idr = COALESCE(NULLIF(?, 0), amount_idr) WHERE order_id = ?",
                (provider_ref or "", payment_url or "", qr_string or "", int(exact_amount_idr or 0), order_id),
            )
            conn.commit()

    def allocate_unique_amount(self, base_amount_idr: int, window_hours: int = 3) -> int:
        """
        Zero-collision unique nominal allocator for 0%-fee Auto-Mutation QRIS & Bank Transfer.
        Guarantees no two PENDING orders in the last `window_hours` share the same exact Rupiah amount!
        """
        cutoff = int(time.time()) - window_hours * 3600
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            used = {
                int(r[0])
                for r in conn.execute(
                    "SELECT COALESCE(NULLIF(exact_amount_idr, 0), amount_idr) FROM orders WHERE status = 'PENDING' AND created_at >= ?",
                    (cutoff,),
                ).fetchall()
            }
        base = int(base_amount_idr)
        for _ in range(120):
            cand = base + 101 + (secrets.randbelow(888))
            if cand not in used:
                return cand
        for suffix in range(101, 999):
            if base + suffix not in used:
                return base + suffix
        return base + 101

    def find_pending_order_by_exact_amount(self, nominal_idr: int, max_age_hours: int = 3) -> Optional[Dict[str, Any]]:
        """Match an incoming payment notification amount to a unique PENDING order for instant Auto-Lunas."""
        cutoff = int(time.time()) - max_age_hours * 3600
        amt = int(nominal_idr)
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute(
                """
                SELECT * FROM orders
                WHERE status = 'PENDING' AND created_at >= ?
                  AND (exact_amount_idr = ? OR (exact_amount_idr = 0 AND amount_idr = ?))
                ORDER BY created_at DESC LIMIT 1
                """,
                (cutoff, amt, amt),
            ).fetchone()
            return dict(row) if row else None

    def get_order(self, order_id: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
            return dict(row) if row else None

    def get_order_by_provider_ref(self, provider_ref: str) -> Optional[Dict[str, Any]]:
        if not provider_ref:
            return None
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE provider_ref = ?", (provider_ref,)).fetchone()
            return dict(row) if row else None

    def get_order_by_download_token(self, token: str) -> Optional[Dict[str, Any]]:
        if not token:
            return None
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM orders WHERE download_token = ?", (token,)).fetchone()
            return dict(row) if row else None

    def list_pending_orders(self, max_age_hours: int = 48) -> List[Dict[str, Any]]:
        cutoff = int(time.time()) - max_age_hours * 3600
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM orders WHERE status = 'PENDING' AND created_at >= ? ORDER BY created_at ASC",
                (cutoff,),
            ).fetchall()
            return [dict(r) for r in rows]

    def mark_order_paid(self, order_id: str) -> Optional[Dict[str, Any]]:
        """Idempotently transition order from PENDING/AWAITING_ACC -> PAID. Returns order dict ONLY if newly transitioned."""
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            cur = conn.execute(
                "UPDATE orders SET status = 'PAID', paid_at = ? WHERE order_id = ? AND status IN ('PENDING', 'AWAITING_ACC')",
                (now, order_id),
            )
            if cur.rowcount == 0:
                return None
            row = conn.execute("SELECT * FROM orders WHERE order_id = ?", (order_id,)).fetchone()
            if row and row["order_type"] == "DIGITAL_PRODUCT":
                conn.execute(
                    "UPDATE products SET sold_count = sold_count + 1 WHERE sku = ?",
                    (row["sku_or_pkg"],),
                )
            conn.commit()
            return dict(row) if row else None

    def mark_order_rejected(self, order_id: str) -> bool:
        """Idempotently transition a pending order -> REJECTED."""
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            cur = conn.execute(
                "UPDATE orders SET status = 'REJECTED' WHERE order_id = ? AND status IN ('PENDING', 'AWAITING_ACC')",
                (order_id,),
            )
            conn.commit()
            return cur.rowcount > 0

    def mark_order_delivered(self, order_id: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "UPDATE orders SET status = 'DELIVERED', delivered_at = ? WHERE order_id = ?",
                (int(time.time()), order_id),
            )
            conn.commit()

    # ---------- Self-Serve Ad Campaigns ----------
    def create_ad_campaign(
        self,
        *,
        order_id: str,
        package: Dict[str, Any],
        advertiser_telegram_id: str,
        advertiser_name: str,
        title: str,
        body: str,
        target_url: str,
        banner_image_url: str = "",
        motion_preset: str = "client_keynote",
        accent_hex: str = "#9A7640",
    ) -> Dict[str, Any]:
        now = int(time.time())
        cid = f"AD{time.strftime('%y%m%d')}{secrets.token_hex(3).upper()}"
        clean_preset = str(motion_preset or "client_keynote").strip()[:40] or "client_keynote"
        clean_accent = str(accent_hex or "#9A7640").strip()[:16] or "#9A7640"
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO ad_campaigns
                (campaign_id, order_id, package_code, advertiser_telegram_id, advertiser_name,
                 title, body, target_url, banner_image_url, motion_preset, accent_hex,
                 channels_json, pin_post, web_banner, duration_hours,
                 status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'AWAITING_PAYMENT', ?)
                """,
                (
                    cid,
                    order_id,
                    package["code"],
                    str(advertiser_telegram_id or ""),
                    advertiser_name or "Advertiser",
                    title,
                    body,
                    target_url or "",
                    banner_image_url or "",
                    clean_preset,
                    clean_accent,
                    json.dumps(package.get("channels") or []),
                    1 if package.get("pin_post") else 0,
                    1 if package.get("web_banner") else 0,
                    int(package.get("duration_hours", 24)),
                    now,
                ),
            )
            conn.commit()
            return dict(conn.execute("SELECT * FROM ad_campaigns WHERE campaign_id = ?", (cid,)).fetchone())

    def get_ad_by_campaign_id(self, campaign_id: str) -> Optional[Dict[str, Any]]:
        cid = str(campaign_id or "").strip().upper()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM ad_campaigns WHERE campaign_id = ?", (cid,)).fetchone()
            return dict(row) if row else None

    # ---------- Optional Web Accounts (Opsi A — Hybrid) ----------
    def register_web_account(self, email: str, name: str, password_hash: str, profile: Dict[str, Any]) -> Dict[str, Any]:
        em = str(email or "").strip().lower()
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            ex = conn.execute("SELECT email FROM web_accounts WHERE email = ?", (em,)).fetchone()
            if ex:
                return {"ok": False, "error": "Email sudah terdaftar. Silakan pilih tab Masuk."}
            prof = dict(profile or {})
            prof["email"] = em
            prof["name"] = name or prof.get("name") or em.split("@")[0]
            conn.execute(
                "INSERT INTO web_accounts (email, name, password_hash, profile_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (em, prof["name"], password_hash, json.dumps(prof, ensure_ascii=False), now, now),
            )
            conn.commit()
            return {"ok": True, "account": prof}

    def login_web_account(self, email: str, password_hash: str, incoming: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        em = str(email or "").strip().lower()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM web_accounts WHERE email = ?", (em,)).fetchone()
            if not row:
                return {"ok": False, "error": "Email belum terdaftar. Klik tab Daftar untuk membuat akun opsional."}
            if not secrets.compare_digest(str(row["password_hash"] or ""), str(password_hash or "")):
                return {"ok": False, "error": "Password / PIN tidak sesuai."}
            try:
                prof = json.loads(row["profile_json"] or "{}")
            except Exception:
                prof = {}
            prof["email"] = em
            prof["name"] = prof.get("name") or row["name"] or em.split("@")[0]
            if isinstance(incoming, dict):
                prof["orders"] = list(dict.fromkeys((prof.get("orders") or []) + (incoming.get("orders") or [])))[:40]
                prof["tokens"] = list(dict.fromkeys((prof.get("tokens") or []) + (incoming.get("tokens") or [])))[:25]
                conn.execute("UPDATE web_accounts SET profile_json = ?, updated_at = ? WHERE email = ?", (json.dumps(prof, ensure_ascii=False), int(time.time()), em))
                conn.commit()
            return {"ok": True, "account": prof}

    def get_web_account(self, email: str) -> Optional[Dict[str, Any]]:
        em = str(email or "").strip().lower()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM web_accounts WHERE email = ?", (em,)).fetchone()
            if not row:
                return None
            try:
                prof = json.loads(row["profile_json"] or "{}")
            except Exception:
                prof = {}
            prof["email"] = em
            prof["name"] = prof.get("name") or row["name"] or em.split("@")[0]
            return prof

    def sync_web_account(self, email: str, profile: Dict[str, Any]) -> Dict[str, Any]:
        em = str(email or "").strip().lower()
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM web_accounts WHERE email = ?", (em,)).fetchone()
            if not row:
                return {"ok": False, "error": "Akun tidak ditemukan."}
            try:
                prev = json.loads(row["profile_json"] or "{}")
            except Exception:
                prev = {}
            merged = dict(prev)
            merged.update(profile or {})
            merged["email"] = em
            merged["orders"] = list(dict.fromkeys((prev.get("orders") or []) + (profile.get("orders") or [])))[:40]
            merged["tokens"] = list(dict.fromkeys((prev.get("tokens") or []) + (profile.get("tokens") or [])))[:25]
            conn.execute(
                "UPDATE web_accounts SET name = ?, profile_json = ?, updated_at = ? WHERE email = ?",
                (merged.get("name") or row["name"], json.dumps(merged, ensure_ascii=False), now, em),
            )
            conn.commit()
            return {"ok": True, "account": merged}

    def get_ad_by_order(self, order_id: str) -> Optional[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT * FROM ad_campaigns WHERE order_id = ?", (order_id,)).fetchone()
            return dict(row) if row else None

    def mark_ad_published(
        self,
        campaign_id: str,
        duration_hours: int,
        telegram_message_id: int = 0,
        dispatch_results: Optional[Dict[str, Any]] = None,
    ) -> None:
        now = int(time.time())
        exp = now + max(1, int(duration_hours)) * 3600
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                UPDATE ad_campaigns
                SET status = 'PUBLISHED', published_at = ?, expires_at = ?,
                    telegram_message_id = ?, dispatch_results_json = ?
                WHERE campaign_id = ?
                """,
                (now, exp, int(telegram_message_id or 0), json.dumps(dispatch_results or {}), campaign_id),
            )
            conn.commit()

    def list_active_web_banners(self) -> List[Dict[str, Any]]:
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                """
                SELECT campaign_id, title, body, target_url, banner_image_url, expires_at
                FROM ad_campaigns
                WHERE status = 'PUBLISHED' AND web_banner = 1 AND expires_at > ?
                ORDER BY published_at DESC LIMIT 5
                """,
                (now,),
            ).fetchall()
            return [dict(r) for r in rows]

    def list_expired_published_ads(self) -> List[Dict[str, Any]]:
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM ad_campaigns WHERE status = 'PUBLISHED' AND expires_at > 0 AND expires_at <= ?",
                (now,),
            ).fetchall()
            return [dict(r) for r in rows]

    def mark_ad_expired(self, campaign_id: str) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute("UPDATE ad_campaigns SET status = 'EXPIRED' WHERE campaign_id = ?", (campaign_id,))
            conn.commit()

    def increment_ad_click(self, campaign_id: str) -> Optional[Dict[str, Any]]:
        """Atomically record an advertiser click and return campaign metadata for 302 redirect."""
        cid = str(campaign_id or "").strip().upper()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute(
                "SELECT campaign_id, title, target_url, status, click_count FROM ad_campaigns WHERE campaign_id = ?",
                (cid,),
            ).fetchone()
            if not row:
                return None
            conn.execute("UPDATE ad_campaigns SET click_count = COALESCE(click_count, 0) + 1 WHERE campaign_id = ?", (cid,))
            conn.commit()
            d = dict(row)
            d["click_count"] = int(d.get("click_count") or 0) + 1
            return d

    def increment_metric(self, key: str, delta: int = 1) -> int:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "INSERT INTO metrics_kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = v + ?",
                (key, int(delta), int(delta)),
            )
            conn.commit()
            row = conn.execute("SELECT v FROM metrics_kv WHERE k = ?", (key,)).fetchone()
            return int(row["v"]) if row else 0

    def get_metric(self, key: str) -> int:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT v FROM metrics_kv WHERE k = ?", (key,)).fetchone()
            return int(row["v"]) if row else 0

    def set_metric(self, key: str, value: int) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "INSERT INTO metrics_kv(k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
                (key, int(value)),
            )
            conn.commit()

    # ---------- Social Logs & Giveaways ----------
    def log_social_post(
        self,
        post_type: str,
        platform: str,
        title: str,
        content: str,
        status: str,
        external_id: str = "",
        error_msg: str = "",
    ) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT INTO social_posts (post_type, platform, title, content, status, external_id, error_msg, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (post_type, platform, title[:120], content[:2000], status, str(external_id or ""), str(error_msg or "")[:500], int(time.time())),
            )
            conn.commit()

    def is_giveaway_seen(self, giveaway_id: str) -> bool:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT 1 FROM giveaways_seen WHERE giveaway_id = ?", (str(giveaway_id),)).fetchone()
            return row is not None

    def mark_giveaway_seen(self, item: Dict[str, Any]) -> None:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                """
                INSERT OR IGNORE INTO giveaways_seen (giveaway_id, title, platform, worth, open_url, image_url, posted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(item.get("id", "")),
                    str(item.get("title", "")),
                    str(item.get("platforms", "")),
                    str(item.get("worth", "")),
                    str(item.get("open_giveaway_url", "")),
                    str(item.get("image", "")),
                    int(time.time()),
                ),
            )
            conn.commit()

    def list_recent_giveaways(self, limit: int = 8) -> List[Dict[str, Any]]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM giveaways_seen ORDER BY posted_at DESC LIMIT ?",
                (int(limit),),
            ).fetchall()
            return [dict(r) for r in rows]

    # ---------- Dashboard Stats & Safe Online Backup ----------
    def get_stats(self) -> Dict[str, Any]:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            users_n = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
            paid_n, rev_idr = conn.execute(
                "SELECT COUNT(*), COALESCE(SUM(amount_idr), 0) FROM orders WHERE status IN ('PAID', 'DELIVERED')"
            ).fetchone()
            pending_n = conn.execute("SELECT COUNT(*) FROM orders WHERE status = 'PENDING'").fetchone()[0]
            ads_active = conn.execute("SELECT COUNT(*) FROM ad_campaigns WHERE status = 'PUBLISHED'").fetchone()[0]
            posts_ok = conn.execute("SELECT COUNT(*) FROM social_posts WHERE status = 'SENT'").fetchone()[0]
            total_ad_clicks = conn.execute("SELECT COALESCE(SUM(click_count), 0) FROM ad_campaigns").fetchone()[0]
            web_visits = conn.execute("SELECT COALESCE(v, 0) FROM metrics_kv WHERE k = 'web_visits'").fetchone()
            return {
                "users_count": int(users_n or 0),
                "paid_orders_count": int(paid_n or 0),
                "pending_orders_count": int(pending_n or 0),
                "total_revenue_idr": int(rev_idr or 0),
                "active_ads_count": int(ads_active or 0),
                "total_ad_clicks": int(total_ad_clicks or 0),
                "social_posts_sent": int(posts_ok or 0),
                "web_visits": int(web_visits[0]) if web_visits else 0,
            }

    def get_period_snapshot(self, start_ts: int, end_ts: int) -> Dict[str, Any]:
        """Fetch all financial & KPI records within a [start_ts, end_ts) window for monthly reporting."""
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            orders = [
                dict(r)
                for r in conn.execute(
                    "SELECT * FROM orders WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC",
                    (int(start_ts), int(end_ts)),
                ).fetchall()
            ]
            ads_pub, ads_clicks = conn.execute(
                "SELECT COUNT(*), COALESCE(SUM(click_count), 0) FROM ad_campaigns WHERE published_at >= ? AND published_at < ?",
                (int(start_ts), int(end_ts)),
            ).fetchone()
            soc_ok = conn.execute(
                "SELECT COUNT(*) FROM social_posts WHERE status = 'SENT' AND created_at >= ? AND created_at < ?",
                (int(start_ts), int(end_ts)),
            ).fetchone()[0]
            soc_fail = conn.execute(
                "SELECT COUNT(*) FROM social_posts WHERE status IN ('FAILED', 'ERROR') AND created_at >= ? AND created_at < ?",
                (int(start_ts), int(end_ts)),
            ).fetchone()[0]
            gives = conn.execute(
                "SELECT COUNT(*) FROM giveaways_seen WHERE posted_at >= ? AND posted_at < ?",
                (int(start_ts), int(end_ts)),
            ).fetchone()[0]
            new_u = conn.execute(
                "SELECT COUNT(*) FROM users WHERE created_at >= ? AND created_at < ?",
                (int(start_ts), int(end_ts)),
            ).fetchone()[0]
            return {
                "orders": orders,
                "ads_published": int(ads_pub or 0),
                "ads_clicks": int(ads_clicks or 0),
                "social_sent": int(soc_ok or 0),
                "social_failed": int(soc_fail or 0),
                "giveaways_posted": int(gives or 0),
                "new_users": int(new_u or 0),
            }

    def list_recent_activity(self, limit: int = 12) -> List[Dict[str, Any]]:
        """Unified live activity feed for the Virtual Office HQ (orders, ads, social posts)."""
        items: List[Dict[str, Any]] = []
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            for o in conn.execute("SELECT order_id, order_type, item_name, amount_idr, status, created_at FROM orders ORDER BY created_at DESC LIMIT 8").fetchall():
                items.append({
                    "ts": int(o["created_at"]),
                    "agent": "Bima (Kasir QRIS)",
                    "icon": "💳",
                    "text": f"Order {o['order_id']} ({o['status']}): {o['item_name'][:42]} — Rp {int(o['amount_idr']):,}".replace(",", "."),
                })
            for a in conn.execute("SELECT campaign_id, title, status, click_count, created_at FROM ad_campaigns ORDER BY created_at DESC LIMIT 6").fetchall():
                items.append({
                    "ts": int(a["created_at"]),
                    "agent": "Ardi (Ad Guard)",
                    "icon": "🛡️",
                    "text": f"Iklan {a['campaign_id']} [{a['status']}]: {a['title'][:38]} ({int(a['click_count'] or 0)} klik)",
                })
            for s in conn.execute("SELECT platform, post_type, title, status, created_at FROM social_posts ORDER BY created_at DESC LIMIT 8").fetchall():
                items.append({
                    "ts": int(s["created_at"]),
                    "agent": "Sinta (Growth & Medsos)",
                    "icon": "📢",
                    "text": f"[{str(s['platform']).upper()} • {s['status']}] {s['title'][:42]}",
                })
        items.sort(key=lambda x: x["ts"], reverse=True)
        return items[:limit]

    def get_runtime_kv(self, key: str, default: str = "") -> str:
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            row = conn.execute("SELECT v FROM runtime_kv WHERE k=?", (str(key),)).fetchone()
            return str(row["v"]) if row and row["v"] is not None else default

    def set_runtime_kv(self, key: str, value: str) -> None:
        now = int(time.time())
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            conn.execute(
                "INSERT INTO runtime_kv (k, v, updated_at) VALUES (?, ?, ?) "
                "ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated_at=excluded.updated_at",
                (str(key), str(value), now),
            )
            conn.commit()

    def reset_test_orders(self, sku: str = "") -> Dict[str, Any]:
        """Cleanly reset test orders, sold_count, proof hashes & Vault sold_archive back to fresh ED-27A state."""
        sku_u = str(sku or "").strip().upper()
        with _DB_LOCK, contextlib.closing(self.connect()) as conn:
            if sku_u:
                orders_del = conn.execute("DELETE FROM orders WHERE UPPER(sku_or_pkg)=?", (sku_u,)).rowcount
                ads_del = 0
                conn.execute("UPDATE products SET sold_count=0 WHERE UPPER(sku)=?", (sku_u,))
                row = conn.execute("SELECT v FROM runtime_kv WHERE k='vault_inventory_json'").fetchone()
                if row and row["v"]:
                    try:
                        vst = json.loads(row["v"])
                        if isinstance(vst, dict):
                            (vst.get("editions") or {}).pop(sku_u, None)
                            vst["sold_archive"] = [
                                item for item in (vst.get("sold_archive") or [])
                                if str(item.get("sku") or "").upper() != sku_u
                            ]
                            conn.execute(
                                "INSERT OR REPLACE INTO runtime_kv (k, v, updated_at) VALUES (?, ?, ?)",
                                ("vault_inventory_json", json.dumps(vst, ensure_ascii=False), int(time.time())),
                            )
                    except Exception:
                        pass
            else:
                orders_del = conn.execute("DELETE FROM orders").rowcount
                ads_del = conn.execute("DELETE FROM ad_campaigns").rowcount
                conn.execute("UPDATE products SET sold_count=0")
                for tbl in ("sold_editions", "sku_vault"):
                    try:
                        conn.execute(f"DELETE FROM {tbl}")
                    except Exception:
                        pass
                for k in ("vault_inventory_json", "seen_proof_hashes_json", "broadcast_film_idx", "last_order_test"):
                    try:
                        conn.execute("DELETE FROM runtime_kv WHERE k=?", (k,))
                    except Exception:
                        pass
            conn.commit()
        return {"ok": True, "sku": sku_u or "ALL", "orders_cleared": int(orders_del or 0), "ads_cleared": int(ads_del or 0)}

    def create_consistent_backup(self, backup_dir: str = BACKUPS_DIR, keep_last: int = 7) -> str:
        """Online crash-safe SQLite backup (zero DB corruption even under live traffic)."""
        os.makedirs(backup_dir, exist_ok=True)
        fname = f"kazeplay_backup_{time.strftime('%Y%m%d_%H%M%S')}.db"
        dest = os.path.join(backup_dir, fname)
        with _DB_LOCK, contextlib.closing(self.connect()) as src, contextlib.closing(sqlite3.connect(dest)) as dst:
            src.backup(dst)
        # Rotate old backups so Termux storage stays clean
        existing = sorted(
            [os.path.join(backup_dir, f) for f in os.listdir(backup_dir) if f.endswith(".db")]
        )
        for old in existing[:-keep_last]:
            try:
                os.remove(old)
            except OSError:
                pass
        return dest


def get_ad_package(code: str) -> Optional[Dict[str, Any]]:
    c = str(code or "").strip().upper()
    for pkg in DEFAULT_AD_PACKAGES:
        if pkg["code"] == c:
            return pkg
    return None
