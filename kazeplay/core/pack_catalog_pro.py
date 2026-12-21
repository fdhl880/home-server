"""
KazePlay Studio v7.0 — Agency-Grade Deliverable Factory (`core/pack_catalog_pro.py`).
Benchmarked against Creative Market, Behance, Canva Pro & Shopee/Lynk.id 2026 bestsellers:
  1. Bespoke Indonesian themes & 8-slide agency outlines for ALL 38 SKUs (zero generic fallback!)
  2. True 8-Slide Widescreen PowerPoint (.pptx OOXML) with REAL embedded HD cover artwork
     (`ppt/media/cover.jpg`) and 6 distinct slide layouts (Cover Hero, Editorial Split,
     Bento 3-Card Grid, 4-Step Timeline, 3-Tier Pricing, KPI Metrics, 2x2 Checklist, Closing CTA)
  3. 3 Multi-Layer Agency Vector SVGs per ZIP (embedded HD artwork + gradients + editable text)
  4. Canva-Class Offline Interactive HTML Studio (`00_BUKA_EDITOR_STUDIO_PRO.html`) with
     8 switchable agency layouts, 12 curated palettes, embedded HD artwork, logo upload & PNG/PDF export
  5. Niche-Specific Commercial Bonus Deliverables:
     - CV ATS Editable A4 Print-to-PDF HTML + Cover Letter
     - 4-Page Printable A4 Kids Worksheet Book (Tracing A-Z, Counting, Matching, Cut-out Flashcards)
     - Real Excel/Google Sheets CSV Budget Tracker (with 50/30/20 formulas) + Printable A4 Planner
     - Interactive Digital Wedding/Aqiqah/Birthday Invitation HTML (envelope, countdown, maps, WA RSVP)
     - 4 Full Multi-Section 2026 Agency Website Templates (Google Fonts, Bento Grid, Testimonials, FAQ, WA Cart)
"""
from __future__ import annotations

import base64
import io
import json
import os
import zipfile
from html import escape as xml_escape
from typing import Any, Dict, List, Optional, Tuple

from core.config import BASE_DIR

TEMPLATES_ART_DIR = os.path.join(BASE_DIR, "web", "assets", "templates")


# ---------------------------------------------------------------------------
# 1. Bespoke Indonesian Agency Themes for ALL 38 SKUs
# ---------------------------------------------------------------------------
def _make_slides(
    kicker: str,
    title: str,
    subtitle: str,
    cards: List[Tuple[str, str]],
    steps: List[Tuple[str, str]],
    tiers: List[Tuple[str, str, str]],
    metrics: List[Tuple[str, str]],
    checklist: List[str],
    cta_line: str,
) -> List[Dict[str, Any]]:
    return [
        {"kind": "cover", "kicker": kicker, "title": title, "body": subtitle},
        {"kind": "split", "kicker": "RINGKASAN UTAMA", "title": f"Kenapa {title[:32]}?", "body": subtitle, "bullets": checklist[:3]},
        {"kind": "bento3", "kicker": "SOROTAN UNGGULAN", "title": "3 Pilar Utama Program & Produk", "cards": cards[:3]},
        {"kind": "timeline", "kicker": "ALUR & JADWAL", "title": "Tahapan Pelaksanaan Rapi", "steps": steps[:4]},
        {"kind": "pricing", "kicker": "DAFTAR PAKET & HARGA", "title": "Pilihan Paket Transparan", "tiers": tiers[:3]},
        {"kind": "metrics", "kicker": "TARGET & DAMPAK", "title": "Angka Kunci yang Menjual", "metrics": metrics[:3]},
        {"kind": "checklist", "kicker": "BONUS & KELENGKAPAN", "title": "Yang Kamu Dapatkan di Paket Ini", "items": checklist[:4]},
        {"kind": "cta", "kicker": "HUBUNGI & ORDER SEKARANG", "title": cta_line, "body": "WhatsApp: 0812-3456-7890  •  Instagram: @brandkamu.id\nWebsite: https://brandkamu.id  •  Siap Melayani Setiap Hari"},
    ]


