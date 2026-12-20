"""
KazePlay Digital Template Pack Factory v2.0 — Studio / Agency-Grade Output.
Every SKU gets a genuinely distinct, authentic Indonesian editorial art direction
(NOT generic dark-neon AI slop!), delivering in every downloadable ZIP:
  1. Genuine 5-Slide Editable PowerPoint (.pptx, widescreen 16:9 OOXML)
  2. Interactive Offline HTML Canvas Studio (`EDIT_LANGSUNG_DI_BROWSER.html`):
     Buyers customize Brand, Headline, Subline, Price/Prize, Date, WA/IG right on
     their phone or laptop and export crisp 1080x1080 IG Feed, 1080x1920 IG Story,
     or A4 Poster PNGs in 1 click — zero Canva Pro subscription required!
  3. 3 Vector Editable SVGs (IG Feed 1080x1080, IG Story 1080x1920, Poster A4)
  4. Crisp Studio Promo Preview PNG (1080x1080 via Pillow) for cross-platform auto-posts
"""
from __future__ import annotations

import io
import json
import os
import zipfile
from html import escape as xml_escape
from typing import Any, Dict, List, Optional, Tuple

from core.config import BASE_DIR, MEDIA_DIR, PACKS_DIR

TEMPLATES_ART_DIR = os.path.join(BASE_DIR, "web", "assets", "templates")

SKU_ARTWORK_MAP: Dict[str, Tuple[str, bool]] = {
    # (filename in web/assets/templates, is_light_bg) — 36 distinct studio packs across 22 HD artworks
    "PACK_SULTAN_ALL_ACCESS": ("tpl_sultan_obsidian.webp", False),
    "PACK_FREE_STARTER": ("tpl_umkm_cafe.webp", True),
    "PACK_NEWYEAR_2027": ("tpl_newyear_2027.webp", False),
    "PACK_RAMADHAN_2027": ("tpl_ramadhan_lebaran.webp", False),
    "PACK_LEBARAN_2027": ("tpl_ramadhan_lebaran.webp", False),
    "PACK_IMLEK_2027": ("tpl_imlek_lunar.webp", False),
    "PACK_VALENTINE_2027": ("tpl_valentine_rose.webp", True),
    "PACK_MERDEKA_82": ("tpl_merdeka_82.webp", True),
    "PACK_IDUL_ADHA_SANTRI": ("tpl_idul_adha_santri.webp", False),
    "PACK_KARTINI_GURU_IBU": ("tpl_kartini_ibu.webp", True),
    "PACK_WISUDA_GRAD": ("tpl_wisuda_grad.webp", True),
    "PACK_PENSI_PEMUDA": ("tpl_pensi_pemuda.webp", False),
    "PACK_HARBOLNAS_SALE": ("tpl_harbolnas_sale.webp", False),
    "PACK_NATAL_YEAREND": ("tpl_natal_yearend.webp", False),
    "PACK_UNDANGAN_NIKAH": ("tpl_wedding_ivory.webp", True),
    "PACK_AQIQAH_KHITANAN": ("tpl_ramadhan_lebaran.webp", False),
    "PACK_ULANG_TAHUN_PARTY": ("tpl_kids_pastel.webp", True),
    "PACK_UMKM_CAFE": ("tpl_umkm_cafe.webp", True),
    "PACK_UMKM_IG_BOOST": ("tpl_umkm_cafe.webp", True),
    "PACK_BEAUTY_SKINCARE": ("tpl_beauty_rose.webp", True),
    "PACK_BARBER_DISTRO": ("tpl_esports_cyber.webp", False),
    "PACK_PROPERTI_KOS": ("tpl_property_emerald.webp", True),
    "PACK_OTOMOTIF_BENGKEL": ("tpl_harbolnas_sale.webp", False),
    "PACK_BRAND_KIT_UMKM": ("tpl_wedding_ivory.webp", True),
    "PACK_SHOPEE_TIKTOK_FRAME": ("tpl_shopee_amber.webp", False),
    "PACK_YOUTUBE_THUMBNAIL": ("tpl_creator_neon.webp", False),
    "PACK_MEDIA_KIT_INFLUENCER": ("tpl_pensi_pemuda.webp", False),
    "PACK_ESPORTS_TOURNEY": ("tpl_esports_cyber.webp", False),
    "PACK_CV_ATS_PRO": ("tpl_cv_nordic.webp", True),
    "PACK_STUDENT_PPT_CV": ("tpl_student_campus.webp", True),
    "PACK_PROPOSAL_SPONSOR": ("tpl_cv_nordic.webp", True),
    "PACK_WORKSHEET_ANAK": ("tpl_kids_pastel.webp", True),
    "PACK_BUDGET_PLANNER": ("tpl_student_campus.webp", True),
    "PACK_BIMBEL_WEBINAR": ("tpl_cv_nordic.webp", True),
    "PACK_WEB_UMKM_CAFE": ("tpl_umkm_cafe.webp", True),
    "PACK_WEB_PORTFOLIO_EVENT": ("tpl_wedding_ivory.webp", True),
    "PACK_WEB_ESPORTS_HUB": ("tpl_esports_cyber.webp", False),
    "PACK_WEB_LINK_BIO": ("tpl_creator_neon.webp", False),
}