SKU_RICH_SPECS: Dict[str, Dict[str, Any]] = {
    "PACK_SULTAN_ALL_ACCESS": {
        "bg": "#0B0B0C", "surface": "#151518", "ink": "#F7F5F0", "muted": "#9E9B95", "accent": "#D4B886",
        "tag": "KazePlay Pro Pass · 30 HARI PENUH",
        "title": "KazePlay Pro Pass 30 HARI",
        "sub": "Akses penuh 37+ Koleksi Editorial 35mm, 4 Website Live, 4 Otomatisasi Pro & Drop Tren Harian selama 30 hari",
        "meta": "RP 49.000 / 30 HARI · LINTAS HP & LAPTOP · TANPA AUTO-DEBIT",
        "cta": "AKTIFKAN PRO PASS · Rp 49.000",
        "layout": "bento",
        "cards": [("37+ Koleksi 35mm", "17 Event Nasional, Menu Kedai Tokyo, Undangan Kinfolk, Skincare & CV ATS."), ("4 Otomatisasi Pro", "E-Sertifikat Massal, Undangan Web /u, AI Kalender 30 Hari & Bingkai Shopee."), ("4 Website Live", "Website UMKM Order WA, Link-in-Bio, Portofolio & Event Hub siap online Rp 0.")],
        "steps": [("Pilih Koleksi", "Buka studio dari 37+ sistem visual editorial"), ("Edit di Browser", "Ubah teks, logo, font & foto tanpa Canva Pro"), ("Riset Tren Live", "Akses drop tema film & pop-culture Indonesia harian"), ("Export 5 Format", "PNG HD, PDF Cetak A4, JPG, SVG Vektor & PPTX")],
        "tiers": [("Satuan Kit", "Rp 19.000", "1 Paket Editorial + Editor Web + PPTX 8 Slide"), ("KazePlay Pro Pass", "Rp 49.000 / 30 Hari", "SEMUA 37+ Kit + 4 Website + 4 Pro Tools + Drop Tren!"), ("All-Media Ads", "Rp 59.000", "Broadcast Iklan Serentak ke 7 Kanal + TikTok Video 9:16")],
        "metrics": [("37+", "Sistem Visual 35mm"), ("30 Hari", "Akses Penuh Cross-Device"), ("Rp 0", "Biaya Hosting Website")],
        "checklist": ["Akses penuh seluruh 37+ koleksi desain & 4 website selama 30 hari", "Akses penuh 4 Layanan Otomatisasi Pro tanpa batas cetak", "Drop tema tren film & pop-culture Indonesia otomatis harian", "Berlaku lintas HP & Laptop cukup masukkan Kode Order Lunas"],
    },
    "PACK_FREE_STARTER": {
        "bg": "#FAF7F2", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#10B981",
        "tag": "STARTER PACK GRATIS • RP 0",
        "title": "PROMO SPESIAL UMKM",
        "sub": "Sampel Template HD Siap Edit Langsung di HP & Laptop — Buktikan Kualitas KazePlay Gratis 100%",
        "meta": "TANPA LOGIN • TANPA WATERMARK • LANGSUNG DOWNLOAD HD",
        "cta": "ORDER CEPAT WA • 0812-3456-7890",
        "layout": "liquid",
        "cards": [("IG Feed 1080×1080", "Desain promosi bersih untuk katalog & flash sale harian."), ("Story / TikTok 9:16", "Format vertikal tajam sesuai zona aman IG Story & Reels."), ("PPTX 8 Slide", "Deck presentasi rapi untuk proposal usaha & tugas.")],
        "steps": [("Buka Editor", "Buka file HTML studio di Chrome/Safari"), ("Ubah Teks", "Masukkan nama toko, harga & nomor WA"), ("Pilih Gaya", "Coba 8 layout agensi & 12 palet warna"), ("Export HD", "Klik Download PNG HD / PDF siap cetak")],
        "tiers": [("Starter Gratis", "Rp 0", "Sampel lengkap siap pakai tanpa watermark"), ("Paket UMKM Pro", "Rp 22.000", "Menu, pricelist, stiker & katalog lengkap"), ("Sultan All-Access", "Rp 99.000", "Semua 38 paket + 4 website selamanya")],
        "metrics": [("Rp 0", "Gratis Buktikan Kualitas"), ("30 Detik", "Langsung Jadi Poster HD"), ("100%", "Bebas Watermark")],
        "checklist": ["Editor Studio Offline dengan 8 gaya layout agensi 2026", "Deck presentasi PowerPoint 8 slide editable", "3 file SVG vektor tajam (IG Feed, Story 9:16, Poster A4)", "Bonus daftar caption promosi & hashtag Indonesia"],
    },
    "PACK_NEWYEAR_2027": {
        "bg": "#0B132B", "surface": "#141F3D", "ink": "#FAF7F0", "muted": "#CBD5E1", "accent": "#D4AF37",
        "tag": "EDISI SPESIAL • TAHUN BARU 2027",
        "title": "SELAMAT TAHUN BARU 2027",
        "sub": "Promo Spesial Awal Tahun • Diskon 25% Semua Menu & Layanan • Periode 1–15 Januari 2027",
        "meta": "ART DECO CHAMPAGNE GOLD • IG FEED + STORY + POSTER A4 + PPTX",
        "cta": "KLAIM PROMO AWAL TAHUN • WA 0812-3456",
        "layout": "liquid",
        "cards": [("Bundling Hemat 25%", "Paket spesial awal tahun untuk pelanggan baru & lama."), ("Gratis Ongkir Kota", "Berlaku untuk pesanan online selama periode Januari."), ("Voucher Member VIP", "Bonus potongan tambahan untuk transaksi berikutnya.")],
        "steps": [("1–5 Januari", "Launching Promo Tahun Baru & Ucapan Resmi"), ("6–10 Januari", "Flash Sale Akhir Pekan & Bundling Favorit"), ("11–14 Januari", "Giveaway Follow & Share di Instagram/TikTok"), ("15 Januari", "Last Call Penutupan Promo Awal Tahun")],
        "tiers": [("Paket Starter", "Rp 49.000", "Cocok coba pertama • Hemat 15%"), ("Paket Favorit ★", "Rp 99.000", "Paling laris • Bonus voucher & free ongkir"), ("Paket Keluarga", "Rp 179.000", "Porsi besar lengkap + hadiah spesial")],
        "metrics": [("25%", "Diskon Awal Tahun"), ("15 Hari", "Periode Promo Terbatas"), ("4.9★", "Rating Kepuasan Pelanggan")],
        "checklist": ["Desain Art Deco Gold mewah kelas hotel & butik", "Cocok untuk cafe, brand fashion, kantor & instansi", "Lengkap format IG Feed, IG Story, Poster A4 & PPTX 8 slide", "Bebas ganti logo, warna & teks dalam hitungan detik"],
    },
    "PACK_RAMADHAN_2027": {
        "bg": "#11281B", "surface": "#193827", "ink": "#FAF7F0", "muted": "#CBD5C0", "accent": "#D4A843",
        "tag": "RAMADHAN KAREEM 1448 HIJRIAH",
        "title": "MARHABAN YA RAMADHAN",
        "sub": "Open Pre-Order Hampers Lebaran Eksklusif • Jadwal Imsakiyah & Paket Bukber • Kirim Seluruh Indonesia",
        "meta": "OPEN PO BATCH 1–3 • FREE KARTU UCAPAN CUSTOM NAMA",
        "cta": "PESAN HAMPERS SEKARANG • MULAI Rp 85RB",
        "layout": "arch",
        "cards": [("Hampers Sakinah", "2 toples kue premium + box pita emas + kartu ucapan."), ("Hampers Mubarak", "4 kue kering pilihan + sajadah travel + tasbih."), ("Hampers Royal", "Box hardcover eksklusif untuk klien & keluarga besar.")],
        "steps": [("Pilih Paket", "Tentukan varian hampers & jumlah box"), ("Custom Nama", "Kirim daftar nama pengirim & penerima kartu"), ("Pembayaran", "Bayar praktis via QRIS / Transfer Bank"), ("Pengiriman Aman", "Dikirim rapi tepat waktu sebelum Idul Fitri")],
        "tiers": [("Paket Sakinah", "Rp 85.000", "2 Kue Premium + Kartu Ucapan Custom"), ("Paket Mubarak ★", "Rp 165.000", "4 Kue + Sajadah Travel + Pita Emas"), ("Paket Royal", "Rp 295.000", "Hardbox Mewah + Lengkap + Free Ongkir")],
        "metrics": [("3 Batch", "Kuota Pre-Order Terbatas"), ("100%", "Bahan Halal & Fresh Oven"), ("Free", "Kartu Ucapan Custom")],
        "checklist": ["Desain Emerald Silk & Lentera Emas penuh berkah", "Cocok untuk jualan hampers, kajian, imsakiyah & bukber", "Lengkap IG Feed, Story 9:16, Poster A4 & PPTX 8 slide", "Bonus 15 caption jualan Ramadhan & jadwal posting"],
    },
    "PACK_LEBARAN_2027": {
        "bg": "#0F2920", "surface": "#173A2E", "ink": "#FAF7F0", "muted": "#C6DFD4", "accent": "#10B981",
        "tag": "IDUL FITRI 1448 H • PARCEL & INFO TOKO",
        "title": "TAQABBALALLAHU MINNA WA MINKUM",
        "sub": "Mohon Maaf Lahir & Batin • Info Jadwal Libur & Buka Kembali Toko • Katalog Parcel Lebaran Ready Stock",
        "meta": "KARTU UCAPAN • PENGUMUMAN LIBUR TOKO • HALAL BIHALAL",
        "cta": "PARCEL READY STOCK • ORDER WA 0812",
        "layout": "arch",
        "cards": [("Ucapan Resmi Brand", "Kartu Idul Fitri elegan untuk klien, mitra & keluarga."), ("Info Libur & Buka", "Pengumuman jelas tanggal tutup & operasional kembali."), ("Katalog Parcel", "Display paket parcel siap kirim hari yang sama.")],
        "steps": [("H-7 Lebaran", "Closing pengiriman luar kota & promo parcel"), ("H-2 Lebaran", "Posting jadwal libur operasional toko"), ("Hari H 1 Syawal", "Terbitkan ucapan resmi Idul Fitri ke semua medsos"), ("H+4 Lebaran", "Pengumuman toko buka kembali + promo Halal Bihalal")],
        "tiers": [("Parcel Mini", "Rp 75.000", "Cocok untuk tetangga & rekan kerja"), ("Parcel Keluarga ★", "Rp 150.000", "Isi lengkap kue & sirup premium"), ("Parcel Korporat", "Rp 320.000", "Custom logo perusahaan + pengiriman kurir")],
        "metrics": [("Same-Day", "Kirim Cepat Area Kota"), ("100%", "Desain Elegan Siap Pakai"), ("4 Format", "Feed, Story, A4 & PPTX")],
        "checklist": ["Kartu ucapan Idul Fitri mewah siap ganti logo toko", "Template pengumuman libur & buka toko rapi", "Katalog parcel & undangan Halal Bihalal keluarga/kantor", "Editor offline + 8 slide PPTX + 3 SVG vektor"],
    },
    "PACK_IMLEK_2027": {
        "bg": "#450A0A", "surface": "#601010", "ink": "#FEF9C3", "muted": "#FECACA", "accent": "#FACC15",
        "tag": "IMLEK 2578 • GONG XI FA CAI",
        "title": "HONGBAO SALE DISKON 28%",
        "sub": "Kue Keranjang, Lapis Legit & Hampers Spesial Imlek • Bonus Voucher Angpao Eksklusif Setiap Transaksi",
        "meta": "IMPERIAL VERMILION & GOLD • BERLAKU SAMPAI CAP GO MEH",
        "cta": "KLAIM VOUCHER ANGPAO • WA 0812",
        "layout": "liquid",
        "cards": [("Hampers Kue Keranjang", "Kemasan merah emas premium siap kirim keluarga."), ("Diskon Hoki 28%", "Potongan spesial untuk menu & koleksi pilihan."), ("Voucher Angpao", "Cashback langsung untuk pembelian min. Rp 100rb.")],
        "steps": [("Pre-Order Awal", "Amankan stok hampers Imlek sebelum penuh"), ("Promo Puncak", "Flash sale malam Imlek & bonus angpao"), ("Open House", "Paket sajian keluarga & makan bersama"), ("Cap Go Meh", "Penutupan promo dengan bundling hemat")],
        "tiers": [("Box Hoki", "Rp 88.000", "Kue keranjang + jeruk mandarin + amplop"), ("Box Makmur ★", "Rp 188.000", "Lapis legit premium + teh oolong + kartu"), ("Box Imperial", "Rp 388.000", "Hamper eksklusif lengkap untuk relasi bisnis")],
        "metrics": [("28%", "Diskon Hoki Spesial"), ("88 Box", "Stok Terbatas Edisi 2578"), ("Free", "Amplop Angpao Eksklusif")],
        "checklist": ["Nuansa merah imperial & emas butik yang berkelas", "Cocok untuk bakery, restoran, fashion & retail", "Termasuk voucher angpao, IG Feed, Story & PPTX 8 slide", "Edit teks & nominal harga langsung di browser"],
    },
    "PACK_VALENTINE_2027": {
        "bg": "#FFF1F2", "surface": "#FFFFFF", "ink": "#4C0519", "muted": "#881337", "accent": "#E11D48",
        "tag": "SWEET VALENTINE EDITION • FLORIST & CAFE",
        "title": "COUPLE PROMO BUY 1 GET 1",
        "sub": "Buket Mawar Segar, Gift Box Cokelat & Romantic Dinner Menu • Periode 10–16 Februari",
        "meta": "BOTANICAL BLUSH ROSE • FREE KARTU UCAPAN ROMANTIS",
        "cta": "RESERVASI / PESAN BUKET • WA 0812",
        "layout": "arch",
        "cards": [("Buket Mawar Fresh", "Rangkaian bunga mawar segar langsung dari kebun."), ("Couple Cafe Menu", "2 minuman spesial + 1 dessert sharing harga hemat."), ("Gift Box Cokelat", "Praline artisan + pita satin + kartu pesan personal.")],
        "steps": [("Pilih Varian", "Tentukan buket, gift box atau paket meja cafe"), ("Tulis Pesan", "Sertakan pesan romantis untuk kartu ucapan"), ("Pilih Jam Kirim", "Pengiriman tepat waktu sesuai jadwal kejutan"), ("Siap Bahagia", "Konfirmasi foto real-pict sebelum dikirim")],
        "tiers": [("Sweet Mini", "Rp 65.000", "3 tangkai mawar fresh + kartu ucapan"), ("Romantic Duo ★", "Rp 145.000", "Buket 10 mawar + cokelat praline"), ("Grand Surprise", "Rp 290.000", "Buket besar + boneka + pengiriman kurir")],
        "metrics": [("Buy 1 Get 1", "Promo Couple Favorit"), ("Fresh", "Bunga Pilihan Setiap Hari"), ("100%", "Foto Real-Pict")],
        "checklist": ["Estetika rose botanical lembut ala florist butik", "Cocok untuk toko bunga, bakery, cafe & kado", "Lengkap katalog buket, promo couple & kartu ucapan", "Editable penuh di HP/Laptop + PPTX 8 slide"],
    },
    "PACK_MERDEKA_82": {
        "bg": "#FAF5EE", "surface": "#FFFFFF", "ink": "#1C1917", "muted": "#57534E", "accent": "#DC2626",
        "tag": "DIRGAHAYU REPUBLIK INDONESIA KE-82",
        "title": "GEBYAR LOMBA 17 AGUSTUS",
        "sub": "Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Sepeda & Elektronik • Terbuka Untuk Umum",
        "meta": "MINGGU, 17 AGUSTUS 2027 • LAPANGAN UTAMA 07.30 WIB",
        "cta": "DAFTAR LOMBA GRATIS • KARANG TARUNA",
        "layout": "swiss",
        "cards": [("Lomba Anak & Remaja", "Balap kelereng, makan kerupuk, futsal sarung & estafet."), ("Jalan Sehat & Senam", "Kupon doorprize gratis untuk seluruh warga RT/RW."), ("Promo Merdeka 82%", "Template diskon 17-an untuk UMKM & toko lokal.")],
        "steps": [("1–10 Agustus", "Pendaftaran peserta lomba & penggalangan sponsor"), ("15 Agustus", "Technical meeting & pembagian kupon jalan sehat"), ("17 Agustus Pagi", "Upacara bendera & pembukaan rangkaian lomba"), ("17 Agustus Malam", "Malam puncak panggung gembira & pembagian hadiah")],
        "tiers": [("Sponsor Silver", "Rp 250.000", "Logo di banner utama & ucapan MC"), ("Sponsor Gold ★", "Rp 750.000", "Logo spanduk + booth promosi + post IG"), ("Donatur Warga", "Bebas", "Laporan kas transparan di LPJ panitia")],
        "metrics": [("82 Tahun", "Semangat Kemerdekaan RI"), ("12 Cabang", "Lomba Anak s/d Umum"), ("500+", "Estimasi Peserta Warga")],
        "checklist": ["Poster lomba 17-an siap cetak A4/F4 & spanduk", "Deck PPTX 8 slide Proposal & LPJ Karang Taruna/OSIS", "Template promo Merdeka Sale untuk UMKM & cafe", "Editor offline + 3 SVG vektor siap pakai"],
    },
    "PACK_IDUL_ADHA_SANTRI": {
        "bg": "#0C2D2B", "surface": "#13413E", "ink": "#FAF7F0", "muted": "#CCFBF1", "accent": "#D97706",
        "tag": "IDUL ADHA 1448H • QURBAN & KAJIAN",
        "title": "PANITIA QURBAN MASJID",
        "sub": "Penerimaan Hewan Qurban Sapi & Kambing Sehat Bersertifikat • Penyaluran Amanah & Transparan",
        "meta": "TERIMA PATUNGAN SAPI 1/7 • LAPORAN DOKUMENTASI LENGKAP",
        "cta": "DAFTAR PEQURBAN • DKM 0812-3456",
        "layout": "arch",
        "cards": [("Kambing Qurban", "Bobot 25–35 kg sehat, sesuai syariat & terawat."), ("Patungan Sapi 1/7", "Sapi Limosin/PO bobot 350–450 kg untuk 7 orang."), ("Poster Kajian & Santri", "Bonus template kajian Maulid & Hari Santri Nasional.")],
        "steps": [("Pendaftaran", "Catat nama pequrban & pilihan hewan via DKM"), ("Pemeriksaan", "Cek kesehatan hewan oleh petugas veteriner"), ("Penyembelihan", "Dilaksanakan sesuai syariat selepas Shalat Ied"), ("Distribusi Kupon", "Penyaluran merata ke mustahik & dokumentasi")],
        "tiers": [("Kambing Standar", "Rp 2.750.000", "Bobot ±25–28 kg • Gratis biaya operasional"), ("Patungan Sapi 1/7 ★", "Rp 3.150.000", "Sapi besar 380kg+ • Laporan foto penyembelihan"), ("Sapi Utuh (7 Orang)", "Rp 21.500.000", "Prioritas jadwal & dokumentasi lengkap")],
        "metrics": [("100%", "Amanah & Sesuai Syariat"), ("Sehat", "Lolos Uji Kesehatan Hewan"), ("Transparan", "Laporan Lengkap Pequrban")],
        "checklist": ["Poster penerimaan Qurban & daftar harga hewan", "Template kupon daging, kajian Maulid & Hari Santri", "PPTX 8 slide laporan & proposal panitia DKM", "Editor offline di HP/Laptop tanpa aplikasi tambahan"],
    },
    "PACK_KARTINI_GURU_IBU": {
        "bg": "#FDF2F8", "surface": "#FFFFFF", "ink": "#3B0764", "muted": "#6B21A8", "accent": "#DB2777",
        "tag": "3-IN-1 EVENT NASIONAL • KARTINI, GURU & IBU",
        "title": "HABIS GELAP TERBITLAH TERANG",
        "sub": "Apresiasi Spesial Perempuan, Pendidik & Ibu Hebat Indonesia • Diskon Khusus 20% Koleksi Pilihan",
        "meta": "BATIK KAWUNG BOTANICAL • SEKOLAH, INSTANSI & FASHION",
        "cta": "RAYAKAN DENGAN HADIAH SPESIAL",
        "layout": "arch",
        "cards": [("Edisi Hari Kartini", "Ucapan resmi 21 April & promo kebaya/fashion."), ("Edisi Hari Guru", "Poster apresiasi 25 November untuk sekolah & kampus."), ("Edisi Hari Ibu", "Katalog kado, buket & diskon spesial 22 Desember.")],
        "steps": [("Pilih Event", "Ganti judul untuk Kartini, Hari Guru atau Hari Ibu"), ("Pasang Logo", "Upload logo sekolah, instansi atau brand kamu"), ("Sesuaikan Promo", "Tambahkan kode voucher atau info kegiatan"), ("Publikasikan", "Export PNG HD untuk IG, WA & cetak A4")],
        "tiers": [("Kado Apresiasi", "Rp 59.000", "Box scarf / buket mini + kartu ucapan batik"), ("Paket Bundling ★", "Rp 129.000", "Diskon 20% khusus momen spesial perempuan"), ("Paket Sekolah", "Rp 249.000", "Paket souvenir seragam untuk guru & panitia")],
        "metrics": [("3-in-1", "3 Momen Nasional Sekaligus"), ("20%", "Promo Spesial Apresiasi"), ("Batik", "Motif Kawung Elegan")],
        "checklist": ["Ilustrasi melati & motif Batik Kawung modern", "Hemat 1 paket bisa dipakai untuk 3 hari besar", "Cocok untuk instansi, sekolah, UMKM fashion & kado", "Lengkap PPTX 8 slide, 3 SVG vektor & Editor Offline"],
    },
    "PACK_WISUDA_GRAD": {
        "bg": "#F8FAFC", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#1E3A8A",
        "tag": "HAPPY GRADUATION • CLASS OF 2027",
        "title": "SELAMAT WISUDA SARJANA MUDA",
        "sub": "Katalog Buket Bunga, Selempang Custom, Boneka Wisuda & Paket Foto Studio • Same-Day Delivery",
        "meta": "ROYAL NAVY & GOLD LAUREL • SEKOLAH, KAMPUS & BUKET",
        "cta": "PESAN BUKET & FOTO • WA 0812-3456",
        "layout": "editorial",
        "cards": [("Ucapan Wisuda Elegan", "Bingkai ucapan sarjana & kelulusan siap ganti foto."), ("Katalog Buket & Kado", "Daftar harga buket uang, bunga & selempang bordir."), ("Deck Sidang Skripsi", "Slide presentasi rapi untuk seminar proposal & sidang.")],
        "steps": [("Pilih Desain", "Pilih ucapan wisuda, katalog buket atau slide sidang"), ("Isi Nama & Gelar", "Masukkan nama wisudawan, kampus & fakultas"), ("Ganti Warna Kampus", "Sesuaikan warna aksen dengan almamater"), ("Download & Cetak", "Siap kirim ke IG Story, WA atau cetak kartu")],
        "tiers": [("Buket Snack/Bunga", "Rp 55.000", "Wrapping premium + kartu ucapan cetak"), ("Paket Wisuda Pro ★", "Rp 135.000", "Buket bunga segar + selempang bordir nama"), ("Sesi Foto Keluarga", "Rp 299.000", "Studio 1 jam + 15 file edit HD + cetak bingkai")],
        "metrics": [("Same-Day", "Siap Kirim Hari Wisuda"), ("4 Rasio", "Feed, Story, A4 & Slide"), ("100%", "Ganti Warna Almamater")],
        "checklist": ["Desain navy satin & laurel emas yang prestisius", "Cocok untuk toko buket, foto studio & ucapan kampus", "Bonus 8 slide PPTX presentasi sidang & perpisahan", "Editor offline + 3 SVG vektor siap edit"],
    },
    "PACK_PENSI_PEMUDA": {
        "bg": "#0F0720", "surface": "#1B0F36", "ink": "#F8FAFC", "muted": "#D8B4FE", "accent": "#A3E635",
        "tag": "SUMPAH PEMUDA • MUSIC & PENSI FEST 2027",
        "title": "PENSI AKBAR YOUTH VIBES",
        "sub": "Guest Star Nasional • Band Competition • Culinary Bazaar • Open Gate 15.00 WIB • Stadion Utama",
        "meta": "LIQUID CHROME CYBER YOUTH • PRESALE TIKET TERBATAS",
        "cta": "BELI TIKET PRESALE • Rp 35.000",
        "layout": "kinetic",
        "cards": [("Main Stage Concert", "Penampilan bintang tamu nasional & band pelajar."), ("Creative Bazaar", "30+ tenant kuliner kekinian & merchandise lokal."), ("Sponsor & Media Kit", "Deck proposal sponsor siap kirim ke brand besar.")],
        "steps": [("Presale Batch 1", "Tiket hemat Rp 35.000 kuota 300 penonton"), ("Audisi Band", "Seleksi band sekolah & komunitas kreatif"), ("Open Tenant", "Pendaftaran booth makanan & sponsor acara"), ("Festival Day", "Open gate 15.00 WIB sampai malam puncak")],
        "tiers": [("Presale 1", "Rp 35.000", "Akses festival reguler • Kuota terbatas"), ("VIP Festival ★", "Rp 75.000", "Area depan panggung + lanyard eksklusif"), ("Tenant Booth", "Rp 350.000", "Tenda 3×3m + listrik + promosi IG resmi")],
        "metrics": [("2.000+", "Target Penonton Pelajar"), ("30+", "Booth Bazaar & Sponsor"), ("8 Slide", "Deck Proposal Sponsor")],
        "checklist": ["Estetika Y2K Liquid Chrome yang disukai Gen-Z", "Poster pensi, tiket digital, lineup & story countdown", "Lengkap PPTX 8 slide proposal sponsor OSIS/BEM", "Editor offline + 3 SVG vektor siap cetak"],
    },
    "PACK_HARBOLNAS_SALE": {
        "bg": "#180A02", "surface": "#291206", "ink": "#FFF7ED", "muted": "#FED7AA", "accent": "#F97316",
        "tag": "HARBOLNAS 11.11 / 12.12 MEGA FLASH SALE",
        "title": "FLASH SALE UP TO 70% OFF",
        "sub": "Gratis Ongkir Se-Indonesia • Ekstra Voucher Cashback Rp 50rb • Stok Terbatas Hanya 24 Jam!",
        "meta": "3D COMMERCE HIGH-CONVERSION • SHOPEE, TIKTOK & IG",
        "cta": "CHECKOUT SEKARANG • STOK TERBATAS",
        "layout": "kinetic",
        "cards": [("Diskon Kilat 70%", "Desain mencolok yang langsung menghentikan scroll."), ("Voucher & Cashback", "Stiker potongan harga siap pasang di foto produk."), ("Countdown Story", "Template hitung mundur 24 jam agar pembeli cepat checkout.")],
        "steps": [("H-3 Teaser", "Bocorkan daftar produk diskon & ajak add-to-cart"), ("00.00 WIB", "Posting banner Flash Sale puncak di semua medsos"), ("12.00 WIB", "Reminder stok menipis & ekstra voucher siang"), ("21.00 WIB", "Last call 3 jam terakhir sebelum harga normal")],
        "tiers": [("Flash Deal", "Rp 29.000", "Harga coret dari Rp 99.000 • Kuota 50 pcs"), ("Bundling 3 Pcs ★", "Rp 79.000", "Hemat 55% + Gratis Ongkir Xtra"), ("Reseller Grosir", "Rp 299.000", "Isi 12 pcs + margin jual tinggi")],
        "metrics": [("70%", "Diskon Maksimal Promo"), ("24 Jam", "Urgensi Flash Sale"), ("3x", "CTR Lebih Tinggi")],
        "checklist": ["Visual high-conversion ala banner official mall", "Cocok untuk tanggal kembar 1.1 s/d 12.12 & Payday", "Upload foto produk langsung masuk bingkai di browser", "Lengkap PPTX 8 slide rencana campaign & 3 SVG"],
    },
    "PACK_NATAL_YEAREND": {
        "bg": "#0B2418", "surface": "#133524", "ink": "#FAF7F0", "muted": "#D1FAE5", "accent": "#D4AF37",
        "tag": "MERRY CHRISTMAS & YEAR-END CLEARANCE",
        "title": "SEASON OF JOY SALE 40%",
        "sub": "Hampers Natal Eksklusif & Cuci Gudang Akhir Tahun Seluruh Koleksi • Gratis Kartu Ucapan & Bungkus Kado",
        "meta": "EVERGREEN HOLIDAY LUXE • DESEMBER EDITION",
        "cta": "KIRIM HAMPERS HARI INI • WA 0812",
        "layout": "arch",
        "cards": [("Christmas Hampers", "Katalog kado Natal mewah dengan pita emas."), ("Year-End Clearance", "Banner cuci gudang akhir tahun diskon hingga 40%."), ("Kartu Ucapan Resmi", "Ucapan Merry Christmas & Happy New Year untuk klien.")],
        "steps": [("1–15 Desember", "Buka pre-order hampers Natal batch awal"), ("16–24 Desember", "Pengiriman serentak & promo last-minute gift"), ("25 Desember", "Ucapan resmi Merry Christmas ke seluruh pelanggan"), ("26–31 Desember", "Cuci gudang akhir tahun habiskan stok")],
        "tiers": [("Joy Box", "Rp 95.000", "Cookies artisan + ornament Natal + kartu"), ("Noel Deluxe ★", "Rp 185.000", "Premium gift box + lilin aromaterapi + pita"), ("Corporate Gift", "Rp 350.000", "Custom logo perusahaan + kirim instan")],
        "metrics": [("40%", "Clearance Akhir Tahun"), ("Free", "Bungkus Kado & Kartu"), ("Ready", "Kirim Cepat Desember")],
        "checklist": ["Palet Evergreen & Champagne Gold yang hangat dan mewah", "2-in-1: ucapan Natal sekaligus promo cuci gudang", "Lengkap IG Feed, Story, Poster A4 & PPTX 8 slide", "Edit teks & harga cepat langsung dari HP"],
    },
    "PACK_UNDANGAN_NIKAH": {
        "bg": "#FAF7F0", "surface": "#FFFFFF", "ink": "#1C1917", "muted": "#57534E", "accent": "#B45309",
        "tag": "THE WEDDING INVITATION • RSVP WHATSAPP",
        "title": "Dinda & Raka",
        "sub": "Minggu, 25 Mei 2027 • Akad 08.00 WIB • Resepsi 10.00 – 13.00 WIB • Ballroom Hotel Nusantara",
        "meta": "UNDANGAN STORY 9:16 + CETAK A4 + WEB INTERAKTIF RSVP",
        "cta": "KONFIRMASI KEHADIRAN (RSVP WA)",
        "layout": "arch",
        "cards": [("Save The Date", "Kartu pengumuman tanggal untuk sebar di IG & WA."), ("Undangan Story 9:16", "Format vertikal mewah pas layar HP tamu undangan."), ("Web Interaktif RSVP", "Bonus file HTML undangan dengan countdown & Maps!")],
        "steps": [("08.00 WIB", "Akad Nikah khidmat bersama keluarga inti"), ("10.00 WIB", "Pembukaan Resepsi & sesi foto pengantin"), ("11.30 WIB", "Ramah tamah & jamuan makan siang bersama"), ("13.00 WIB", "Penutupan acara & ucapan terima kasih")],
        "tiers": [("Akad Nikah", "08.00 WIB", "Masjid Agung / Ruang Melati Hotel Nusantara"), ("Resepsi Utama ★", "10.00 WIB", "Ballroom Hotel Nusantara Lt. 2"), ("Dresscode Tamu", "Earth Tone", "Ivory, Cream, Sage atau Gold elegan")],
        "metrics": [("25 Mei", "Hari Bahagia 2027"), ("RSVP", "Langsung ke WhatsApp"), ("Bonus", "Web Undangan Interaktif")],
        "checklist": ["BONUS File Undangan Web Interaktif (Amplop, Countdown, Maps, RSVP WA)", "Desain Ivory Gold mewah ala undangan hotel bintang 5", "Bisa dipakai sendiri atau buka jasa undangan digital", "Lengkap 4 format cetak/medsos + PPTX 8 slide layar resepsi"],
    },
    "PACK_AQIQAH_KHITANAN": {
        "bg": "#F2F7F4", "surface": "#FFFFFF", "ink": "#163020", "muted": "#4A6154", "accent": "#059669",
        "tag": "TASYAKURAN AQIQAH & WALIMATUL KHITAN",
        "title": "Muhammad Arkan Al-Fatih",
        "sub": "Sabtu, 14 Maret 2027 • 10.00 – 13.00 WIB • Kediaman Jl. Melati No. 12 • Mohon Doa Restu",
        "meta": "UNDANGAN DIGITAL WA + KARTU BOX NASI + WEB RSVP",
        "cta": "TURUT MENGUNDANG • KELUARGA BESAR",
        "layout": "arch",
        "cards": [("Undangan WA 9:16", "Elegan & mudah dibaca orang tua dan kerabat."), ("Kartu Box Aqiqah", "Stiker/kartu doa ukuran kotak nasi siap cetak."), ("Web Undangan RSVP", "Bonus halaman undangan digital dengan link Google Maps.")],
        "steps": [("10.00 WIB", "Pembukaan & pembacaan doa syukur bersama"), ("10.30 WIB", "Tausiyah singkat & doa untuk ananda"), ("11.00 WIB", "Prosesi pemotongan rambut / doa khitan"), ("11.30 WIB", "Ramah tamah & santap siang bersama")],
        "tiers": [("Kartu Box Nasi", "10×10 cm", "Siap cetak stiker HVS/art paper"), ("Undangan WA ★", "1080×1920", "Ringan dikirim ke grup keluarga"), ("Web RSVP Link", "Gratis", "Termasuk countdown & tombol lokasi Maps")],
        "metrics": [("Islami", "Desain Sage & Emas Teduh"), ("Siap Cetak", "Kartu Box + Undangan"), ("30 Detik", "Ganti Nama & Foto Anak")],
        "checklist": ["BONUS File Undangan Digital HTML dengan Maps & RSVP WA", "Cocok untuk Aqiqah bayi, Tasmiyah & Walimatul Khitan", "Termasuk format kartu ucapan kotak nasi siap print", "Editor offline + 3 SVG vektor + PPTX 8 slide"],
    },
    "PACK_ULANG_TAHUN_PARTY": {
        "bg": "#FFF7FB", "surface": "#FFFFFF", "ink": "#3B0764", "muted": "#6B21A8", "accent": "#EC4899",
        "tag": "YOU ARE INVITED • BIRTHDAY CELEBRATION",
        "title": "Alya Sweet 17th Party!",
        "sub": "Sabtu, 18 April 2027 • 16.00 WIB • Rooftop Cafe Senja • Dresscode: Pastel White & Pink",
        "meta": "UNDANGAN ULTAH ANAK & SWEET 17 • WEB RSVP + STORY",
        "cta": "RSVP KEHADIRAN • WA 0812-3456",
        "layout": "bento",
        "cards": [("Sweet 17 & Dewasa", "Desain ceria chic untuk dinner & rooftop party."), ("Ultah Anak Ceria", "Cocok untuk pesta ulang tahun anak & goodie bag."), ("Web RSVP Interaktif", "Bonus undangan web dengan countdown & dresscode.")],
        "steps": [("16.00 WIB", "Welcome drink & sesi foto photobooth"), ("17.00 WIB", "Games seru & doorprize untuk tamu"), ("18.00 WIB", "Tiup lilin, potong kue & ucapan sahabat"), ("19.00 WIB", "Dinner bersama & penutupan")],
        "tiers": [("Dresscode", "Pastel Chic", "Putih, Pink Muda atau Cream"), ("Lokasi Acara ★", "Cafe Senja", "Rooftop Lt. 3 • Parkir Luas"), ("Konfirmasi", "H-2 Acara", "Klik tombol RSVP WhatsApp di undangan")],
        "metrics": [("Fun", "Warna Pastel Kekinian"), ("4 Format", "Story, Feed, Cetak & Web"), ("Instant", "Sebar Cepat via WA")],
        "checklist": ["BONUS File Undangan Web Interaktif + Countdown + RSVP WA", "Cocok untuk ulang tahun anak, Sweet 17 & bridal shower", "Termasuk label goodie bag & stiker terima kasih", "Editor offline + 3 SVG vektor + PPTX 8 slide"],
    },
    "PACK_UMKM_CAFE": {
        "bg": "#FDF6EC", "surface": "#FFFFFF", "ink": "#2C1A12", "muted": "#6B4F43", "accent": "#D97706",
        "tag": "ARTISAN COFFEE & CULINARY MENU KIT",
        "title": "KEDAI KOPI SENJA",
        "sub": "Es Kopi Susu Gula Aren Rp 18rb • Matcha Latte Rp 22rb • Butter Croissant Rp 20rb • Buka 08.00–22.00 WIB",
        "meta": "MENU A4 + CATALOG IG + PROMO PAYDAY + STIKER KEMASAN",
        "cta": "ORDER GOFOOD / WA • 0812-3456-7890",
        "layout": "split",
        "cards": [("Daftar Menu Cetak A4", "Layout kafe estetik siap laminating di meja kasir."), ("Promo Flash Sale IG", "Stiker diskon & paket bundling naikkan omzet."), ("Pitch Deck Kemitraan", "PPTX 8 slide siap tawarkan paket katering/franchise.")],
        "steps": [("Edit Daftar Menu", "Masukkan menu best seller & harga terbaru"), ("Pasang Foto/Logo", "Upload logo kedai langsung di editor browser"), ("Cetak & Upload", "Cetak PDF A4 untuk meja & PNG HD untuk IG/GoFood"), ("Rutinkan Promo", "Gunakan bonus caption harian untuk naikkan order WA")],
        "tiers": [("Kopi Susu Aren", "Rp 18.000", "House blend espresso + gula aren murni"), ("Paket Berdua ★", "Rp 35.000", "2 Es Kopi Susu + 1 Croissant Butter"), ("Snack Box Kantor", "Rp 25.000", "Min. 10 pax • Gratis antar area kota")],
        "metrics": [("4.9★", "Rating GoFood & GrabFood"), ("+35%", "Naikkan Order Bundling"), ("100%", "Siap Cetak A4 & Medsos")],
        "checklist": ["Menu pricelist ala coffee shop & resto estetik", "Banner promo GoFood/GrabFood/ShopeeFood & Payday", "PPTX 8 slide profil usaha & penawaran katering", "Bonus 15 caption jualan kuliner yang bikin lapar"],
    },
    "PACK_UMKM_IG_BOOST": {
        "bg": "#FFFBEB", "surface": "#FFFFFF", "ink": "#1C1917", "muted": "#57534E", "accent": "#EA580C",
        "tag": "UMKM INSTAGRAM GROWTH & FLASH SALE KIT",
        "title": "BOOST OMZET UMKM 3X",
        "sub": "Paket Konten Feed, Carousel Edukasi, Testimoni & Flash Sale Mingguan — Bikin Akun Toko Makin Dipercaya",
        "meta": "ANTI SEPI ORDER • SIAP POSTING 30 HARI NONSTOP",
        "cta": "PESAN SEKARANG • WA 0812-3456",
        "layout": "bento",
        "cards": [("Feed & Carousel", "Format konten simpan & share untuk jangkauan organik."), ("Kartu Testimoni", "Tampilkan review bintang 5 agar calon pembeli yakin."), ("Promo Gajian", "Desain payday & flash sale siap pakai tiap akhir bulan.")],
        "steps": [("Minggu 1", "Upload katalog produk unggulan & harga jelas"), ("Minggu 2", "Bagikan testimoni nyata & proses packing"), ("Minggu 3", "Konten tips/edukasi agar di-save calon pembeli"), ("Minggu 4", "Dorong closing besar dengan promo Payday")],
        "tiers": [("Paket Hemat", "Rp 29.000", "Produk terlaris harga ramah kantong"), ("Bundling Laris ★", "Rp 59.000", "Beli 2 lebih hemat + bonus hadiah"), ("Paket Reseller", "Rp 199.000", "Harga khusus agen + materi promosi")],
        "metrics": [("30 Hari", "Ide Konten Anti Bingung"), ("8 Gaya", "Layout Tidak Monoton"), ("3x", "Lebih Meyakinkan Pembeli")],
        "checklist": ["Template feed, story, testimoni & pricelist UMKM", "Cocok untuk fashion, kuliner, aksesoris & jasa lokal", "Editor offline + 8 slide PPTX strategi konten", "Bonus copywriting hook & call-to-action WA"],
    },
    "PACK_BEAUTY_SKINCARE": {
        "bg": "#FDF2F8", "surface": "#FFFFFF", "ink": "#3B0764", "muted": "#831843", "accent": "#DB2777",
        "tag": "BEAUTY SALON, MUA & SKINCARE PRICELIST",
        "title": "GLOW STUDIO BEAUTY",
        "sub": "Facial Glowing Rp 95rb • Lash Lift Rp 120rb • Nail Gel Rp 85rb • Makeup Wisuda/Wedding Rp 250rb",
        "meta": "EDITORIAL ROSE BEAUTY • BOOKING SLOT VIA WHATSAPP",
        "cta": "BOOKING TREATMENT • WA 0812-XXXX",
        "layout": "arch",
        "cards": [("Pricelist Treatment", "Daftar layanan salon, klinik & MUA super rapi."), ("Before-After Card", "Bingkai hasil glowing untuk bukti kualitas layanan."), ("Member & Promo Card", "Kartu diskon member & promo treatment bulanan.")],
        "steps": [("Pilih Layanan", "Konsultasi jenis kulit atau gaya makeup gratis"), ("Booking Slot", "Amankan jadwal treatment via WhatsApp"), ("Sesi Perawatan", "Ditangani terapis berpengalaman & alat steril"), ("Hasil Glowing", "Dapatkan voucher potongan kunjungan berikutnya")],
        "tiers": [("Glow Express", "Rp 95.000", "Deep cleansing + masker vitamin + pijat wajah"), ("Signature Glow ★", "Rp 185.000", "Facial lengkap + serum booster + LED light"), ("Bridal / Wisuda", "Rp 250.000", "Full makeup tahan lama + hairdo/hijabdo")],
        "metrics": [("Steril", "Produk BPOM & Higienis"), ("4.9★", "Dipercaya 500+ Klien"), ("Fast", "Booking Slot via WA")],
        "checklist": ["Desain rose editorial mewah ala klinik kecantikan premium", "Cocok untuk salon, nail art, eyelash, MUA & skincare", "Lengkap pricelist A4, IG Feed/Story & PPTX 8 slide", "Editor offline + 3 SVG vektor editable"],
    },
    "PACK_BARBER_DISTRO": {
        "bg": "#0F1117", "surface": "#1A1E29", "ink": "#F8FAFC", "muted": "#94A3B8", "accent": "#E11D48",
        "tag": "GENTLEMEN GROOMING & STREETWEAR KIT",
        "title": "IRON BLADE BARBER",
        "sub": "Premium Haircut + Wash Rp 40rb • Beard Trim Rp 25rb • Ash Coloring Rp 150rb • Open Daily 10.00–21.00",
        "meta": "BOLD URBAN DARK • BARBERSHOP, DISTRO & THRIFT SHOP",
        "cta": "RESERVASI KURSI • WA 0812-XXXX",
        "layout": "kinetic",
        "cards": [("Pricelist Barber", "Daftar potong rambut, pomade & coloring gagah."), ("Lookbook Distro", "Poster rilis artikel kaos/hoodie streetwear."), ("Kartu Member VIP", "Promo potong 5x gratis 1x biar pelanggan loyal.")],
        "steps": [("Pilih Gaya", "Konsultasi potongan sesuai bentuk wajah"), ("Precision Cut", "Eksekusi fade rapi oleh barber berpengalaman"), ("Hot Towel & Wash", "Bilas bersih + pijat kepala + handuk hangat"), ("Styling Pomade", "Finishing rapi siap tampil percaya diri")],
        "tiers": [("Classic Cut", "Rp 40.000", "Haircut + Wash + Styling Pomade"), ("Full Grooming ★", "Rp 60.000", "Haircut + Beard Trim + Hot Towel + Tonic"), ("Coloring Pro", "Rp 150.000", "Bleaching + warna trend + vitamin rambut")],
        "metrics": [("10–21 WIB", "Buka Setiap Hari"), ("Zero Wait", "Bisa Booking via WA"), ("Urban", "Visual Maskulin Tegas")],
        "checklist": ["Estetika dark urban maskulin untuk barber & distro", "Siap cetak poster dinding A4 & upload IG/TikTok", "Lengkap PPTX 8 slide profil brand & 3 SVG vektor", "Editor offline ganti menu & harga dalam 1 menit"],
    },
    "PACK_PROPERTI_KOS": {
        "bg": "#F0FDF4", "surface": "#FFFFFF", "ink": "#064E3B", "muted": "#374151", "accent": "#0F766E",
        "tag": "HUNIAN EKSKLUSIF • KOST & PROPERTI",
        "title": "GREEN RESIDENCE KOST",
        "sub": "Kamar AC + WiFi 100Mbps Rp 1,2 Jt/bln • VIP Balkon + KM Dalam Rp 1,8 Jt/bln • CCTV & Parkir Luas 24 Jam",
        "meta": "KATALOG LISTING PROPERTI • AGEN RUMAH, KOST & KONTRAKAN",
        "cta": "JADWALKAN SURVEY • WA 0812-3456",
        "layout": "split",
        "cards": [("Listing Kamar/Rumah", "Tampilkan spesifikasi luas, fasilitas & harga jelas."), ("Keunggulan Lokasi", "Highlight jarak ke kampus, stasiun & pusat kota."), ("Brosur Cetak & PDF", "Siap kirim ke calon penyewa/pembeli lewat WA.")],
        "steps": [("Cek Katalog", "Lihat tipe kamar/unit & fasilitas lengkap"), ("Survey Lokasi", "Janji temu lihat unit langsung tanpa biaya"), ("Booking Unit", "Amankan kamar pilihan sebelum kehabisan"), ("Siap Huni", "Terima kunci & langsung menempati hunian")],
        "tiers": [("Tipe Standard", "Rp 1,2 Jt/bln", "AC + Springbed + Lemari + WiFi 100Mbps"), ("Tipe VIP Balkon ★", "Rp 1,8 Jt/bln", "KM Dalam + Water Heater + Balkon Pribadi"), ("Sewa Tahunan", "Hemat 1 Bln", "Bayar tahunan gratis 1 bulan sewa")],
        "metrics": [("5 Menit", "Dari Kampus & Mall"), ("24 Jam", "CCTV & Akses Kartu"), ("100Mbps", "WiFi Fiber Stabil")],
        "checklist": ["Desain Emerald Residence bersih & terpercaya", "Cocok untuk pemilik kost, agen properti & kontrakan", "PPTX 8 slide brosur properti + 3 SVG + Editor Offline", "Ganti foto unit & spesifikasi langsung di browser"],
    },
    "PACK_OTOMOTIF_BENGKEL": {
        "bg": "#111827", "surface": "#1F2937", "ink": "#F9FAFB", "muted": "#D1D5DB", "accent": "#EA580C",
        "tag": "PROMO SERVIS BERKALA & AUTO DETAILING",
        "title": "GARASI PRO MOTOR & MOBIL",
        "sub": "Tune Up + Oli Matic Rp 85rb • Servis CVT Rp 65rb • Cuci Salju + Wax Rp 25rb • Nano Ceramic Rp 350rb",
        "meta": "BENGKEL, CUCI STEAM, DETAILING & AKSESORIS OTOMOTIF",
        "cta": "BOOKING SERVIS TANPA ANTRE • WA 0812",
        "layout": "kinetic",
        "cards": [("Paket Servis Berkala", "Daftar harga transparan bikin pelanggan langsung percaya."), ("Cuci & Detailing", "Promo cuci salju, poles bodi & nano ceramic."), ("Promo Sparepart", "Highlight ban, aki, oli ori & garansi pengerjaan.")],
        "steps": [("Booking WA", "Pilih jadwal servis agar tidak perlu antre lama"), ("Cek Gratis", "Pemeriksaan 15 titik keamanan kendaraan"), ("Pengerjaan Pro", "Mekanik berpengalaman & sparepart terjamin"), ("Garansi Servis", "Jaminan performa & pengingat servis berikutnya")],
        "tiers": [("Cuci + Wax", "Rp 25.000", "Cuci salju bersih + semir ban + wax kilap"), ("Tune Up Komplit ★", "Rp 85.000", "Servis injeksi + oli ori + cek rem & CVT"), ("Nano Coating", "Rp 350.000", "Poles baret halus + perlindungan kilap 1 tahun")],
        "metrics": [("15 Titik", "Cek Keamanan Gratis"), ("100%", "Sparepart & Oli Ori"), ("Garansi", "Jaminan Hasil Rapi")],
        "checklist": ["Tampilan otomotif tegas, kontras tinggi & profesional", "Cocok untuk bengkel motor/mobil, steam & variasi", "PPTX 8 slide daftar paket + 3 SVG + Editor Offline", "Siap cetak banner bengkel A4 & posting IG/WA"],
    },
    "PACK_BRAND_KIT_UMKM": {
        "bg": "#FAF8F5", "surface": "#FFFFFF", "ink": "#1C1917", "muted": "#57534E", "accent": "#B45309",
        "tag": "BRAND IDENTITY GUIDELINES • UMKM PRO",
        "title": "BRAND KIT NUSANTARA CO.",
        "sub": "Logo Monogram, Palet Warna Resmi, Tipografi, Kartu Nama, Stiker Kemasan & Nota Invoice Usaha",
        "meta": "BIKIN USAHA LOKAL TAMPIL SEPERTI BRAND NASIONAL",
        "cta": "BANGUN IDENTITAS BRAND KAMU",
        "layout": "swiss",
        "cards": [("Logo & Tipografi", "Panduan konsistensi visual di semua media."), ("Kartu Nama & Stiker", "Desain thank-you card & segel kemasan siap cetak."), ("Brand Guidelines Deck", "PPTX 8 slide lengkap untuk tim & percetakan.")],
        "steps": [("Tentukan Nama", "Masukkan nama brand, tagline & inisial monogram"), ("Pilih Palet", "Gunakan 1 dari 12 palet desainer yang serasi"), ("Cetak Kemasan", "Export PDF A4 untuk stiker, kartu & label"), ("Terapkan Konsisten", "Pakai warna & font yang sama di semua medsos")],
        "tiers": [("Brand Basic", "Logo + Warna", "Monogram bersih & kode HEX resmi"), ("Brand Pro ★", "Full Kit", "Kartu nama, stiker kemasan & template IG"), ("Agency Deck", "8 Slide PPTX", "Panduan brand siap kirim ke klien/mitra")],
        "metrics": [("3x", "Nilai Jual Produk Naik"), ("12 Palet", "Kombinasi Warna Kurasi"), ("Siap Cetak", "PDF & SVG Vektor")],
        "checklist": ["Panduan identitas merek lengkap standar agensi", "Kartu nama, thank-you card & stiker label kemasan", "PPTX 8 slide Brand Guidelines siap presentasi", "Editor offline + 3 SVG vektor tanpa pecah"],
    },
    "PACK_SHOPEE_TIKTOK_FRAME": {
        "bg": "#0F172A", "surface": "#1E293B", "ink": "#FFFFFF", "muted": "#CBD5E1", "accent": "#06B6D4",
        "tag": "OFFICIAL MALL • GRATIS ONGKIR XTRA",
        "title": "DISKON 50% BEST SELLER!",
        "sub": "Bingkai Foto Produk High-CTR untuk Shopee, Tokopedia & TikTok Shop — Upload Foto Produk Langsung Rapi!",
        "meta": "BINGKAI 1:1 SHOPEE + OVERLAY TIKTOK LIVE 9:16",
        "cta": "CHECKOUT KERANJANG KUNING",
        "layout": "kinetic",
        "cards": [("Bingkai Foto 1:1", "Bikin foto produkmu paling menonjol di hasil pencarian."), ("Stiker Diskon & COD", "Badge Gratis Ongkir, COD & Garansi Ori otomatis."), ("Overlay Live 9:16", "Bingkai keren untuk jualan TikTok & Shopee Live.")],
        "steps": [("Upload Foto", "Klik tombol upload foto produk di editor"), ("Isi Harga & Promo", "Tulis diskon, cashback & keunggulan produk"), ("Pilih Warna Toko", "Sesuaikan bingkai dengan warna brand tokomu"), ("Export JPG/PNG", "Upload ke etalase Shopee, Tokped & TikTok Shop")],
        "tiers": [("Produk Satuan", "1:1 HD", "Bingkai etalase utama high-CTR"), ("TikTok Live ★", "9:16 Overlay", "Bingkai vertikal siap jualan live"), ("Banner Toko", "16:9 Wide", "Header halaman depan toko resmi")],
        "metrics": ["+48%", "Klik Produk Lebih Tinggi"],
        "checklist": ["Upload foto produk langsung masuk bingkai di browser", "Stiker promo Gratis Ongkir, COD & Flash Sale", "Cocok untuk dropshipper, reseller & brand lokal", "Bonus 8 slide PPTX katalog produk + 3 SVG vektor"],
    },
    "PACK_YOUTUBE_THUMBNAIL": {
        "bg": "#090B16", "surface": "#14182B", "ink": "#FFFFFF", "muted": "#CBD5E1", "accent": "#A3E635",
        "tag": "HIGH-CTR THUMBNAIL • YOUTUBE & TIKTOK",
        "title": "CARA DAPAT 10 JUTA DARI HP?!",
        "sub": "Formula Thumbnail Viral High-CTR (1280×720 / 1920×1080) + Cover Reels/TikTok yang Langsung Diklik!",
        "meta": "KONTRAST TINGGI • MUDAH DIBACA DI LAYAR HP KECIL",
        "cta": "TONTON FULL TUTORIAL SEKARANG",
        "layout": "kinetic",
        "cards": [("High-CTR Headline", "Teks 3–5 kata raksasa dengan highlight neon tajam."), ("Slot Foto Ekspresi", "Upload foto wajahmu langsung masuk frame samping."), ("Cover Reels/Shorts", "Format vertikal 9:16 agar profil feed rapi.")],
        "steps": [("Tulis Hook 4 Kata", "Gunakan kalimat penasaran atau angka konkret"), ("Upload Foto Kamu", "Masukkan foto ekspresi atau objek utama"), ("Pilih Warna Kontras", "Gunakan lime, kuning atau merah agar mencolok"), ("Export 16:9 JPG", "Langsung upload ke YouTube Studio / TikTok")],
        "tiers": [("YouTube 16:9", "1920×1080", "Thumbnail tajam resolusi Full HD"), ("Cover Reels ★", "1080×1920", "Cover vertikal seragam di profil IG/TikTok"), ("Channel Kit", "8 Slide PPTX", "Media kit & kalender upload kreator")],
        "metrics": [("2.4x", "Kenaikan CTR Klik"), ("1080p", "Tajam di TV & HP"), ("30 Detik", "Ganti Judul Tiap Video")],
        "checklist": ["Formula tipografi viral kreator jutaan subscriber", "Highlight warna otomatis pada kata kunci terpenting", "Cocok untuk gaming, edukasi, review, finance & vlog", "Editor offline + 3 SVG vektor + PPTX 8 slide"],
    },
    "PACK_MEDIA_KIT_INFLUENCER": {
        "bg": "#0F172A", "surface": "#1E293B", "ink": "#F8FAFC", "muted": "#94A3B8", "accent": "#8B5CF6",
        "tag": "CREATOR MEDIA KIT & RATE CARD 2027",
        "title": "MEDIA KIT & RATE CARD PRO",
        "sub": "Tampilkan Statistik Followers, Demografi Audiens, Portofolio Brand & Paket Endorse Biar Cepat Deal!",
        "meta": "UNTUK CONTENT CREATOR, KOL, TIKTOKER & STREAMER",
        "cta": "COLLABORATION • EMAIL / WA MANAGER",
        "layout": "bento",
        "cards": [("Profil & Audiens", "Bento statistik followers, reach & demografi usia."), ("Paket Rate Card", "Daftar harga IG Reels, TikTok Video & Story jelas."), ("Studi Kasus Brand", "Tampilkan hasil kolaborasi sebelumnya yang sukses.")],
        "steps": [("Isi Data Profil", "Masukkan bio, niche konten & total pengikut"), ("Update Statistik", "Isi rata-rata views, engagement rate & kota audiens"), ("Atur Rate Card", "Tentukan harga paket satuan & bundling endorse"), ("Kirim PDF ke Brand", "Export PDF 16:9/A4 profesional siap kirim via email/WA")],
        "tiers": [("IG Story / Post", "Rp 350.000", "1× IG Story 3 frame + link swipe up"), ("Reels / TikTok ★", "Rp 950.000", "1 Video 60 dtk konsep kreatif + pin 7 hari"), ("Paket Campaign", "Rp 2.200.000", "2 Video + 3 Story + hak pakai ads 30 hari")],
        "metrics": [("8.4%", "Avg Engagement Rate"), ("150K+", "Monthly Video Views"), ("3x", "Lebih Cepat Deal Brand")],
        "checklist": ["Layout Bento 2.0 modern standar agensi KOL", "Deck PPTX 8 slide Rate Card lengkap siap kirim brand", "Format PDF A4 & 16:9 profesional tanpa watermark", "Bonus template email pitch endorsement ke brand"],
    },
    "PACK_ESPORTS_TOURNEY": {
        "bg": "#0D1017", "surface": "#171C28", "ink": "#F8FAFC", "muted": "#94A3B8", "accent": "#E11D48",
        "tag": "OPEN REGISTRATION • MLBB / FF / VALORANT",
        "title": "CHAMPIONSHIP CUP 2027",
        "sub": "Total Hadiah Rp 3.000.000 + E-Sertifikat • Slot Terbatas 32 Tim • Live YouTube & TikTok",
        "meta": "REGISTRASI Rp 25.000/TIM • TECHNICAL MEETING JUMAT 19.00",
        "cta": "DAFTAR TIM SEKARANG • WA 0812-3456",
        "layout": "kinetic",
        "cards": [("Poster Open Reg", "HUD tactical tajam menampilkan Prize Pool & slot."), ("Matchday & Bracket", "Template jadwal tanding & pengumuman juara."), ("Proposal Sponsor", "Deck PPTX 8 slide siap diajukan ke brand gaming.")],
        "steps": [("Open Registration", "Pendaftaran 32 tim & verifikasi bukti bayar"), ("Technical Meeting", "Pengundian bagan bracket & aturan turnamen"), ("Babak Penyisihan", "Pertandingan BO1 hingga 8 besar"), ("Grand Final Live", "Semifinal & Final BO3 live streaming")],
        "tiers": [("Juara 1 ★", "Rp 1.500.000", "Uang tunai + E-Sertifikat + MVP Spotlight"), ("Juara 2", "Rp 900.000", "Uang tunai + E-Sertifikat resmi panitia"), ("Juara 3", "Rp 450.000", "Uang tunai + E-Sertifikat resmi panitia")],
        "metrics": [("Rp 3 JT", "Total Prize Pool"), ("32 Tim", "160+ Pemain Aktif"), ("BO3", "Grand Final Live Stream")],
        "checklist": ["Estetika esports broadcast HUD kelas MPL/VCT", "Poster pendaftaran, bracket, matchday & juara", "Deck PPTX 8 slide proposal sponsorship panitia", "Editor offline + 3 SVG vektor siap pakai"],
    },
    "PACK_CV_ATS_PRO": {
        "bg": "#F8FAFC", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#2563EB",
        "tag": "CURRICULUM VITAE • ATS FRIENDLY HRD",
        "title": "CV ATS & PORTFOLIO PRO",
        "sub": "Format Bersih Terbaca Mesin ATS Perusahaan & BUMN + Surat Lamaran Kerja + Slide Portfolio",
        "meta": "EDIT LANGSUNG & SAVE AS PDF A4 • LOLOS SCREENING HRD",
        "cta": "SIAP LAMAR KERJA, MAGANG & BEASISWA",
        "layout": "minimal",
        "cards": [("CV ATS-Friendly A4", "Struktur 1 kolom bersih 100% terbaca sistem HRD."), ("Surat Lamaran Resmi", "Template cover letter Bahasa Indonesia & Inggris."), ("Portfolio Deck", "PPTX 8 slide untuk wawancara & pamer karya.")],
        "steps": [("Buka File CV HTML", "Klik teks mana saja untuk ketik data dirimu"), ("Isi Pencapaian", "Gunakan angka terukur di setiap pengalaman"), ("Save as PDF (Ctrl+P)", "Cetak ke PDF A4 jernih teks bisa diseleksi ATS"), ("Lampirkan Surat", "Kirim bersama Cover Letter & link portfolio")],
        "tiers": [("Fresh Graduate", "1 Halaman", "Fokus pendidikan, organisasi & proyek kuliah"), ("Pro / Berpengalaman ★", "1–2 Halaman", "Fokus pencapaian kerja terukur & keahlian"), ("Cover Letter", "Siap Kirim", "Format email lamaran & body pesan HRD")],
        "metrics": [("100%", "ATS Parser Readable"), ("A4 PDF", "Teks Tajam Non-Gambar"), ("+2x", "Peluang Panggilan HRD")],
        "checklist": ["BONUS File CV ATS A4 Editable (ketik langsung di browser -> Print PDF teks asli!)", "BONUS Template Surat Lamaran Kerja Resmi (.txt)", "Deck PPTX 8 slide Portfolio wawancara kerja", "Desain bersih tanpa grafik rumit yang merusak skor ATS"],
    },
    "PACK_STUDENT_PPT_CV": {
        "bg": "#FBF9F5", "surface": "#FFFFFF", "ink": "#1E293B", "muted": "#64748B", "accent": "#D95D39",
        "tag": "STUDENT & CAMPUS EDITORIAL PACK",
        "title": "ACADEMIC DECK & CAMPUS PRO",
        "sub": "Deck Presentasi Tugas/Sidang Skripsi Estetik + CV Magang ATS + Poster Acara OSIS/BEM",
        "meta": "NORDIC ACADEMIC • COCOK SMA, SMK, MAHASISWA & DOSEN",
        "cta": "PRESENTASI RAPI & NILAI MAKSIMAL",
        "layout": "swiss",
        "cards": [("Slide Sidang & Tugas", "8 layout slide rapi bikin dosen/guru terkesan."), ("CV Magang & Beasiswa", "Bonus CV ATS editable langsung cetak PDF A4."), ("Poster Seminar", "Template webinar, lomba karya tulis & ospek.")],
        "steps": [("Latar Belakang", "Sajikan masalah utama secara ringkas & berbasis data"), ("Metodologi", "Jelaskan langkah penelitian atau kerangka kerja"), ("Temuan Utama", "Tampilkan grafik angka & poin kunci dalam Bento card"), ("Kesimpulan", "Tutup dengan rekomendasi konkret & sesi tanya jawab")],
        "tiers": [("Tugas Kelas", "8 Slide", "Cepat edit 5 menit sebelum presentasi"), ("Sidang Skripsi ★", "Editorial", "Layout bersih akademik anti penuh teks"), ("Organisasi OSIS/BEM", "Bonus Poster", "Lengkap poster acara & proposal kegiatan")],
        "metrics": [("8 Layout", "Slide Variatif Non-Bosan"), ("A+", "Tampilan Kelas Kampus Top"), ("100%", "Bisa di PowerPoint & Canva")],
        "checklist": ["Deck PPTX 8 slide dengan 6 variasi layout akademik", "BONUS CV ATS Magang & Beasiswa siap cetak PDF", "Poster seminar/webinar kampus format IG & A4", "Editor offline cepat langsung dari HP atau laptop"],
    },
    "PACK_PROPOSAL_SPONSOR": {
        "bg": "#F8FAFC", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#1D4ED8",
        "tag": "EXECUTIVE SPONSORSHIP & EVENT DECK",
        "title": "PROPOSAL SPONSORSHIP PRO",
        "sub": "Deck Penawaran Sponsor Profesional untuk OSIS, BEM, Komunitas & EO — Lengkap Tabel Benefit & RAB",
        "meta": "STRUKTUR DISETUJUI BRAND • SIAP KIRIM PDF & PPTX",
        "cta": "TEMBUS DANA SPONSOR LEBIH CEPAT",
        "layout": "bento",
        "cards": [("Profil & Audiens", "Tampilkan jumlah peserta & jangkauan media jelas."), ("Tabel Paket Sponsor", "Tier Bronze, Silver, Gold & Title Sponsor transparan."), ("Ringkasan RAB", "Rincian anggaran profesional yang dipercaya perusahaan.")],
        "steps": [("Executive Summary", "Jelaskan konsep acara, tanggal & target audiens"), ("Eksposur Brand", "Tunjukkan titik pemasangan logo & promosi medsos"), ("Pilihan Paket", "Sediakan 3–4 opsi investasi sponsor fleksibel"), ("Follow-Up Resmi", "Tutup dengan kontak panitia & lembar persetujuan")],
        "tiers": [("Silver Partner", "Rp 1.500.000", "Logo poster + adlibs MC + 2 post IG"), ("Gold Partner ★", "Rp 3.500.000", "Booth utama + banner panggung + video reels"), ("Title Sponsor", "Rp 7.500.000", "Nama brand di judul acara + eksklusif kategori")],
        "metrics": [("3.000+", "Estimasi Eksposur Audiens"), ("4 Tier", "Paket Investasi Fleksibel"), ("8 Slide", "Deck Siap Presentasi")],
        "checklist": ["Deck PPTX 8 slide proposal sponsorship berstandar korporat", "Cocok untuk pensi, seminar nasional, turnamen & bazar", "Struktur benefit, audiens & RAB lengkap tinggal ganti angka", "Bonus template surat pengantar proposal ke perusahaan"],
    },
    "PACK_WORKSHEET_ANAK": {
        "bg": "#FFFBEB", "surface": "#FFFFFF", "ink": "#1E293B", "muted": "#475569", "accent": "#F59E0B",
        "tag": "LEMBAR AKTIVITAS PAUD & TK • PRINTABLE A4",
        "title": "BELAJAR HURUF & BERHITUNG",
        "sub": "Paket Lengkap Menebalkan A–Z, Berhitung Visual 1–10, Mencocokkan Bentuk & Flashcard Edukasi Siap Cetak A4",
        "meta": "UNTUK BUNDA, GURU PAUD/TK & PENJUAL BUKU AKTIVITAS",
        "cta": "CETAK A4 TANPA SCREEN-TIME",
        "layout": "minimal",
        "cards": [("Tracing Huruf A–Z", "Garis putus-putus besar melatih motorik halus anak."), ("Berhitung Ceria 1–10", "Ilustrasi bintang & buah warna pastel ramah mata."), ("Flashcard Gunting", "8 kartu pintar huruf & angka siap main bersama.")],
        "steps": [("Buka Buku A4 HTML", "Buka file 04_Worksheet_PAUD_TK_4Halaman_A4.html"), ("Klik Cetak / PDF", "Tekan Ctrl+P lalu pilih ukuran kertas A4"), ("Cetak Berwarna", "Pakai HVS 80–100gsm atau laminating agar awet"), ("Belajar Sambil Main", "Dampingi anak menebalkan, menghitung & mewarnai")],
        "tiers": [("Halaman 1", "Huruf A–Z", "Latihan menebalkan huruf besar & kecil"), ("Halaman 2–3 ★", "Angka & Pola", "Berhitung visual 1–10 + cocokkan bentuk"), ("Halaman 4", "Flashcard", "Kartu edukasi siap gunting & main tebak kata")],
        "metrics": [("4 Halaman", "Buku Cetak A4 Langsung"), ("PAUD/TK", "Usia 3–6 Tahun Ideal"), ("300 DPI", "Tajam Saat Diprint")],
        "checklist": ["BONUS Buku Cetak 4 Halaman A4 Siap Print (Tracing A-Z, Berhitung, Pola, Flashcard)", "Desain ceria bersih ramah mata anak (anti ramai)", "Bebas cetak berulang kali untuk murid atau anak di rumah", "Lengkap editor sampul + 8 slide mengajar + 3 SVG"],
    },
    "PACK_BUDGET_PLANNER": {
        "bg": "#F0F9FF", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#0EA5E9",
        "tag": "MONTHLY BUDGET & SAVING TRACKER 2027",
        "title": "RENCANA KEUANGAN BULANAN",
        "sub": "Alokasi 50/30/20 • Catatan Pemasukan & Pengeluaran Harian • Target Dana Darurat & Habit Tracker A4",
        "meta": "TERMASUK FILE EXCEL/GOOGLE SHEETS (.CSV) + PLANNER CETAK A4",
        "cta": "MULAI NABUNG TERATUR HARI INI",
        "layout": "bento",
        "cards": [("Spreadsheet Excel/Sheets", "File CSV siap buka di Excel & Google Sheets dengan rumus!"), ("Planner Cetak A4", "Lembar budget bulanan & tracker tabungan siap print."), ("Metode 50/30/20", "Pembagian kebutuhan, keinginan & tabungan yang jelas.")],
        "steps": [("Catat Pemasukan", "Masukkan gaji, uang jajan atau omzet bulanan"), ("Alokasi 50/30/20", "Pisahkan kebutuhan pokok, tabungan & dana darurat"), ("Isi Harian", "Catat pengeluaran harian selama 30 detik tiap malam"), ("Evaluasi Akhir Bulan", "Lihat total berhasil ditabung & pos yang bisa dihemat")],
        "tiers": [("50% Kebutuhan", "Prioritas", "Makan, transport, tagihan & kebutuhan pokok"), ("30% Tabungan ★", "Masa Depan", "Dana darurat, investasi & modal usaha"), ("20% Gaya Hidup", "Terkendali", "Hiburan, nongkrong & self-reward terukur")],
        "metrics": [("50/30/20", "Rumus Keuangan Terbukti"), ("CSV + A4", "Digital & Cetak Lengkap"), ("12 Bulan", "Bisa Dipakai Sepanjang Tahun")],
        "checklist": ["BONUS File Spreadsheet .CSV siap buka di Excel / Google Sheets", "BONUS Lembar Monthly Budget & Habit Tracker A4 Siap Cetak", "PPTX 8 slide panduan kelola keuangan pribadi & UMKM", "Editor offline + 3 SVG vektor tajam"],
    },
    "PACK_BIMBEL_WEBINAR": {
        "bg": "#EFF6FF", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#2563EB",
        "tag": "BIMBEL, UTBK, KURSUS & WEBINAR KIT",
        "title": "WEBINAR & KELAS INTENSIF",
        "sub": "Poster Pembicara Webinar, Jadwal Kelas Bimbel/UTBK, Sertifikat Peserta & Slide Materi Mengajar",
        "meta": "UNTUK GURU, TUTOR, LEMBAGA BIMBEL & KOMUNITAS",
        "cta": "DAFTAR KELAS SEKARANG • KUOTA TERBATAS",
        "layout": "split",
        "cards": [("Poster Pembicara", "Layout modern menampilkan foto speaker, topik & jadwal."), ("Slide Materi 8 Hal", "Deck mengajar interaktif siap pakai di Zoom/kelas."), ("E-Sertifikat", "Template sertifikat resmi untuk seluruh peserta.")],
        "steps": [("Umumkan Topik", "Pasang poster webinar/bimbel di IG, WA & grup"), ("Pendaftaran", "Arahkan calon peserta ke formulir / WhatsApp"), ("Pelaksanaan", "Gunakan deck 8 slide bersih saat sesi berlangsung"), ("Bagikan Sertifikat", "Kirim e-sertifikat untuk tingkatkan kepuasan peserta")],
        "tiers": [("Kelas Reguler", "Rp 49.000", "Akses live Zoom + rekaman + e-sertifikat"), ("Kelas Intensif ★", "Rp 149.000", "4× pertemuan + modul PDF + grup diskusi"), ("Privat 1-on-1", "Rp 299.000", "Jadwal fleksibel + review tugas personal")],
        "metrics": [("Live", "Zoom / Tatap Muka"), ("Modul", "Deck Materi + Sertifikat"), ("98%", "Kepuasan Peserta")],
        "checklist": ["Poster webinar/bimbel berkelas lembaga pendidikan top", "Deck PPTX 8 slide materi ajar & kurikulum", "Cocok untuk bimbel UTBK, kursus bahasa, coding & ngaji", "Editor offline + 3 SVG vektor + bonus caption promosi"],
    },
    "PACK_WEB_UMKM_CAFE": {
        "bg": "#F4F7F6", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#0F766E",
        "tag": "FULL SOURCE CODE WEBSITE • UMKM & CAFE",
        "title": "WEBSITE TOKO & ORDER WA PRO",
        "sub": "Website Katalog Modern dengan Filter Kategori, Keranjang Otomatis ke WhatsApp, Testimoni & FAQ — Hosting Rp 0!",
        "meta": "EDIT 1 FILE CONFIG.JS • UPLOAD GRATIS KE VERCEL / NETLIFY",
        "cta": "ONLINEKAN TOKOMU DALAM 30 DETIK",
        "layout": "split",
        "cards": [("Katalog + Keranjang WA", "Pembeli pilih menu -> total dihitung otomatis -> kirim WA!"), ("Desain 2026 Agensi", "Sticky glass navbar, Bento highlights, testimoni & FAQ."), ("Hosting Gratis Rp 0", "Tinggal drag & drop ke Netlify/Vercel langsung HTTPS.")],
        "steps": [("Ekstrak ZIP", "Buka folder website/ di laptop atau HP"), ("Edit config.js", "Ganti nama toko, nomor WA & daftar menu/harga"), ("Upload Gratis", "Drag & drop folder ke app.netlify.com/drop atau Vercel"), ("Sebar Link", "Pasang link website di bio IG, TikTok & Google Maps")],
        "tiers": [("Biaya Hosting", "Rp 0 / bln", "Gratis selamanya di Vercel / Netlify / Cloudflare"), ("Full Source Code ★", "Rp 39.000", "HTML/CSS/JS bersih tanpa biaya langganan"), ("Bonus Promosi", "Gratis", "Termasuk PPTX 8 slide + Poster IG + Editor Offline")],
        "metrics": [("30 Detik", "Langsung Online HTTPS"), ("Rp 0", "Biaya Server Bulanan"), ("100%", "Responsif HP & Desktop")],
        "checklist": ["Full Source Code Website Multi-Section (Hero, Filter Menu, Cart WA, Testimoni, FAQ)", "Cukup edit 1 file `config.js` tanpa perlu bisa coding", "Panduan deploy gratis langkah demi langkah (30 detik online)", "Bonus lengkap 8 slide PPTX, 3 SVG & Editor Poster Offline"],
    },
    "PACK_WEB_LINK_BIO": {
        "bg": "#0B1020", "surface": "#131B31", "ink": "#F8FAFC", "muted": "#94A3B8", "accent": "#7C3AED",
        "tag": "FULL SOURCE CODE • LINK-IN-BIO PRO",
        "title": "WEBSITE LINK-IN-BIO PREMIUM",
        "sub": "Pengganti Linktree/Lynk.id Pribadi Tanpa Logo Orang Lain — Glassmorphism, Katalog Produk & Tombol WA Cepat!",
        "meta": "100% MILIK SENDIRI • TANPA BIAYA LANGGANAN BULANAN",
        "cta": "SATU LINK UNTUK SEMUA MEDSOS",
        "layout": "liquid",
        "cards": [("Desain Liquid Glass", "Tampilan dark-mode premium dengan animasi halus."), ("Kartu Produk & WA", "Tampilkan produk terlaris lengkap harga & tombol order."), ("Gratis Selamanya", "Upload ke Vercel/Netlify tanpa bayar bulanan Linktree Pro.")],
        "steps": [("Buka index.html", "Edit nama brand, bio & daftar link kamu"), ("Tambahkan Produk", "Masukkan 3–6 produk atau jasa unggulan"), ("Upload Gratis", "Deploy 30 detik ke Netlify Drop / Vercel"), ("Pasang di Bio", "Tempel link di bio Instagram, TikTok, X & YouTube")],
        "tiers": [("Linktree Pro", "Rp 150rb/bln", "Harus bayar langganan tiap bulan"), ("KazePlay Bio ★", "Rp 25.000", "Bayar sekali, bebas branding, milik selamanya!"), ("Hosting HTTPS", "Rp 0", "Gratis di Vercel / Netlify / GitHub Pages")],
        "metrics": [("Rp 0", "Tanpa Langganan Bulanan"), ("<0.5s", "Loading Super Cepat"), ("100%", "Bebas Custom Warna")],
        "checklist": ["Full Source Code Website Link-in-Bio Glassmorphism 2026", "Lengkap badge verified, katalog produk mini & social bar", "Panduan deploy gratis Rp 0 dalam 30 detik", "Bonus PPTX 8 slide + 3 SVG + Editor Offline"],
    },
    "PACK_WEB_ESPORTS_HUB": {
        "bg": "#0B0F1A", "surface": "#131A2C", "ink": "#F8FAFC", "muted": "#94A3B8", "accent": "#E11D48",
        "tag": "FULL SOURCE CODE • ESPORTS TOURNAMENT HUB",
        "title": "WEBSITE TURNAMEN ESPORTS",
        "sub": "Landing Page Resmi Turnamen MLBB/FF/Valorant dengan Countdown Live, Prize Pool Bento, Bracket & Daftar WA!",
        "meta": "TAMPIL PROFESIONAL SEPERTI TURNAMEN NASIONAL",
        "cta": "BUKA PENDAFTARAN TIM OTOMATIS",
        "layout": "kinetic",
        "cards": [("Hero & Countdown", "Hitung mundur live menuju hari pertandingan."), ("Prize Pool & Rules", "Kartu hadiah, jadwal & aturan turnamen rapi."), ("Form Daftar ke WA", "Kapten isi form -> format pesan rapi langsung masuk WA panitia.")],
        "steps": [("Edit Info Turnamen", "Ubah nama turnamen, hadiah, tanggal & nomor WA"), ("Upload Gratis", "Onlinekan di Netlify/Vercel dalam 30 detik"), ("Sebar Poster + Link", "Pasang link di bio IG & grup komunitas game"), ("Terima Pendaftaran", "Data tim masuk otomatis terstruktur di WhatsApp")],
        "tiers": [("Website Panitia", "Rp 39.000", "Full Source Code + Countdown + Bracket + Form WA"), ("Bonus Poster ★", "Gratis", "Poster Open Reg + Matchday + Editor Offline"), ("Deck Sponsor", "8 Slide PPTX", "Siap kirim ke sponsor warnet, top-up & brand")],
        "metrics": [("Live", "Countdown & Bagan Bracket"), ("Otomatis", "Format Daftar ke WA"), ("Rp 0", "Hosting Gratis Selamanya")],
        "checklist": ["Full Source Code Website Esports Hub 2026 (Countdown, Prize Pool, Bracket, Rules, Form WA)", "Desain dark tactical ala turnamen MPL & Valorant", "Panduan deploy Rp 0 + bonus poster & deck sponsor 8 slide", "Bisa dipakai ulang untuk semua turnamen berikutnya"],
    },
    "PACK_WEB_PORTFOLIO_EVENT": {
        "bg": "#F8FAFC", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569", "accent": "#1D4ED8",
        "tag": "2-IN-1 FULL SOURCE CODE WEBSITE",
        "title": "WEB PORTOFOLIO + UNDANGAN RSVP",
        "sub": "Dapat 2 Website Utuh Sekaligus: Website Personal Portfolio Freelancer/Siswa + Website Undangan Digital RSVP WA!",
        "meta": "COCOK UNTUK PERSONAL BRANDING ATAU BUKA JASA WEB",
        "cta": "2 WEBSITE PREMIUM HARGA HEMAT",
        "layout": "swiss",
        "cards": [("Web Portfolio Pro", "Bento showcase proyek, keahlian, testimoni & kontak WA."), ("Web Undangan Digital", "Amplop pembuka, countdown, Google Maps & RSVP WA."), ("Siap Buka Jasa", "Bisa dipakai ulang untuk terima order bikin website!")],
        "steps": [("Pilih Template", "Gunakan `portfolio_pro.html` atau `undangan_event.html`"), ("Ubah Data", "Edit nama, proyek/jadwal acara & nomor WhatsApp"), ("Upload Gratis", "Drag & drop ke Netlify Drop atau Vercel"), ("Tampil Profesional", "Kirim link ke HRD, klien atau tamu undangan")],
        "tiers": [("Web Portfolio", "Included", "Bento Grid proyek, skill badge & tombol WA/Email"), ("Web Undangan ★", "Included", "Cover amplop, countdown, Maps & amplop digital"), ("Bonus Desain", "Included", "PPTX 8 slide + 3 SVG + Editor Poster Offline")],
        "metrics": [("2-in-1", "2 Website Utuh Sekaligus"), ("Rp 0", "Hosting Gratis HTTPS"), ("Unlimited", "Bisa Diedit Berulang")],
        "checklist": ["2 Full Source Code Website 2026 (`portfolio_pro.html` & `undangan_event.html`)", "Desain Bento Editorial & Luxury Ivory Invitation", "Panduan deploy Rp 0 dalam 30 detik", "Bonus PPTX 8 slide + 3 SVG + Editor Offline"],
    },
}