# Distinct real-world Indonesian studio palettes (warm editorial, sage Ramadhan, heritage Merdeka, tactical esports, cafe UMKM, clean campus)
STUDIO_THEMES: Dict[str, Dict[str, Any]] = {
    "PACK_NEWYEAR_2027": {
        "style": "EDITORIAL_GOLD",
        "bg": "#FAF7F0",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": "#B45309",
        "accent2": "#0F172A",
        "pill_bg": "#FEF3C7",
        "pill_fg": "#92400E",
        "tag": "EDISI SPESIAL • TAHUN BARU 2027",
        "sample_title": "SELAMAT TAHUN BARU 2027",
        "sample_sub": "Promo Spesial Awal Tahun • Diskon 25% Semua Menu & Layanan",
        "sample_meta": "1 – 15 JANUARI 2027  •  KHUSUS PELANGGAN BARU",
        "sample_cta": "ORDER SEKARANG • WA 0812-3456-7890",
        "slides": [
            ("TAHUN BARU 2027", "Selamat Tahun Baru 2027", "Mulai lembaran baru dengan strategi konten & promo yang rapi, hangat, dan berkelas."),
            ("HIGHLIGHT PROMO", "3 Penawaran Awal Tahun", "01. Paket Bundling Hemat 25%\n02. Bonus Gratis Ongkir Area Kota\n03. Voucher Khusus Pelanggan Loyal"),
            ("TIMELINE ACARA", "Jadwal Program Januari 2027", "Minggu 1: Launching Promo Tahun Baru\nMinggu 2: Flash Sale Akhir Pekan\nMinggu 3–4: Giveaway & Member Day"),
            ("PRICELIST RINGKAS", "Pilihan Paket Terbaik", "Starter — Rp 49.000 (Cocok Pemula)\nFavorit — Rp 99.000 (Paling Laris)\nKomplit — Rp 179.000 (Full Bonus)"),
            ("HUBUNGI KAMI", "Siap Memulai Tahun 2027?", "WhatsApp : 08xx-xxxx-xxxx\nInstagram: @brandkamu.id\nLokasi   : Jl. Contoh No. 27, Indonesia"),
        ],
    },
    "PACK_RAMADHAN_2027": {
        "style": "SAGE_ISLAMIC",
        "bg": "#F5F2EA",
        "surface": "#FFFFFF",
        "ink": "#163020",
        "muted": "#4A6154",
        "accent": "#B68D40",
        "accent2": "#163020",
        "pill_bg": "#E6EFE9",
        "pill_fg": "#163020",
        "tag": "RAMADHAN & IDUL FITRI 1448 H",
        "sample_title": "MARHABAN YA RAMADHAN",
        "sample_sub": "Pre-Order Hampers Lebaran Eksklusif • Kirim Seluruh Indonesia",
        "sample_meta": "OPEN PO BATCH 1–3  •  FREE KARTU UCAPAN CUSTOM",
        "sample_cta": "PESAN HAMPERS • WA 0812-3456-7890",
        "slides": [
            ("RAMADHAN 1448 H", "Marhaban Ya Ramadhan", "Katalog Hampers, Jadwal Imsakiyah & Agenda Kegiatan Ramadhan Penuh Berkah."),
            ("KOLEKSI HAMPERS", "Pilihan Paket Bingkisan", "Paket Sakinah — Rp 85.000 (2 Kue Kering + Kartu)\nPaket Mubarak — Rp 165.000 (4 Kue + Sajadah)\nPaket Royal — Rp 295.000 (Box Hardcover + Tasbih)"),
            ("JADWAL KEGIATAN", "Agenda Ramadhan & Bukber", "16.30 WIB : Berbagi Takjil Bersama\n17.45 WIB : Kajian Singkat Menjelang Buka\n18.10 WIB : Buka Puasa & Shalat Maghrib"),
            ("CARA PEMESANAN", "Alur Pre-Order Mudah", "1. Pilih paket & jumlah box\n2. Kirim daftar nama penerima kartu ucapan\n3. Pembayaran QRIS / Transfer Bank\n4. Pengiriman tepat waktu sebelum Lebaran"),
            ("IDUL FITRI 1448 H", "Taqabbalallahu Minna Wa Minkum", "WhatsApp : 08xx-xxxx-xxxx\nInstagram: @hampersberkah.id\nPemesanan Grup & Korporat Tersedia"),
        ],
    },
    "PACK_ESPORTS_TOURNEY": {
        "style": "TACTICAL_ESPORTS",
        "bg": "#111318",
        "surface": "#1A1E26",
        "ink": "#F8FAFC",
        "muted": "#94A3B8",
        "accent": "#E11D48",
        "accent2": "#FACC15",
        "pill_bg": "#2B1520",
        "pill_fg": "#FDA4AF",
        "tag": "OPEN REGISTRATION • MLBB / FF / VALORANT",
        "sample_title": "CHAMPIONSHIP CUP 2027",
        "sample_sub": "Total Hadiah Rp 3.000.000 + E-Sertifikat • Slot Terbatas 32 Tim",
        "sample_meta": "REGISTRASI Rp 25.000/TIM  •  TECHNICAL MEETING JUMAT 19.00 WIB",
        "sample_cta": "DAFTAR TIM SEKARANG • WA 0812-3456-7890",
        "slides": [
            ("ESPORTS TOURNAMENT", "Championship Cup 2027", "Proposal Sponsorship & Deck Resmi Panitia Turnamen Esports Pelajar & Umum."),
            ("DETAIL TURNAMEN", "Format & Skala Acara", "Game      : Mobile Legends / Free Fire\nKuota     : 32 Tim (160+ Pemain Aktif)\nFormat    : Eliminasi BO1 • Semifinal & Final BO3\nLive      : YouTube & TikTok Streaming"),
            ("PRIZE POOL", "Distribusi Hadiah Pemenang", "Juara 1 : Rp 1.500.000 + Trophy + E-Sertifikat\nJuara 2 : Rp 900.000 + E-Sertifikat\nJuara 3 : Rp 450.000 + E-Sertifikat\nMVP     : Rp 150.000 + Spotlight Post"),
            ("PAKET SPONSOR", "Benefit Mitra & Brand", "Silver (Rp 500rb) : Logo Poster + Adlibs MC\nGold (Rp 1.5jt)   : Overlay Live Stream + Reels\nTitle (Rp 3jt)    : Nama Acara + Full Media Kit"),
            ("KONTAK PANITIA", "Siap Bertanding & Berkolaborasi?", "CP Pendaftaran : 08xx-xxxx-xxxx\nCP Sponsorship : panitia@turnamen.id\nInstagram      : @esportscup.id"),
        ],
    },
    "PACK_STUDENT_PPT_CV": {
        "style": "NORDIC_ACADEMIC",
        "bg": "#FBF9F5",
        "surface": "#FFFFFF",
        "ink": "#1E293B",
        "muted": "#64748B",
        "accent": "#D95D39",
        "accent2": "#1E293B",
        "pill_bg": "#FDECE6",
        "pill_fg": "#9A3412",
        "tag": "STUDENT & CAMPUS EDITORIAL PACK",
        "sample_title": "HAPPY GRADUATION 2027",
        "sample_sub": "Ucapan Wisuda Aesthetic, Deck Presentasi & CV ATS Siap Pakai",
        "sample_meta": "COCOK UNTUK TUGAS SEKOLAH • SIDANG SKRIPSI • OSIS • BUKET WISUDA",
        "sample_cta": "EDIT CEPAT DI HP / LAPTOP",
        "slides": [
            ("PRESENTASI AKADEMIK", "Judul Materi / Penelitian Kamu", "Disusun oleh: Nama Lengkap (NIS / NIM) — Kelas / Fakultas — Tahun 2027"),
            ("LATAR BELAKANG", "Mengapa Topik Ini Penting?", "01. Fakta utama di lapangan saat ini\n02. Masalah spesifik yang ingin diselesaikan\n03. Tujuan & manfaat nyata bagi pembaca"),
            ("ANALISIS & DATA", "Temuan Utama Pembahasan", "Indikator A : Meningkat +42% dibanding tahun lalu\nIndikator B : Efisiensi waktu kerja naik 2.3x\nIndikator C : Kepuasan responden mencapai 89%"),
            ("SOLUSI & REKOMENDASI", "Langkah Implementasi", "Jangka Pendek : Uji coba prototipe skala kecil\nJangka Menengah: Evaluasi hasil & perbaikan\nJangka Panjang : Penerapan luas berkelanjutan"),
            ("KESIMPULAN", "Terima Kasih — Sesi Tanya Jawab", "Ringkasan 1 kalimat inti presentasi kamu di sini.\nEmail / IG: @namakamu.id"),
        ],
    },
    "PACK_MERDEKA_82": {
        "style": "HERITAGE_MERDEKA",
        "bg": "#FAF5EE",
        "surface": "#FFFFFF",
        "ink": "#1C1917",
        "muted": "#57534E",
        "accent": "#C81E1E",
        "accent2": "#B45309",
        "pill_bg": "#FEE2E2",
        "pill_fg": "#991B1B",
        "tag": "DIRGAHAYU REPUBLIK INDONESIA KE-82",
        "sample_title": "GEBYAR LOMBA 17 AGUSTUS",
        "sample_sub": "Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Menarik",
        "sample_meta": "MINGGU, 17 AGUSTUS 2027  •  LAPANGAN UTAMA MULAI 07.30 WIB",
        "sample_cta": "DAFTAR GRATIS • PANITIA KARANG TARUNA",
        "slides": [
            ("HUT RI KE-82", "Proposal Kegiatan 17 Agustus 2027", "Panitia Peringatan Hari Kemerdekaan — Karang Taruna / OSIS / RT-RW."),
            ("DAFTAR LOMBA", "Cabang Perlombaan & Peserta", "Kategori Anak   : Balap Kelereng, Makan Kerupuk\nKategori Remaja : Futsal Sarung, Tarik Tambang\nKategori Umum   : Jalan Sehat & Estafet Air"),
            ("RENCANA ANGGARAN", "Estimasi Dana Kegiatan", "Perlengkapan Lomba : Rp 1.250.000\nHadiah & Piala     : Rp 2.000.000\nKonsumsi & Tenda   : Rp 1.500.000\nTotal Kebutuhan    : Rp 4.750.000"),
            ("SUSUNAN PANITIA", "Struktur Pelaksana", "Ketua Pelaksana : Nama Ketua\nSekretaris      : Nama Sekretaris\nBendahara       : Nama Bendahara\nSie Acara & Humas: Tim Karang Taruna"),
            ("PENUTUP", "Mari Meriahkan Semangat Kemerdekaan!", "Donasi & Sponsorship Resmi:\nRekening Panitia • CP WA 08xx-xxxx-xxxx"),
        ],
    },
    "PACK_UMKM_CAFE": {
        "style": "WARM_CULINARY",
        "bg": "#FDF6EC",
        "surface": "#FFFFFF",
        "ink": "#2C1A12",
        "muted": "#6B4F43",
        "accent": "#EA580C",
        "accent2": "#2C1A12",
        "pill_bg": "#FFEDD5",
        "pill_fg": "#9A3412",
        "tag": "PROMO PAYDAY & MENU SPESIAL UMKM",
        "sample_title": "FLASH SALE HEMAT 30%",
        "sample_sub": "Menu Best Seller Kopi Susu & Snack Box • Pesan Antar Cepat",
        "sample_meta": "BERLAKU HARI INI  •  MINIMAL ORDER Rp 30.000 GRATIS ONGKIR",
        "sample_cta": "PESAN VIA WA • 0812-3456-7890",
        "slides": [
            ("KATALOG UMKM", "Menu & Promo Spesial Hari Ini", "Kualitas bahan segar pilihan dengan harga bersahabat untuk semua kalangan."),
            ("BEST SELLER", "3 Produk Paling Banyak Dipesan", "01. Es Kopi Susu Gula Aren — Rp 18.000\n02. Rice Bowl Ayam Sambal Matah — Rp 24.000\n03. Paket Bundling Berdua — Rp 38.000"),
            ("PROMO MINGGU INI", "Diskon Payday & Paket Ramean", "Beli 3 Gratis 1 khusus hari Jumat–Minggu\nDiskon 15% untuk pesanan rapat/kantor min. 10 pax"),
            ("TESTIMONI PELANGGAN", "Kenapa Pelanggan Balik Lagi?", "\"Rasanya konsisten enak, porsi pas, pengiriman cepat!\"\nRating 4.9 / 5.0 dari 300+ pesanan lokal."),
            ("ORDER SEKARANG", "Siap Kirim ke Lokasi Kamu!", "WhatsApp : 08xx-xxxx-xxxx\nGrabFood / GoFood / ShopeeFood: Nama Kedai\nBuka Setiap Hari 09.00 – 21.00 WIB"),
        ],
    },
    "PACK_UMKM_IG_BOOST": {
        "style": "WARM_CULINARY",
        "bg": "#FDF6EC",
        "surface": "#FFFFFF",
        "ink": "#2C1A12",
        "muted": "#6B4F43",
        "accent": "#EA580C",
        "accent2": "#2C1A12",
        "pill_bg": "#FFEDD5",
        "pill_fg": "#9A3412",
        "tag": "PROMO PAYDAY & MENU SPESIAL UMKM",
        "sample_title": "FLASH SALE HEMAT 30%",
        "sample_sub": "Menu Best Seller Kopi Susu & Snack Box • Pesan Antar Cepat",
        "sample_meta": "BERLAKU HARI INI  •  MINIMAL ORDER Rp 30.000 GRATIS ONGKIR",
        "sample_cta": "PESAN VIA WA • 0812-3456-7890",
        "slides": [
            ("KATALOG UMKM", "Menu & Promo Spesial Hari Ini", "Kualitas bahan segar pilihan dengan harga bersahabat untuk semua kalangan."),
            ("BEST SELLER", "3 Produk Paling Banyak Dipesan", "01. Es Kopi Susu Gula Aren — Rp 18.000\n02. Rice Bowl Ayam Sambal Matah — Rp 24.000\n03. Paket Bundling Berdua — Rp 38.000"),
            ("PROMO MINGGU INI", "Diskon Payday & Paket Ramean", "Beli 3 Gratis 1 khusus hari Jumat–Minggu\nDiskon 15% untuk pesanan rapat/kantor min. 10 pax"),
            ("TESTIMONI PELANGGAN", "Kenapa Pelanggan Balik Lagi?", "\"Rasanya konsisten enak, porsi pas, pengiriman cepat!\"\nRating 4.9 / 5.0 dari 300+ pesanan lokal."),
            ("ORDER SEKARANG", "Siap Kirim ke Lokasi Kamu!", "WhatsApp : 08xx-xxxx-xxxx\nGrabFood / GoFood / ShopeeFood: Nama Kedai\nBuka Setiap Hari 09.00 – 21.00 WIB"),
        ],
    },
    "PACK_WEB_UMKM_CAFE": {
        "style": "WEBSITE_UMKM",
        "bg": "#F4F7F6",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": "#0F766E",
        "accent2": "#0F172A",
        "pill_bg": "#CCFBF1",
        "pill_fg": "#115E59",
        "tag": "WEBSITE SIAP PAKAI • UMKM & CAFE",
        "sample_title": "WEBSITE TOKO & ORDER WA",
        "sample_sub": "Edit 1 File Config → Langsung Online Gratis di Vercel / Netlify",
        "sample_meta": "RESPONSIF HP & LAPTOP  •  KERANJANG OTOMATIS KE WHATSAPP",
        "sample_cta": "CUMA Rp 39.000 • FULL SOURCE CODE",
        "slides": [
            ("WEBSITE UMKM PRO", "Panduan Edit Website Toko Kamu", "Cukup buka file config.js dengan Notepad / VS Code lalu ubah nama toko, daftar menu, dan nomor WhatsApp."),
            ("DEPLOY GRATIS", "Cara Online Rp 0 di Vercel / Netlify", "1. Daftar gratis di app.netlify.com/drop\n2. Drag & drop folder website ini\n3. Website langsung online dalam 30 detik!"),
            ("FITUR UTAMA", "Apa Saja di Dalam Paket Ini?", "• Hero elegan & katalog menu otomatis\n• Tombol keranjang langsung format pesan WA\n• Integrasi Google Maps & jam operasional"),
        ],
    },
    "PACK_WORKSHEET_ANAK": {
        "style": "NORDIC_ACADEMIC",
        "bg": "#FFFBEB",
        "surface": "#FFFFFF",
        "ink": "#1E293B",
        "muted": "#64748B",
        "accent": "#F59E0B",
        "accent2": "#10B981",
        "pill_bg": "#FEF3C7",
        "pill_fg": "#92400E",
        "tag": "LEMBAR AKTIVITAS PAUD & TK • PRINTABLE A4",
        "sample_title": "BELAJAR HURUF & BERHITUNG",
        "sample_sub": "Menebalkan A-Z • Berhitung Dasar • Mewarnai • Flashcard Edukasi Anak A4",
        "sample_meta": "NAMA: ______________  •  KELAS: PAUD / TK",
        "sample_cta": "SIAP CETAK KERTAS A4 / F4",
        "slides": [
            ("WORKSHEET ANAK A4", "Belajar Huruf & Berhitung Seru", "Lembar aktivitas edukasi PAUD/TK siap cetak untuk orang tua & guru."),
            ("LATIHAN HURUF", "Menebalkan Huruf A – Z", "Kotak latihan menebalkan huruf besar & kecil bertahap agar motorik halus terlatih."),
            ("BERHITUNG CERIA", "Penjumlahan Visual Sederhana", "Latihan berhitung 1–10 dengan ilustrasi bintang, buah & kotak jawaban."),
            ("FLASHCARD EDUKASI", "Kartu Pintar Huruf & Angka", "Gunting sepanjang garis putus-putus untuk permainan tebak kata bersama anak."),
            ("PANDUAN CETAK", "Tips Cetak di Kertas A4", "Gunakan kertas HVS 80gsm/100gsm, pilih skala Fit to Page lalu cetak berwarna!"),
        ],
    },
    "PACK_CV_ATS_PRO": {
        "style": "NORDIC_ACADEMIC",
        "bg": "#F8FAFC",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": "#2563EB",
        "accent2": "#0F172A",
        "pill_bg": "#DBEAFE",
        "pill_fg": "#1E40AF",
        "tag": "CURRICULUM VITAE • ATS FRIENDLY HRD",
        "sample_title": "CV ATS & PORTFOLIO PRO",
        "sample_sub": "Format Bersih Terbaca Mesin ATS Perusahaan & BUMN + Surat Lamaran",
        "sample_meta": "EDIT CEPAT DI POWERPOINT / GOOGLE SLIDES / BROWSER",
        "sample_cta": "SIAP LAMAR KERJA & MAGANG",
        "slides": [
            ("CV ATS-FRIENDLY", "Nama Lengkap, Gelar", "Ringkasan profil singkat 3 baris menonjolkan pencapaian utama & target posisi."),
            ("PENGALAMAN KERJA", "Riwayat & Pencapaian Terukur", "• Posisi A (2025–2027): Meningkatkan efisiensi/penjualan +45%\n• Organisasi/Magang: Mengelola proyek & laporan rutin"),
            ("PENDIDIKAN & SKILL", "Latar Akademik & Keahlian ATS", "Pendidikan: S1 / SMK Jurusan (IPK/Nilai)\nKeahlian: Excel, Copywriting, Desain, Komunikasi, Manajemen Waktu"),
            ("SURAT LAMARAN", "Template Cover Letter Resmi", "Kepada Yth. HRD [Nama Perusahaan], saya mengajukan lamaran untuk posisi..."),
            ("PORTOFOLIO RINGKAS", "3 Proyek Terbaik Kamu", "01. Proyek Unggulan A\n02. Proyek Unggulan B\n03. Kontak WA & LinkedIn"),
        ],
    },
    "PACK_UNDANGAN_NIKAH": {
        "style": "EDITORIAL_GOLD",
        "bg": "#FAF7F0",
        "surface": "#FFFFFF",
        "ink": "#1C1917",
        "muted": "#57534E",
        "accent": "#B45309",
        "accent2": "#1C1917",
        "pill_bg": "#FEF3C7",
        "pill_fg": "#92400E",
        "tag": "THE WEDDING INVITATION • RSVP WA",
        "sample_title": "DINDA & RAKA",
        "sample_sub": "Minggu, 25 Mei 2027 • 09.00 WIB • Ballroom Hotel Nusantara",
        "sample_meta": "UNDANGAN DIGITAL STORY 9:16 + POSTER + SAVE THE DATE",
        "sample_cta": "KONFIRMASI KEHADIRAN (RSVP WA)",
        "slides": [
            ("THE WEDDING OF", "Dinda & Raka", "Dengan memohon rahmat dan ridho Tuhan YME, kami mengundang Bapak/Ibu/Saudara/i."),
            ("AKAD & RESEPSI", "Jadwal & Lokasi Acara", "Akad Nikah : 08.00 – 09.30 WIB\nResepsi    : 10.00 – 13.00 WIB\nLokasi     : Ballroom Hotel Nusantara"),
            ("GALERI & DOA", "Mohon Doa Restu", "Merupakan kehormatan bagi kami apabila Bapak/Ibu berkenan hadir dan memberi doa restu."),
            ("TURUT MENGUNDANG", "Keluarga Besar Mempelai", "Keluarga Bpk. [Nama] & Ibu [Nama]\nKeluarga Bpk. [Nama] & Ibu [Nama]"),
            ("RSVP WHATSAPP", "Konfirmasi Kehadiran", "Hubungi WA: 08xx-xxxx-xxxx • Google Maps Lokasi Acara"),
        ],
    },
    "PACK_BUDGET_PLANNER": {
        "style": "NORDIC_ACADEMIC",
        "bg": "#F0F9FF",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": "#0EA5E9",
        "accent2": "#10B981",
        "pill_bg": "#E0F2FE",
        "pill_fg": "#0369A1",
        "tag": "MONTHLY BUDGET & SAVING TRACKER A4",
        "sample_title": "RENCANA KEUANGAN BULANAN",
        "sample_sub": "Pemasukan • Pengeluaran • Target Dana Darurat • Habit Tracker Mingguan",
        "sample_meta": "FORMAT CETAK A4 & DIGITAL PLANNER",
        "sample_cta": "MULAI NABUNG TERATUR HARI INI",
        "slides": [
            ("BUDGET PLANNER", "Rencana Keuangan Bulanan", "Ringkasan pemasukan, batas pengeluaran harian & target tabungan."),
            ("ALOKASI 50/30/20", "Pembagian Pos Dana", "50% Kebutuhan Pokok\n30% Tabungan & Investasi\n20% Dana Darurat & Self-Reward"),
            ("CATATAN HARIAN", "Tabel Pengeluaran Mingguan", "Tanggal | Kategori | Nominal | Status Lunas"),
            ("TARGET TABUNGAN", "Checklist Dana Darurat", "Bulan 1–6: Checklist progres pencapaian tabungan pribadi."),
            ("EVALUASI BULANAN", "Refleksi & Target Bulan Depan", "Total berhasil ditabung & pos pengeluaran yang bisa dihemat."),
        ],
    },
    "PACK_WEB_PORTFOLIO_EVENT": {
        "style": "WEBSITE_PORTFOLIO",
        "bg": "#F8FAFC",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": "#1D4ED8",
        "accent2": "#0F172A",
        "pill_bg": "#DBEAFE",
        "pill_fg": "#1E40AF",
        "tag": "2-IN-1 WEBSITE • PORTOFOLIO & UNDANGAN",
        "sample_title": "WEB PORTOFOLIO & EVENT",
        "sample_sub": "2 Website Utuh Siap Pakai: Personal CV/Link-Bio + Undangan RSVP WA",
        "sample_meta": "DESAIN EDITORIAL BERSIH  •  HOSTING GRATIS SELAMANYA",
        "sample_cta": "CUMA Rp 35.000 • FULL SOURCE CODE",
        "slides": [
            ("2-IN-1 WEBSITE PACK", "Portofolio Elegan + Undangan Digital", "Cocok untuk siswa, mahasiswa, freelancer, maupun dijual kembali sebagai jasa pembuatan website!"),
            ("CARA CUSTOM", "Edit Tanpa Pusing Coding", "Ubah teks nama, proyek, jadwal acara, dan nomor WA di bagian CONFIG atas file HTML."),
            ("DEPLOY GRATIS", "Onlinekan dalam 2 Menit", "Upload ke Netlify Drop, Cloudflare Pages, atau Vercel — gratis SSL HTTPS selamanya."),
        ],
    },
}