def get_pro_theme(sku: str, prod: Dict[str, Any]) -> Dict[str, Any]:
    spec = SKU_RICH_SPECS.get(sku)
    if not spec:
        name = str(prod.get("name") or sku)
        desc = str(prod.get("description") or "Koleksi desain studio modern siap edit di HP & Laptop")
        spec = {
            "bg": "#FAF7F2", "surface": "#FFFFFF", "ink": "#0F172A", "muted": "#475569",
            "accent": prod.get("accent_color") or "#4F46E5",
            "tag": f"KAZEPLAY STUDIO PRO • {sku}",
            "title": name[:36].upper(),
            "sub": desc[:130],
            "meta": "EDIT CEPAT DI BROWSER • 8 GAYA LAYOUT AGENSI • 5 FORMAT",
            "cta": "ORDER / INFO • WA 0812-3456-7890",
            "layout": "bento",
            "cards": [("Desain Siap Pakai", desc[:75]), ("8 Gaya Layout", "Bento, Liquid Glass, Swiss Editorial & Magazine."), ("Export 5 Format", "PNG HD, PDF Cetak A4, JPG, SVG & PPTX 8 Slide.")],
            "steps": [("Buka Editor", "Buka file HTML studio di Chrome/Safari"), ("Ubah Konten", "Ganti teks, logo & warna brand kamu"), ("Pilih Variasi", "Coba berbagai gaya layout & palet warna"), ("Download HD", "Export tajam siap upload atau cetak")],
            "tiers": [("Starter", "Rp 29.000", "Paket hemat siap langsung dipakai"), ("Favorit ★", "Rp 59.000", "Pilihan terlaris lengkap bonus"), ("Komplit", "Rp 99.000", "Paket penuh untuk hasil maksimal")],
            "metrics": [("8 Gaya", "Layout Agensi 2026"), ("5 Format", "Digital & Siap Cetak"), ("100%", "Bebas Edit Ulang")],
            "checklist": ["Editor Studio Offline dengan artwork HD tertanam", "Deck PowerPoint 8 slide dengan 6 variasi layout", "3 file SVG vektor siap import ke Canva & Figma", "Bonus caption promosi & panduan pakai cepat"],
        }
    metrics_raw = spec.get("metrics", [("100%", "Siap Pakai"), ("8 Slide", "Deck PPTX"), ("HD", "Cetak & Medsos")])
    if metrics_raw and isinstance(metrics_raw[0], str):
        metrics_norm = [(metrics_raw[0], metrics_raw[1] if len(metrics_raw) > 1 else "Keunggulan"), ("8 Gaya", "Layout Agensi"), ("100%", "Siap Upload")]
    else:
        metrics_norm = list(metrics_raw)
    slides = _make_slides(
        spec["tag"], spec["title"], spec["sub"],
        spec["cards"], spec["steps"], spec["tiers"],
        metrics_norm, spec["checklist"], spec["cta"],
    )
    is_dark = _is_dark_hex(spec["bg"])
    return {
        "style": spec.get("layout", "bento"),
        "bg": spec["bg"],
        "surface": spec["surface"],
        "ink": spec["ink"],
        "muted": spec["muted"],
        "accent": spec["accent"],
        "accent2": "#FACC15" if is_dark else "#0F172A",
        "pill_bg": "#1E293B" if is_dark else "#FEF3C7",
        "pill_fg": "#F8FAFC" if is_dark else "#0F172A",
        "tag": spec["tag"],
        "sample_title": spec["title"],
        "sample_sub": spec["sub"],
        "sample_meta": spec["meta"],
        "sample_cta": spec["cta"],
        "cards": spec["cards"],
        "steps": spec["steps"],
        "tiers": spec["tiers"],
        "metrics": metrics_norm,
        "checklist": spec["checklist"],
        "slides_rich": slides,
        "slides": [(s["kicker"], s["title"], s.get("body", "")) for s in slides],
    }


def _is_dark_hex(hx: str) -> bool:
    h = (hx or "#FFFFFF").lstrip("#")
    if len(h) != 6:
        return False
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128


def _art_jpeg_bytes(art_path: Optional[str], max_dim: int = 1080, quality: int = 84) -> Optional[bytes]:
    if not art_path or not os.path.exists(art_path):
        return None
    try:
        from PIL import Image

        im = Image.open(art_path).convert("RGB")
        im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        im.save(out, format="JPEG", quality=quality, optimize=True)
        return out.getvalue()
    except Exception:
        return None


# ---------------------------------------------------------------------------
# 2. True 8-Slide Agency PowerPoint (.pptx OOXML) with Embedded HD Artwork!
# ---------------------------------------------------------------------------
def build_agency_pptx_bytes(theme: Dict[str, Any], art_path: Optional[str] = None) -> bytes:
    """
    Generate an authentic 8-slide widescreen (16:9) PowerPoint .pptx deck with:
      - Embedded HD JPEG artwork (`ppt/media/cover.jpg`) on Cover & Closing slides
      - 6 distinct agency layouts: Cover Hero, 2-Col Split, Bento 3-Card, 4-Step Timeline,
        3-Tier Pricing Table, Big KPI Metrics, 2x2 Checklist, and Full-Bleed CTA!
    """
    bg_hex = theme["bg"].lstrip("#").upper()
    surf_hex = theme["surface"].lstrip("#").upper()
    ink_hex = theme["ink"].lstrip("#").upper()
    mut_hex = theme["muted"].lstrip("#").upper()
    acc_hex = theme["accent"].lstrip("#").upper()
    is_dark = _is_dark_hex(theme["bg"])
    on_acc = "0F172A" if not _is_dark_hex(theme["accent"]) else "FFFFFF"
    card_stroke = "334155" if is_dark else "E2E8F0"
    cover_jpg = _art_jpeg_bytes(art_path, max_dim=1200, quality=84)
    has_img = bool(cover_jpg)
    slides_rich = theme.get("slides_rich") or []
    total = len(slides_rich)

    def _txt(shape_id: int, name: str, x: int, y: int, cx: int, cy: int, text: str, sz: int, color: str, bold: bool = False, align: str = "l", serif: bool = False) -> str:
        font_face = "Georgia" if serif else "Segoe UI"
        b_attr = ' b="1"' if bold else ""
        paras = []
        for ln in str(text or "").split("\n"):
            paras.append(
                f'<a:p><a:pPr algn="{align}" spcAft="80000"/><a:r><a:rPr lang="id-ID" sz="{sz}"{b_attr}>'
                f'<a:solidFill><a:srgbClr val="{color}"/></a:solidFill>'
                f'<a:latin typeface="{font_face}"/></a:rPr>'
                f'<a:t>{xml_escape(ln)}</a:t></a:r></a:p>'
            )
        return (
            f'<p:sp><p:nvSpPr><p:cNvPr id="{shape_id}" name="{name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm></p:spPr>'
            f'<p:txBody><a:bodyPr wrap="square" lIns="45720" rIns="45720" tIns="22860" bIns="22860"/><a:lstStyle/>'
            f'{"".join(paras)}</p:txBody></p:sp>'
        )

    def _box(shape_id: int, name: str, x: int, y: int, cx: int, cy: int, fill: str, stroke: str = "", radius: int = 8000, alpha: int = 100000) -> str:
        a_xml = f'<a:alpha val="{alpha}"/>' if alpha < 100000 else ""
        ln_xml = f'<a:ln w="15875"><a:solidFill><a:srgbClr val="{stroke}"/></a:solidFill></a:ln>' if stroke else '<a:ln><a:noFill/></a:ln>'
        geom = f'<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val {radius}"/></a:avLst></a:prstGeom>' if radius > 0 else '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        return (
            f'<p:sp><p:nvSpPr><p:cNvPr id="{shape_id}" name="{name}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
            f'<p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
            f'{geom}<a:solidFill><a:srgbClr val="{fill}">{a_xml}</a:srgbClr></a:solidFill>{ln_xml}</p:spPr></p:sp>'
        )

    def _pic(shape_id: int, rel_id: str, x: int, y: int, cx: int, cy: int) -> str:
        return (
            f'<p:pic><p:nvPicPr><p:cNvPr id="{shape_id}" name="Artwork"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>'
            f'<p:blipFill><a:blip r:embed="{rel_id}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>'
            f'<p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>'
            f'<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'
        )

    def _header(s: Dict[str, Any], idx: int) -> List[str]:
        return [
            _box(2, "TopBar", 0, 0, 12192000, 95000, acc_hex, radius=0),
            _box(3, "Pill", 640000, 420000, 3600000, 360000, acc_hex, radius=50000),
            _txt(4, "Kicker", 720000, 465000, 3440000, 290000, s["kicker"][:34].upper(), 1200, on_acc, bold=True),
            _txt(5, "Heading", 640000, 880000, 10900000, 760000, s["title"], 3000, ink_hex, bold=True, serif=True),
            _txt(90, "Footer", 640000, 6360000, 10900000, 300000, f"KazePlay Studio Pro  •  Slide {idx:02d} / {total:02d}  •  100% Editable di PowerPoint / Google Slides / Canva", 1100, mut_hex),
        ]

    def _build_slide(idx: int, s: Dict[str, Any]) -> Tuple[str, bool]:
        kind = s["kind"]
        shapes: List[str] = []
        uses_img = False

        if kind == "cover":
            if has_img:
                uses_img = True
                shapes.append(_pic(2, "rId2", 0, 0, 12192000, 6858000))
                shapes.append(_box(3, "Scrim", 0, 0, 12192000, 6858000, "0A0F1E" if is_dark else "FAF7F2", radius=0, alpha=68000))
            shapes.append(_box(4, "HeroGlass", 720000, 820000, 10752000, 5200000, surf_hex, stroke=acc_hex, radius=6000, alpha=90000))
            shapes.append(_box(5, "HeroPill", 1220000, 1300000, 4800000, 430000, acc_hex, radius=50000))
            shapes.append(_txt(6, "HeroKicker", 1320000, 1360000, 4600000, 340000, s["kicker"][:40].upper(), 1300, on_acc, bold=True))
            shapes.append(_txt(7, "HeroTitle", 1220000, 1950000, 9750000, 1700000, s["title"], 4400, ink_hex, bold=True, serif=True))
            shapes.append(_box(8, "Divider", 1220000, 3760000, 2100000, 65000, acc_hex, radius=50000))
            shapes.append(_txt(9, "HeroSub", 1220000, 4020000, 9600000, 1300000, s["body"], 2000, mut_hex))
            shapes.append(_txt(10, "HeroFoot", 1220000, 5450000, 9600000, 340000, f"KAZEPLAY AGENCY DECK  •  SLIDE 01/{total:02d}", 1200, acc_hex, bold=True))

        elif kind == "split":
            shapes.extend(_header(s, idx))
            if has_img:
                uses_img = True
                shapes.append(_pic(11, "rId2", 640000, 1780000, 4600000, 4250000))
                shapes.append(_box(12, "ImgBorder", 640000, 1780000, 4600000, 4250000, bg_hex, stroke=acc_hex, radius=0, alpha=12000))
            else:
                shapes.append(_box(11, "LeftPanel", 640000, 1780000, 4600000, 4250000, acc_hex, radius=7000))
                shapes.append(_txt(12, "LeftQuote", 940000, 2400000, 4000000, 3000000, s["title"], 2800, on_acc, bold=True, serif=True))
            shapes.append(_box(13, "RightCard", 5540000, 1780000, 6012000, 4250000, surf_hex, stroke=card_stroke, radius=6000))
            shapes.append(_txt(14, "RightDesc", 5900000, 2060000, 5300000, 1300000, s["body"], 1800, mut_hex))
            bullets = "\n".join(f"✓  {b}" for b in s.get("bullets", []))
            shapes.append(_txt(15, "RightBullets", 5900000, 3550000, 5300000, 2200000, bullets, 1700, ink_hex, bold=True))

        elif kind == "bento3":
            shapes.extend(_header(s, idx))
            cards = s.get("cards", [])
            w = 3420000
            gap = 326000
            for ci, (ct, cd) in enumerate(cards[:3]):
                cx = 640000 + ci * (w + gap)
                sid = 15 + ci * 5
                shapes.append(_box(sid, f"BCard{ci}", cx, 1840000, w, 4120000, surf_hex, stroke=acc_hex if ci == 1 else card_stroke, radius=7000))
                shapes.append(_box(sid + 1, f"BNumBg{ci}", cx + 260000, 2120000, 760000, 440000, acc_hex, radius=30000))
                shapes.append(_txt(sid + 2, f"BNum{ci}", cx + 260000, 2170000, 760000, 360000, f"0{ci + 1}", 1800, on_acc, bold=True, align="ctr"))
                shapes.append(_txt(sid + 3, f"BTit{ci}", cx + 260000, 2820000, w - 520000, 820000, ct, 2200, ink_hex, bold=True, serif=True))
                shapes.append(_txt(sid + 4, f"BDes{ci}", cx + 260000, 3780000, w - 520000, 1880000, cd, 1650, mut_hex))

        elif kind == "timeline":
            shapes.extend(_header(s, idx))
            steps = s.get("steps", [])
            shapes.append(_box(12, "TrackLine", 980000, 2660000, 10200000, 45000, acc_hex, radius=50000))
            w = 2520000
            gap = 277000
            for si, (st_t, st_d) in enumerate(steps[:4]):
                sx = 640000 + si * (w + gap)
                sid = 15 + si * 5
                shapes.append(_box(sid, f"StepDot{si}", sx + 880000, 2320000, 740000, 740000, acc_hex, radius=50000))
                shapes.append(_txt(sid + 1, f"StepNum{si}", sx + 880000, 2490000, 740000, 420000, f"{si + 1}", 2200, on_acc, bold=True, align="ctr"))
                shapes.append(_box(sid + 2, f"StepCard{si}", sx, 3300000, w, 2680000, surf_hex, stroke=card_stroke, radius=7000))
                shapes.append(_txt(sid + 3, f"StepTitle{si}", sx + 180000, 3540000, w - 360000, 680000, st_t, 1850, ink_hex, bold=True, align="ctr"))
                shapes.append(_txt(sid + 4, f"StepDesc{si}", sx + 180000, 4300000, w - 360000, 1450000, st_d, 1500, mut_hex, align="ctr"))

        elif kind == "pricing":
            shapes.extend(_header(s, idx))
            tiers = s.get("tiers", [])
            w = 3420000
            gap = 326000
            for ti, (tn, tp, td) in enumerate(tiers[:3]):
                tx = 640000 + ti * (w + gap)
                is_hot = ti == 1
                sid = 15 + ti * 5
                shapes.append(_box(sid, f"PBox{ti}", tx, 1720000 if is_hot else 1960000, w, 4340000 if is_hot else 3960000, acc_hex if is_hot else surf_hex, stroke=acc_hex if is_hot else card_stroke, radius=7000))
                t_fg = on_acc if is_hot else ink_hex
                t_mut = on_acc if is_hot else mut_hex
                shapes.append(_txt(sid + 1, f"PName{ti}", tx + 240000, 2020000 if is_hot else 2240000, w - 480000, 520000, tn.upper(), 1650, t_fg, bold=True, align="ctr"))
                shapes.append(_txt(sid + 2, f"PPrice{ti}", tx + 240000, 2740000 if is_hot else 2920000, w - 480000, 820000, tp, 3100, t_fg if is_hot else acc_hex, bold=True, align="ctr"))
                shapes.append(_box(sid + 3, f"PDiv{ti}", tx + 760000, 3660000 if is_hot else 3820000, w - 1520000, 32000, t_fg if is_hot else card_stroke, radius=50000))
                shapes.append(_txt(sid + 4, f"PDesc{ti}", tx + 260000, 3920000 if is_hot else 4080000, w - 520000, 1700000, td, 1650, t_mut, align="ctr"))

        elif kind == "metrics":
            shapes.extend(_header(s, idx))
            metrics = s.get("metrics", [])
            w = 3420000
            gap = 326000
            for mi, (mv, ml) in enumerate(metrics[:3]):
                mx = 640000 + mi * (w + gap)
                sid = 15 + mi * 4
                shapes.append(_box(sid, f"MBox{mi}", mx, 2060000, w, 3400000, surf_hex, stroke=acc_hex, radius=8000))
                shapes.append(_txt(sid + 1, f"MVal{mi}", mx + 180000, 2560000, w - 360000, 1300000, str(mv), 5200, acc_hex, bold=True, align="ctr"))
                shapes.append(_txt(sid + 2, f"MLbl{mi}", mx + 220000, 4120000, w - 440000, 960000, str(ml), 1900, ink_hex, bold=True, align="ctr"))

        elif kind == "checklist":
            shapes.extend(_header(s, idx))
            items = s.get("items", [])
            w = 5280000
            h = 1860000
            for qi, txt_item in enumerate(items[:4]):
                col = qi % 2
                row = qi // 2
                qx = 640000 + col * (w + 350000)
                qy = 1840000 + row * (h + 320000)
                sid = 15 + qi * 4
                shapes.append(_box(sid, f"QBox{qi}", qx, qy, w, h, surf_hex, stroke=card_stroke, radius=7000))
                shapes.append(_box(sid + 1, f"QBar{qi}", qx, qy, 120000, h, acc_hex, radius=0))
                shapes.append(_txt(sid + 2, f"QNum{qi}", qx + 280000, qy + 240000, 900000, 380000, f"FITUR 0{qi + 1}", 1300, acc_hex, bold=True))
                shapes.append(_txt(sid + 3, f"QTxt{qi}", qx + 280000, qy + 660000, w - 480000, 1020000, txt_item, 1750, ink_hex, bold=True))

        else:  # cta closing
            if has_img:
                uses_img = True
                shapes.append(_pic(2, "rId2", 0, 0, 12192000, 6858000))
                shapes.append(_box(3, "CtaScrim", 0, 0, 12192000, 6858000, "0A0F1E", radius=0, alpha=76000))
            else:
                shapes.append(_box(2, "CtaBg", 0, 0, 12192000, 6858000, acc_hex, radius=0))
            shapes.append(_box(4, "CtaCard", 1200000, 1280000, 9792000, 4300000, surf_hex, stroke=acc_hex, radius=8000, alpha=94000))
            shapes.append(_txt(5, "CtaKicker", 1500000, 1720000, 9192000, 420000, s["kicker"], 1500, acc_hex, bold=True, align="ctr"))
            shapes.append(_txt(6, "CtaTitle", 1500000, 2280000, 9192000, 1200000, s["title"], 3400, ink_hex, bold=True, align="ctr", serif=True))
            shapes.append(_box(7, "CtaPill", 2600000, 3760000, 6992000, 1250000, acc_hex, radius=14000))
            shapes.append(_txt(8, "CtaBody", 2800000, 3960000, 6592000, 920000, s["body"], 1650, on_acc, bold=True, align="ctr"))

        xml = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
            'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
            f'<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="{bg_hex}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>'
            '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>'
            f'{"".join(shapes)}'
            '</p:spTree></p:cSld></p:sld>'
        )
        return xml, uses_img

    content_types = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
        '<Default Extension="xml" ContentType="application/xml"/>',
        '<Default Extension="jpg" ContentType="image/jpeg"/>',
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
    ]
    for i in range(1, total + 1):
        content_types.append(f'<Override PartName="/ppt/slides/slide{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>')
    content_types.append("</Types>")

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>'
        '</Relationships>'
    )
    sld_ids = []
    pres_rels = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
    ]
    for i in range(1, total + 1):
        rid = f"rId{i + 1}"
        sld_ids.append(f'<p:sldId id="{255 + i}" r:id="{rid}"/>')
        pres_rels.append(f'<Relationship Id="{rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{i}.xml"/>')
    pres_rels.append("</Relationships>")

    presentation_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
        '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
        f'<p:sldIdLst>{"".join(sld_ids)}</p:sldIdLst>'
        '<p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'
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
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>'
    )
    slide_master_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>'
        '</Relationships>'
    )
    slide_layout_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" '
        'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank">'
        '<p:cSld name="Agency Blank"><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
        '<p:grpSpPr/></p:spTree></p:cSld></p:sldLayout>'
    )
    slide_layout_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>'
        '</Relationships>'
    )
    theme_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="KazePlayAgency">'
        '<a:themeElements><a:clrScheme name="Agency">'
        f'<a:dk1><a:srgbClr val="{ink_hex}"/></a:dk1><a:lt1><a:srgbClr val="{bg_hex}"/></a:lt1>'
        f'<a:dk2><a:srgbClr val="{mut_hex}"/></a:dk2><a:lt2><a:srgbClr val="{surf_hex}"/></a:lt2>'
        f'<a:accent1><a:srgbClr val="{acc_hex}"/></a:accent1><a:accent2><a:srgbClr val="0F172A"/></a:accent2>'
        '<a:accent3><a:srgbClr val="10B981"/></a:accent3><a:accent4><a:srgbClr val="F59E0B"/></a:accent4>'
        '<a:accent5><a:srgbClr val="6366F1"/></a:accent5><a:accent6><a:srgbClr val="EF4444"/></a:accent6>'
        '<a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="64748B"/></a:folHlink>'
        '</a:clrScheme><a:fontScheme name="AgencyFonts">'
        '<a:majorFont><a:latin typeface="Georgia"/></a:majorFont>'
        '<a:minorFont><a:latin typeface="Segoe UI"/></a:minorFont>'
        '</a:fontScheme><a:fmtScheme name="AgencyFmt"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>'
        '<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>'
        '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>'
        '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>'
        '</a:themeElements></a:theme>'
    )
    slide_rels_plain = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        '</Relationships>'
    )
    slide_rels_img = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/cover.jpg"/>'
        '</Relationships>'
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
        if cover_jpg:
            zf.writestr("ppt/media/cover.jpg", cover_jpg)
        for idx, s in enumerate(slides_rich, start=1):
            xml, uses_img = _build_slide(idx, s)
            zf.writestr(f"ppt/slides/slide{idx}.xml", xml)
            zf.writestr(f"ppt/slides/_rels/slide{idx}.xml.rels", slide_rels_img if uses_img else slide_rels_plain)
    return buf.getvalue()