def _hex_to_rgb(hex_color: str) -> Tuple[int, int, int]:
    h = (hex_color or "#6366f1").lstrip("#")
    if len(h) != 6:
        return (99, 102, 241)
    try:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return (99, 102, 241)


def _theme_for_sku(sku: str, prod: Dict[str, Any]) -> Dict[str, Any]:
    if sku in STUDIO_THEMES:
        return STUDIO_THEMES[sku]
    return {
        "style": "EDITORIAL_GOLD",
        "bg": "#FAF7F0",
        "surface": "#FFFFFF",
        "ink": "#0F172A",
        "muted": "#475569",
        "accent": prod.get("accent_color") or "#4F46E5",
        "accent2": "#0F172A",
        "pill_bg": "#EEF2FF",
        "pill_fg": "#3730A3",
        "tag": f"KAZEPLAY STUDIO • {sku}",
        "sample_title": prod.get("name", "Template Promo")[:34].upper(),
        "sample_sub": prod.get("description", "Desain rapi siap edit di HP dan Laptop")[:80],
        "sample_meta": "EDIT TEKS, WARNA & KONTAK SESUAI BRAND KAMU",
        "sample_cta": "HUBUNGI WA 0812-3456-7890",
        "slides": [
            ("KAZEPLAY STUDIO", prod.get("name", "Template"), prod.get("description", "")),
            ("SLIDE 02", "Sorotan Utama", "Poin 1: Detail produk/event\nPoin 2: Jadwal & lokasi\nPoin 3: Harga promo"),
            ("SLIDE 03", "Hubungi Kami", "WA: 08xx-xxxx-xxxx\nIG: @brandkamu"),
        ],
    }


def build_studio_pptx_bytes(theme: Dict[str, Any]) -> bytes:
    """
    Generate a genuine, clean 5-slide widescreen (16:9) PowerPoint .pptx deck
    matching authentic studio typography, light/dark card hierarchy, and page numbers.
    """
    bg_hex = theme["bg"].lstrip("#").upper()
    surf_hex = theme["surface"].lstrip("#").upper()
    ink_hex = theme["ink"].lstrip("#").upper()
    mut_hex = theme["muted"].lstrip("#").upper()
    acc_hex = theme["accent"].lstrip("#").upper()
    slides_data = theme["slides"]

    content_types = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
        '<Default Extension="xml" ContentType="application/xml"/>',
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
    ]
    for i in range(1, len(slides_data) + 1):
        content_types.append(
            f'<Override PartName="/ppt/slides/slide{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'
        )
    content_types.append("</Types>")

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>'
        "</Relationships>"
    )

    sld_ids = []
    pres_rels = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
    ]
    for idx in range(1, len(slides_data) + 1):
        rid = f"rId{idx + 1}"
        sld_ids.append(f'<p:sldId id="{255 + idx}" r:id="{rid}"/>')
        pres_rels.append(
            f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{idx}.xml"/>'
        )
    pres_rels.append("</Relationships>")

    presentation_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
        '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
        f'<p:sldIdLst>{"".join(sld_ids)}</p:sldIdLst>'
        '<p:sldSz cx="12192000" cy="6858000"/>'
        '<p:notesSz cx="6858000" cy="9144000"/>'
        "</p:presentation>"
    )
    slide_master_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
        f'<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="{bg_hex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
        '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/></p:spTree></p:cSld>'
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" '
        'accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'
        "</p:sldMaster>"
    )
    slide_master_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>'
        "</Relationships>"
    )
    slide_layout_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">'
        '<p:cSld name="Studio Layout"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        '<p:grpSpPr/></p:spTree></p:cSld></p:sldLayout>'
    )
    slide_layout_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>'
        "</Relationships>"
    )
    theme_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="StudioTheme">'
        '<a:themeElements><a:clrScheme name="Studio">'
        f'<a:dk1><a:srgbClr val="{ink_hex}"/></a:dk1><a:lt1><a:srgbClr val="{bg_hex}"/></a:lt1>'
        f'<a:dk2><a:srgbClr val="{mut_hex}"/></a:dk2><a:lt2><a:srgbClr val="{surf_hex}"/></a:lt2>'
        f'<a:accent1><a:srgbClr val="{acc_hex}"/></a:accent1><a:accent2><a:srgbClr val="0F172A"/></a:accent2>'
        '<a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4>'
        '<a:accent5><a:srgbClr val="6366F1"/></a:accent5><a:accent6><a:srgbClr val="EF4444"/></a:accent6>'
        '<a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="64748B"/></a:folHlink>'
        '</a:clrScheme><a:fontScheme name="StudioFonts">'
        '<a:majorFont><a:latin typeface="Segoe UI"/></a:majorFont>'
        '<a:minorFont><a:latin typeface="Segoe UI"/></a:minorFont>'
        '</a:fontScheme><a:fmtScheme name="StudioFmt"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>'
        '<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>'
        '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>'
        '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>'
        "</a:themeElements></a:theme>"
    )
    slide_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        "</Relationships>"
    )

    def _paragraphs_xml(body_text: str, sz: int, color_hex: str, bold: bool = False) -> str:
        b_attr = ' b="1"' if bold else ""
        out = []
        for line in (body_text or "").split("\n"):
            out.append(
                f'<a:p><a:pPr spcAft="120000"/><a:r><a:rPr lang="id-ID" sz="{sz}"{b_attr}>'
                f'<a:solidFill><a:srgbClr val="{color_hex}"/></a:solidFill></a:rPr>'
                f'<a:t>{xml_escape(line)}</a:t></a:r></a:p>'
            )
        return "".join(out)

    def _slide_xml(idx: int, total: int, badge: str, heading: str, body: str) -> str:
        return (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
            f'<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="{bg_hex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
            '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
            # Left Editorial Vertical Accent Strip
            '<p:sp><p:nvSpPr><p:cNvPr id="2" name="LeftAccent"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="260000" cy="6858000"/></a:xfrm>'
            f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="{acc_hex}"/></a:solidFill></p:spPr></p:sp>'
            # Clean Elevated Content Card
            '<p:sp><p:nvSpPr><p:cNvPr id="3" name="MainCard"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="720000" y="640000"/><a:ext cx="10750000" cy="5400000"/></a:xfrm>'
            f'<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 4000"/></a:avLst></a:prstGeom>'
            f'<a:solidFill><a:srgbClr val="{surf_hex}"/></a:solidFill>'
            f'<a:ln w="12700"><a:solidFill><a:srgbClr val="{acc_hex}"/></a:solidFill></a:ln></p:spPr></p:sp>'
            # Kicker Badge
            '<p:sp><p:nvSpPr><p:cNvPr id="4" name="Kicker"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="1150000" y="1020000"/><a:ext cx="9800000" cy="420000"/></a:xfrm></p:spPr>'
            f'<p:txBody><a:bodyPr/><a:lstStyle/>{_paragraphs_xml(badge.upper(), 1500, acc_hex, bold=True)}</p:txBody></p:sp>'
            # Heading
            '<p:sp><p:nvSpPr><p:cNvPr id="5" name="Heading"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="1150000" y="1500000"/><a:ext cx="9800000" cy="1150000"/></a:xfrm></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>{_paragraphs_xml(heading, 3600, ink_hex, bold=True)}</p:txBody></p:sp>'
            # Divider line
            '<p:sp><p:nvSpPr><p:cNvPr id="6" name="Divider"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="1150000" y="2740000"/><a:ext cx="2400000" cy="48000"/></a:xfrm>'
            f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="{acc_hex}"/></a:solidFill></p:spPr></p:sp>'
            # Body Content
            '<p:sp><p:nvSpPr><p:cNvPr id="7" name="Body"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="1150000" y="3020000"/><a:ext cx="9800000" cy="2600000"/></a:xfrm></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>{_paragraphs_xml(body, 2100, mut_hex, bold=False)}</p:txBody></p:sp>'
            # Footer Slide Number
            '<p:sp><p:nvSpPr><p:cNvPr id="8" name="Footer"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            '<p:spPr><a:xfrm><a:off x="720000" y="6220000"/><a:ext cx="10750000" cy="340000"/></a:xfrm></p:spPr>'
            f'<p:txBody><a:bodyPr/><a:lstStyle/>{_paragraphs_xml(f"Slide {idx:02d} / {total:02d}  •  Edit teks & logo langsung di PowerPoint / Google Slides / Canva", 1200, mut_hex)}</p:txBody></p:sp>'
            "</p:spTree></p:cSld></p:sld>"
        )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", "".join(content_types))
        zf.writestr("_rels/.rels", root_rels)
        zf.writestr("ppt/presentation.xml", presentation_xml)
        zf.writestr("ppt/_rels/presentation.xml.rels", "".join(pres_rels))
        zf.writestr("ppt/slideMasters/slideMaster1.xml", slide_master_xml)
        zf.writestr("ppt/slideMasters/_rels/slideMaster1.xml.rels", slide_master_rels)
        zf.writestr("ppt/slideLayouts/slideLayout1.xml", slide_layout_xml)
        zf.writestr("ppt/slideLayouts/_rels/slideLayout1.xml.rels", slide_layout_rels)
        zf.writestr("ppt/theme/theme1.xml", theme_xml)
        for i, (badge, heading, body) in enumerate(slides_data, start=1):
            zf.writestr(f"ppt/slides/slide{i}.xml", _slide_xml(i, len(slides_data), badge, heading, body))
            zf.writestr(f"ppt/slides/_rels/slide{i}.xml.rels", slide_rels)
    return buf.getvalue()


def _build_editorial_svg(width: int, height: int, theme: Dict[str, Any], format_badge: str) -> str:
    bg = theme["bg"]
    surf = theme["surface"]
    ink = theme["ink"]
    mut = theme["muted"]
    acc = theme["accent"]
    pill_bg = theme["pill_bg"]
    pill_fg = theme["pill_fg"]
    pad = int(width * 0.075)
    card_w = width - 2 * pad
    card_h = height - 2 * pad

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <rect width="{width}" height="{height}" fill="{bg}"/>
  <rect x="0" y="0" width="{width}" height="22" fill="{acc}"/>
  <rect x="{pad}" y="{pad}" width="{card_w}" height="{card_h}" rx="28" fill="{surf}" stroke="{acc}" stroke-width="3"/>
  <rect x="{pad + 56}" y="{pad + 56}" width="{min(560, card_w - 112)}" height="54" rx="27" fill="{pill_bg}"/>
  <text x="{pad + 84}" y="{pad + 91}" fill="{pill_fg}" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700">{xml_escape(theme['tag'][:38])}</text>
  <text x="{pad + 56}" y="{int(height * 0.34)}" fill="{ink}" font-family="Georgia, Segoe UI, serif" font-size="{int(width * 0.056)}" font-weight="700">{xml_escape(theme['sample_title'][:28])}</text>
  <rect x="{pad + 56}" y="{int(height * 0.39)}" width="140" height="8" rx="4" fill="{acc}"/>
  <text x="{pad + 56}" y="{int(height * 0.48)}" fill="{mut}" font-family="Segoe UI, Arial, sans-serif" font-size="{int(width * 0.029)}">{xml_escape(theme['sample_sub'][:48])}</text>
  <text x="{pad + 56}" y="{int(height * 0.56)}" fill="{ink}" font-family="Segoe UI, Arial, sans-serif" font-size="{int(width * 0.024)}" font-weight="600">{xml_escape(theme['sample_meta'][:52])}</text>
  <rect x="{pad + 56}" y="{height - pad - 156}" width="{card_w - 112}" height="96" rx="18" fill="{acc}"/>
  <text x="{int(width / 2)}" y="{height - pad - 96}" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-size="{int(width * 0.028)}" font-weight="700">{xml_escape(theme['sample_cta'][:40])}</text>
  <text x="{width - pad - 56}" y="{pad + 91}" text-anchor="end" fill="{mut}" font-family="Segoe UI, Arial, sans-serif" font-size="18">{xml_escape(format_badge)}</text>