# ---------------------------------------------------------------------------
# 3. Genuine Multi-Layer Agency Vector SVGs (Editable in Canva/Figma/Illustrator!)
# ---------------------------------------------------------------------------
def build_agency_svg(
    width: int,
    height: int,
    theme: Dict[str, Any],
    format_badge: str,
    art_data_uri: str = "",
    is_light_art: bool = False,
    variant: str = "bento",
) -> str:
    acc = theme["accent"]
    on_acc = "#0F172A" if not _is_dark_hex(acc) else "#FFFFFF"
    fg = "#0F172A" if is_light_art else "#FFFFFF"
    sub_fg = "#334155" if is_light_art else "#E2E8F0"
    glass_fill = "#FFFFFF" if is_light_art else "#0B1120"
    glass_op = "0.88" if is_light_art else "0.82"
    pad = int(width * 0.075)
    cw = width - pad * 2
    ch = int(height * (0.62 if height > width else 0.72))
    cy = int((height - ch) / 2)
    title_lines = _wrap_simple(theme["sample_title"], 18)[:2]
    sub_lines = _wrap_simple(theme["sample_sub"], 42)[:3]
    cards = theme.get("cards", [("Desain HD", "Tajam"), ("Siap Edit", "Canva/Figma"), ("5 Format", "Digital & Print")])[:3]

    bg_layer = (
        f'<image href="{art_data_uri}" x="0" y="0" width="{width}" height="{height}" preserveAspectRatio="xMidYMid slice"/>'
        if art_data_uri
        else f'<rect width="{width}" height="{height}" fill="{theme["bg"]}"/>'
    )

    t_y0 = cy + int(ch * 0.28)
    title_svg = "".join(
        f'<text x="{width // 2}" y="{t_y0 + i * int(width * 0.076)}" text-anchor="middle" fill="{fg}" font-family="Georgia, Playfair Display, serif" font-size="{int(width * 0.064)}" font-weight="800">{xml_escape(ln)}</text>'
        for i, ln in enumerate(title_lines)
    )
    s_y0 = t_y0 + len(title_lines) * int(width * 0.076) + 38
    sub_svg = "".join(
        f'<text x="{width // 2}" y="{s_y0 + i * 38}" text-anchor="middle" fill="{sub_fg}" font-family="Segoe UI, Plus Jakarta Sans, sans-serif" font-size="{int(width * 0.026)}" font-weight="500">{xml_escape(ln)}</text>'
        for i, ln in enumerate(sub_lines)
    )

    # Bento 3-pill feature bar inside SVG
    bento_y = cy + ch - 235
    bento_w = (cw - 140) // 3
    bento_svg = ""
    if variant == "bento":
        for bi, (bt, _bd) in enumerate(cards):
            bx = pad + 54 + bi * (bento_w + 16)
            bento_svg += (
                f'<rect x="{bx}" y="{bento_y}" width="{bento_w}" height="74" rx="14" fill="{acc}" fill-opacity="0.16" stroke="{acc}" stroke-width="2"/>'
                f'<text x="{bx + bento_w // 2}" y="{bento_y + 44}" text-anchor="middle" fill="{fg}" font-family="Segoe UI, sans-serif" font-size="20" font-weight="700">{xml_escape(bt[:19])}</text>'
            )

    return f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <defs>
    <linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.35"/>
      <stop offset="50%" stop-color="#000000" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.55"/>
    </linearGradient>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#000000" flood-opacity="0.32"/>
    </filter>
  </defs>
  {bg_layer}
  <rect width="{width}" height="{height}" fill="url(#scrim)"/>
  <!-- Refractive Liquid Glass Card -->
  <rect x="{pad}" y="{cy}" width="{cw}" height="{ch}" rx="36" fill="{glass_fill}" fill-opacity="{glass_op}" stroke="{acc}" stroke-width="4" filter="url(#sh)"/>
  <rect x="{pad + 18}" y="{cy + 18}" width="{cw - 36}" height="{ch - 36}" rx="24" fill="none" stroke="{fg}" stroke-opacity="0.15" stroke-width="2"/>
  <!-- Top Edition Pill -->
  <rect x="{width // 2 - 260}" y="{cy + 56}" width="520" height="54" rx="27" fill="{acc}"/>
  <text x="{width // 2}" y="{cy + 91}" text-anchor="middle" fill="{on_acc}" font-family="Segoe UI, sans-serif" font-size="22" font-weight="800" letter-spacing="1.5">{xml_escape(theme['tag'][:34].upper())}</text>
  <!-- Editorial Display Headline -->
  {title_svg}
  <rect x="{width // 2 - 75}" y="{s_y0 - 26}" width="150" height="7" rx="3.5" fill="{acc}"/>
  {sub_svg}
  {bento_svg}
  <!-- High-Conversion CTA Button -->
  <rect x="{pad + 54}" y="{cy + ch - 138}" width="{cw - 108}" height="86" rx="20" fill="{acc}"/>
  <text x="{width // 2}" y="{cy + ch - 84}" text-anchor="middle" fill="{on_acc}" font-family="Segoe UI, sans-serif" font-size="{int(width * 0.028)}" font-weight="800">{xml_escape(theme['sample_cta'][:38])}</text>
  <text x="{width // 2}" y="{cy + ch - 20}" text-anchor="middle" fill="{sub_fg}" font-family="Segoe UI, sans-serif" font-size="18" font-weight="600">{xml_escape(format_badge)}  •  KazePlay Agency Studio</text>
</svg>
"""


def _wrap_simple(text: str, max_chars: int) -> List[str]:
    words = (text or "").split()
    lines, cur = [], ""
    for w in words:
        cand = (cur + " " + w).strip()
        if len(cand) <= max_chars or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines or [""]


# ---------------------------------------------------------------------------
# 4. Canva-Class Offline HTML Studio Pro (Embedded HD Artwork + 8 Agency Layouts + 12 Palettes!)
# ---------------------------------------------------------------------------
def build_offline_studio_pro_html(
    prod: Dict[str, Any],
    theme: Dict[str, Any],
    art_data_uri: str = "",
    is_light_art: bool = False,
) -> str:
    cfg_json = json.dumps(
        {
            "sku": prod["sku"],
            "name": prod["name"],
            "tag": theme["tag"],
            "title": theme["sample_title"],
            "sub": theme["sample_sub"],
            "meta": theme["sample_meta"],
            "cta": theme["sample_cta"],
            "accent": theme["accent"],
            "bg": theme["bg"],
            "isLight": bool(is_light_art),
            "layout": theme.get("style", "bento"),
            "cards": [c[0] for c in theme.get("cards", [])[:3]],
            "artwork": art_data_uri,
        },
        ensure_ascii=False,
    )
    return f"""<!DOCTYPE html>