</svg>
"""


def _build_offline_html_studio(prod: Dict[str, Any], theme: Dict[str, Any]) -> str:
    """
    Offline 1-click Interactive Design Editor shipped inside EVERY ZIP pack!
    Buyers open it in Chrome/Safari on their phone or laptop, edit text/brand/colors,
    switch between IG Feed (1080x1080), IG Story (1080x1920), and Poster A4, and export HD PNG!
    """
    cfg_json = json.dumps(
        {
            "sku": prod["sku"],
            "name": prod["name"],
            "bg": theme["bg"],
            "surface": theme["surface"],
            "ink": theme["ink"],
            "muted": theme["muted"],
            "accent": theme["accent"],
            "pill_bg": theme["pill_bg"],
            "pill_fg": theme["pill_fg"],
            "tag": theme["tag"],
            "title": theme["sample_title"],
            "sub": theme["sample_sub"],
            "meta": theme["sample_meta"],
            "cta": theme["sample_cta"],
        },
        ensure_ascii=False,
    )
    return f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Editor Instan — {xml_escape(prod['name'])}</title>
<style>
  body{{font-family:system-ui,sans-serif;background:#0f172a;color:#f8fafc;margin:0;padding:20px;}}
  .wrap{{max-width:1080px;margin:0 auto;display:grid;grid-template-columns:360px 1fr;gap:24px;}}
  @media(max-width:820px){{.wrap{{grid-template-columns:1fr;}}}}
  .panel{{background:#1e293b;border-radius:16px;padding:20px;border:1px solid #334155;}}
  label{{display:block;font-size:12px;font-weight:700;color:#cbd5e1;margin-top:12px;}}
  input,textarea,select{{width:100%;box-sizing:border-box;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:10px;padding:10px;margin-top:5px;font-size:14px;}}
  .btn{{margin-top:16px;width:100%;background:#10b981;color:#fff;border:none;border-radius:12px;padding:13px;font-weight:800;font-size:15px;cursor:pointer;}}
  canvas{{max-width:100%;height:auto;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,0.45);}}
</style>
</head>
<body>
<div class="wrap">
  <div class="panel">
    <h2 style="margin:0 0 6px;">Studio Edit Instan (Offline)</h2>
    <p style="font-size:12.5px;color:#94a3b8;margin:0 0 10px;">Ganti teks di bawah → langsung download PNG resolusi HD siap upload ke IG/WA/Cetak!</p>
    <label>Ukuran Kanvas</label>
    <select id="sz" onchange="draw()">
      <option value="1080x1080">IG Feed Persegi (1080 × 1080 px)</option>
      <option value="1080x1920">IG Story / Reels / TikTok (1080 × 1920 px)</option>
      <option value="1240x1754">Poster A4 Siap Cetak (1240 × 1754 px)</option>
    </select>
    <label>Badge / Label Acara</label><input id="fTag" oninput="draw()">
    <label>Judul Utama</label><input id="fTitle" oninput="draw()">
    <label>Deskripsi / Detail Promo</label><textarea id="fSub" rows="2" oninput="draw()"></textarea>
    <label>Info Tanggal / Syarat</label><input id="fMeta" oninput="draw()">
    <label>Tombol CTA / Kontak WA & IG</label><input id="fCta" oninput="draw()">
    <label>Warna Aksen Brand</label><input id="fAcc" type="color" oninput="draw()">
    <button class="btn" onclick="downloadPng()">⬇️ Download PNG HD Siap Posting</button>
  </div>
  <div style="text-align:center;">
    <canvas id="cv" width="1080" height="1080"></canvas>
  </div>
</div>
<script>
const T = {cfg_json};
document.getElementById('fTag').value = T.tag;
document.getElementById('fTitle').value = T.title;
document.getElementById('fSub').value = T.sub;
document.getElementById('fMeta').value = T.meta;
document.getElementById('fCta').value = T.cta;
document.getElementById('fAcc').value = T.accent;

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {{
  const words = (text || '').split(' ');
  let line = '', lines = [];
  for (let w of words) {{
    let test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {{ lines.push(line); line = w; }}
    else line = test;
  }}
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH));
  return Math.min(lines.length, maxLines);
}}
function roundRect(ctx, x, y, w, h, r) {{
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}}
function draw() {{
  const [W, H] = document.getElementById('sz').value.split('x').map(Number);
  const cv = document.getElementById('cv'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const acc = document.getElementById('fAcc').value;
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  // Subtle editorial architectural grid lines
  ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 2;
  for (let gx = 90; gx < W; gx += 180) {{ ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }}
  ctx.fillStyle = acc; ctx.fillRect(0, 0, W, 24);
  const pad = Math.round(W * 0.07);
  roundRect(ctx, pad, pad, W - pad*2, H - pad*2, 32);
  ctx.fillStyle = T.surface; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = acc; ctx.stroke();
  // Kicker pill
  const inX = pad + 64, maxW = W - (inX * 2);
  roundRect(ctx, inX, pad + 68, Math.min(maxW, 640), 58, 29);
  ctx.fillStyle = T.pill_bg; ctx.fill();
  ctx.fillStyle = T.pill_fg; ctx.font = '700 24px Segoe UI, sans-serif';
  ctx.fillText(document.getElementById('fTag').value.toUpperCase(), inX + 28, pad + 106);
  // Headline
  ctx.fillStyle = T.ink; ctx.font = `800 ${{Math.round(W*0.072)}}px Georgia, Segoe UI, serif`;
  const hLines = wrapText(ctx, document.getElementById('fTitle').value, inX, Math.round(H * 0.28), maxW, Math.round(W*0.085), 3);
  const divY = Math.round(H * 0.28) + hLines * Math.round(W*0.085) + 12;
  ctx.fillStyle = acc; ctx.fillRect(inX, divY, 150, 10);
  // Subline
  ctx.fillStyle = T.muted; ctx.font = `500 ${{Math.round(W*0.035)}}px Segoe UI, sans-serif`;
  wrapText(ctx, document.getElementById('fSub').value, inX, divY + 72, maxW, Math.round(W*0.048), 4);
  // Meta strip
  ctx.fillStyle = T.ink; ctx.font = `700 ${{Math.round(W*0.025)}}px Segoe UI, sans-serif`;
  wrapText(ctx, document.getElementById('fMeta').value, inX, H - pad - 220, maxW, 38, 2);
  // CTA button
  roundRect(ctx, inX, H - pad - 156, maxW, 96, 20);
  ctx.fillStyle = acc; ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = `800 ${{Math.round(W*0.031)}}px Segoe UI, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(document.getElementById('fCta').value, W / 2, H - pad - 96);
  ctx.textAlign = 'left';
}}
function downloadPng() {{
  const a = document.createElement('a');
  a.download = `KazePlay_${{T.sku}}_${{document.getElementById('sz').value}}.png`;
  a.href = document.getElementById('cv').toDataURL('image/png');
  a.click();
}}
draw();
</script>
</body></html>
"""


def generate_promo_card_png(
    title: str,
    subtitle: str,
    badge: str,
    price_text: str,
    accent_hex: str = "#B45309",
    out_path: Optional[str] = None,
    bg_hex: str = "#FAF7F0",
    surface_hex: str = "#FFFFFF",
    ink_hex: str = "#0F172A",
    muted_hex: str = "#475569",
    pill_bg_hex: str = "#FEF3C7",
    pill_fg_hex: str = "#92400E",
    style: str = "EDITORIAL_GOLD",
    bg_image_path: Optional[str] = None,
    is_light_artwork: bool = False,
) -> Optional[str]:
    """
    Generate agency-grade 1080x1080 studio & advertising cards via Pillow.
    When real photorealistic studio artwork (`bg_image_path` or auto-matched) exists,
    composites crisp editorial typography directly onto the studio artwork!
    """
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        return None

    os.makedirs(MEDIA_DIR, exist_ok=True)
    target = out_path or os.path.join(MEDIA_DIR, "promo_latest.png")
    bg = _hex_to_rgb(bg_hex)
    surf = _hex_to_rgb(surface_hex)
    ink = _hex_to_rgb(ink_hex)
    mut = _hex_to_rgb(muted_hex)
    acc = _hex_to_rgb(accent_hex)
    p_bg = _hex_to_rgb(pill_bg_hex)
    p_fg = _hex_to_rgb(pill_fg_hex)

    # Auto-pick photorealistic studio artwork for Paid Promote ads if none explicitly passed
    art_path = bg_image_path
    light_art = is_light_artwork
    if not art_path and "SPONSORED" in (badge or "").upper():
        blob = f"{title} {subtitle} {badge}".lower()
        if any(k in blob for k in ("flash sale", "harbolnas", "11.11", "12.12", "big sale", "mega sale", "payday sale", "cuci gudang")):
            cand_name, cand_light, acc = "tpl_harbolnas_sale.webp", False, (234, 88, 12)
        elif any(k in blob for k in ("mlbb", "esport", "turnamen", "valorant", "free fire", "ff ", "pubg", "tournament", "scrim")):
            cand_name, cand_light, acc = "tpl_esports_cyber.webp", False, (225, 29, 72)
        elif any(k in blob for k in ("kopi", "cafe", "kafe", "kedai", "makan", "kuliner", "resto", "menu", "umkm", "snack", "boba")):
            cand_name, cand_light, acc = "tpl_umkm_cafe.webp", True, (217, 79, 26)
        elif any(k in blob for k in ("ramadhan", "lebaran", "hampers", "bukber", "takjil", "idul fitri")):
            cand_name, cand_light, acc = "tpl_ramadhan_lebaran.webp", False, (180, 134, 48)
        elif any(k in blob for k in ("wisuda", "kampus", "bimbel", "utbk", "seminar", "kursus", "pelajar")):
            cand_name, cand_light, acc = "tpl_student_campus.webp", True, (29, 78, 216)
        elif any(k in blob for k in ("pensi", "konser", "musik", "festival", "tiket", "event")):
            cand_name, cand_light, acc = "tpl_pensi_pemuda.webp", False, (192, 38, 211)
        elif any(k in blob for k in ("merdeka", "17 agustus", "hut ri", "lomba 17")):
            cand_name, cand_light, acc = "tpl_merdeka_82.webp", True, (200, 30, 30)
        else:
            cand_name, cand_light, acc = "tpl_harbolnas_sale.webp", False, (234, 88, 12)
        cand_ad = os.path.join(TEMPLATES_ART_DIR, cand_name)
        if os.path.exists(cand_ad):
            art_path = cand_ad
            light_art = cand_light

    if art_path and os.path.exists(art_path):
        from PIL import ImageFilter

        base_img = Image.open(art_path).convert("RGBA").resize((1080, 1080), Image.Resampling.LANCZOS)
        # Genuine Gaussian Frosted Glass Card so outer photorealistic art shines at 100% sharpness
        # while text panel has crisp agency readability and subtle depth shadow!
        card_box = (108, 196, 972, 884)
        blurred = base_img.filter(ImageFilter.GaussianBlur(radius=16))
        mask = Image.new("L", (1080, 1080), 0)
        ImageDraw.Draw(mask).rounded_rectangle(card_box, radius=36, fill=255)
        comp = Image.composite(blurred, base_img, mask)

        overlay = Image.new("RGBA", (1080, 1080), (0, 0, 0, 0))
        odraw = ImageDraw.Draw(overlay)
        # Soft drop shadow ring + frosted glass tint + crisp accent stroke
        odraw.rounded_rectangle([(104, 200), (976, 892)], radius=38, fill=(0, 0, 0, 58))
        card_rgba = (255, 255, 255, 216) if light_art else (10, 15, 32, 188)
        border_rgba = (*acc, 235)
        odraw.rounded_rectangle(card_box, radius=36, fill=card_rgba, outline=border_rgba, width=4)
        # Subtle inner hairline frame for luxury print aesthetic
        inner_rgba = (15, 23, 42, 26) if light_art else (255, 255, 255, 36)
        odraw.rounded_rectangle([(124, 212), (956, 868)], radius=26, outline=inner_rgba, width=2)
        img = Image.alpha_composite(comp, overlay).convert("RGB")
        draw = ImageDraw.Draw(img)

        def _f_art(size: int, bold: bool = True, serif: bool = False):
            cands = (
                ("georgiab.ttf", "DejaVuSerif-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "/system/fonts/Roboto-Bold.ttf")
                if serif
                else (
                    ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "/system/fonts/Roboto-Bold.ttf")
                    if bold
                    else ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf", "/system/fonts/Roboto-Regular.ttf")
                )
            )
            for c in cands:
                try:
                    return ImageFont.truetype(c, size)
                except Exception:
                    continue
            return ImageFont.load_default()

        def _wrap_art(txt: str, font, max_w: int, max_lines: int) -> List[str]:
            words = (txt or "").split()
            lines, cur = [], ""
            for w in words:
                cand = (cur + " " + w).strip()
                bb = draw.textbbox((0, 0), cand, font=font)
                if (bb[2] - bb[0]) <= max_w or not cur:
                    cur = cand
                else:
                    lines.append(cur)
                    cur = w
            if cur:
                lines.append(cur)
            return lines[:max_lines]

        def _center_art(txt: str, y_pos: int, font, col):
            bb = draw.textbbox((0, 0), txt, font=font)
            draw.text((540 - (bb[2] - bb[0]) // 2, y_pos), txt, fill=col, font=font)

        fg_main = (15, 23, 42) if light_art else (255, 255, 255)
        fg_sub = (51, 65, 85) if light_art else (226, 232, 240)
        # Top Badge Pill
        b_txt = (badge or "KAZEPLAY STUDIO").upper()[:40]
        bf = _f_art(23, bold=True)
        bbb = draw.textbbox((0, 0), b_txt, font=bf)
        bw = (bbb[2] - bbb[0]) + 52
        draw.rounded_rectangle([(540 - bw // 2, 255), (540 + bw // 2, 307)], radius=26, fill=acc)
        _center_art(b_txt, 267, bf, (255, 255, 255))

        # Big Editorial Headline
        y = 344
        hf = _f_art(60, bold=True, serif=True)
        for ln in _wrap_art(title, hf, 740, 2):
            _center_art(ln, y, hf, fg_main)
            y += 74

        # Subtle accent divider
        draw.rounded_rectangle([(460, y + 10), (620, y + 16)], radius=3, fill=acc)
        y += 38

        # Subtitle / Ad Copy
        sf = _f_art(29, bold=False)
        for ln in _wrap_art(subtitle, sf, 730, 3):
            _center_art(ln, y, sf, fg_sub)
            y += 42

        # High-Contrast CTA Bar
        cta_y = 695
        draw.rounded_rectangle([(185, cta_y), (895, cta_y + 90)], radius=20, fill=acc)
        _center_art((price_text or "KLIK LINK SEKARANG")[:36], cta_y + 24, _f_art(34, bold=True), (255, 255, 255))
        _center_art("KazePlay Studio  •  Verified Network  •  kazeplay.vercel.app", 812, _f_art(20, bold=False), fg_sub)
        img.save(target, format="PNG", optimize=True)
        return target

    img = Image.new("RGB", (1080, 1080), bg)
    draw = ImageDraw.Draw(img)

    def _font(size: int, bold: bool = True, serif: bool = False):
        cands = (
            ("georgiab.ttf", "DejaVuSerif-Bold.ttf", "segoeuib.ttf", "arialbd.ttf", "/system/fonts/Roboto-Bold.ttf")
            if serif
            else (
                ("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "/system/fonts/Roboto-Bold.ttf")
                if bold
                else ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf", "/system/fonts/Roboto-Regular.ttf")
            )
        )
        for c in cands:
            try:
                return ImageFont.truetype(c, size)
            except Exception:
                continue
        return ImageFont.load_default()

    def _wrap_px(txt: str, font, max_w: int, max_lines: int) -> List[str]:
        words = (txt or "").split()
        lines, cur = [], ""
        for w in words:
            cand = (cur + " " + w).strip()
            bbox = draw.textbbox((0, 0), cand, font=font)
            if (bbox[2] - bbox[0]) <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        return lines[:max_lines]

    def _draw_centered(txt: str, y_pos: int, font, fill_col, cx: int = 540):
        bb = draw.textbbox((0, 0), txt, font=font)
        draw.text((cx - (bb[2] - bb[0]) // 2, y_pos), txt, fill=fill_col, font=font)

    def _draw_cta_bar(y_top: int, bg_col, txt: str, fg_col=(255, 255, 255), x1: int = 110, x2: int = 970):
        draw.rounded_rectangle([(x1, y_top), (x2, y_top + 96)], radius=20, fill=bg_col)
        _draw_centered(txt[:36], y_top + 26, _font(36, bold=True), fg_col, cx=(x1 + x2) // 2)

    st = str(style or "EDITORIAL_GOLD").upper()
    f_badge = _font(22, bold=True)
    f_sub = _font(30, bold=False)
    f_foot = _font(20, bold=False)

    # 1. SAGE_ISLAMIC — Pointed Islamic Arch Window + Crescent Moon & Gold Filigree
    if st == "SAGE_ISLAMIC":
        dark_sage = (22, 48, 32)
        gold = (196, 154, 72)
        cream = (248, 244, 234)
        draw.rectangle([(0, 0), (1080, 1080)], fill=dark_sage)
        # Outer double gold border
        draw.rectangle([(36, 36), (1044, 1044)], outline=gold, width=3)
        draw.rectangle([(52, 52), (1028, 1028)], outline=gold, width=1)
        # Islamic Arch panel (semicircle dome + rectangular body)
        draw.pieslice([(140, 105), (940, 620)], start=180, end=360, fill=cream, outline=gold, width=4)
        draw.rectangle([(140, 360), (940, 965)], fill=cream)
        draw.line([(140, 360), (140, 965)], fill=gold, width=4)
        draw.line([(940, 360), (940, 965)], fill=gold, width=4)
        draw.line([(140, 965), (940, 965)], fill=gold, width=4)
        # Crescent moon emblem inside arch apex
        draw.ellipse([(498, 148), (582, 232)], fill=gold)
        draw.ellipse([(520, 140), (596, 218)], fill=cream)
        _draw_centered((badge or "RAMADHAN 1448 H").upper()[:36], 256, _font(22, bold=True), gold)
        y = 310
        for ln in _wrap_px(title, _font(62, bold=True, serif=True), 680, 2):
            _draw_centered(ln, y, _font(62, bold=True, serif=True), dark_sage)
            y += 76
        draw.line([(420, y + 14), (660, y + 14)], fill=gold, width=4)
        y += 42
        for ln in _wrap_px(subtitle, _font(29, bold=False), 680, 3):
            _draw_centered(ln, y, _font(29, bold=False), (74, 97, 84))
            y += 42
        # Clean 3-column mini contents strip
        draw.rounded_rectangle([(195, 650), (885, 738)], radius=16, fill=(230, 239, 233), outline=gold, width=2)
        _draw_centered("IG Hampers  •  Jadwal Imsakiyah  •  PPT 5 Slide + Editor", 679, _font(24, bold=True), dark_sage)
        _draw_cta_bar(778, dark_sage, price_text, (255, 255, 255), 195, 885)
        _draw_centered("KazePlay Studio  •  File Terkirim Otomatis 3 Detik", 904, f_foot, (100, 116, 105))

    # 2. TACTICAL_ESPORTS — Angled Crimson/Volt Broadcast Slashes + HUD Scoreboard
    elif st == "TACTICAL_ESPORTS":
        draw.rectangle([(0, 0), (1080, 1080)], fill=(14, 16, 22))
        # Dynamic diagonal esports slash polygons (positioned clean of headline text)
        draw.polygon([(780, 0), (1080, 0), (1080, 420), (960, 420)], fill=(225, 29, 72))
        draw.polygon([(730, 0), (760, 0), (940, 420), (910, 420)], fill=(250, 204, 21))
        draw.polygon([(0, 760), (280, 1080), (0, 1080)], fill=(30, 36, 48))
        # Tactical HUD corner brackets
        for bx, by, dx, dy in [(64, 64, 48, 48), (1016, 64, -48, 48), (64, 1016, 48, -48), (1016, 1016, -48, -48)]:
            draw.line([(bx, by), (bx + dx, by)], fill=(250, 204, 21), width=5)
            draw.line([(bx, by), (bx, by + dy)], fill=(250, 204, 21), width=5)
        # Live Tournament Tag
        draw.rectangle([(96, 108), (650, 162)], fill=(225, 29, 72))
        draw.text((116, 121), (badge or "ESPORTS TOURNAMENT KIT")[:44].upper(), fill=(255, 255, 255), font=_font(21, bold=True))
        # Bold uppercase headline
        y = 216
        for ln in _wrap_px(title.upper(), _font(66, bold=True, serif=False), 710, 2):
            draw.text((96, y), ln, fill=(248, 250, 252), font=_font(66, bold=True, serif=False))
            y += 78
        for ln in _wrap_px(subtitle, _font(28, bold=False), 780, 2):
            draw.text((96, y + 18), ln, fill=(203, 213, 225), font=_font(28, bold=False))
            y += 40
        # 3-Tile Esports HUD Scoreboard
        tiles = [("32 TIM", "SLOT BRACKET"), ("Rp 3 JT", "PRIZE POOL"), ("5 SLIDE", "DECK SPONSOR")]
        for i, (big, sm) in enumerate(tiles):
            tx = 96 + i * 300
            draw.rounded_rectangle([(tx, 540), (tx + 276, 686)], radius=16, fill=(26, 30, 40), outline=(225, 29, 72), width=3)
            _draw_centered(big, 566, _font(42, bold=True), (250, 204, 21), cx=tx + 138)
            _draw_centered(sm, 632, _font(20, bold=True), (203, 213, 225), cx=tx + 138)
        _draw_cta_bar(756, (225, 29, 72), price_text, (255, 255, 255), 96, 984)
        _draw_centered("Poster Turnamen  •  Matchday Story  •  PPT Sponsor  •  Editor Offline", 894, _font(22, bold=True), (148, 163, 184))

    # 3. NORDIC_ACADEMIC — Behance Bento 3-Card Miniature Mockup Cover (Slide + CV ATS + Grad Tag)
    elif st == "NORDIC_ACADEMIC":
        draw.rectangle([(0, 0), (1080, 1080)], fill=(250, 248, 244))
        # Left column editorial typography + Right column miniature Slide & CV mockups
        draw.rounded_rectangle([(72, 82), (485, 134)], radius=26, fill=(253, 236, 230))
        draw.text((98, 96), "STUDENT & CAMPUS PACK", fill=(154, 52, 18), font=_font(22, bold=True))
        y = 166
        for ln in _wrap_px(title, _font(58, bold=True, serif=True), 520, 3):
            draw.text((72, y), ln, fill=(30, 41, 59), font=_font(58, bold=True, serif=True))
            y += 68
        for ln in _wrap_px(subtitle, _font(26, bold=False), 500, 3):
            draw.text((72, y + 12), ln, fill=(100, 116, 139), font=_font(26, bold=False))
            y += 38
        # Bento Card 1 (Right-Top): Miniature 16:9 Slide Deck Preview
        draw.rounded_rectangle([(600, 82), (1008, 354)], radius=20, fill=(30, 41, 59), outline=(217, 93, 57), width=3)
        draw.rectangle([(600, 82), (618, 354)], fill=(217, 93, 57))
        draw.text((642, 114), "PPTX 5 SLIDE DECK", fill=(251, 146, 60), font=_font(20, bold=True))
        draw.text((642, 154), "Presentasi Tugas\n& Sidang Skripsi", fill=(255, 255, 255), font=_font(32, bold=True, serif=True))
        draw.rounded_rectangle([(642, 260), (960, 274)], radius=7, fill=(71, 85, 105))
        draw.rounded_rectangle([(642, 290), (880, 304)], radius=7, fill=(71, 85, 105))
        # Bento Card 2 (Right-Mid): Miniature ATS CV Sheet Mockup
        draw.rounded_rectangle([(600, 384), (1008, 720)], radius=20, fill=(255, 255, 255), outline=(203, 213, 225), width=3)
        draw.text((634, 414), "CV ATS-FRIENDLY", fill=(217, 93, 57), font=_font(22, bold=True))
        draw.line([(634, 452), (972, 452)], fill=(226, 232, 240), width=3)
        for ry in [478, 514, 550, 598, 634, 670]:
            w_bar = 310 if ry in (478, 598) else 250
            col_b = (30, 41, 59) if ry in (478, 598) else (148, 163, 184)
            draw.rounded_rectangle([(634, ry), (634 + w_bar, ry + 16)], radius=6, fill=col_b)
        # Bento Card 3 (Left-Mid): Quick Highlights Box
        draw.rounded_rectangle([(72, 510), (566, 720)], radius=20, fill=(255, 255, 255), outline=(217, 93, 57), width=3)
        draw.text((104, 540), "ISI BUNDEL LENGKAP:", fill=(217, 93, 57), font=_font(22, bold=True))
        draw.text((104, 582), "• PPTX 16:9 Aesthetic (5 Slide)\n• Poster Wisuda & Pensi A4\n• Editor Offline di HP/Laptop", fill=(30, 41, 59), font=_font(24, bold=False))
        _draw_cta_bar(776, (217, 93, 57), price_text, (255, 255, 255), 72, 1008)
        _draw_centered("KazePlay Studio  •  Bisa Diedit di PowerPoint, Google Slides, WPS & Canva", 914, f_foot, (100, 116, 139))

    # 4. HERITAGE_MERDEKA — Red/Cream Indonesian Horizon Split + Circular "82" Vintage Medallion
    elif st == "HERITAGE_MERDEKA":
        merah = (198, 28, 28)
        cream = (250, 245, 238)
        gold = (180, 118, 20)
        draw.rectangle([(0, 0), (1080, 500)], fill=merah)
        draw.rectangle([(0, 500), (1080, 1080)], fill=cream)
        draw.rectangle([(0, 492), (1080, 508)], fill=gold)
        # Circular 82 Heritage Seal straddling the red/cream horizon
        draw.ellipse([(760, 360), (988, 588)], fill=cream, outline=gold, width=8)
        draw.ellipse([(778, 378), (970, 570)], outline=merah, width=3)
        _draw_centered("HUT RI", 408, _font(22, bold=True), merah, cx=874)
        _draw_centered("82", 436, _font(86, bold=True, serif=True), merah, cx=874)
        # Top Red Section: Bold Poster Headline
        draw.rounded_rectangle([(86, 78), (640, 130)], radius=26, fill=(255, 255, 255))
        draw.text((112, 92), "DIRGAHAYU REPUBLIK INDONESIA", fill=merah, font=_font(22, bold=True))
        y = 166
        for ln in _wrap_px(title, _font(64, bold=True, serif=True), 650, 3):
            draw.text((86, y), ln, fill=(255, 255, 255), font=_font(64, bold=True, serif=True))
            y += 74
        # Bottom Cream Section: Ticket-Style Event Kit Details
        draw.text((86, 548), "Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize", fill=(28, 25, 23), font=_font(25, bold=True))
        draw.rounded_rectangle([(86, 626), (994, 738)], radius=18, fill=(255, 255, 255), outline=merah, width=3)
        _draw_centered("Poster Lomba 17-an  •  PPT Proposal & LPJ Karang Taruna  •  IG Merdeka Sale", 666, _font(24, bold=True), merah)
        _draw_cta_bar(784, merah, price_text, (255, 255, 255), 86, 994)
        _draw_centered("KazePlay Studio  •  Siap Edit & Cetak A4/F4 Tanpa Pecah", 920, f_foot, (87, 83, 78))

    # 5. WARM_CULINARY — Café Menu Card + Circular Promo Sticker Burst (-30%) + Dotted Price Lines
    elif st == "WARM_CULINARY":
        espresso = (44, 26, 18)
        cream = (253, 246, 236)
        orange = (234, 88, 12)
        draw.rectangle([(0, 0), (1080, 1080)], fill=espresso)
        draw.rounded_rectangle([(62, 62), (1018, 1018)], radius=30, fill=cream)
        # Circular Promo Burst Sticker top-right
        draw.ellipse([(760, 88), (976, 304)], fill=orange, outline=cream, width=6)
        _draw_centered("HEMAT", 136, _font(26, bold=True), (255, 255, 255), cx=868)
        _draw_centered("30%", 170, _font(66, bold=True), (255, 255, 255), cx=868)
        draw.text((112, 114), "KATALOG & FLASH SALE UMKM", fill=orange, font=_font(23, bold=True))
        y = 158
        for ln in _wrap_px(title, _font(58, bold=True, serif=True), 620, 2):
            draw.text((112, y), ln, fill=espresso, font=_font(58, bold=True, serif=True))
            y += 68
        sub_clean = _wrap_px(subtitle, _font(25, bold=False), 610, 1)
        if sub_clean:
            draw.text((112, y + 14), sub_clean[0], fill=(107, 79, 67), font=_font(25, bold=False))
        # Authentic Café Menu Card Mockup
        draw.rounded_rectangle([(112, 392), (968, 728)], radius=20, fill=(255, 255, 255), outline=orange, width=3)
        draw.text((148, 422), "CONTOH TEMPLATE PRICELIST MENU (EDITABLE):", fill=orange, font=_font(22, bold=True))
        rows = [
            ("Es Kopi Susu Gula Aren", "Rp 18.000"),
            ("Rice Bowl Ayam Sambal Matah", "Rp 25.000"),
            ("Matcha Latte Creamy", "Rp 22.000"),
            ("Paket Bundling Berdua", "Rp 39.000"),
        ]
        ry = 472
        for m_name, m_pr in rows:
            draw.text((148, ry), m_name, fill=espresso, font=_font(28, bold=True))
            pb = draw.textbbox((0, 0), m_pr, font=_font(28, bold=True))
            draw.text((932 - (pb[2] - pb[0]), ry), m_pr, fill=orange, font=_font(28, bold=True))
            draw.line([(148, ry + 42), (932, ry + 42)], fill=(235, 224, 212), width=2)
            ry += 58
        _draw_cta_bar(776, orange, price_text, (255, 255, 255), 112, 968)
        _draw_centered("IG Feed + Story + Poster Menu + PPT Pitch + Editor Offline", 912, f_foot, (107, 79, 67))

    # 6. WEBSITE_UMKM — Realistic macOS/Chrome Browser Window Mockup with Live Mini Store & WA Order Bar
    elif st == "WEBSITE_UMKM":
        teal = (15, 118, 110)
        draw.rectangle([(0, 0), (1080, 1080)], fill=(236, 245, 244))
        _draw_centered("TEMPLATE WEBSITE SIAP ONLINE  •  EDIT 1 FILE CONFIG", 64, _font(22, bold=True), teal)
        _draw_centered(title, 104, _font(54, bold=True, serif=True), (15, 23, 42))
        # Realistic Browser Frame
        draw.rounded_rectangle([(84, 198), (996, 744)], radius=22, fill=(255, 255, 255), outline=(148, 163, 184), width=3)
        draw.rounded_rectangle([(84, 198), (996, 260)], radius=22, fill=(30, 41, 59))
        draw.rectangle([(84, 236), (996, 260)], fill=(30, 41, 59))
        for i, dc in enumerate([(239, 68, 68), (245, 158, 11), (16, 185, 129)]):
            draw.ellipse([(112 + i * 28, 220), (128 + i * 28, 236)], fill=dc)
        draw.rounded_rectangle([(230, 214), (860, 246)], radius=12, fill=(51, 65, 85))
        _draw_centered("https://kedaikamu.vercel.app  (Hosting Rp 0!)", 220, _font(18, bold=False), (203, 213, 225), cx=545)
        # Mini Website Hero inside Browser
        draw.rounded_rectangle([(124, 286), (956, 422)], radius=16, fill=(240, 253, 250), outline=teal, width=2)
        draw.text((156, 308), "Kedai Kopi & Rasa Nusantara", fill=(15, 23, 42), font=_font(34, bold=True, serif=True))
        draw.text((156, 360), "Katalog menu responsif + keranjang otomatis langsung kirim order ke WhatsApp!", fill=(71, 85, 105), font=_font(20, bold=False))
        # 2 Mini Product Cards inside Browser
        for i, (pn, pp) in enumerate([("Es Kopi Susu Gula Aren", "Rp 18.000"), ("Rice Bowl Sambal Matah", "Rp 25.000")]):
            cx1 = 124 + i * 428
            draw.rounded_rectangle([(cx1, 448), (cx1 + 404, 622)], radius=14, fill=(248, 250, 252), outline=(203, 213, 225), width=2)
            draw.text((cx1 + 22, 470), pn, fill=(15, 23, 42), font=_font(24, bold=True))
            draw.text((cx1 + 22, 514), pp, fill=teal, font=_font(26, bold=True))
            draw.rounded_rectangle([(cx1 + 22, 560), (cx1 + 382, 602)], radius=10, fill=teal)
            _draw_centered("+ Tambah ke Keranjang", 569, _font(19, bold=True), (255, 255, 255), cx=cx1 + 202)
        # Floating WhatsApp Checkout Pill inside Browser (pure crisp typography, zero missing emoji glyphs)
        draw.rounded_rectangle([(210, 654), (870, 714)], radius=30, fill=(15, 23, 42))
        _draw_centered("ORDER: 2 Item • Rp 43.000   |   Kirim ke WhatsApp  >", 671, _font(21, bold=True), (16, 185, 129))
        _draw_cta_bar(784, teal, price_text, (255, 255, 255), 84, 996)
        _draw_centered("Full HTML/CSS/JS + Panduan Deploy Gratis + Bonus Pack IG & PPTX", 922, f_foot, (71, 85, 105))

    # 7. WEBSITE_PORTFOLIO — Dual-Device Mockup (Desktop Portfolio + Mobile RSVP Invitation Side-by-Side)
    elif st == "WEBSITE_PORTFOLIO":
        royal = (29, 78, 216)
        draw.rectangle([(0, 0), (1080, 1080)], fill=(241, 245, 249))
        _draw_centered("2-IN-1 FULL SOURCE CODE WEBSITE  •  HOSTING GRATIS", 60, _font(22, bold=True), royal)
        _draw_centered(title, 98, _font(54, bold=True, serif=True), (15, 23, 42))
        # Left: Desktop Portfolio Browser Frame
        draw.rounded_rectangle([(68, 198), (674, 720)], radius=20, fill=(255, 255, 255), outline=(148, 163, 184), width=3)
        draw.rounded_rectangle([(68, 198), (674, 246)], radius=20, fill=(15, 23, 42))
        draw.rectangle([(68, 226), (674, 246)], fill=(15, 23, 42))
        draw.text((96, 211), "● ● ●   portfolio-kamu.vercel.app", fill=(203, 213, 225), font=_font(17, bold=False))
        draw.rounded_rectangle([(102, 276), (344, 314)], radius=18, fill=(219, 234, 254))
        draw.text((120, 285), "WEB PORTOFOLIO PRO", fill=royal, font=_font(18, bold=True))
        draw.text((102, 336), "Halo, Saya\n[Nama Kamu]", fill=(15, 23, 42), font=_font(44, bold=True, serif=True))
        draw.text((102, 456), "Web Dev • Desainer • Freelancer\nLengkap daftar karya & kontak WA.", fill=(71, 85, 105), font=_font(22, bold=False))
        draw.rounded_rectangle([(102, 540), (636, 610)], radius=12, fill=(248, 250, 252), outline=(203, 213, 225), width=2)
        draw.text((124, 560), "01. Proyek Web  •  02. Bot  •  03. Desain", fill=(30, 41, 59), font=_font(20, bold=True))
        draw.rounded_rectangle([(102, 632), (370, 686)], radius=10, fill=royal)
        _draw_centered("Hubungi WA  >", 646, _font(21, bold=True), (255, 255, 255), cx=236)
        # Right: Smartphone Frame showing Undangan Digital RSVP
        draw.rounded_rectangle([(708, 198), (1012, 720)], radius=36, fill=(250, 247, 240), outline=(15, 23, 42), width=8)
        draw.rounded_rectangle([(816, 216), (904, 228)], radius=6, fill=(15, 23, 42))
        _draw_centered("UNDANGAN DIGITAL", 268, _font(18, bold=True), (180, 83, 9), cx=860)
        _draw_centered("Nama Acara", 316, _font(36, bold=True, serif=True), (28, 25, 23), cx=860)
        _draw_centered("& Event Kamu", 360, _font(36, bold=True, serif=True), (28, 25, 23), cx=860)
        draw.line([(790, 424), (930, 424)], fill=(180, 83, 9), width=3)
        _draw_centered("Minggu, 25 Jan 2027", 450, _font(21, bold=True), (87, 83, 78), cx=860)
        _draw_centered("09.00 WIB • Gedung Utama", 484, _font(18, bold=False), (87, 83, 78), cx=860)
        draw.rounded_rectangle([(744, 566), (976, 632)], radius=14, fill=(180, 83, 9))
        _draw_centered("Konfirmasi RSVP WA", 587, _font(20, bold=True), (255, 255, 255), cx=860)
        _draw_cta_bar(784, royal, price_text, (255, 255, 255), 68, 1012)
        _draw_centered("2 Website Utuh + Bonus PPTX 5 Slide + IG & Poster SVG + Editor Offline", 922, f_foot, (71, 85, 105))

    # 8. EDITORIAL_GOLD (Default / Tahun Baru 2027) — Luxury Midnight Navy + Champagne Gold Swiss Poster
    else:
        navy = (11, 19, 43)
        gold = (212, 168, 67)
        cream = (250, 247, 240)
        draw.rectangle([(0, 0), (1080, 1080)], fill=navy)
        # Giant subtle "2027" watermark typography on right
        draw.text((510, 60), "20", fill=(24, 36, 72), font=_font(290, bold=True, serif=True))
        draw.text((510, 310), "27", fill=(24, 36, 72), font=_font(290, bold=True, serif=True))
        # Gold double editorial frame
        draw.rectangle([(48, 48), (1032, 1032)], outline=gold, width=3)
        draw.rectangle([(64, 64), (1016, 1016)], outline=gold, width=1)
        # Gold kicker ribbon
        draw.rectangle([(108, 114), (620, 168)], fill=gold)
        draw.text((130, 128), (badge or "EDISI SPESIAL • TAHUN BARU 2027").upper()[:38], fill=navy, font=_font(22, bold=True))
        # High-contrast editorial serif title
        y = 220
        for ln in _wrap_px(title, _font(70, bold=True, serif=True), 860, 2):
            draw.text((108, y), ln, fill=cream, font=_font(70, bold=True, serif=True))
            y += 82
        draw.rectangle([(108, y + 14), (280, y + 22)], fill=gold)
        y += 50
        for ln in _wrap_px(subtitle, _font(32, bold=False), 820, 3):
            draw.text((108, y), ln, fill=(203, 213, 225), font=_font(32, bold=False))
            y += 46
        # Cream editorial inset strip listing deliverables
        draw.rounded_rectangle([(108, 616), (972, 724)], radius=16, fill=cream)
        _draw_centered("PPTX 5 Slide  •  IG Feed & Story  •  Poster A4  •  Editor Instan Offline", 656, _font(25, bold=True), navy)
        _draw_cta_bar(776, gold, price_text, navy, 108, 972)
        _draw_centered("KazePlay Studio  •  Bayar QRIS / BNI  •  File Terkirim Otomatis 3 Detik", 922, f_foot, (203, 213, 225))

    img.save(target, format="PNG", optimize=True)
    return target


def generate_vertical_reel_ad_png(
    title: str,
    subtitle: str,
    badge: str = "SPONSORED • KAZEPLAY",
    cta_text: str = "KLIK LINK DI BIO / SWIPE UP",
    out_path: Optional[str] = None,
) -> Optional[str]:
    """
    Generate crisp 1080x1920 Vertical 9:16 Ad Poster ready for TikTok, IG Reels, IG Story,
    YouTube Shorts, and WhatsApp Status using real photorealistic studio artwork + frosted glass.
    """
    try:
        from PIL import Image, ImageDraw, ImageFilter, ImageFont
    except ImportError:
        return None

    os.makedirs(MEDIA_DIR, exist_ok=True)
    target = out_path or os.path.join(MEDIA_DIR, "reel_ad_latest.png")
    blob = f"{title} {subtitle} {badge}".lower()
    if any(k in blob for k in ("flash sale", "harbolnas", "11.11", "12.12", "big sale", "mega sale")):
        cand_name, light_art, acc = "tpl_harbolnas_sale.webp", False, (234, 88, 12)
    elif any(k in blob for k in ("mlbb", "esport", "turnamen", "valorant", "free fire", "pubg", "tournament")):
        cand_name, light_art, acc = "tpl_esports_cyber.webp", False, (225, 29, 72)
    elif any(k in blob for k in ("kopi", "cafe", "kafe", "kedai", "makan", "kuliner", "resto", "umkm", "boba")):
        cand_name, light_art, acc = "tpl_umkm_cafe.webp", True, (217, 79, 26)
    elif any(k in blob for k in ("ramadhan", "lebaran", "hampers", "bukber", "takjil")):
        cand_name, light_art, acc = "tpl_ramadhan_lebaran.webp", False, (180, 134, 48)
    elif any(k in blob for k in ("pensi", "konser", "musik", "festival")):
        cand_name, light_art, acc = "tpl_pensi_pemuda.webp", False, (192, 38, 211)
    else:
        cand_name, light_art, acc = "tpl_newyear_2027.webp", False, (212, 168, 67)

    art_path = os.path.join(TEMPLATES_ART_DIR, cand_name)
    if os.path.exists(art_path):
        src = Image.open(art_path).convert("RGBA")
        # Full-bleed vertical cover crop (1080x1920)
        bg_big = src.resize((1920, 1920), Image.Resampling.LANCZOS).crop((420, 0, 1500, 1920))
    else:
        bg_big = Image.new("RGBA", (1080, 1920), (14, 18, 34, 255))

    # Vertical safe-zone frosted glass card (respecting TikTok/Reels top bar & right/bottom icons!)
    card_box = (72, 360, 960, 1340)
    blurred = bg_big.filter(ImageFilter.GaussianBlur(radius=18))
    mask = Image.new("L", (1080, 1920), 0)
    ImageDraw.Draw(mask).rounded_rectangle(card_box, radius=42, fill=255)
    comp = Image.composite(blurred, bg_big, mask)

    overlay = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
    odraw = ImageDraw.Draw(overlay)
    # Top & bottom subtle cinematic vignette so TikTok/Reels HUD icons read clearly
    for i in range(320):
        a = int(145 * (1 - i / 320))
        odraw.line([(0, i), (1080, i)], fill=(0, 0, 0, a))
    for i in range(460):
        a = int(195 * (i / 460))
        odraw.line([(0, 1460 + i), (1080, 1460 + i)], fill=(0, 0, 0, a))

    card_rgba = (255, 255, 255, 220) if light_art else (10, 15, 32, 194)
    odraw.rounded_rectangle([(68, 366), (964, 1348)], radius=44, fill=(0, 0, 0, 64))
    odraw.rounded_rectangle(card_box, radius=42, fill=card_rgba, outline=(*acc, 240), width=4)
    inner_rgba = (15, 23, 42, 28) if light_art else (255, 255, 255, 38)
    odraw.rounded_rectangle([(90, 382), (942, 1322)], radius=32, outline=inner_rgba, width=2)

    img = Image.alpha_composite(comp, overlay).convert("RGB")
    draw = ImageDraw.Draw(img)

    def _f(sz: int, bold: bool = True, serif: bool = False):
        cands = (
            ("georgiab.ttf", "DejaVuSerif-Bold.ttf", "segoeuib.ttf", "arialbd.ttf")
            if serif
            else (("segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf") if bold else ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"))
        )
        for c in cands:
            try:
                return ImageFont.truetype(c, sz)
            except Exception:
                continue
        return ImageFont.load_default()

    def _wrap(txt: str, font, max_w: int, max_lines: int) -> List[str]:
        words, lines, cur = (txt or "").split(), [], ""
        for w in words:
            cand = (cur + " " + w).strip()
            bb = draw.textbbox((0, 0), cand, font=font)
            if (bb[2] - bb[0]) <= max_w or not cur:
                cur = cand
            else:
                lines.append(cur)
                cur = w
        if cur:
            lines.append(cur)
        return lines[:max_lines]

    cx = (card_box[0] + card_box[2]) // 2

    def _center(txt: str, yp: int, font, col):
        bb = draw.textbbox((0, 0), txt, font=font)
        draw.text((cx - (bb[2] - bb[0]) // 2, yp), txt, fill=col, font=font)

    fg_main = (15, 23, 42) if light_art else (255, 255, 255)
    fg_sub = (51, 65, 85) if light_art else (226, 232, 240)

    b_txt = (badge or "SPONSORED • KAZEPLAY").upper()[:36]
    bf = _f(26, bold=True)
    bbb = draw.textbbox((0, 0), b_txt, font=bf)
    bw = (bbb[2] - bbb[0]) + 56
    draw.rounded_rectangle([(cx - bw // 2, 430), (cx + bw // 2, 488)], radius=29, fill=acc)
    _center(b_txt, 443, bf, (255, 255, 255))

    y = 545
    hf = _f(70, bold=True, serif=True)
    for ln in _wrap(title, hf, 760, 3):
        _center(ln, y, hf, fg_main)
        y += 84
    draw.rounded_rectangle([(cx - 90, y + 16), (cx + 90, y + 24)], radius=4, fill=acc)
    y += 54

    sf = _f(34, bold=False)
    for ln in _wrap(subtitle, sf, 750, 4):
        _center(ln, y, sf, fg_sub)
        y += 50

    cta_y = 1110
    draw.rounded_rectangle([(140, cta_y), (892, cta_y + 104)], radius=24, fill=acc)
    _center(cta_text[:34], cta_y + 28, _f(36, bold=True), (255, 255, 255))
    _center("KazePlay Network  •  kazeplay.vercel.app", 1248, _f(23, bold=False), fg_sub)

    img.save(target, format="PNG", optimize=True)
    return target


def _build_website_template_files(sku: str) -> Dict[str, str]:
    """Generate genuine, clean, responsive ready-to-deploy HTML/CSS/JS website templates."""
    deploy_guide = (
        "============================================================\n"
        "PANDUAN ONLINEKAN WEBSITE GRATIS (RP 0 / SELAMANYA)\n"
        "============================================================\n"
        "1. Buka folder `website/` lalu edit teks/menu/nomor WA di `config.js` (atau HTML).\n"
        "2. Buka https://app.netlify.com/drop (atau Vercel / Cloudflare Pages).\n"
        "3. Drag & drop seluruh folder `website/` ke halaman tersebut.\n"
        "4. Dalam 30 detik website kamu langsung punya link HTTPS resmi dan siap disebar!\n"
    )
    if sku == "PACK_WEB_UMKM_CAFE":
        config_js = (
            "window.TOKO_CONFIG = {\n"
            "  namaToko: 'Kedai Kopi & Rasa Nusantara',\n"
            "  tagline: 'Seduhan kopi segar & menu rumahan hangat — siap antar cepat ke lokasi kamu.',\n"
            "  whatsapp: '6281234567890',\n"
            "  alamat: 'Jl. Merdeka No. 18, Indonesia (Buka 09.00 - 21.00 WIB)',\n"
            "  accent: '#0F766E',\n"
            "  menu: [\n"
            "    { nama: 'Es Kopi Susu Gula Aren', harga: 18000, ket: 'Best seller, espresso house blend + susu segar' },\n"
            "    { nama: 'Rice Bowl Ayam Sambal Matah', harga: 25000, ket: 'Porsi kenyang, sambal matah fresh harian' },\n"
            "    { nama: 'Matcha Latte Creamy', harga: 22000, ket: 'Matcha Jepang otentik tanpa pemanis buatan' },\n"
            "    { nama: 'Paket Ramean Berdua', harga: 39000, ket: '2 Kopi Susu + 1 Snack Box hemat Rp 8.000' }\n"
            "  ]\n"
            "};\n"
        )
        index_html = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Website Toko & Order WA</title>
<style>
  :root{--bg:#f8f6f2;--card:#fff;--ink:#0f172a;--mut:#475569;--acc:#0f766e;}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6}
  .wrap{max-width:960px;margin:0 auto;padding:28px 18px 80px}
  header{background:var(--card);border:1px solid #e2e8f0;border-radius:20px;padding:34px;margin-bottom:24px}
  h1{font-family:Georgia,serif;font-size:34px;line-height:1.15;margin-bottom:10px}
  .mut{color:var(--mut);font-size:15px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
  .card{background:var(--card);border:1px solid #e2e8f0;border-radius:16px;padding:20px;display:flex;flex-direction:column;justify-content:space-between;gap:12px}
  .price{font-size:20px;font-weight:800;color:var(--acc)}
  .btn{background:var(--acc);color:#fff;border:none;border-radius:10px;padding:11px 14px;font-weight:700;cursor:pointer;width:100%}
  .cartbar{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:12px 20px;border-radius:999px;display:none;gap:14px;align-items:center;box-shadow:0 12px 30px rgba(0,0,0,.25)}
</style></head><body>
<div class="wrap">
  <header>
    <div style="font-size:12px;font-weight:800;color:var(--acc);letter-spacing:1px;margin-bottom:8px;">KATALOG RESMI • ORDER VIA WHATSAPP</div>
    <h1 id="tNama"></h1><p id="tTag" class="mut"></p>
    <p id="tAlmt" style="font-size:13px;color:var(--mut);margin-top:12px;"></p>
  </header>
  <div id="menuGrid" class="grid"></div>
</div>
<div id="cartBar" class="cartbar"><span id="cartTxt"></span><button class="btn" style="width:auto;padding:8px 16px;" onclick="checkoutWA()">Kirim Order ke WA ↗</button></div>
<script src="config.js"></script>
<script>
  const C = window.TOKO_CONFIG; const cart = {};
  document.documentElement.style.setProperty('--acc', C.accent || '#0f766e');
  document.title = C.namaToko; document.getElementById('tNama').textContent = C.namaToko;
  document.getElementById('tTag').textContent = C.tagline; document.getElementById('tAlmt').textContent = '📍 ' + C.alamat;
  const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
  document.getElementById('menuGrid').innerHTML = C.menu.map((m,i) => `
    <div class="card"><div><h3 style="margin-bottom:6px">${m.nama}</h3><p class="mut" style="font-size:13.5px">${m.ket}</p></div>
    <div><div class="price" style="margin-bottom:10px">${rp(m.harga)}</div><button class="btn" onclick="addCart(${i})">+ Tambah ke Pesanan</button></div></div>`).join('');
  function addCart(i){ cart[i]=(cart[i]||0)+1; renderCart(); }
  function renderCart(){
    let qty=0,tot=0; Object.entries(cart).forEach(([i,q])=>{qty+=q;tot+=C.menu[i].harga*q;});
    const b=document.getElementById('cartBar'); b.style.display=qty?'flex':'none';
    document.getElementById('cartTxt').textContent=`🛒 ${qty} item • ${rp(tot)}`;
  }
  function checkoutWA(){
    let lines=['Halo '+C.namaToko+', saya mau pesan:'], tot=0;
    Object.entries(cart).forEach(([i,q])=>{ const m=C.menu[i]; tot+=m.harga*q; lines.push(`- ${m.nama} x${q} (${rp(m.harga*q)})`); });
    lines.push('Total: '+rp(tot));
    window.open('https://wa.me/'+C.whatsapp+'?text='+encodeURIComponent(lines.join('\\n')),'_blank');
  }
</script></body></html>"""
        return {
            "website/index.html": index_html,
            "website/config.js": config_js,
            "website/README_DEPLOY_GRATIS.txt": deploy_guide,
        }

    if sku == "PACK_WEB_LINK_BIO":
        linkbio_html = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Link-in-Bio Pro — Brand Kamu</title>
<style>
  :root{--bg:#0b1020;--card:#131b31;--acc:#7c3aed;--ink:#f8fafc;--mut:#94a3b8}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,sans-serif;background:radial-gradient(circle at top,#1e1b4b,var(--bg));color:var(--ink);min-height:100vh;padding:36px 16px}
  .wrap{max-width:460px;margin:0 auto;text-align:center}
  .av{width:92px;height:92px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#ec4899);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:800;margin:0 auto 14px;border:3px solid rgba(255,255,255,.2)}
  h1{font-size:24px;margin-bottom:6px}
  .bio{color:var(--mut);font-size:14px;margin-bottom:22px}
  .lnk{display:block;background:var(--card);border:1px solid rgba(255,255,255,.12);color:#fff;text-decoration:none;padding:15px 18px;border-radius:14px;margin-bottom:12px;font-weight:700;transition:.15s}
  .lnk.hot{background:linear-gradient(135deg,#7c3aed,#db2777);border:none}
  .lnk:hover{transform:translateY(-2px)}
</style></head><body><div class="wrap">
  <div class="av">B</div>
  <h1>@BrandKamu.ID</h1>
  <p class="bio">Kreator • UMKM Digital • Pesan Produk & Promo Resmi di Bawah Ini</p>
  <a class="lnk hot" href="https://wa.me/6281234567890">🔥 Order Cepat via WhatsApp</a>
  <a class="lnk" href="https://shopee.co.id">🛒 Toko Resmi Shopee / TikTok Shop</a>
  <a class="lnk" href="https://instagram.com">📸 Katalog Lengkap Instagram</a>
  <a class="lnk" href="https://kazeplay.vercel.app">🎨 Portfolio & Pricelist Jasa</a>
</div></body></html>"""
        return {
            "website/index.html": linkbio_html,
            "website/README_DEPLOY_GRATIS.txt": deploy_guide,
        }

    if sku == "PACK_WEB_ESPORTS_HUB":
        esports_html = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Esports Championship Hub — Daftar Tim & Bracket</title>
<style>
  :root{--bg:#0b0f1a;--card:#131a2c;--acc:#e11d48;--gold:#facc15;--ink:#f8fafc;--mut:#94a3b8}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,sans-serif;background:var(--bg);color:var(--ink);line-height:1.55}
  .wrap{max-width:960px;margin:0 auto;padding:30px 18px 80px}
  .hero{background:linear-gradient(135deg,#1b1026,#131a2c);border:1px solid rgba(225,29,72,.4);border-radius:22px;padding:34px;margin-bottom:22px}
  .pill{display:inline-block;background:var(--acc);color:#fff;font-size:12px;font-weight:800;padding:5px 12px;border-radius:999px;letter-spacing:.08em}
  h1{font-size:38px;margin:12px 0 8px;line-height:1.1}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}
  .stat{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:14px;text-align:center}
  .stat b{display:block;font-size:22px;color:var(--gold)}
  .card{background:var(--card);border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:24px;margin-bottom:18px}
  input,select{width:100%;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:#0b0f1a;color:#fff;margin-bottom:10px}
  .btn{width:100%;padding:13px;border:none;border-radius:12px;background:var(--acc);color:#fff;font-weight:800;font-size:15px;cursor:pointer}
</style></head><body><div class="wrap">
  <div class="hero">
    <span class="pill">OPEN REGISTRATION • MLBB / FF / VALORANT</span>
    <h1>GARUDA ESPORTS CHAMPIONSHIP 2027</h1>
    <p style="color:var(--mut)">Turnamen resmi pelajar & komunitas se-Indonesia • Live Streaming YouTube & TikTok.</p>
    <div class="stats">
      <div class="stat"><b>Rp 3.000.000</b><small style="color:var(--mut)">Total Prize Pool</small></div>
      <div class="stat"><b>32 Tim</b><small style="color:var(--mut)">Kuota Slot</small></div>
      <div class="stat"><b>Rp 25.000</b><small style="color:var(--mut)">Biaya Daftar</small></div>
    </div>
  </div>
  <div class="card">
    <h2 style="margin-bottom:12px">Form Pendaftaran Tim (Otomatis ke WA Panitia)</h2>
    <input id="team" placeholder="Nama Tim / Squad (Contoh: Garuda Esports)">
    <input id="cap" placeholder="Nama Kapten & ID Game">
    <select id="game"><option>Mobile Legends (MLBB)</option><option>Free Fire</option><option>Valorant</option><option>PUBG Mobile</option></select>
    <button class="btn" onclick="regWA()">Daftar Tim via WhatsApp Sekarang ↗</button>
  </div>
</div>
<script>
  const WA_PANITIA = '6281234567890';
  function regWA(){
    const t=document.getElementById('team').value||'Tim Baru', c=document.getElementById('cap').value||'-', g=document.getElementById('game').value;
    const msg=`Halo Panitia! Kami mau daftar turnamen:\\n- Tim: ${t}\\n- Kapten/ID: ${c}\\n- Game: ${g}\\nMohon info QRIS biaya daftar.`;
    window.open('https://wa.me/'+WA_PANITIA+'?text='+encodeURIComponent(msg),'_blank');
  }
</script></body></html>"""
        return {
            "website/index.html": esports_html,
            "website/README_DEPLOY_GRATIS.txt": deploy_guide,
        }

    # PACK_WEB_PORTFOLIO_EVENT (2-in-1 Portfolio + Digital Event Invitation with WA RSVP)
    portfolio_html = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Portofolio Pribadi — Edit Nama Kamu</title>
<style>
  body{font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;margin:0;line-height:1.6}
  .wrap{max-width:860px;margin:0 auto;padding:40px 20px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:28px;margin-bottom:20px}
  h1{font-family:Georgia,serif;font-size:36px;margin:0 0 8px}
  .pill{display:inline-block;background:#dbeafe;color:#1e40af;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;margin:0 6px 6px 0}
  .btn{display:inline-block;background:#1d4ed8;color:#fff;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:12px}
</style></head><body><div class="wrap">
  <div class="card">
    <div class="pill">AVAILABLE FOR PROJECTS • 2027</div>
    <h1>Halo, Saya [Nama Kamu]</h1>
    <p style="color:#475569">Web Developer • Desainer Konten • Spesialis Otomasi Bot & UMKM Digital.</p>
    <a class="btn" href="https://wa.me/6281234567890">Hubungi via WhatsApp ↗</a>
  </div>
  <div class="card">
    <h2 style="margin-top:0">Karya & Proyek Pilihan</h2>
    <p><strong>01. Website Katalog UMKM</strong> — Meningkatkan order WA pelanggan lokal secara otomatis.</p>
    <p><strong>02. Bot Telegram Otomatis</strong> — Sistem kasir & notifikasi 24 jam tanpa admin manual.</p>
    <p><strong>03. Desain Identitas Event</strong> — Poster, IG Feed & PPT untuk acara sekolah/komunitas.</p>
  </div>
</div></body></html>"""
    undangan_html = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Undangan Digital Resmi</title>
<style>
  body{font-family:Georgia,serif;background:#faf7f0;color:#1c1917;margin:0;text-align:center;padding:36px 18px}
  .card{max-width:540px;margin:0 auto;background:#fff;border:2px solid #b45309;border-radius:24px;padding:36px 24px}
  h1{font-size:34px;margin:10px 0}
  .btn{display:inline-block;background:#b45309;color:#fff;font-family:system-ui,sans-serif;font-weight:700;padding:13px 24px;border-radius:12px;text-decoration:none;margin-top:18px}
</style></head><body><div class="card">
  <div style="font-family:system-ui,sans-serif;font-size:12px;letter-spacing:2px;color:#b45309;font-weight:700;">UNDANGAN RESMI</div>
  <h1>[Nama Acara / Pengantin]</h1>
  <p style="font-family:system-ui,sans-serif;color:#57534e">Dengan hormat, kami mengundang Bapak/Ibu/Teman-teman untuk hadir pada:</p>
  <p style="font-family:system-ui,sans-serif;font-weight:700;margin:18px 0;">📅 Minggu, 25 Januari 2027 • 09.00 WIB<br>📍 Gedung Serbaguna / Lokasi Acara</p>
  <a class="btn" href="https://wa.me/6281234567890?text=Halo%2C%20saya%20konfirmasi%20hadir%20di%20acara!">Konfirmasi Kehadiran (RSVP WA)</a>
</div></body></html>"""
    return {
        "website/portfolio_pro.html": portfolio_html,
        "website/undangan_event.html": undangan_html,
        "website/README_DEPLOY_GRATIS.txt": deploy_guide,
    }


def ensure_product_packs(db: Any, force_rebuild: bool = False) -> Dict[str, str]:
    """Ensure every active SKU has an Agency-Grade v7.0 ZIP pack (8-Slide PPTX w/ HD art, 3 Vector SVGs, Offline Studio Pro, Niche Bonus, & Ready PNGs)."""
    import base64
    from core.pack_catalog_pro import (
        _art_jpeg_bytes,
        build_agency_pptx_bytes,
        build_agency_svg,
        build_agency_website_files,
        build_niche_bonus_files,
        build_offline_studio_pro_html,
        get_pro_theme,
    )

    os.makedirs(PACKS_DIR, exist_ok=True)
    os.makedirs(MEDIA_DIR, exist_ok=True)
    paths: Dict[str, str] = {}
    art_cache_uri: Dict[str, str] = {}
    for prod in db.list_products(active_only=False):
        sku = prod["sku"]
        theme = get_pro_theme(sku, prod)
        zip_path = os.path.join(PACKS_DIR, f"{sku}.zip")
        if force_rebuild or not os.path.exists(zip_path):
            art_info = SKU_ARTWORK_MAP.get(sku)
            art_file = os.path.join(TEMPLATES_ART_DIR, art_info[0]) if art_info else None
            is_light_art = bool(art_info[1]) if art_info else False
            art_uri = ""
            if art_file and os.path.exists(art_file):
                if art_file not in art_cache_uri:
                    jb = _art_jpeg_bytes(art_file, max_dim=1080, quality=80)
                    art_cache_uri[art_file] = (
                        "data:image/jpeg;base64," + base64.b64encode(jb).decode("ascii")
                        if jb
                        else ""
                    )
                art_uri = art_cache_uri[art_file]

            pptx_bytes = build_agency_pptx_bytes(theme, art_path=art_file if (art_file and os.path.exists(art_file)) else None)
            ig_feed_svg = build_agency_svg(1080, 1080, theme, "IG FEED 1080x1080", art_data_uri=art_uri, is_light_art=is_light_art, variant="bento")
            ig_story_svg = build_agency_svg(1080, 1920, theme, "STORY / TIKTOK 1080x1920", art_data_uri=art_uri, is_light_art=is_light_art, variant="liquid")
            poster_a4_svg = build_agency_svg(1240, 1754, theme, "POSTER A4 PRINT VECTOR", art_data_uri=art_uri, is_light_art=is_light_art, variant="bento")
            editor_html = build_offline_studio_pro_html(prod, theme, art_data_uri=art_uri, is_light_art=is_light_art)
            bonus_files = build_niche_bonus_files(sku, prod, theme)

            preview_png = generate_promo_card_png(
                title=theme["sample_title"],
                subtitle=theme["sample_sub"],
                badge=theme["tag"],
                price_text=theme["sample_cta"],
                accent_hex=prod.get("accent_color") or theme["accent"],
                out_path=os.path.join(MEDIA_DIR, f"preview_{sku}.png"),
                bg_hex=theme["bg"],
                surface_hex=theme["surface"],
                ink_hex=theme["ink"],
                muted_hex=theme["muted"],
                pill_bg_hex=theme["pill_bg"],
                pill_fg_hex=theme["pill_fg"],
                style=theme["style"],
                bg_image_path=art_file if (art_file and os.path.exists(art_file)) else None,
                is_light_artwork=is_light_art,
            )
            story_png = generate_vertical_reel_ad_png(
                title=theme["sample_title"],
                subtitle=theme["sample_sub"],
                badge=theme["tag"],
                cta_text=theme["sample_cta"],
                out_path=os.path.join(MEDIA_DIR, f"story_{sku}.png"),
            )
            canva_note = (
                f"\nLink Canva Bonus: {prod['canva_url']}\n"
                if prod.get("canva_url")
                else "\n(Semua file SVG & PPTX bisa langsung di-import ke Canva Gratis/Figma/PowerPoint, atau edit offline 8 gaya agensi lewat 00_BUKA_EDITOR_STUDIO_PRO.html!)\n"
            )
            readme = (
                f"============================================================\n"
                f"KAZEPLAY STUDIO PRO v7.0 — {prod['name']}\n"
                f"SKU: {sku} | Format: {prod['format_label']}\n"
                f"============================================================\n"
                f"{canva_note}\n"
                f"ISI LENGKAP PAKET AGENSI KAMU:\n"
                f"1. 00_BUKA_EDITOR_STUDIO_PRO.html -> Editor offline 8 Gaya Agensi x 12 Palet\n"
                f"   (Bento 2.0, Liquid Glass, Swiss Editorial, Magazine, Kinetic, Split, Arch, Minimal)\n"
                f"   dengan artwork HD tertanam — klik export PNG HD / Print PDF A4 tanpa Canva Pro!\n"
                f"2. 01_Deck_Presentasi_8Slide_Agency.pptx -> PowerPoint 8 slide 16:9 dengan 6 layout\n"
                f"   berbeda & cover artwork HD tertanam (PowerPoint / Google Slides / WPS / Canva).\n"
                f"3. 02_IG_Feed_Bento_1080x1080.svg -> Vektor multi-layer editable (Canva/Figma).\n"
                f"4. 03_IG_Story_TikTok_1080x1920.svg & Poster_A4_SiapCetak.svg -> Siap cetak 300 DPI.\n"
                f"5. Bonus Khusus Niche (CV ATS A4 / Buku Worksheet 4 Hal / Excel Budget CSV / Web RSVP / Caption)\n"
                f"6. Siap Upload PNG HD (IG Feed 1080x1080 & Story/TikTok 1080x1920).\n\n"
                f"Terima kasih sudah berbelanja di KazePlay Studio!\n"
            )
            with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
                zf.writestr("README_CARA_EDIT.txt", readme)
                zf.writestr("00_BUKA_EDITOR_STUDIO_PRO.html", editor_html)
                zf.writestr("01_Deck_Presentasi_8Slide_Agency.pptx", pptx_bytes)
                zf.writestr("02_IG_Feed_Bento_1080x1080.svg", ig_feed_svg)
                zf.writestr("03_IG_Story_TikTok_1080x1920.svg", ig_story_svg)
                zf.writestr("03_Poster_A4_SiapCetak.svg", poster_a4_svg)
                for b_name, b_content in bonus_files.items():
                    zf.writestr(b_name, b_content)
                if prod.get("category") == "WEBSITE_TEMPLATE":
                    for rel_path, content in build_agency_website_files(sku).items():
                        zf.writestr(rel_path, content)
                if preview_png and os.path.exists(preview_png):
                    zf.write(preview_png, arcname="06_Siap_Upload_IG_Feed_1080x1080.png")
                if story_png and os.path.exists(story_png):
                    zf.write(story_png, arcname="07_Siap_Upload_Story_TikTok_1080x1920.png")
        db.set_product_pack_path(sku, zip_path)
        paths[sku] = zip_path
    return paths