<html lang="id"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>KazePlay Studio Pro (Offline) — {xml_escape(prod['name'])}</title>
<style>
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#090d16;color:#f8fafc;padding:18px}}
  .top{{max-width:1200px;margin:0 auto 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}}
  .top h1{{font-size:19px;font-weight:800}} .badge{{background:#1e293b;color:#38bdf8;font-size:11px;font-weight:800;padding:5px 11px;border-radius:99px;border:1px solid #334155}}
  .wrap{{max-width:1200px;margin:0 auto;display:grid;grid-template-columns:360px 1fr;gap:20px;align-items:start}}
  @media(max-width:860px){{.wrap{{grid-template-columns:1fr}}}}
  .panel{{background:#111827;border:1px solid #1f2937;border-radius:18px;padding:18px}}
  label{{display:block;font-size:11.5px;font-weight:700;color:#94a3b8;margin-top:10px;text-transform:uppercase;letter-spacing:.04em}}
  input,textarea,select{{width:100%;background:#090d16;color:#fff;border:1px solid #334155;border-radius:10px;padding:9px 11px;margin-top:4px;font-size:13.5px}}
  .row2{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}
  .swatches{{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}}
  .sw{{width:26px;height:26px;border-radius:50%;border:2px solid rgba(255,255,255,.35);cursor:pointer}}
  .btn{{margin-top:12px;width:100%;background:#10b981;color:#fff;border:none;border-radius:11px;padding:12px;font-weight:800;font-size:14px;cursor:pointer}}
  .btn.alt{{background:#2563eb}} .btn.rand{{background:linear-gradient(135deg,#7c3aed,#ec4899)}}
  .stage{{background:#111827;border:1px solid #1f2937;border-radius:18px;padding:18px;text-align:center}}
  canvas{{max-width:100%;max-height:76vh;height:auto;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.55)}}
</style></head><body>
<div class="top">
  <div><h1>✨ KazePlay Studio Pro (100% Offline)</h1><div style="font-size:12.5px;color:#94a3b8">{xml_escape(prod['name'])}</div></div>
  <span class="badge">8 GAYA AGENSI • 12 PALET • EXPORT PNG HD &amp; PRINT PDF</span>
</div>
<div class="wrap">
  <div class="panel">
    <button class="btn rand" onclick="randomizeStyle()">🎲 Acak Variasi Desain Fresh</button>
    <div class="row2">
      <div><label>Gaya Layout Agensi</label>
        <select id="fLayout" onchange="draw()">
          <option value="liquid">Liquid Glass Luxury</option>
          <option value="bento">Bento 2.0 Grid</option>
          <option value="swiss">Neo-Swiss Editorial</option>
          <option value="magazine">Vogue Magazine Full</option>
          <option value="kinetic">Kinetic Street Poster</option>
          <option value="split">Split Studio Showcase</option>
          <option value="arch">Luxury Arch Boutique</option>
          <option value="minimal">Clean Print Minimal</option>
        </select>
      </div>
      <div><label>Ukuran Kanvas</label>
        <select id="sz" onchange="draw()">
          <option value="1080x1080">IG Feed (1:1)</option>
          <option value="1080x1920">Story / TikTok (9:16)</option>
          <option value="1240x1754">Poster A4 Cetak</option>
          <option value="1920x1080">Slide PPT (16:9)</option>
        </select>
      </div>
    </div>
    <label>Badge / Label Acara</label><input id="fTag" oninput="draw()">
    <label>Judul Utama</label><textarea id="fTitle" rows="2" oninput="draw()"></textarea>
    <label>Detail Promo / Deskripsi</label><textarea id="fSub" rows="2" oninput="draw()"></textarea>
    <label>Tombol CTA / Harga / WA</label><input id="fCta" oninput="draw()">
    <label>Footer / Brand / Kontak</label><input id="fMeta" oninput="draw()">
    <label>12 Palet Desainer</label><div class="swatches" id="swRow"></div>
    <label>Upload Logo / Foto Produk (Opsional)</label><input type="file" accept="image/*" onchange="loadLogo(this)">
    <div class="row2">
      <button class="btn" onclick="downloadPng()">⬇️ PNG HD</button>
      <button class="btn alt" onclick="printPdf()">🖨️ Cetak / PDF</button>
    </div>
  </div>
  <div class="stage"><canvas id="cv" width="1080" height="1080"></canvas></div>
</div>
<script>
const T = {cfg_json};
const PALETTES = ['#D4AF37','#10B981','#2563EB','#E11D48','#F97316','#8B5CF6','#0F766E','#EC4899','#DC2626','#A3E635','#0EA5E9','#B45309'];
let ACC = T.accent || '#D4AF37', BG_IMG = null, LOGO_IMG = null;
document.getElementById('fLayout').value = T.layout || 'bento';
document.getElementById('fTag').value = T.tag;
document.getElementById('fTitle').value = T.title;
document.getElementById('fSub').value = T.sub;
document.getElementById('fCta').value = T.cta;
document.getElementById('fMeta').value = T.meta;
document.getElementById('swRow').innerHTML = PALETTES.map(c => `<div class="sw" style="background:${{c}}" onclick="ACC='${{c}}';draw()"></div>`).join('');
if (T.artwork) {{ BG_IMG = new Image(); BG_IMG.onload = draw; BG_IMG.src = T.artwork; }}
function loadLogo(inp){{ const f=inp.files&&inp.files[0]; if(!f)return; const r=new FileReader(); r.onload=e=>{{LOGO_IMG=new Image();LOGO_IMG.onload=draw;LOGO_IMG.src=e.target.result;}}; r.readAsDataURL(f); }}
function randomizeStyle(){{
  const opts=['liquid','bento','swiss','magazine','kinetic','split','arch','minimal'];
  document.getElementById('fLayout').value = opts[Math.floor(Math.random()*opts.length)];
  ACC = PALETTES[Math.floor(Math.random()*PALETTES.length)];
  draw();
}}
function contrastOn(hex){{ const h=hex.replace('#',''); const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16); return (0.299*r+0.587*g+0.114*b)>165?'#0F172A':'#FFFFFF'; }}
function rr(ctx,x,y,w,h,r){{ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }}
function wrap(ctx,txt,maxW){{ const out=[]; for(const p of String(txt||'').split('\\n')){{ let ln=''; for(const w of p.split(/\\s+/)){{ const t=ln?ln+' '+w:w; if(ctx.measureText(t).width>maxW&&ln){{out.push(ln);ln=w;}}else ln=t; }} if(ln)out.push(ln); }} return out; }}
function drawBg(ctx,W,H){{
  ctx.fillStyle = T.bg || '#0F172A'; ctx.fillRect(0,0,W,H);
  if(BG_IMG){{ const ir=BG_IMG.width/BG_IMG.height, cr=W/H; let dw,dh,dx,dy; if(ir>cr){{dh=H;dw=H*ir;dx=(W-dw)/2;dy=0;}}else{{dw=W;dh=W/ir;dx=0;dy=(H-dh)/2;}} ctx.drawImage(BG_IMG,dx,dy,dw,dh); }}
}}
function draw(){{
  const [W,H]=document.getElementById('sz').value.split('x').map(Number);
  const cv=document.getElementById('cv'); cv.width=W; cv.height=H; const ctx=cv.getContext('2d');
  const s=Math.min(W,H)/1080, lay=document.getElementById('fLayout').value;
  const tag=document.getElementById('fTag').value, title=document.getElementById('fTitle').value, sub=document.getElementById('fSub').value, cta=document.getElementById('fCta').value, meta=document.getElementById('fMeta').value;
  drawBg(ctx,W,H);
  const dark = !T.isLight && lay!=='minimal' && lay!=='swiss';
  const fg = dark ? '#FFFFFF' : '#0F172A', subFg = dark ? '#E2E8F0' : '#475569';
  const pad = Math.round(W*0.075);

  if(lay==='magazine'){{
    const g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'rgba(8,12,24,0.18)'); g.addColorStop(0.45,'rgba(8,12,24,0.42)'); g.addColorStop(1,'rgba(8,12,24,0.94)');
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.fillStyle=ACC; rr(ctx,pad,pad,Math.min(W-pad*2,540*s),50*s,25*s); ctx.fill();
    ctx.fillStyle=contrastOn(ACC); ctx.font=`800 ${{Math.round(22*s)}}px sans-serif`; ctx.textAlign='left'; ctx.fillText(tag.toUpperCase().slice(0,36),pad+24*s,pad+33*s);
    let y=H*0.56; ctx.fillStyle='#FFFFFF'; ctx.font=`900 ${{Math.round(82*s)}}px Georgia,serif`;
    wrap(ctx,title,W-pad*2).slice(0,2).forEach(ln=>{{ctx.fillText(ln,pad,y);y+=88*s;}});
    ctx.fillStyle='#CBD5E1'; ctx.font=`500 ${{Math.round(28*s)}}px sans-serif`;
    wrap(ctx,sub,W-pad*2).slice(0,2).forEach(ln=>{{ctx.fillText(ln,pad,y+12*s);y+=40*s;}});
    rr(ctx,pad,H-pad-104*s,W-pad*2,84*s,18*s); ctx.fillStyle=ACC; ctx.fill();
    ctx.fillStyle=contrastOn(ACC); ctx.textAlign='center'; ctx.font=`800 ${{Math.round(28*s)}}px sans-serif`; ctx.fillText(cta,W/2,H-pad-52*s);
  }} else if(lay==='swiss'){{
    ctx.fillStyle='rgba(250,248,244,0.92)'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle=ACC; ctx.fillRect(0,0,28*s,H);
    ctx.strokeStyle='rgba(15,23,42,0.12)'; ctx.lineWidth=2*s;
    for(let gx=pad;gx<W;gx+=220*s){{ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke();}}
    ctx.fillStyle=ACC; ctx.font=`900 ${{Math.round(24*s)}}px monospace`; ctx.textAlign='left'; ctx.fillText('01 / '+tag.toUpperCase(),pad+20*s,pad+40*s);
    let y=pad+145*s; ctx.fillStyle='#0F172A'; ctx.font=`900 ${{Math.round(78*s)}}px Georgia,serif`;
    wrap(ctx,title,W-pad*2-40*s).slice(0,3).forEach(ln=>{{ctx.fillText(ln,pad+20*s,y);y+=86*s;}});
    ctx.fillStyle=ACC; ctx.fillRect(pad+20*s,y+8*s,180*s,8*s); y+=54*s;
    ctx.fillStyle='#475569'; ctx.font=`500 ${{Math.round(30*s)}}px sans-serif`;
    wrap(ctx,sub,W-pad*2-40*s).slice(0,3).forEach(ln=>{{ctx.fillText(ln,pad+20*s,y);y+=44*s;}});
    rr(ctx,pad+20*s,H-pad-120*s,W-pad*2-40*s,86*s,12*s); ctx.fillStyle='#0F172A'; ctx.fill();
    ctx.fillStyle='#FFFFFF'; ctx.textAlign='center'; ctx.font=`800 ${{Math.round(28*s)}}px sans-serif`; ctx.fillText(cta,W/2,H-pad-68*s);
  }} else if(lay==='split'){{
    const splitY=Math.round(H*0.44);
    ctx.fillStyle=T.isLight?'#FFFFFF':'#0B1120'; ctx.fillRect(0,splitY,W,H-splitY);
    ctx.fillStyle=ACC; ctx.fillRect(0,splitY,W,10*s);
    ctx.textAlign='left'; ctx.fillStyle=ACC; ctx.font=`800 ${{Math.round(22*s)}}px sans-serif`; ctx.fillText(tag.toUpperCase(),pad,splitY+62*s);
    let y=splitY+136*s; ctx.fillStyle=T.isLight?'#0F172A':'#FFFFFF'; ctx.font=`900 ${{Math.round(64*s)}}px Georgia,serif`;
    wrap(ctx,title,W-pad*2).slice(0,2).forEach(ln=>{{ctx.fillText(ln,pad,y);y+=72*s;}});
    ctx.fillStyle=T.isLight?'#475569':'#CBD5E1'; ctx.font=`500 ${{Math.round(26*s)}}px sans-serif`;
    wrap(ctx,sub,W-pad*2).slice(0,2).forEach(ln=>{{ctx.fillText(ln,pad,y+12*s);y+=38*s;}});
    rr(ctx,pad,H-pad-84*s,W-pad*2,76*s,16*s); ctx.fillStyle=ACC; ctx.fill();
    ctx.fillStyle=contrastOn(ACC); ctx.textAlign='center'; ctx.font=`800 ${{Math.round(26*s)}}px sans-serif`; ctx.fillText(cta,W/2,H-pad-38*s);
  }} else {{
    const ch=Math.round(H*(lay==='arch'?0.76:0.70)), cy=Math.round((H-ch)/2), cw=W-pad*2;
    ctx.save(); ctx.shadowColor='rgba(0,0,0,0.35)'; ctx.shadowBlur=36*s;
    rr(ctx,pad,cy,cw,ch,lay==='arch'?Math.round(cw/2.4):34*s);
    ctx.fillStyle=lay==='minimal'?'rgba(255,255,255,0.96)':(dark?'rgba(10,16,32,0.84)':'rgba(255,255,255,0.88)');
    ctx.fill(); ctx.restore();
    rr(ctx,pad,cy,cw,ch,lay==='arch'?Math.round(cw/2.4):34*s);
    ctx.lineWidth=4*s; ctx.strokeStyle=ACC; ctx.stroke();
    ctx.textAlign='center';
    rr(ctx,W/2-240*s,cy+54*s,480*s,48*s,24*s); ctx.fillStyle=ACC; ctx.fill();
    ctx.fillStyle=contrastOn(ACC); ctx.font=`800 ${{Math.round(20*s)}}px sans-serif`; ctx.fillText(tag.toUpperCase().slice(0,32),W/2,cy+86*s);
    let y=cy+Math.round(ch*0.30); ctx.fillStyle=fg; ctx.font=`900 ${{Math.round(64*s)}}px ${{lay==='kinetic'?'Impact,sans-serif':'Georgia,serif'}}`;
    wrap(ctx,title,cw-96*s).slice(0,2).forEach(ln=>{{ctx.fillText(ln,W/2,y);y+=74*s;}});
    rr(ctx,W/2-70*s,y+4*s,140*s,6*s,3); ctx.fillStyle=ACC; ctx.fill(); y+=46*s;
    ctx.fillStyle=subFg; ctx.font=`500 ${{Math.round(27*s)}}px sans-serif`;
    wrap(ctx,sub,cw-110*s).slice(0,3).forEach(ln=>{{ctx.fillText(ln,W/2,y);y+=38*s;}});
    if(lay==='bento' && T.cards && T.cards.length){{
      const bw=(cw-130*s)/3, by=cy+ch-215*s;
      T.cards.slice(0,3).forEach((c,i)=>{{
        const bx=pad+48*s+i*(bw+17*s);
        rr(ctx,bx,by,bw,64*s,14*s); ctx.fillStyle=dark?'rgba(255,255,255,0.08)':'rgba(15,23,42,0.06)'; ctx.fill();
        ctx.strokeStyle=ACC; ctx.lineWidth=2*s; ctx.stroke();
        ctx.fillStyle=fg; ctx.font=`700 ${{Math.round(18*s)}}px sans-serif`; ctx.fillText(String(c).slice(0,18),bx+bw/2,by+39*s);
      }});
    }}
    rr(ctx,pad+48*s,cy+ch-130*s,cw-96*s,78*s,18*s); ctx.fillStyle=ACC; ctx.fill();
    ctx.fillStyle=contrastOn(ACC); ctx.font=`800 ${{Math.round(26*s)}}px sans-serif`; ctx.fillText(cta.slice(0,38),W/2,cy+ch-82*s);
    ctx.fillStyle=subFg; ctx.font=`600 ${{Math.round(18*s)}}px monospace`; ctx.fillText(meta.slice(0,48),W/2,cy+ch-22*s);
  }}
  if(LOGO_IMG){{ const lh=74*s, lw=Math.min(180*s,(LOGO_IMG.width/LOGO_IMG.height)*lh); ctx.drawImage(LOGO_IMG,W-pad-lw-10*s,pad+10*s,lw,lh); }}
}}
function downloadPng(){{ const a=document.createElement('a'); a.download=`KazePlay_${{T.sku}}_${{document.getElementById('fLayout').value}}.png`; a.href=document.getElementById('cv').toDataURL('image/png'); a.click(); }}
function printPdf(){{ const w=window.open('','_blank'); w.document.write(`<html><body style="margin:0;text-align:center"><img src="${{document.getElementById('cv').toDataURL('image/png')}}" style="max-width:100%;height:auto" onload="window.print()"/></body></html>`); w.document.close(); }}
draw();
</script></body></html>"""


# ---------------------------------------------------------------------------
# 5. Niche-Specific High-Value Commercial Bonus Deliverables
# ---------------------------------------------------------------------------
def build_niche_bonus_files(sku: str, prod: Dict[str, Any], theme: Dict[str, Any]) -> Dict[str, str]:
    files: Dict[str, str] = {}

    # A. Printable 4-Page Kids Activity Book (Worksheet PAUD/TK)
    if sku == "PACK_WORKSHEET_ANAK":
        letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        az_cells = "".join(
            f'<div class="cell"><div class="big">{ch}{ch.lower()}</div><div class="trace">{ch} {ch} {ch}</div></div>'
            for ch in letters[:24]
        )
        count_rows = "".join(
            f'<div class="crow"><div class="stars">{"★ " * n}</div><div class="eq">= <span class="ans"></span></div></div>'
            for n in range(1, 9)
        )
        flashcards = "".join(
            f'<div class="fc"><div class="fc-l">{ch}</div><div class="fc-w">{word}</div></div>'
            for ch, word in [("A", "APEL"), ("B", "BOLA"), ("C", "CERI"), ("D", "DOMBA"), ("E", "ELANG"), ("F", "FOTO"), ("G", "GAJAH"), ("H", "HUJAN")]
        )
        files["04_Buku_Worksheet_PAUD_TK_4Halaman_A4.html"] = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><title>Buku Aktivitas PAUD & TK — Siap Cetak A4</title>
<style>
  @page{{size:A4;margin:12mm}}
  body{{font-family:'Comic Sans MS',Segoe UI,sans-serif;background:#f1f5f9;margin:0;color:#1e293b}}
  .noprint{{background:#0f172a;color:#fff;padding:12px 20px;display:flex;justify-content:space-between;align-items:center}}
  .noprint button{{background:#10b981;color:#fff;border:none;padding:9px 18px;border-radius:10px;font-weight:800;cursor:pointer}}
  @media print{{.noprint{{display:none}} body{{background:#fff}} .page{{box-shadow:none;margin:0}}}}
  .page{{width:210mm;min-height:282mm;margin:16px auto;background:#fff;padding:16mm;box-sizing:border-box;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.12);page-break-after:always}}
  .hdr{{display:flex;justify-content:space-between;border-bottom:3px dashed #f59e0b;padding-bottom:8px;margin-bottom:14px;font-size:13px;font-weight:700}}
  h2{{text-align:center;color:#d97706;margin:4px 0 12px;font-size:24px}}
  .grid4{{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}}
  .cell{{border:2px solid #fde68a;border-radius:12px;padding:10px;text-align:center;background:#fffbeb}}
  .big{{font-size:30px;font-weight:900;color:#0f172a}}
  .trace{{font-size:22px;color:#cbd5e1;letter-spacing:4px;border-top:1px dashed #fcd34d;margin-top:6px;padding-top:4px}}
  .crow{{display:flex;justify-content:space-between;align-items:center;border:2px solid #bae6fd;background:#f0f9ff;border-radius:14px;padding:12px 18px;margin-bottom:10px}}
  .stars{{font-size:28px;color:#f59e0b;letter-spacing:6px}}
  .eq{{font-size:26px;font-weight:800;display:flex;align-items:center;gap:10px}}
  .ans{{display:inline-block;width:54px;height:44px;border:3px dashed #0ea5e9;border-radius:10px;background:#fff}}
  .fcgrid{{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}}
  .fc{{border:3px dashed #10b981;border-radius:16px;padding:24px;text-align:center;background:#ecfdf5}}
  .fc-l{{font-size:62px;font-weight:900;color:#047857;line-height:1}}
  .fc-w{{font-size:22px;font-weight:800;color:#065f46;margin-top:8px;letter-spacing:3px}}
</style></head><body>
<div class="noprint"><span>📚 Buku Worksheet PAUD/TK 4 Halaman A4 (Siap Print)</span><button onclick="window.print()">🖨️ Cetak / Simpan PDF A4</button></div>
<div class="page"><div class="hdr"><span>Nama: _______________________</span><span>Kelas: PAUD / TK</span><span>Nilai: _____</span></div><h2>Halaman 1 — Menebalkan Huruf A sampai X</h2><div class="grid4">{az_cells}</div></div>
<div class="page"><div class="hdr"><span>Nama: _______________________</span><span>Tanggal: ____________</span><span>Nilai: _____</span></div><h2>Halaman 2 — Ayo Hitung Bintang &amp; Tulis Angkanya!</h2>{count_rows}</div>
<div class="page"><div class="hdr"><span>Nama: _______________________</span><span>Aktivitas: Mengenal Bentuk</span><span>Nilai: _____</span></div><h2>Halaman 3 — Tebalkan &amp; Warnai Bentuk Geometri</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:24px;text-align:center;">
    <div style="border:3px dashed #ef4444;border-radius:50%;height:190px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:#ef4444;">LINGKARAN</div>
    <div style="border:3px dashed #3b82f6;border-radius:16px;height:190px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:#3b82f6;">PERSEGI</div>
    <div style="border:3px dashed #10b981;border-radius:26px;height:190px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:#10b981;">PERSEGI PANJANG</div>
    <div style="border:3px dashed #f59e0b;border-radius:42% 58% 55% 45%;height:190px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:#d97706;">OVAL / TELUR</div>
  </div>
</div>
<div class="page"><div class="hdr"><span>✂️ Gunting sepanjang garis putus-putus hijau!</span><span>Flashcard Edukasi</span></div><h2>Halaman 4 — Kartu Pintar Huruf &amp; Kata (Siap Gunting)</h2><div class="fcgrid">{flashcards}</div></div>
</body></html>"""

    # B. Editable HRD-Approved CV ATS A4 + Cover Letter
    if sku in ("PACK_CV_ATS_PRO", "PACK_STUDENT_PPT_CV"):
        files["04_CV_ATS_Editable_SaveAsPDF_A4.html"] = """<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><title>CV ATS-Friendly — Klik Teks Untuk Edit & Print PDF</title>
<style>
  @page{size:A4;margin:14mm}
  body{font-family:Calibri,Segoe UI,Arial,sans-serif;background:#e2e8f0;margin:0;color:#0f172a;line-height:1.45}
  .bar{background:#0f172a;color:#fff;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;font-size:13px}
  .bar button{background:#2563eb;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:700;cursor:pointer}
  @media print{.bar{display:none} body{background:#fff} .sheet{box-shadow:none;margin:0;padding:0}}
  .sheet{width:210mm;min-height:282mm;margin:18px auto;background:#fff;padding:18mm;box-sizing:border-box;box-shadow:0 12px 35px rgba(0,0,0,.15)}
  h1{margin:0;font-size:26px;letter-spacing:.3px;color:#0f172a}
  .contact{font-size:12.5px;color:#475569;margin:4px 0 14px;border-bottom:2px solid #0f172a;padding-bottom:10px}
  h2{font-size:13px;text-transform:uppercase;letter-spacing:1.2px;color:#1d4ed8;border-bottom:1px solid #cbd5e1;padding-bottom:3px;margin:16px 0 8px}
  .row{display:flex;justify-content:space-between;font-weight:700;font-size:14px;margin-top:8px}
  .sub{font-size:12.5px;color:#475569;font-style:italic;margin-bottom:4px}
  ul{margin:4px 0 8px 18px;padding:0;font-size:13px} li{margin-bottom:3px}
  p{margin:0 0 6px;font-size:13px}
</style></head><body>
<div class="bar"><span>✍️ <strong>Mode Edit Langsung Aktif:</strong> Klik teks mana saja di CV untuk mengganti data dirimu, lalu klik Simpan PDF!</span><button onclick="window.print()">⬇️ Simpan sebagai PDF ATS (A4)</button></div>
<div class="sheet" contenteditable="true">
  <h1>NAMA LENGKAP KAMU, S.Kom</h1>
  <div class="contact">Medan, Indonesia  •  +62 812-3456-7890  •  emailkamu@gmail.com  •  linkedin.com/in/namakamu</div>
  <h2>Ringkasan Profesional</h2>
  <p>Lulusan / Profesional yang fokus pada hasil dengan pengalaman di pemasaran digital, administrasi operasional, dan otomasi kerja. Terbiasa mengelola target mingguan, merapikan laporan data, dan meningkatkan efisiensi tim secara terukur.</p>
  <h2>Pengalaman Kerja &amp; Proyek</h2>
  <div class="row"><span>Digital Growth &amp; Content Specialist — Studio Nusantara</span><span>Jan 2025 – Sekarang</span></div>
  <div class="sub">Jakarta / Remote</div>
  <ul>
    <li>Meningkatkan interaksi organik Instagram &amp; TikTok sebesar +65% dalam 4 bulan melalui kalender konten terstruktur.</li>
    <li>Mengelola katalog 35+ produk digital dan merapikan alur pemesanan pelanggan sehingga waktu respon turun 50%.</li>
  </ul>
  <div class="row"><span>Staff Administrasi &amp; Operasional — PT Maju Bersama</span><span>Jun 2024 – Des 2024</span></div>
  <div class="sub">Magang / Kontrak</div>
  <ul>
    <li>Menyusun rekap laporan keuangan bulanan dan database 1.200+ pelanggan secara akurat menggunakan Excel &amp; Google Sheets.</li>
    <li>Berkoordinasi dengan tim gudang &amp; pemasaran untuk menjaga ketepatan pengiriman 98%.</li>
  </ul>
  <h2>Pendidikan</h2>
  <div class="row"><span>S1 Sistem Informasi / Manajemen — Universitas Nusantara</span><span>2021 – 2025</span></div>
  <p>IPK 3.82 / 4.00 • Aktif sebagai Sekretaris Himpunan Mahasiswa &amp; Panitia Seminar Nasional.</p>
  <h2>Keahlian Utama (ATS Keywords)</h2>
  <p><strong>Hard Skills:</strong> Microsoft Excel (Pivot, VLOOKUP), Google Workspace, Copywriting, Desain Grafis (Canva/Figma), Analisis Data, Administrasi Perkantoran, Social Media Management.</p>
  <p><strong>Soft Skills:</strong> Komunikasi Efektif, Manajemen Waktu, Problem Solving, Kerja Tim, Kepemimpinan.</p>
  <h2>Sertifikasi &amp; Penghargaan</h2>
  <ul>
    <li>Sertifikasi Digital Marketing &amp; Data Analytics — Dicoding / Google Digital Garage (2025)</li>
    <li>Juara 2 Lomba Karya Tulis &amp; Business Plan Mahasiswa Tingkat Regional (2024)</li>
  </ul>
</div></body></html>"""
        files["05_Surat_Lamaran_Kerja_Resmi.txt"] = (
            "Kepada Yth.\nHRD / Tim Rekrutmen [Nama Perusahaan]\nDi Tempat\n\n"
            "Dengan hormat,\n\n"
            "Saya yang bertanda tangan di bawah ini:\n"
            "Nama         : [Nama Lengkap Kamu]\n"
            "Pendidikan   : [S1/D3/SMK Jurusan]\n"
            "No. WhatsApp : [08xx-xxxx-xxxx]\n"
            "Email        : [emailkamu@gmail.com]\n\n"
            "Bermaksud mengajukan lamaran pekerjaan untuk posisi [Nama Posisi] di [Nama Perusahaan]. "
            "Saya memiliki pengalaman dan keahlian di bidang [Keahlian Utama 1 & 2] serta terbiasa bekerja dengan target yang terukur.\n\n"
            "Sebagai bahan pertimbangan, saya lampirkan Curriculum Vitae (ATS-Friendly) dan portofolio karya. "
            "Besar harapan saya untuk dapat mengikuti tahap wawancara.\n\n"
            "Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.\n\n"
            "Hormat saya,\n[Nama Lengkap Kamu]\n"
        )

    # C. Real Excel/Google Sheets Budget CSV + Printable A4 Monthly Planner
    if sku == "PACK_BUDGET_PLANNER":
        files["04_Budget_Tracker_2027_Excel_Sheets.csv"] = (
            "KATEGORI,POS ANGGARAN,ALOKASI TARGET (RP),REALISASI (RP),SELISIH (RP),STATUS\n"
            "PEMASUKAN,Gaji / Uang Saku Utama,3000000,3000000,=D2-C2,Diterima\n"
            "PEMASUKAN,Usaha Sampingan / Freelance,1500000,1500000,=D3-C3,Diterima\n"
            "KEBUTUHAN (50%),Makan & Kebutuhan Harian,1300000,1150000,=C4-D4,Aman\n"
            "KEBUTUHAN (50%),Transportasi / Bensin,450000,400000,=C5-D5,Aman\n"
            "KEBUTUHAN (50%),Internet / Kuota & Tagihan,500000,480000,=C6-D6,Aman\n"
            "TABUNGAN (30%),Dana Darurat (Target 6x Pengeluaran),850000,850000,=C7-D7,Tercapai\n"
            "TABUNGAN (30%),Investasi / Modal Usaha,500000,500000,=C8-D8,Tercapai\n"
            "GAYA HIDUP (20%),Hiburan / Self-Reward,450000,320000,=C9-D9,Hemat\n"
            "GAYA HIDUP (20%),Sedekah & Sosial,450000,450000,=C10-D10,Lunas\n"
            "TOTAL PEMASUKAN,,=SUM(C2:C3),=SUM(D2:D3),,\n"
            "TOTAL PENGELUARAN & TABUNGAN,,=SUM(C4:C10),=SUM(D4:D10),=D11-D12,Surplus\n"
        )
        rows_html = "".join(f"<tr><td>{i}</td><td></td><td></td><td></td><td></td></tr>" for i in range(1, 16))
        files["05_Monthly_Budget_Planner_A4_Cetak.html"] = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><title>Monthly Budget Planner A4</title>
<style>@page{{size:A4;margin:12mm}}body{{font-family:Segoe UI,sans-serif;background:#f1f5f9;margin:0;color:#0f172a}}.bar{{background:#0f172a;color:#fff;padding:12px 20px;display:flex;justify-content:space-between}}.bar button{{background:#0ea5e9;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;cursor:pointer}}@media print{{.bar{{display:none}}body{{background:#fff}}.p{{box-shadow:none;margin:0}}}}.p{{width:210mm;min-height:282mm;margin:16px auto;background:#fff;padding:16mm;box-sizing:border-box;box-shadow:0 8px 30px rgba(0,0,0,.1)}}.cards{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}}.c{{border:2px solid #bae6fd;background:#f0f9ff;border-radius:12px;padding:12px;text-align:center}}table{{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}}th,td{{border:1px solid #cbd5e1;padding:8px;text-align:left}}th{{background:#0284c7;color:#fff}}</style>
</head><body><div class="bar"><span>💰 Monthly Budget &amp; Saving Planner A4</span><button onclick="window.print()">🖨️ Cetak / Simpan PDF</button></div>
<div class="p"><h1 style="margin:0;color:#0369a1">MONTHLY BUDGET PLANNER 2027</h1><div style="color:#64748b;font-size:13px;margin-top:4px">Bulan: ______________________  •  Target Tabungan: Rp ______________________</div>
<div class="cards"><div class="c"><strong>50% KEBUTUHAN</strong><div style="margin-top:12px;border-bottom:1px dashed #0284c7">Rp</div></div><div class="c"><strong>30% TABUNGAN</strong><div style="margin-top:12px;border-bottom:1px dashed #0284c7">Rp</div></div><div class="c"><strong>20% SELF-REWARD</strong><div style="margin-top:12px;border-bottom:1px dashed #0284c7">Rp</div></div></div>
<table><thead><tr><th style="width:36px">#</th><th>Tanggal</th><th>Keterangan Transaksi</th><th>Kategori</th><th>Nominal (Rp)</th></tr></thead><tbody>{rows_html}</tbody></table>
</div></body></html>"""

    # D. Interactive Digital Invitation HTML (Wedding, Aqiqah, Birthday)
    if sku in ("PACK_UNDANGAN_NIKAH", "PACK_AQIQAH_KHITANAN", "PACK_ULANG_TAHUN_PARTY"):
        files["04_Undangan_Digital_Interaktif_RSVP.html"] = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{xml_escape(theme['sample_title'])} — Undangan Digital</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{{--acc:{theme['accent']};--bg:#faf7f0;--ink:#1c1917}}
  *{{box-sizing:border-box;margin:0;padding:0}}
  body{{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:var(--bg);color:var(--ink);text-align:center}}
  #cover{{position:fixed;inset:0;background:linear-gradient(160deg,#1c1917,#292524);color:#faf7f0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;z-index:50;transition:.5s}}
  #cover.hide{{opacity:0;pointer-events:none;transform:translateY(-20px)}}
  h1{{font-family:'Playfair Display',Georgia,serif;font-size:clamp(34px,7vw,56px);margin:12px 0}}
  .wrap{{max-width:560px;margin:0 auto;padding:34px 18px 80px}}
  .card{{background:#fff;border:1.5px solid #e7e5e4;border-radius:26px;padding:30px 22px;margin-bottom:18px;box-shadow:0 16px 40px rgba(0,0,0,.06)}}
  .pill{{display:inline-block;background:var(--acc);color:#fff;font-size:11px;font-weight:800;letter-spacing:1.6px;padding:6px 14px;border-radius:99px}}
  .cd{{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:18px 0}}
  .cd div{{background:#faf7f0;border:1px solid #e7e5e4;border-radius:14px;padding:12px 6px}}
  .cd b{{display:block;font-size:22px;color:var(--acc)}}
  .btn{{display:inline-block;background:var(--acc);color:#fff;text-decoration:none;font-weight:800;padding:13px 24px;border-radius:14px;border:none;cursor:pointer;font-size:14px;margin-top:10px}}
</style></head><body>
<div id="cover">
  <span class="pill">{xml_escape(theme['tag'])}</span>
  <h1>{xml_escape(theme['sample_title'])}</h1>
  <p style="opacity:.82;max-width:380px;margin-bottom:22px">Kepada Yth. Bapak/Ibu/Saudara/i — Kami mengundang Anda hadir di hari bahagia kami.</p>
  <button class="btn" onclick="document.getElementById('cover').classList.add('hide')">💌 Buka Undangan</button>
</div>
<div class="wrap">
  <div class="card">
    <span class="pill">{xml_escape(theme['tag'])}</span>
    <h1>{xml_escape(theme['sample_title'])}</h1>
    <p style="color:#57534e;line-height:1.6">{xml_escape(theme['sample_sub'])}</p>
    <div class="cd"><div><b id="d">12</b><small>Hari</small></div><div><b id="h">08</b><small>Jam</small></div><div><b id="m">30</b><small>Menit</small></div><div><b id="s">00</b><small>Detik</small></div></div>
    <a class="btn" href="https://maps.google.com/?q=Indonesia" target="_blank">📍 Buka Lokasi di Google Maps</a>
  </div>
  <div class="card">
    <h2 style="font-family:'Playfair Display',serif;margin-bottom:8px">Konfirmasi Kehadiran (RSVP)</h2>
    <p style="color:#57534e;font-size:13.5px;margin-bottom:14px">Klik tombol di bawah untuk mengirim ucapan &amp; konfirmasi kehadiran via WhatsApp.</p>
    <a class="btn" href="https://wa.me/6281234567890?text=Halo%2C%20saya%20konfirmasi%20hadir%20di%20acara%20{xml_escape(theme['sample_title'])}!" target="_blank">💬 Konfirmasi RSVP via WhatsApp</a>
  </div>
</div>
<script>
const target = new Date('2027-05-25T09:00:00+07:00').getTime();
setInterval(()=>{{ const diff=Math.max(0,target-Date.now()); document.getElementById('d').textContent=Math.floor(diff/864e5); document.getElementById('h').textContent=Math.floor((diff%864e5)/36e5); document.getElementById('m').textContent=Math.floor((diff%36e5)/6e4); document.getElementById('s').textContent=Math.floor((diff%6e4)/1e3); }},1000);
</script></body></html>"""

    # E. Bonus High-Conversion Indonesian Caption & Hashtag Swipe File for EVERY SKU!
    files["05_Bonus_Caption_IG_TikTok_Hashtag.txt"] = (
        f"============================================================\n"
        f"BONUS COPYWRITING & HASHTAG — {prod['name']}\n"
        f"============================================================\n\n"
        f"[HOOK 1 — IG FEED / FACEBOOK]\n"
        f"✨ {theme['sample_title']}!\n"
        f"{theme['sample_sub']}\n\n"
        f"Kenapa wajib ambil sekarang?\n"
        + "\n".join(f"✅ {c[0]} — {c[1]}" for c in theme.get("cards", [])[:3])
        + f"\n\n👉 {theme['sample_cta']}\n"
        f"Hashtag: #kazeplay #umkmindonesia #promo2027 #desainestetik #bisnisindonesia\n\n"
        f"[HOOK 2 — TIKTOK / REELS / STORY]\n"
        f"Stop scroll! 🔥 {theme['sample_title']} — {theme['sample_meta']}.\n"
        f"Langsung klik link di bio / chat WA sekarang sebelum kehabisan!\n"
    )
    return files


# ---------------------------------------------------------------------------
# 6. Agency-Grade 2026 Multi-Section Website Templates (4 Full Packages!)
# ---------------------------------------------------------------------------
def build_agency_website_files(sku: str) -> Dict[str, str]:
    deploy_guide = (
        "============================================================\n"
        "PANDUAN ONLINEKAN WEBSITE GRATIS (RP 0 / HTTPS SELAMANYA)\n"
        "============================================================\n"
        "1. Buka folder `website/` lalu edit nama, harga & nomor WA di `config.js` (atau `index.html`).\n"
        "2. Buka https://app.netlify.com/drop (atau Vercel / Cloudflare Pages).\n"
        "3. Drag & drop folder `website/` ke halaman tersebut.\n"
        "4. Dalam 30 detik website kamu langsung online dengan HTTPS resmi!\n"
    )
    if sku == "PACK_WEB_UMKM_CAFE":
        config_js = """window.TOKO_CONFIG = {
  namaToko: 'Kedai Kopi & Rasa Nusantara',
  badge: 'ARTISAN COFFEE & KITCHEN • OPEN DAILY',
  tagline: 'Seduhan kopi gula aren house-blend & hidangan rumahan hangat — pesan langsung dari HP, otomatis masuk WhatsApp.',
  whatsapp: '6281234567890',
  alamat: 'Jl. Merdeka No. 18, Indonesia • Buka 08.00 – 22.00 WIB',
  accent: '#0F766E',
  menu: [
    { kat: 'Kopi', nama: 'Es Kopi Susu Gula Aren', harga: 18000, badge: 'BEST SELLER', ket: 'Espresso arabika house blend + susu segar + gula aren organik' },
    { kat: 'Non-Kopi', nama: 'Matcha Latte Ceremonial', harga: 22000, badge: 'FAVORIT', ket: 'Matcha Jepang otentik creamy tanpa pemanis buatan' },
    { kat: 'Makanan', nama: 'Rice Bowl Ayam Sambal Matah', harga: 25000, badge: 'PEDAS NIKMAT', ket: 'Ayam crispy + sambal matah segar dibuat dadakan' },
    { kat: 'Pastry', nama: 'Butter Croissant Warm', harga: 20000, badge: 'FRESH OVEN', ket: 'Dipanggang hangat setiap pagi dengan mentega Prancis' },
    { kat: 'Bundling', nama: 'Paket Ramean Berdua', harga: 39000, badge: 'HEMAT 8RB', ket: '2 Es Kopi Susu Aren + 1 Butter Croissant' },
    { kat: 'Bundling', nama: 'Paket Meeting Kantor (10 Pax)', harga: 220000, badge: 'FREE ONGKIR', ket: '10 Kopi/Teh + 10 Snack Box rapi siap kirim' }
  ]
};
"""
        index_html = """<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Website Toko & Order WA Pro</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{--bg:#faf8f5;--card:#fff;--ink:#0f172a;--mut:#475569;--acc:#0f766e;--bdr:#e2e8f0}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6}
  nav{position:sticky;top:0;z-index:20;background:rgba(250,248,245,.86);backdrop-filter:blur(12px);border-bottom:1px solid var(--bdr);padding:14px 20px}
  .nav-in{max-width:1040px;margin:0 auto;display:flex;justify-content:space-between;align-items:center}
  .wrap{max-width:1040px;margin:0 auto;padding:28px 18px 96px}
  .hero{background:linear-gradient(135deg,#0f172a,#134e4a);color:#fff;border-radius:28px;padding:42px 32px;margin-bottom:24px;position:relative;overflow:hidden}
  .hero h1{font-family:'Playfair Display',Georgia,serif;font-size:clamp(30px,5vw,48px);line-height:1.12;margin:10px 0 12px}
  .pill{display:inline-block;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);padding:5px 13px;border-radius:99px;font-size:11px;font-weight:800;letter-spacing:.08em}
  .bento{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}
  @media(max-width:680px){.bento{grid-template-columns:1fr}}
  .bcard{background:var(--card);border:1px solid var(--bdr);border-radius:18px;padding:18px}
  .bcard b{display:block;font-size:20px;color:var(--acc)}
  .tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px}
  .tab{background:#fff;border:1px solid var(--bdr);padding:8px 16px;border-radius:99px;font-weight:700;font-size:13px;cursor:pointer}
  .tab.active{background:var(--acc);color:#fff;border-color:var(--acc)}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:16px}
  .card{background:var(--card);border:1px solid var(--bdr);border-radius:20px;padding:22px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;transition:.2s}
  .card:hover{transform:translateY(-3px);box-shadow:0 16px 36px rgba(15,23,42,.08)}
  .tag{display:inline-block;background:#f0fdfa;color:var(--acc);font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:99px;margin-bottom:8px}
  .price{font-size:21px;font-weight:800;color:var(--acc)}
  .btn{background:var(--acc);color:#fff;border:none;border-radius:12px;padding:12px 16px;font-weight:800;cursor:pointer;width:100%;font-size:14px}
  .faq{margin-top:30px;display:grid;gap:10px}
  details{background:#fff;border:1px solid var(--bdr);border-radius:14px;padding:14px 18px}
  summary{font-weight:700;cursor:pointer}
  .cartbar{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;padding:12px 20px;border-radius:999px;display:none;gap:16px;align-items:center;box-shadow:0 16px 40px rgba(0,0,0,.35);z-index:30}
</style></head><body>
<nav><div class="nav-in"><strong id="navBrand" style="font-size:17px"></strong><a href="#menuSec" style="text-decoration:none;color:var(--acc);font-weight:800;font-size:13.5px">Lihat Menu ↓</a></div></nav>
<div class="wrap">
  <section class="hero">
    <span class="pill" id="tBadge"></span>
    <h1 id="tNama"></h1><p id="tTag" style="opacity:.9;max-width:640px;font-size:15.5px"></p>
    <p id="tAlmt" style="font-size:13px;opacity:.78;margin-top:14px"></p>
  </section>
  <div class="bento">
    <div class="bcard"><b>4.9 / 5.0 ★</b><small style="color:var(--mut)">Dipercaya 500+ pelanggan lokal</small></div>
    <div class="bcard"><b>15 Menit</b><small style="color:var(--mut)">Disiapkan fresh &amp; siap kirim cepat</small></div>
    <div class="bcard"><b>QRIS &amp; COD</b><small style="color:var(--mut)">Pembayaran mudah langsung via WA</small></div>
  </div>
  <h2 id="menuSec" style="font-family:'Playfair Display',serif;font-size:26px;margin-bottom:12px">Pilihan Menu &amp; Paket</h2>
  <div id="katTabs" class="tabs"></div>
  <div id="menuGrid" class="grid"></div>
  <div class="faq">
    <h3 style="font-size:18px;margin-bottom:4px">Pertanyaan Umum</h3>
    <details><summary>Bagaimana cara pesan lewat website ini?</summary><p style="color:var(--mut);margin-top:8px;font-size:14px">Klik "+ Tambah" pada menu pilihan kamu, lalu klik "Kirim Order ke WA" di bar bawah. Total belanja otomatis terhitung rapi!</p></details>
    <details><summary>Apakah melayani pesanan rapat / acara besar?</summary><p style="color:var(--mut);margin-top:8px;font-size:14px">Ya, tersedia paket snack box &amp; kopi literan mulai 10 pax dengan gratis antar area kota.</p></details>
  </div>
</div>
<div id="cartBar" class="cartbar"><span id="cartTxt"></span><button class="btn" style="width:auto;padding:9px 18px" onclick="checkoutWA()">Kirim Order ke WA ↗</button></div>
<script src="config.js"></script>
<script>
const C = window.TOKO_CONFIG; const cart = {}; let activeKat = 'Semua';
document.documentElement.style.setProperty('--acc', C.accent || '#0f766e');
document.title = C.namaToko; document.getElementById('navBrand').textContent = C.namaToko;
document.getElementById('tBadge').textContent = C.badge; document.getElementById('tNama').textContent = C.namaToko;
document.getElementById('tTag').textContent = C.tagline; document.getElementById('tAlmt').textContent = '📍 ' + C.alamat;
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const kats = ['Semua', ...new Set(C.menu.map(m => m.kat))];
function renderTabs(){ document.getElementById('katTabs').innerHTML = kats.map(k => `<button class="tab ${k===activeKat?'active':''}" onclick="activeKat='${k}';renderTabs();renderMenu()">${k}</button>`).join(''); }
function renderMenu(){
  document.getElementById('menuGrid').innerHTML = C.menu.map((m,i)=>({...m,i})).filter(m=>activeKat==='Semua'||m.kat===activeKat).map(m => `
    <div class="card"><div><span class="tag">${m.badge||m.kat}</span><h3 style="margin-bottom:6px">${m.nama}</h3><p style="color:var(--mut);font-size:13.5px">${m.ket}</p></div>
    <div><div class="price" style="margin-bottom:10px">${rp(m.harga)}</div><button class="btn" onclick="addCart(${m.i})">+ Tambah ke Pesanan</button></div></div>`).join('');
}
function addCart(i){ cart[i]=(cart[i]||0)+1; let q=0,t=0; Object.entries(cart).forEach(([k,v])=>{q+=v;t+=C.menu[k].harga*v;}); document.getElementById('cartBar').style.display=q?'flex':'none'; document.getElementById('cartTxt').textContent=`🛒 ${q} item • ${rp(t)}`; }
function checkoutWA(){ let l=['Halo '+C.namaToko+', saya mau pesan:'],t=0; Object.entries(cart).forEach(([k,v])=>{const m=C.menu[k];t+=m.harga*v;l.push(`- ${m.nama} x${v} (${rp(m.harga*v)})`);}); l.push('Total: '+rp(t)); window.open('https://wa.me/'+C.whatsapp+'?text='+encodeURIComponent(l.join('\\n')),'_blank'); }
renderTabs(); renderMenu();
</script></body></html>"""
        return {"website/index.html": index_html, "website/config.js": config_js, "website/README_DEPLOY_GRATIS.txt": deploy_guide}

    if sku == "PACK_WEB_LINK_BIO":
        html = """<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Link-in-Bio Pro — Liquid Glass 2026</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:radial-gradient(circle at 20% 0%,#312e81,#090d16 60%);color:#f8fafc;min-height:100vh;padding:42px 16px}
  .wrap{max-width:460px;margin:0 auto;text-align:center}
  .av{width:96px;height:96px;border-radius:50%;background:linear-gradient(135deg,#7c3aed,#ec4899);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;margin:0 auto 14px;border:3px solid rgba(255,255,255,.28);box-shadow:0 16px 40px rgba(124,58,237,.4)}
  .vbadge{display:inline-block;background:rgba(56,189,248,.16);color:#38bdf8;font-size:11px;font-weight:800;padding:4px 11px;border-radius:99px;margin-bottom:8px;border:1px solid rgba(56,189,248,.3)}
  h1{font-size:25px;font-weight:800;margin-bottom:6px}
  .bio{color:#94a3b8;font-size:14px;margin-bottom:24px}
  .lnk{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.07);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.14);color:#fff;text-decoration:none;padding:16px 18px;border-radius:16px;margin-bottom:12px;font-weight:700;transition:.2s}
  .lnk.hot{background:linear-gradient(135deg,#7c3aed,#db2777);border:none;box-shadow:0 12px 28px rgba(219,39,119,.32)}
  .lnk:hover{transform:translateY(-2px);background:rgba(255,255,255,.12)}
  .bento{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:20px 0}
  .mini{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px;text-align:left;text-decoration:none;color:#fff}
</style></head><body><div class="wrap">
  <div class="av">K</div>
  <span class="vbadge">✓ OFFICIAL CREATOR &amp; STORE</span>
  <h1>@BrandKamu.ID</h1>
  <p class="bio">Kreator Digital • Produk Pilihan • Promo &amp; Kolaborasi Resmi di Bawah Ini</p>
  <a class="lnk hot" href="https://wa.me/6281234567890"><span>🔥 Order Cepat via WhatsApp</span><span>↗</span></a>
  <div class="bento">
    <a class="mini" href="https://shopee.co.id"><div style="font-size:11px;color:#fbbf24;font-weight:800">BEST SELLER</div><strong style="display:block;margin:4px 0">Paket Hemat</strong><span style="font-size:13px;color:#34d399;font-weight:800">Rp 25.000</span></a>
    <a class="mini" href="https://instagram.com"><div style="font-size:11px;color:#38bdf8;font-weight:800">BARU</div><strong style="display:block;margin:4px 0">Katalog Promo</strong><span style="font-size:13px;color:#34d399;font-weight:800">Lihat ↗</span></a>
  </div>
  <a class="lnk" href="https://shopee.co.id"><span>🛒 Toko Resmi Shopee / TikTok Shop</span><span>↗</span></a>
  <a class="lnk" href="https://instagram.com"><span>📸 Katalog Lengkap Instagram</span><span>↗</span></a>
  <a class="lnk" href="https://kazeplay.vercel.app"><span>🎨 Portfolio &amp; Pricelist Jasa</span><span>↗</span></a>
</div></body></html>"""
        return {"website/index.html": html, "website/README_DEPLOY_GRATIS.txt": deploy_guide}

    if sku == "PACK_WEB_ESPORTS_HUB":
        html = """<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Esports Championship Hub 2027</title>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  :root{--bg:#090c14;--card:#121827;--acc:#e11d48;--gold:#facc15;--ink:#f8fafc;--mut:#94a3b8}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Plus Jakarta Sans',sans-serif;background:var(--bg);color:var(--ink);line-height:1.6}
  .wrap{max-width:980px;margin:0 auto;padding:32px 18px 80px}
  .hero{background:linear-gradient(135deg,#250d1e,#121827 65%);border:1.5px solid rgba(225,29,72,.5);border-radius:26px;padding:38px 30px;margin-bottom:22px}
  .pill{display:inline-block;background:var(--acc);color:#fff;font-size:11px;font-weight:800;padding:5px 13px;border-radius:99px;letter-spacing:.08em}
  h1{font-family:'Space Grotesk',sans-serif;font-size:clamp(30px,5vw,46px);margin:12px 0 8px;line-height:1.08}
  .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:22px}
  @media(max-width:640px){.stats{grid-template-columns:1fr}}
  .stat{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:16px;text-align:center}
  .stat b{display:block;font-size:24px;color:var(--gold);font-family:'Space Grotesk',sans-serif}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px}
  @media(max-width:740px){.grid2{grid-template-columns:1fr}}
  .card{background:var(--card);border:1px solid rgba(255,255,255,.1);border-radius:20px;padding:24px}
  input,select{width:100%;padding:12px;border-radius:11px;border:1px solid rgba(255,255,255,.15);background:#090c14;color:#fff;margin-bottom:10px;font-size:14px}
  .btn{width:100%;padding:14px;border:none;border-radius:12px;background:var(--acc);color:#fff;font-weight:800;font-size:15px;cursor:pointer}
</style></head><body><div class="wrap">
  <div class="hero">
    <span class="pill">OPEN REGISTRATION • MLBB / FF / VALORANT</span>
    <h1>GARUDA ESPORTS CHAMPIONSHIP 2027</h1>
    <p style="color:var(--mut)">Turnamen resmi pelajar &amp; komunitas se-Indonesia • Live YouTube &amp; TikTok + E-Sertifikat.</p>
    <div class="stats">
      <div class="stat"><b>Rp 3.000.000</b><small style="color:var(--mut)">Total Prize Pool</small></div>
      <div class="stat"><b>32 Tim</b><small style="color:var(--mut)">Kuota Bracket</small></div>
      <div class="stat"><b>Rp 25.000</b><small style="color:var(--mut)">Registrasi / Tim</small></div>
    </div>
  </div>
  <div class="grid2">
    <div class="card">
      <h2 style="margin-bottom:12px;font-family:'Space Grotesk',sans-serif">Daftar Tim (Otomatis ke WA)</h2>
      <input id="team" placeholder="Nama Tim / Squad"><input id="cap" placeholder="Nama Kapten &amp; ID Game">
      <select id="game"><option>Mobile Legends (MLBB)</option><option>Free Fire</option><option>Valorant</option><option>PUBG Mobile</option></select>
      <button class="btn" onclick="regWA()">Daftar via WhatsApp Sekarang ↗</button>
    </div>
    <div class="card">
      <h2 style="margin-bottom:12px;font-family:'Space Grotesk',sans-serif">Distribusi Hadiah &amp; Aturan</h2>
      <p style="margin-bottom:8px">🥇 <strong>Juara 1:</strong> Rp 1.500.000 + Trophy + E-Sertifikat</p>
      <p style="margin-bottom:8px">🥈 <strong>Juara 2:</strong> Rp 900.000 + E-Sertifikat</p>
      <p style="margin-bottom:8px">🥉 <strong>Juara 3:</strong> Rp 450.000 + E-Sertifikat</p>
      <p style="margin-bottom:12px">⭐ <strong>MVP Final:</strong> Rp 150.000 + Spotlight Post</p>
      <small style="color:var(--mut)">Format: Eliminasi BO1 • Semifinal &amp; Final BO3 • Anti-Cheat &amp; Fair Play Wajib.</small>
    </div>
  </div>
</div>
<script>
const WA='6281234567890';
function regWA(){ const t=document.getElementById('team').value||'Tim Baru',c=document.getElementById('cap').value||'-',g=document.getElementById('game').value; window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(`Halo Panitia! Daftar Turnamen:\\n- Tim: ${t}\\n- Kapten/ID: ${c}\\n- Game: ${g}`),'_blank'); }
</script></body></html>"""
        return {"website/index.html": html, "website/README_DEPLOY_GRATIS.txt": deploy_guide}

    # PACK_WEB_PORTFOLIO_EVENT (2-in-1 Bento Portfolio + Interactive Invitation)
    portfolio_html = """<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Portfolio Pro — Bento Editorial 2026</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Plus Jakarta Sans',sans-serif;background:#f8fafc;color:#0f172a;line-height:1.6}
  .wrap{max-width:960px;margin:0 auto;padding:38px 18px 70px}
  .hero{background:#fff;border:1px solid #e2e8f0;border-radius:26px;padding:36px;margin-bottom:20px}
  h1{font-family:'Playfair Display',serif;font-size:clamp(32px,5vw,48px);margin:10px 0}
  .pill{display:inline-block;background:#dbeafe;color:#1d4ed8;padding:5px 13px;border-radius:99px;font-size:11.5px;font-weight:800}
  .bento{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
  .card{background:#fff;border:1px solid #e2e8f0;border-radius:20px;padding:24px}
  .btn{display:inline-block;background:#1d4ed8;color:#fff;padding:12px 22px;border-radius:12px;text-decoration:none;font-weight:800;margin-top:14px}
</style></head><body><div class="wrap">
  <div class="hero">
    <span class="pill">● AVAILABLE FOR PROJECTS 2027</span>
    <h1>Halo, Saya [Nama Kamu]</h1>
    <p style="color:#475569;max-width:600px">Web Developer, Desainer Konten &amp; Spesialis Otomasi Digital — membantu UMKM dan kreator tampil profesional.</p>
    <a class="btn" href="https://wa.me/6281234567890">Diskusi Proyek via WhatsApp ↗</a>
  </div>
  <div class="bento">
    <div class="card"><span class="pill">01 • WEBSITE</span><h3 style="margin:10px 0 6px">Katalog UMKM &amp; Order WA</h3><p style="color:#475569;font-size:14px">Menaikkan konversi order lokal 3x dengan keranjang otomatis WhatsApp.</p></div>
    <div class="card"><span class="pill">02 • OTOMASI</span><h3 style="margin:10px 0 6px">Sistem Kasir QRIS 24 Jam</h3><p style="color:#475569;font-size:14px">Pengiriman file produk digital &amp; notifikasi Telegram tanpa admin manual.</p></div>
    <div class="card"><span class="pill">03 • DESAIN</span><h3 style="margin:10px 0 6px">Brand Identity &amp; Pitch Deck</h3><p style="color:#475569;font-size:14px">Sistem desain editorial untuk event, startup &amp; kreator Indonesia.</p></div>
  </div>
</div></body></html>"""
    inv_bonus = build_niche_bonus_files("PACK_UNDANGAN_NIKAH", {"name": "Undangan"}, get_pro_theme("PACK_UNDANGAN_NIKAH", {}))
    return {
        "website/portfolio_pro.html": portfolio_html,
        "website/undangan_event.html": inv_bonus["04_Undangan_Digital_Interaktif_RSVP.html"],
        "website/README_DEPLOY_GRATIS.txt": deploy_guide,
    }
