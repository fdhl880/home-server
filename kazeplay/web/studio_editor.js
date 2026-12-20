// KazePlay Studio v6 — True Multi-Archetype Canva-Style In-Website Graphic & Website Editor!
// Every single one of the 37 products has its OWN exact Indonesian preset, default format ratio,
// AND purpose-built visual layout archetype (Worksheet A4, CV ATS Resume, Budget Planner Ledger,
// Formal Wedding/Aqiqah Invitation, Pricelist/Menu Card, Esports Broadcast HUD, Marketplace Frame,
// High-CTR YouTube Thumbnail, 2-Column Executive PPT Slide, Sultan Bundle Showcase, & Event Poster)
// PLUS true format-specific adaptation for IG Feed (1:1), IG Story/TikTok (9:16), Poster A4 (3:4), & PPT (16:9)!

window.KazeStudio = (function () {
  const DEFAULTS = {
    // === BUNDLE & FREE ===
    PACK_SULTAN_ALL_ACCESS: {
      archetype: 'sultan_bundle', defaultRatio: 'feed',
      badge: 'ALL-ACCESS SULTAN • 37 PAKET LENGKAP',
      title: 'SEMUA 37 TEMPLATE\n+ 4 WEBSITE LIVE',
      sub: '17 Event Indonesia • Undangan & UMKM • CV ATS & Worksheet • Update Otomatis Tiap Bulan',
      cta: 'CUMA Rp 99.000 • AKSES SELAMANYA', brand: 'KAZEPLAY STUDIO PRO', font: 'bold', accent: '#F59E0B',
      items: ['17 Event Indonesia (12 Paket)', 'Undangan Nikah & Acara', 'UMKM, Shopee & Kreator', '4 Website + Auto Update Bulanan'],
    },
    PACK_FREE_STARTER: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'STARTER PACK GRATIS • RP 0',
      title: 'PROMO SPESIAL\nKEDAI & UMKM',
      sub: 'Es Kopi Susu Aren | Rp 18.000 • Matcha Latte | Rp 22.000 • Croissant Butter | Rp 20.000',
      cta: 'ORDER VIA WA • 0812-3456-7890', brand: '@brandkamu.id', font: 'serif', accent: '#10B981',
    },

    // === 17 INDONESIAN EVENTS (12 PACKS) ===
    PACK_NEWYEAR_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'EDISI TAHUN BARU 2027',
      title: 'SELAMAT TAHUN\nBARU 2027',
      sub: 'Promo Spesial Awal Tahun • Diskon 25% Semua Menu & Layanan • Berlaku 1–15 Jan',
      cta: 'ORDER WA • 0812-3456-7890', brand: '@brandkamu.id', font: 'serif', accent: '#D4AF37',
    },
    PACK_RAMADHAN_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'RAMADHAN KAREEM 1448H',
      title: 'MARHABAN YA\nRAMADHAN',
      sub: 'Open PO Hampers Lebaran • Jadwal Imsakiyah & Paket Bukber • Gratis Kartu Ucapan',
      cta: 'PESAN HAMPERS • MULAI Rp 85RB', brand: '@berkahhampers.id', font: 'serif', accent: '#EAB308',
    },
    PACK_LEBARAN_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'IDUL FITRI 1448 HIJRIAH',
      title: 'TAQABBALALLAHU\nMINNA WA MINKUM',
      sub: 'Mohon Maaf Lahir & Batin • Info Libur & Buka Kembali Toko • Katalog Parcel Lebaran',
      cta: 'PARCEL LEBARAN READY STOCK', brand: '@tokokamu.id', font: 'serif', accent: '#10B981',
    },
    PACK_IMLEK_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'IMLEK 2578 • GONG XI FA CAI',
      title: 'HONGBAO SALE\nDISKON 28%',
      sub: 'Kue Keranjang, Lapis Legit & Hampers Spesial Imlek • Free Angpao Eksklusif',
      cta: 'KLAIM ANGPAO • WA 0812-XXXX', brand: '@kedaimakmur.id', font: 'serif', accent: '#FACC15',
    },
    PACK_VALENTINE_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'SWEET VALENTINE EDITION',
      title: 'COUPLE PROMO\nBUY 1 GET 1',
      sub: 'Buket Bunga Mawar, Cake & Menu Spesial Pasangan • Periode 10–16 Februari',
      cta: 'RESERVASI MEJA / PESAN BUKET', brand: '@floristcantik.id', font: 'serif', accent: '#E11D48',
    },
    PACK_MERDEKA_82: {
      archetype: 'editorial_event', defaultRatio: 'poster',
      badge: 'DIRGAHAYU RI KE-82 • 17 AGUSTUS',
      title: 'GEBYAR LOMBA\nKEMERDEKAAN',
      sub: 'Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Sepeda & Elektronik',
      cta: 'DAFTAR GRATIS • MINGGU 07.30 WIB', brand: 'KARANG TARUNA MERDEKA', font: 'bold', accent: '#DC2626',
    },
    PACK_IDUL_ADHA_SANTRI: {
      archetype: 'editorial_event', defaultRatio: 'poster',
      badge: 'IDUL ADHA 1448H & QURBAN',
      title: 'PANITIA QURBAN\nMASJID AL-IKHLAS',
      sub: 'Penerimaan Hewan Qurban Sapi & Kambing • Penyaluran Amanah & Transparan',
      cta: 'INFO PENDAFTARAN • 0812-XXXX', brand: 'DKM MASJID AL-IKHLAS', font: 'serif', accent: '#F59E0B',
    },
    PACK_KARTINI_GURU_IBU: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'SELAMAT HARI KARTINI / GURU / IBU',
      title: 'HABIS GELAP\nTERBITLAH TERANG',
      sub: 'Apresiasi Spesial Perempuan & Pendidik Hebat Indonesia • Diskon Khusus 20%',
      cta: 'PROMO SPESIAL HARI INI', brand: '@butiknusantara.id', font: 'serif', accent: '#BE185D',
    },
    PACK_WISUDA_GRAD: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'HAPPY GRADUATION • CLASS OF 2027',
      title: 'SELAMAT WISUDA\nSARJANA MUDA',
      sub: 'Katalog Buket Bunga, Boneka Wisuda & Sesi Foto Studio Elegan • Same-Day Delivery',
      cta: 'ORDER BUKET • WA 0812-3456', brand: '@gradstudio.id', font: 'serif', accent: '#1E3A8A',
    },
    PACK_PENSI_PEMUDA: {
      archetype: 'editorial_event', defaultRatio: 'poster',
      badge: 'SUMPAH PEMUDA • MUSIC FEST 2027',
      title: 'PENSI AKBAR\nYOUTH VIBES',
      sub: 'Guest Star Nasional • Food Bazaar • Band Competition • Open Gate 15.00 WIB',
      cta: 'PRESALE TIKET Rp 35.000', brand: 'OSIS SMAN NUSANTARA', font: 'impact', accent: '#A3E635',
    },
    PACK_HARBOLNAS_SALE: {
      archetype: 'commerce_frame', defaultRatio: 'feed',
      badge: 'HARBOLNAS 11.11 / 12.12 MEGA SALE',
      title: 'FLASH SALE\nUP TO 70% OFF',
      sub: 'Gratis Ongkir Se-Indonesia • Ekstra Voucher Cashback Rp 50rb • Stok Terbatas!',
      cta: 'CHECKOUT SEKARANG • HARI INI', brand: '@olshopresmi.id', font: 'bold', accent: '#F97316',
    },
    PACK_NATAL_YEAREND: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'MERRY CHRISTMAS & YEAR-END SALE',
      title: 'SEASON OF JOY\nCLEARANCE 40%',
      sub: 'Hampers Natal Eksklusif & Cuci Gudang Akhir Tahun Seluruh Koleksi',
      cta: 'KIRIM HAMPERS HARI INI', brand: '@giftspecial.id', font: 'serif', accent: '#D4AF37',
    },

    // === UNDANGAN DIGITAL & ACARA KELUARGA ===
    PACK_UNDANGAN_NIKAH: {
      archetype: 'wedding_invite', defaultRatio: 'story',
      badge: 'THE WEDDING INVITATION',
      title: 'Dinda & Raka',
      sub: 'Minggu, 25 Mei 2027 • 09.00 – 13.00 WIB • Ballroom Hotel Nusantara, Medan',
      cta: 'KONFIRMASI KEHADIRAN (RSVP WA)', brand: 'Keluarga Besar Mempelai', font: 'serif', accent: '#B45309',
      monogram: 'D & R',
    },
    PACK_AQIQAH_KHITANAN: {
      archetype: 'wedding_invite', defaultRatio: 'poster',
      badge: 'TASYAKURAN AQIQAH & KHITANAN',
      title: 'Muhammad Arkan\nAl-Fatih',
      sub: 'Sabtu, 14 Maret 2027 • 10.00 WIB • Kediaman Jl. Melati No. 12 • Mohon Doa Restu',
      cta: 'TURUT MENGUNDANG • KELUARGA BESAR', brand: 'Bpk. Ahmad & Ibu Siti', font: 'serif', accent: '#10B981',
      monogram: 'A',
    },
    PACK_ULANG_TAHUN_PARTY: {
      archetype: 'wedding_invite', defaultRatio: 'story',
      badge: 'YOU ARE INVITED • BIRTHDAY PARTY',
      title: 'Alya Sweet 17th\nCelebration!',
      sub: 'Sabtu, 18 April 2027 • 16.00 WIB • Rooftop Cafe Senja • Dresscode: Pastel White',
      cta: 'RSVP VIA WA • 0812-3456-7890', brand: 'SEE YOU THERE!', font: 'serif', accent: '#EC4899',
      monogram: '17',
    },

    // === UMKM, KULINER, BEAUTY, BARBER, PROPERTI, OTOMOTIF, BRAND KIT ===
    PACK_UMKM_CAFE: {
      archetype: 'menu_pricelist', defaultRatio: 'poster',
      badge: 'ARTISAN COFFEE & PASTRY MENU',
      title: 'KEDAI KOPI SENJA',
      sub: 'Es Kopi Susu Gula Aren | Rp 18.000 • Matcha Latte Creamy | Rp 22.000 • Butter Croissant | Rp 20.000 • Paket Hemat Berdua | Rp 35.000',
      cta: 'ORDER GOFOOD / WA 0812-3456-7890', brand: 'BUKA 08.00 – 22.00 WIB', font: 'serif', accent: '#B45309',
    },
    PACK_BEAUTY_SKINCARE: {
      archetype: 'menu_pricelist', defaultRatio: 'poster',
      badge: 'BEAUTY SALON & SKINCARE PRICELIST',
      title: 'GLOW STUDIO BEAUTY',
      sub: 'Facial Glowing Express | Rp 95.000 • Lash Lift & Tint | Rp 120.000 • Nail Gel Polish | Rp 85.000 • Makeup Wisuda/Event | Rp 250.000',
      cta: 'BOOKING SLOT • WA 0812-XXXX', brand: '@glowstudio.id', font: 'serif', accent: '#DB2777',
    },
    PACK_BARBER_DISTRO: {
      archetype: 'menu_pricelist', defaultRatio: 'poster',
      badge: 'GENTLEMEN GROOMING • BARBERSHOP',
      title: 'IRON BLADE BARBER',
      sub: 'Premium Haircut + Wash | Rp 40.000 • Beard Trim & Shave | Rp 25.000 • Hair Coloring Ash | Rp 150.000 • Paket Komplit Styling | Rp 60.000',
      cta: 'RESERVASI KURSI • WA 0812-XXXX', brand: 'OPEN DAILY 10.00 – 21.00', font: 'impact', accent: '#E11D48',
    },
    PACK_PROPERTI_KOS: {
      archetype: 'menu_pricelist', defaultRatio: 'poster',
      badge: 'HUNIAN EKSKLUSIF • SIAP HUNI',
      title: 'KOST & RESIDENCE\nDEKAT KAMPUS',
      sub: 'Kamar AC + WiFi 100Mbps | Rp 1,2 Jt/bln • Kamar VIP Balkon + KM Dalam | Rp 1,8 Jt/bln • Parkir Motor & Mobil Aman 24 Jam | CCTV',
      cta: 'SURVEY LOKASI • WA 0812-3456', brand: 'GREEN RESIDENCE MEDAN', font: 'serif', accent: '#0F766E',
    },
    PACK_OTOMOTIF_BENGKEL: {
      archetype: 'menu_pricelist', defaultRatio: 'poster',
      badge: 'PROMO SERVIS BERKALA & DETAILING',
      title: 'GARASI PRO MOTOR',
      sub: 'Tune Up + Ganti Oli Matic | Rp 85.000 • Servis CVT & Roller | Rp 65.000 • Cuci Salju + Wax Kilap | Rp 25.000 • Nano Ceramic Coating | Rp 350.000',
      cta: 'BOOKING SERVIS TANPA ANTRE', brand: '@garasipro.id • BUKA TIAP HARI', font: 'impact', accent: '#EA580C',
    },
    PACK_BRAND_KIT_UMKM: {
      archetype: 'proposal_deck', defaultRatio: 'ppt',
      badge: 'BRAND IDENTITY GUIDELINES • UMKM',
      title: 'BRAND KIT\nNUSANTARA CO.',
      sub: 'Logo Monogram & Tipografi Resmi • Palet Warna Eksklusif & Kartu Nama • Template Stiker Kemasan & Nota Invoice',
      cta: 'SIAP CETAK & EDIT DI BROWSER', brand: 'BRAND KIT v2027 • FULL EDITABLE', font: 'serif', accent: '#B45309',
    },

    // === SHOPEE / TIKTOK SHOP, YOUTUBE, INFLUENCER, ESPORTS ===
    PACK_SHOPEE_TIKTOK_FRAME: {
      archetype: 'commerce_frame', defaultRatio: 'feed',
      badge: 'OFFICIAL MALL • GRATIS ONGKIR XTRA',
      title: 'DISKON 50%\nBEST SELLER!',
      sub: 'Upload Foto Produkmu di Tombol Logo → Otomatis Masuk ke Bingkai Jualan Ini! • COD Tersedia',
      cta: 'CHECKOUT KERANJANG KUNING', brand: 'STOK TERBATAS • GARANSI ORI', font: 'impact', accent: '#06B6D4',
    },
    PACK_YOUTUBE_THUMBNAIL: {
      archetype: 'thumbnail_creator', defaultRatio: 'ppt',
      badge: 'TRENDING #1 • WAJIB TONTON!',
      title: 'CARA DAPAT 10 JUTA\nDARI HP SAJA?!',
      sub: 'Tutorial Full Otomatis Pemula 2027 • Modal Rp 0 Langsung Praktek!',
      cta: 'TONTON SEKARANG • FULL GUIDE', brand: '@CHANNELKAMU • 1080P HD', font: 'impact', accent: '#A3E635',
    },
    PACK_MEDIA_KIT_INFLUENCER: {
      archetype: 'proposal_deck', defaultRatio: 'ppt',
      badge: 'CREATOR MEDIA KIT & RATE CARD 2027',
      title: '@NAMAKAMU.ID\nCONTENT CREATOR',
      sub: '48.5K Followers Aktif (ER 6.8%) • IG Reels / TikTok Video: Rp 350.000 • Paket Bundling 3 Story + Link: Rp 150.000',
      cta: 'ENDORSE & COLLAB • WA 0812-XXXX', brand: 'EMAIL: COLLAB@NAMAKAMU.ID', font: 'bold', accent: '#8B5CF6',
    },
    PACK_ESPORTS_TOURNEY: {
      archetype: 'esports_hud', defaultRatio: 'feed',
      badge: 'OPEN REGISTRATION • MLBB / FF / VALO',
      title: 'GARUDA ESPORTS\nCHAMPIONSHIP',
      sub: 'Rp 3.000.000 | 32 SLOT TIM | Rp 25.000/TIM',
      cta: 'DAFTAR TIM SEKARANG • WA PANITIA', brand: 'LIVE STREAM YOUTUBE & TIKTOK', font: 'impact', accent: '#EF4444',
    },

    // === KARIER, PELAJAR, WORKSHEET ANAK, PLANNER, WEBINAR ===
    PACK_CV_ATS_PRO: {
      archetype: 'cv_ats', defaultRatio: 'poster',
      badge: 'CURRICULUM VITAE • ATS FRIENDLY',
      title: 'RIZKY PRATAMA, S.Kom',
      sub: 'Digital Marketing & Web Developer | rizky@email.com | 0812-3456-7890 | Jakarta',
      cta: 'Siap Kerja Full-Time / Magang • Tersedia Segera', brand: 'linkedin.com/in/rizkypratama', font: 'clean', accent: '#2563EB',
    },
    PACK_STUDENT_PPT_CV: {
      archetype: 'proposal_deck', defaultRatio: 'ppt',
      badge: 'PRESENTASI AKADEMIK & SIDANG SKRIPSI',
      title: 'ANALISIS STRATEGI\nDIGITAL UMKM 2027',
      sub: '01. Latar Belakang & Rumusan Masalah • 02. Metodologi & Analisis Data (+42%) • 03. Kesimpulan & Rekomendasi Solusi',
      cta: 'DISUSUN OLEH: NAMA KAMU (NIM 202401)', brand: 'FAKULTAS EKONOMI & BISNIS • 2027', font: 'clean', accent: '#4F46E5',
    },
    PACK_PROPOSAL_SPONSOR: {
      archetype: 'proposal_deck', defaultRatio: 'ppt',
      badge: 'PROPOSAL SPONSORSHIP & PARTNERSHIP',
      title: 'FESTIVAL KREATIF\nPELAJAR 2027',
      sub: 'Target 1.500+ Peserta & Pengunjung • Paket Silver Rp 500rb / Gold Rp 1,5Jt • Benefit Logo Poster, MC Adlibs & Booth',
      cta: 'CP SPONSORSHIP • WA 0812-3456-7890', brand: 'PANITIA OSIS / BEM NUSANTARA', font: 'bold', accent: '#1D4ED8',
    },
    PACK_WORKSHEET_ANAK: {
      archetype: 'worksheet', defaultRatio: 'poster',
      badge: 'LEMBAR AKTIVITAS PAUD & TK • PRINTABLE A4',
      title: 'BELAJAR HURUF &\nBERHITUNG SERU!',
      sub: 'Tebalkan huruf di bawah ini dengan rapi lalu hitung jumlah buah bersama Bunda!',
      cta: 'NILAI: ★★★★★   •   HEBAT SEKALI!', brand: 'PAUD / TK CERIA NUSANTARA', font: 'bold', accent: '#F59E0B',
    },
    PACK_BUDGET_PLANNER: {
      archetype: 'budget_planner', defaultRatio: 'poster',
      badge: 'MONTHLY BUDGET & SAVING TRACKER A4',
      title: 'RENCANA KEUANGAN\nBULAN INI',
      sub: 'Rp 3.500.000 | Rp 2.100.000 | Rp 1.400.000',
      cta: 'TARGET TABUNGAN DANA DARURAT: 40% TERCAPAI', brand: 'CATATAN KEUANGAN PRIBADI • 2027', font: 'clean', accent: '#0EA5E9',
    },
    PACK_BIMBEL_WEBINAR: {
      archetype: 'proposal_deck', defaultRatio: 'poster',
      badge: 'WEBINAR NASIONAL + E-SERTIFIKAT',
      title: 'SUKSES LOLOS\nUTBK & BEASISWA',
      sub: 'Pembicara: Dr. Budi Santoso (Alumni PTN) • Minggu, 18 Mei 2027 • 19.00 WIB via Zoom • Bonus Modul Latihan + E-Sertifikat',
      cta: 'DAFTAR GRATIS • KUOTA 200 ORANG', brand: '@bimbelsukses.id • WA 0812-XXXX', font: 'bold', accent: '#4F46E5',
    },
  };

  const RATIOS = {
    feed: { w: 1080, h: 1080, label: 'IG Feed (1:1)' },
    story: { w: 1080, h: 1920, label: 'IG Story / TikTok (9:16)' },
    poster: { w: 1080, h: 1440, label: 'Poster / Cetak A4 (3:4)' },
    ppt: { w: 1280, h: 720, label: 'Slide PPT / YouTube (16:9)' },
  };

  const imgCache = {};
  function loadImg(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      if (imgCache[src]) return resolve(imgCache[src]);
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => { imgCache[src] = im; resolve(im); };
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }

  function fontSpec(style, size, weight = '800') {
    if (style === 'serif') return `${weight} ${size}px "Instrument Serif", Georgia, serif`;
    if (style === 'impact') return `900 ${size}px "Plus Jakarta Sans", Impact, sans-serif`;
    if (style === 'clean') return `700 ${size}px "Plus Jakarta Sans", sans-serif`;
    return `800 ${size}px "Plus Jakarta Sans", sans-serif`;
  }

  function contrastOn(hex) {
    const h = String(hex || '#D4AF37').toUpperCase();
    return ['#FACC15', '#EAB308', '#D4AF37', '#A3E635', '#F59E0B', '#38BDF8', '#06B6D4'].includes(h) ? '#0f172a' : '#ffffff';
  }

  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text || '').split('\n').forEach((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxW && line) {
          out.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) out.push(line);
    });
    return out;
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawCoverBg(ctx, bgImg, W, H, light) {
    if (bgImg) {
      const ir = bgImg.width / bgImg.height;
      const cr = W / H;
      let sw = bgImg.width, sh = bgImg.height, sx = 0, sy = 0;
      if (ir > cr) { sw = bgImg.height * cr; sx = (bgImg.width - sw) / 2; }
      else { sh = bgImg.width / cr; sy = (bgImg.height - sh) / 2; }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, W, H);
    } else {
      ctx.fillStyle = light ? '#faf9f6' : '#0f172a';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawBadge(ctx, text, cx, y, accent, s) {
    if (!text) return 0;
    const bSize = Math.round(21 * s);
    ctx.font = `800 ${bSize}px "Plus Jakarta Sans", sans-serif`;
    const bTxt = text.toUpperCase().slice(0, 46);
    const bw = Math.min(920 * s, ctx.measureText(bTxt).width + Math.round(44 * s));
    const bh = Math.round(42 * s);
    rr(ctx, cx - bw / 2, y, bw, bh, bh / 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = contrastOn(accent);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bTxt, cx, y + bh / 2 + 1);
    return bh;
  }

  // ==================== ARCHETYPE 1: PRINTABLE KIDS WORKSHEET A4 ====================
  function drawWorksheet(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#F59E0B';
    const m = Math.round(52 * s);
    // Crisp printable white paper sheet over pastel frame
    rr(ctx, m, m, W - m * 2, H - m * 2, 32 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.lineWidth = 5 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    // Top Student Name & Date Header Strip
    const innerX = m + 42 * s;
    const innerW = W - (m + 42 * s) * 2;
    let y = m + 36 * s;
    ctx.font = `700 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Nama: _______________________', innerX, y);
    ctx.textAlign = 'right';
    ctx.fillText('Kelas / Tgl: ______________', innerX + innerW, y);
    y += 46 * s;

    // Playful Pill + Big Kids Title
    y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s * 0.92) + 22 * s;
    const hSz = Math.round((cfg.titleSize || 62) * s * 0.85);
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title, innerW).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += Math.round(hSz * 1.12);
    });
    ctx.font = `600 ${Math.round(23 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#64748b';
    wrapLines(ctx, cfg.sub, innerW - 20 * s).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y + 6 * s);
      y += 32 * s;
    });
    y += 28 * s;

    // SECTION 1: Dashed Letter Tracing Practice Boxes (A a B b C c)
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = acc;
    ctx.fillText('1. TEBALKAN HURUF DI DALAM KOTAK:', innerX, y);
    y += 38 * s;

    const letters = ['A', 'a', 'B', 'b', 'C', 'c'];
    const cols = cfg.ratio === 'ppt' ? 6 : 3;
    const gap = 18 * s;
    const boxW = (innerW - gap * (cols - 1)) / cols;
    const boxH = Math.min(145 * s, Math.max(92 * s, (H - y - 280 * s) * 0.36));
    letters.slice(0, cfg.ratio === 'ppt' ? 6 : 6).forEach((ch, idx) => {
      const r = Math.floor(idx / cols), c = idx % cols;
      const bx = innerX + c * (boxW + gap);
      const by = y + r * (boxH + gap);
      rr(ctx, bx, by, boxW, boxH, 18 * s);
      ctx.fillStyle = idx % 2 === 0 ? '#FFFBEB' : '#F0FDF4';
      ctx.fill();
      ctx.save();
      ctx.setLineDash([9 * s, 7 * s]);
      ctx.lineWidth = 3 * s;
      ctx.strokeStyle = idx % 2 === 0 ? '#F59E0B' : '#10B981';
      ctx.stroke();
      ctx.restore();
      // Tracing guide center line
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(bx + 16 * s, by + boxH * 0.55);
      ctx.lineTo(bx + boxW - 16 * s, by + boxH * 0.55);
      ctx.stroke();
      // Dashed faint letter to trace
      ctx.font = `900 ${Math.round(boxH * 0.68)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = 'rgba(30,41,59,0.22)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, bx + boxW / 2, by + boxH / 2 + 2 * s);
    });
    y += Math.ceil(6 / cols) * (boxH + gap) + 22 * s;

    // SECTION 2: Visual Counting & Coloring Math Cards (only when height permits)
    if (H - y > 220 * s) {
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0EA5E9';
      ctx.fillText('2. HITUNG & TULIS JAWABANNYA:', innerX, y);
      y += 38 * s;

      const probs = [
        { q: '●●●  +  ●●  =', col: '#FEF2F2', bd: '#F87171' },
        { q: '★★★★  +  ★  =', col: '#EFF6FF', bd: '#60A5FA' },
      ];
      const pw = (innerW - gap) / 2;
      const ph = Math.min(130 * s, H - y - 145 * s);
      probs.forEach((pr, i) => {
        const px = innerX + i * (pw + gap);
        rr(ctx, px, y, pw, ph, 18 * s);
        ctx.fillStyle = pr.col;
        ctx.fill();
        ctx.lineWidth = 3 * s;
        ctx.strokeStyle = pr.bd;
        ctx.stroke();
        ctx.font = `800 ${Math.round(30 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(pr.q, px + 24 * s, y + ph / 2);
        // Answer blank square
        const aw = 68 * s;
        rr(ctx, px + pw - aw - 20 * s, y + (ph - aw) / 2, aw, aw, 12 * s);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = pr.bd;
        ctx.stroke();
      });
    }

    // Bottom Reward Bar
    const fy = H - m - 88 * s;
    rr(ctx, innerX, fy, innerW, 58 * s, 16 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = contrastOn(acc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${cfg.cta}   •   ${cfg.brand}`, W / 2, fy + 29 * s);
  }

  // ==================== ARCHETYPE 2: MODERN CV ATS-FRIENDLY ====================
  function drawCvAts(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#2563EB';
    const m = Math.round(48 * s);
    // Crisp executive paper
    rr(ctx, m, m, W - m * 2, H - m * 2, 18 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    // Top Accent Header Band
    const hdrH = Math.min(Math.round(265 * s), Math.round(H * (cfg.ratio === 'ppt' ? 0.3 : 0.22)));
    rr(ctx, m, m, W - m * 2, hdrH, 18 * s);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.fillRect(m, m + hdrH - 8 * s, W - m * 2, 8 * s);

    const pad = m + 46 * s;
    const cw = W - pad * 2;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `800 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#93c5fd';
    ctx.fillText((cfg.badge || 'CURRICULUM VITAE').toUpperCase(), pad, m + 30 * s);

    const nameSz = Math.round((cfg.titleSize || 58) * s * 0.78);
    ctx.font = `900 ${nameSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(cfg.title || 'NAMA LENGKAP').replace(/\n/g, ' '), pad, m + 62 * s);

    ctx.font = `500 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#cbd5e1';
    wrapLines(ctx, cfg.sub, cw).slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, pad, m + 68 * s + nameSz + i * 28 * s);
    });

    // Body Sections (ATS Clean Structured Columns)
    let y = m + hdrH + 34 * s;
    const drawSecHead = (label, x, yy, w) => {
      ctx.font = `800 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = acc;
      ctx.fillText(label, x, yy);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(x, yy + 28 * s, w, 2 * s);
      return yy + 42 * s;
    };

    const twoCol = cfg.ratio === 'ppt';
    const leftW = twoCol ? cw * 0.56 : cw;
    y = drawSecHead('RINGKASAN PROFIL', pad, y, leftW);
    ctx.font = `400 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#334155';
    const profLines = wrapLines(ctx, 'Profesional adaptif dengan rekam jejak terukur di pemasaran digital, pengelolaan proyek, dan otomasi operasional. Siap berkontribusi langsung dalam tim.', leftW);
    profLines.slice(0, 3).forEach((ln) => { ctx.fillText(ln, pad, y); y += 29 * s; });
    y += 18 * s;

    y = drawSecHead('PENGALAMAN KERJA & PROYEK', pad, y, leftW);
    const jobs = [
      ['Digital Growth & Content Lead — Studio Lokal', '2025 – Sekarang', '• Meningkatkan konversi penjualan online +65% dalam 4 bulan.\n• Mengelola kampanye lintas Instagram, TikTok & Website.'],
      ['Staff Administrasi & Operasional — PT Nusantara', '2024 – 2025', '• Merapikan laporan keuangan bulanan & database 1.200+ klien.'],
    ];
    jobs.slice(0, twoCol ? 1 : 2).forEach(([role, dt, desc]) => {
      ctx.font = `800 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(role, pad, y);
      ctx.textAlign = 'right';
      ctx.font = `700 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = acc;
      ctx.fillText(dt, pad + leftW, y + 2 * s);
      ctx.textAlign = 'left';
      y += 30 * s;
      ctx.font = `400 ${Math.round(19 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#475569';
      wrapLines(ctx, desc, leftW).slice(0, 3).forEach((ln) => { ctx.fillText(ln, pad, y); y += 27 * s; });
      y += 16 * s;
    });

    // Right Column (PPT) or Lower Section (A4/Feed/Story): Pendidikan + Skills Pills
    let rx = twoCol ? pad + leftW + 38 * s : pad;
    let rw = twoCol ? cw - leftW - 38 * s : cw;
    let ry = twoCol ? m + hdrH + 34 * s : y + 8 * s;

    if (H - ry > 180 * s) {
      ry = drawSecHead('PENDIDIKAN', rx, ry, rw);
      ctx.font = `800 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText('S1 Sistem Informasi / Manajemen — IPK 3.82/4.00', rx, ry);
      ry += 44 * s;

      ry = drawSecHead('KEAHLIAN UTAMA (ATS KEYWORDS)', rx, ry, rw);
      const skills = ['Microsoft Excel', 'Canva & Figma', 'Copywriting', 'Meta & TikTok Ads', 'Public Speaking', 'HTML / Web'];
      let sx = rx, sy = ry;
      ctx.font = `700 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      skills.forEach((sk) => {
        const sw = ctx.measureText(sk).width + 30 * s;
        if (sx + sw > rx + rw) { sx = rx; sy += 44 * s; }
        rr(ctx, sx, sy, sw, 34 * s, 10 * s);
        ctx.fillStyle = '#EFF6FF';
        ctx.fill();
        ctx.strokeStyle = acc;
        ctx.lineWidth = 1.5 * s;
        ctx.stroke();
        ctx.fillStyle = '#1e3a8a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sk, sx + sw / 2, sy + 17 * s);
        sx += sw + 12 * s;
      });
    }

    // Bottom Status Strip
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${cfg.cta}  •  ${cfg.brand}`, W / 2, H - m - 28 * s);
  }

  // ==================== ARCHETYPE 3: BUDGET PLANNER & TRACKER ====================
  function drawBudgetPlanner(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#0EA5E9';
    const m = Math.round(48 * s);
    rr(ctx, m, m, W - m * 2, H - m * 2, 24 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    const pad = m + 42 * s, cw = W - pad * 2;
    let y = m + 36 * s;
    y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s * 0.9) + 18 * s;

    const hSz = Math.round((cfg.titleSize || 58) * s * 0.8);
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(cfg.title || 'BUDGET PLANNER').replace(/\n/g, ' '), W / 2, y);
    y += hSz + 26 * s;

    // 3 KPI Summary Cards parsed from subtitle (`Rp 3.500.000 | Rp 2.100.000 | Rp 1.400.000`)
    const vals = String(cfg.sub || 'Rp 3.500.000 | Rp 2.100.000 | Rp 1.400.000').split(/[|•]/).map((x) => x.trim());
    const kpis = [
      ['TOTAL PEMASUKAN', vals[0] || 'Rp 3.500.000', '#ECFDF5', '#059669'],
      ['PENGELUARAN', vals[1] || 'Rp 2.100.000', '#FEF2F2', '#DC2626'],
      ['SISA TABUNGAN', vals[2] || 'Rp 1.400.000', '#EFF6FF', acc],
    ];
    const kgap = 16 * s, kw = (cw - kgap * 2) / 3, kh = 104 * s;
    kpis.forEach(([lbl, val, bg, col], i) => {
      const kx = pad + i * (kw + kgap);
      rr(ctx, kx, y, kw, kh, 16 * s);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      ctx.font = `800 ${Math.round(15 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, kx + kw / 2, y + 20 * s);
      ctx.font = `900 ${Math.round(25 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = col;
      ctx.fillText(val.slice(0, 14), kx + kw / 2, y + 54 * s);
    });
    y += kh + 30 * s;

    // Structured Expense Ledger Table
    const hdrH = 44 * s;
    rr(ctx, pad, y, cw, hdrH, 10 * s);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.font = `800 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KATEGORI PENGELUARAN', pad + 20 * s, y + hdrH / 2);
    ctx.textAlign = 'right';
    ctx.fillText('ANGGARAN  /  REALISASI', pad + cw - 20 * s, y + hdrH / 2);
    y += hdrH + 10 * s;

    const rows = [
      ['Makan & Kebutuhan Harian', 'Rp 900.000', '[ ✓ ]'],
      ['Kos / Listrik / Internet', 'Rp 750.000', '[ ✓ ]'],
      ['Transportasi & Bensin', 'Rp 250.000', '[ ✓ ]'],
      ['Tabungan & Dana Darurat', 'Rp 1.000.000', '[ ✓ ]'],
      ['Self-Reward & Hiburan', 'Rp 200.000', '[   ]'],
    ];
    const maxRows = cfg.ratio === 'ppt' ? 3 : 5;
    const rowH = Math.min(58 * s, Math.max(42 * s, (H - y - 190 * s) / maxRows));
    rows.slice(0, maxRows).forEach(([cat, amt, chk], i) => {
      if (i % 2 === 0) {
        rr(ctx, pad, y, cw, rowH, 8 * s);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
      }
      ctx.font = `700 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#1e293b';
      ctx.textAlign = 'left';
      ctx.fillText(cat, pad + 18 * s, y + rowH / 2);
      ctx.font = `700 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.textAlign = 'right';
      ctx.fillText(`${amt}   ${chk}`, pad + cw - 18 * s, y + rowH / 2);
      y += rowH + 6 * s;
    });

    // Optional Weekly Habit / Saving Tracker Strip on tall A4 / Story sheets
    if (H - y > 240 * s) {
      y += 14 * s;
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(17 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#475569';
      ctx.fillText('CHECKLIST HEMAT MINGGUAN (NO-SPEND TRACKER):', pad, y);
      y += 28 * s;
      const days = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];
      const dw = (cw - 12 * s * 6) / 7;
      days.forEach((dy, i) => {
        const dx = pad + i * (dw + 12 * s);
        rr(ctx, dx, y, dw, 58 * s, 12 * s);
        ctx.fillStyle = i < 4 ? '#ECFDF5' : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = i < 4 ? '#10B981' : '#cbd5e1';
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(15 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = i < 4 ? '#047857' : '#64748b';
        ctx.fillText(dy, dx + dw / 2, y + 20 * s);
        ctx.fillText(i < 4 ? '✓' : '○', dx + dw / 2, y + 42 * s);
      });
    }

    // Bottom Saving Goal Progress Bar
    const gy = H - m - 115 * s;
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(cfg.cta.slice(0, 48), pad, gy);
    rr(ctx, pad, gy + 22 * s, cw, 22 * s, 11 * s);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    rr(ctx, pad, gy + 22 * s, cw * 0.65, 22 * s, 11 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#64748b';
    ctx.fillText(cfg.brand, W / 2, H - m - 30 * s);
  }

  // ==================== ARCHETYPE 4: CEREMONIAL WEDDING / AQIQAH / PARTY INVITATION ====================
  function drawWeddingInvite(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#B45309';
    const isLight = Boolean(cfg.light);
    const padX = Math.round(W * 0.1);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.72 : cfg.ratio === 'ppt' ? 0.8 : 0.76));
    const cardY = Math.round((H - cardH) / 2);
    const op = typeof cfg.glassOpacity === 'number' ? Math.max(0.75, cfg.glassOpacity) : 0.88;

    // Ornate Double-Frame Ceremonial Arch Card
    rr(ctx, padX, cardY, cardW, cardH, 40 * s);
    ctx.fillStyle = isLight ? `rgba(255,253,248,${op})` : `rgba(11,22,20,${op})`;
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();
    rr(ctx, padX + 18 * s, cardY + 18 * s, cardW - 36 * s, cardH - 36 * s, 28 * s);
    ctx.lineWidth = 1.5 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    const fg = isLight ? '#1c1917' : '#ffffff';
    const subCol = isLight ? '#57534e' : '#d6d3d1';
    const cx = W / 2;
    let y = cardY + Math.round(cardH * 0.11);

    // Circular Ornate Monogram Emblem
    const mr = Math.round(46 * s);
    ctx.beginPath();
    ctx.arc(cx, y + mr, mr, 0, Math.PI * 2);
    ctx.strokeStyle = acc;
    ctx.lineWidth = 3 * s;
    ctx.stroke();
    ctx.font = `700 ${Math.round(30 * s)}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = acc;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.monogram || '♡', cx, y + mr + 2 * s);
    y += mr * 2 + 26 * s;

    ctx.font = `800 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = acc;
    ctx.fillText((cfg.badge || 'UNDANGAN RESMI').toUpperCase(), cx, y);
    y += 32 * s;

    const hSz = Math.round((cfg.titleSize || 76) * s * (cfg.ratio === 'ppt' ? 0.82 : 1.05));
    ctx.font = `700 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = fg;
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title, cardW - 100 * s).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, cx, y);
      y += Math.round(hSz * 1.12);
    });

    // Ornamental divider line with center diamond
    y += 14 * s;
    ctx.strokeStyle = acc;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 120 * s, y);
    ctx.lineTo(cx + 120 * s, y);
    ctx.stroke();
    y += 28 * s;

    // Structured Date / Time / Venue Strip parsed from subtitle
    const parts = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean);
    const boxH = Math.round(126 * s);
    rr(ctx, padX + 54 * s, y, cardW - 108 * s, boxH, 18 * s);
    ctx.fillStyle = isLight ? 'rgba(180,83,9,0.06)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = acc;
    ctx.lineWidth = 1.5 * s;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = fg;
    ctx.fillText(parts[0] || 'Minggu, 25 Mei 2027', cx, y + boxH * 0.3);
    ctx.font = `600 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = subCol;
    ctx.fillText((parts.slice(1).join('  •  ') || '09.00 WIB • Gedung Serbaguna').slice(0, 58), cx, y + boxH * 0.7);

    // Warm Formal Blessing Quote on tall Story / A4 Invitation Cards
    if (H >= 1300) {
      ctx.font = `italic 500 ${Math.round(23 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = subCol;
      ctx.textBaseline = 'top';
      wrapLines(
        ctx,
        'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.',
        cardW - 140 * s
      ).slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, cx, y + boxH + 44 * s + idx * 34 * s);
      });
    }

    // Bottom RSVP Button + Family Name
    const ctaH = Math.round(66 * s), ctaW = Math.min(cardW - 120 * s, 600 * s);
    const ctaY = cardY + cardH - ctaH - 68 * s;
    rr(ctx, cx - ctaW / 2, ctaY, ctaW, ctaH, 999);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `800 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = contrastOn(acc);
    ctx.fillText(cfg.cta.slice(0, 40), cx, ctaY + ctaH / 2 + 1);

    ctx.font = `700 ${Math.round(19 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = subCol;
    ctx.fillText(cfg.brand, cx, cardY + cardH - 34 * s);
  }

  // ==================== ARCHETYPE 5: COMMERCIAL PRICELIST / MENU CARD ====================
  function drawMenuPricelist(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#B45309';
    const isLight = Boolean(cfg.light);
    const padX = Math.round(W * 0.08);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.72 : cfg.ratio === 'ppt' ? 0.82 : 0.8));
    const cardY = Math.round((H - cardH) / 2);
    const op = typeof cfg.glassOpacity === 'number' ? Math.max(0.82, cfg.glassOpacity) : 0.9;

    rr(ctx, padX, cardY, cardW, cardH, 32 * s);
    ctx.fillStyle = isLight ? `rgba(255,253,249,${op})` : `rgba(14,18,30,${op})`;
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    const fg = isLight ? '#1c1917' : '#ffffff';
    const subCol = isLight ? '#57534e' : '#cbd5e1';
    const ix = padX + 48 * s, iw = cardW - 96 * s;
    let y = cardY + 38 * s;

    y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s * 0.9) + 18 * s;
    const hSz = Math.round((cfg.titleSize || 64) * s * (cfg.ratio === 'ppt' ? 0.72 : 0.86));
    ctx.font = fontSpec(cfg.font || 'serif', hSz, '900');
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title, iw).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += Math.round(hSz * 1.08);
    });
    y += 22 * s;

    // Parse Itemized Menu / Pricelist Rows from `sub` (`Item A | Rp 18.000 • Item B | Rp 22.000`)
    const rawItems = String(cfg.sub || '').split(/[•\n]/).map((x) => x.trim()).filter(Boolean);
    const parsedRows = rawItems.map((row) => {
      const sp = row.split('|');
      return { name: (sp[0] || row).trim(), price: (sp[1] || 'Tersedia').trim() };
    }).slice(0, cfg.ratio === 'ppt' ? 3 : 4);

    const rowH = Math.min(92 * s, Math.max(60 * s, (cardY + cardH - y - 165 * s) / Math.max(1, parsedRows.length)));
    parsedRows.forEach((row) => {
      rr(ctx, ix, y, iw, rowH - 12 * s, 14 * s);
      ctx.fillStyle = isLight ? 'rgba(15,23,42,0.04)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name.slice(0, 34), ix + 22 * s, y + (rowH - 12 * s) / 2);
      ctx.font = `800 ${Math.round(24 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.textAlign = 'right';
      ctx.fillText(row.price.slice(0, 18), ix + iw - 22 * s, y + (rowH - 12 * s) / 2);
      y += rowH;
    });

    // Bottom Order CTA & Brand
    const ctaH = Math.round(68 * s);
    const ctaY = cardY + cardH - ctaH - 56 * s;
    rr(ctx, ix, ctaY, iw, ctaH, 16 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = contrastOn(acc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.slice(0, 42), W / 2, ctaY + ctaH / 2 + 1);
    ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = subCol;
    ctx.fillText(cfg.brand, W / 2, cardY + cardH - 26 * s);
  }

  // ==================== ARCHETYPE 6: ESPORTS BROADCAST HUD ====================
  function drawEsportsHud(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#EF4444';
    const padX = Math.round(W * 0.08);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.66 : cfg.ratio === 'ppt' ? 0.8 : 0.72));
    const cardY = Math.round((H - cardH) / 2);

    rr(ctx, padX, cardY, cardW, cardH, 24 * s);
    ctx.fillStyle = 'rgba(10,14,26,0.88)';
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    // Tactical Yellow Corner HUD Brackets
    const br = 36 * s;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 6 * s;
    [
      [padX - 8 * s, cardY - 8 * s, br, br],
      [padX + cardW + 8 * s, cardY - 8 * s, -br, br],
      [padX - 8 * s, cardY + cardH + 8 * s, br, -br],
      [padX + cardW + 8 * s, cardY + cardH + 8 * s, -br, -br],
    ].forEach(([bx, by, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(bx + dx, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + dy);
      ctx.stroke();
    });

    let y = cardY + 42 * s;
    y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s) + 26 * s;
    const hSz = Math.round((cfg.titleSize || 74) * s * (cfg.ratio === 'ppt' ? 0.8 : 0.95));
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title.toUpperCase(), cardW - 80 * s).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += Math.round(hSz * 1.08);
    });
    y += 28 * s;

    // 3-Tile Esports HUD Scoreboard (`PRIZE POOL | SLOT | REG FEE`)
    const vals = String(cfg.sub || 'Rp 3.000.000 | 32 SLOT TIM | Rp 25.000/TIM').split(/[|•]/).map((x) => x.trim());
    const tiles = [
      ['TOTAL PRIZE POOL', vals[0] || 'Rp 3.000.000', '#FACC15'],
      ['KUOTA SLOT', vals[1] || '32 TIM', '#38BDF8'],
      ['BIAYA DAFTAR', vals[2] || 'Rp 25.000', '#34D399'],
    ];
    const ix = padX + 42 * s, iw = cardW - 84 * s, tgap = 16 * s, tw = (iw - tgap * 2) / 3, th = 112 * s;
    tiles.forEach(([lbl, val, col], i) => {
      const tx = ix + i * (tw + tgap);
      rr(ctx, tx, y, tw, th, 14 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      ctx.font = `800 ${Math.round(14 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(lbl, tx + tw / 2, y + 20 * s);
      ctx.font = `900 ${Math.round(25 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = col;
      ctx.fillText(val.slice(0, 14), tx + tw / 2, y + 58 * s);
    });

    const ctaH = Math.round(74 * s), ctaY = cardY + cardH - ctaH - 60 * s;
    rr(ctx, ix, ctaY, iw, ctaH, 16 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `900 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.slice(0, 40), W / 2, ctaY + ctaH / 2 + 1);
    ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(cfg.brand, W / 2, cardY + cardH - 26 * s);
  }

  // ==================== ARCHETYPE 7: SHOPEE / TIKTOK SHOP PRODUCT FRAME ====================
  function drawCommerceFrame(ctx, W, H, cfg, s, logoImg) {
    const acc = cfg.accent || '#F97316';
    // Top Official Promo Header Ribbon
    const topH = Math.round(H * 0.14);
    ctx.fillStyle = acc;
    ctx.fillRect(0, 0, W, topH);
    ctx.font = `900 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = contrastOn(acc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.badge || 'OFFICIAL STORE • GRATIS ONGKIR').toUpperCase(), W / 2, topH / 2);

    // Center Product Photo Showcase Window (buyer's uploaded photo/logo drops cleanly inside!)
    const padX = Math.round(W * 0.08);
    const winY = topH + 34 * s;
    const winW = W - padX * 2;
    const winH = Math.round(H * (cfg.ratio === 'story' ? 0.44 : cfg.ratio === 'ppt' ? 0.52 : 0.46));
    rr(ctx, padX, winY, winW, winH, 28 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.93)';
    ctx.fill();
    ctx.lineWidth = 6 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    if (logoImg) {
      ctx.save();
      rr(ctx, padX + 10 * s, winY + 10 * s, winW - 20 * s, winH - 20 * s, 22 * s);
      ctx.clip();
      drawCoverBg(ctx, logoImg, winW, winH, true);
      ctx.restore();
    } else {
      ctx.font = `900 ${Math.round(62 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = wrapLines(ctx, cfg.title, winW - 80 * s).slice(0, 2);
      lines.forEach((ln, i) => ctx.fillText(ln, W / 2, winY + winH * 0.4 + i * 68 * s));
      ctx.font = `600 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#475569';
      ctx.fillText('[Upload Foto Produkmu di Tombol Logo Kiri]', W / 2, winY + winH * 0.78);
    }

    // Floating Circular Red/Yellow Promo Burst Sticker Top-Right
    const sr = Math.round(78 * s);
    const sx = W - padX - 24 * s, sy = winY + 26 * s;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.lineWidth = 5 * s;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();
    ctx.font = `900 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#FACC15';
    ctx.fillText('HOT', sx, sy - 20 * s);
    ctx.font = `900 ${Math.round(30 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PROMO!', sx, sy + 14 * s);

    // Bottom High-Conversion Marketplace Price & CTA Dock
    const dockY = winY + winH + 28 * s;
    const dockH = H - dockY - 36 * s;
    rr(ctx, padX, dockY, winW, dockH, 24 * s);
    ctx.fillStyle = 'rgba(15,23,42,0.92)';
    ctx.fill();
    ctx.font = `600 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#e2e8f0';
    wrapLines(ctx, cfg.sub, winW - 60 * s).slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, W / 2, dockY + 42 * s + i * 32 * s);
    });
    const ctaH = Math.round(68 * s);
    rr(ctx, padX + 40 * s, dockY + dockH - ctaH - 44 * s, winW - 80 * s, ctaH, 16 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `900 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = contrastOn(acc);
    ctx.fillText(cfg.cta.slice(0, 38), W / 2, dockY + dockH - ctaH / 2 - 44 * s);
    ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(cfg.brand, W / 2, dockY + dockH - 20 * s);
  }

  // ==================== ARCHETYPE 8: HIGH-CTR YOUTUBE THUMBNAIL / REELS COVER ====================
  function drawThumbnailCreator(ctx, W, H, cfg, s, logoImg) {
    const acc = cfg.accent || '#A3E635';
    // Dark dramatic side vignette for ultra-high CTR readability
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(9,11,22,0.94)');
    grad.addColorStop(0.62, 'rgba(9,11,22,0.78)');
    grad.addColorStop(1, 'rgba(9,11,22,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const isWide = W >= H;
    const lx = 58 * s;
    const maxW = isWide ? W * 0.56 : W - 116 * s;
    let y = isWide ? H * 0.14 : H * 0.2;

    // Top Viral Pill
    ctx.font = `900 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    const bTxt = (cfg.badge || 'TRENDING #1').toUpperCase();
    const bw = ctx.measureText(bTxt).width + 38 * s;
    rr(ctx, lx, y, bw, 46 * s, 10 * s);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(bTxt, lx + 18 * s, y + 23 * s);
    y += 72 * s;

    // Massive High-CTR Impact Headline with Highlighted Last Line!
    const hSz = Math.round((cfg.titleSize || 80) * s * (isWide ? 0.92 : 1.0));
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
    ctx.textBaseline = 'top';
    const lines = wrapLines(ctx, cfg.title.toUpperCase(), maxW).slice(0, 3);
    lines.forEach((ln, idx) => {
      if (idx === lines.length - 1) {
        const lw = ctx.measureText(ln).width + 26 * s;
        rr(ctx, lx - 10 * s, y - 4 * s, lw, hSz * 1.12, 12 * s);
        ctx.fillStyle = acc;
        ctx.fill();
        ctx.fillStyle = contrastOn(acc);
      } else {
        ctx.fillStyle = '#ffffff';
      }
      ctx.fillText(ln, lx, y);
      y += Math.round(hSz * 1.18);
    });

    y += 18 * s;
    ctx.font = `700 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#e2e8f0';
    wrapLines(ctx, cfg.sub, maxW).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, lx, y);
      y += 36 * s;
    });

    // Right-Side Creator Cutout / Photo Frame on Widescreen
    if (isWide) {
      const fx = W * 0.65, fy = H * 0.14, fw = W * 0.3, fh = H * 0.72;
      rr(ctx, fx, fy, fw, fh, 26 * s);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.lineWidth = 5 * s;
      ctx.strokeStyle = acc;
      ctx.stroke();
      if (logoImg) {
        ctx.save();
        rr(ctx, fx + 6 * s, fy + 6 * s, fw - 12 * s, fh - 12 * s, 20 * s);
        ctx.clip();
        ctx.drawImage(logoImg, fx + 6 * s, fy + 6 * s, fw - 12 * s, fh - 12 * s);
        ctx.restore();
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = acc;
        ctx.fillText('UPLOAD FOTO', fx + fw / 2, fy + fh / 2 - 16 * s);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('KREATOR / PRODUK', fx + fw / 2, fy + fh / 2 + 18 * s);
      }
    }

    // Bottom Brand / Duration Pill
    ctx.textAlign = 'left';
    ctx.font = `800 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.fillText(`${cfg.cta}   •   ${cfg.brand}`, lx, H - 56 * s);
  }

  // ==================== ARCHETYPE 9: 2-COLUMN EXECUTIVE SLIDE / PROPOSAL / WEBINAR ====================
  function drawProposalDeck(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#4F46E5';
    const isLight = Boolean(cfg.light);
    const m = Math.round(48 * s);
    const op = typeof cfg.glassOpacity === 'number' ? Math.max(0.84, cfg.glassOpacity) : 0.92;
    rr(ctx, m, m, W - m * 2, H - m * 2, 28 * s);
    ctx.fillStyle = isLight ? `rgba(255,255,255,${op})` : `rgba(12,17,33,${op})`;
    ctx.fill();
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    const fg = isLight ? '#0f172a' : '#ffffff';
    const subCol = isLight ? '#475569' : '#cbd5e1';
    const pad = m + 46 * s, cw = W - pad * 2;
    const isWide = W >= H;
    const points = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);

    if (isWide) {
      // TRUE 2-COLUMN 16:9 EXECUTIVE PRESENTATION SLIDE!
      const lw = cw * 0.48;
      let y = m + 56 * s;
      ctx.font = `800 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = acc;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'PRESENTATION DECK').toUpperCase(), pad, y);
      y += 34 * s;
      const hSz = Math.round((cfg.titleSize || 60) * s * 0.78);
      ctx.font = fontSpec(cfg.font || 'clean', hSz, '800');
      ctx.fillStyle = fg;
      wrapLines(ctx, cfg.title, lw).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.12);
      });
      rr(ctx, pad, y + 14 * s, 96 * s, 6 * s, 3);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.font = `700 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = subCol;
      ctx.fillText(cfg.cta.slice(0, 42), pad, H - m - 96 * s);
      ctx.font = `700 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${cfg.brand}   |   SLIDE 01 / 05`, pad, H - m - 54 * s);

      // Right Column: 3 Numbered Structured Data Cards
      const rx = pad + lw + 36 * s, rw = cw - lw - 36 * s;
      let ry = m + 58 * s;
      const ch = (H - m * 2 - 140 * s) / 3;
      (points.length ? points : ['Poin Strategis Pertama', 'Data & Pencapaian Utama', 'Rekomendasi Implementasi']).forEach((pt, i) => {
        rr(ctx, rx, ry, rw, ch - 14 * s, 16 * s);
        ctx.fillStyle = isLight ? '#F8FAFC' : 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.strokeStyle = acc;
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        ctx.font = `900 ${Math.round(28 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = acc;
        ctx.fillText(`0${i + 1}`, rx + 20 * s, ry + 18 * s);
        ctx.font = `700 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = fg;
        wrapLines(ctx, pt, rw - 92 * s).slice(0, 2).forEach((ln, li) => {
          ctx.fillText(ln, rx + 76 * s, ry + 18 * s + li * 27 * s);
        });
        ry += ch;
      });
    } else {
      // Vertical Editorial Poster / Story Deck Layout
      let y = m + 48 * s;
      y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s) + 26 * s;
      const hSz = Math.round((cfg.titleSize || 66) * s * 0.9);
      ctx.font = fontSpec(cfg.font || 'clean', hSz, '800');
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title, cw).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, W / 2, y);
        y += Math.round(hSz * 1.12);
      });
      y += 28 * s;
      const ch = Math.min(115 * s, (H - m - y - 180 * s) / Math.max(1, points.length || 3));
      (points.length ? points : ['Highlight Utama Acara', 'Jadwal & Benefit Lengkap', 'Info Pendaftaran Resmi']).forEach((pt, i) => {
        rr(ctx, pad, y, cw, ch - 14 * s, 16 * s);
        ctx.fillStyle = isLight ? '#F8FAFC' : 'rgba(255,255,255,0.07)';
        ctx.fill();
        ctx.strokeStyle = acc;
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(26 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = acc;
        ctx.fillText(`0${i + 1}`, pad + 22 * s, y + (ch - 14 * s) / 2);
        ctx.font = `700 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = fg;
        ctx.fillText(pt.slice(0, 46), pad + 78 * s, y + (ch - 14 * s) / 2);
        y += ch;
      });
      const ctaH = 68 * s, ctaY = H - m - ctaH - 64 * s;
      rr(ctx, pad, ctaY, cw, ctaH, 16 * s);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = contrastOn(acc);
      ctx.fillText(cfg.cta.slice(0, 42), W / 2, ctaY + ctaH / 2);
      ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = subCol;
      ctx.fillText(cfg.brand, W / 2, H - m - 28 * s);
    }
  }

  // ==================== ARCHETYPE 10: SULTAN ALL-ACCESS BUNDLE ====================
  function drawSultanBundle(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#F59E0B';
    const padX = Math.round(W * 0.08), cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.68 : 0.78));
    const cardY = Math.round((H - cardH) / 2);
    rr(ctx, padX, cardY, cardW, cardH, 32 * s);
    ctx.fillStyle = 'rgba(10,14,28,0.9)';
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.strokeStyle = acc;
    ctx.stroke();

    let y = cardY + 38 * s;
    y += drawBadge(ctx, cfg.badge, W / 2, y, acc, s) + 22 * s;
    const hSz = Math.round((cfg.titleSize || 66) * s * (cfg.ratio === 'ppt' ? 0.76 : 0.92));
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title, cardW - 80 * s).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += Math.round(hSz * 1.1);
    });
    y += 24 * s;

    // 2x2 Category Showcase Grid
    const feats = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean).slice(0, 4);
    const ix = padX + 42 * s, iw = cardW - 84 * s, gap = 16 * s, fw = (iw - gap) / 2, fh = 76 * s;
    (feats.length ? feats : ['17 Event Indonesia', 'Undangan & UMKM', 'CV ATS & Worksheet', '4 Website + Auto Update']).forEach((ft, i) => {
      const fx = ix + (i % 2) * (fw + gap), fy = y + Math.floor(i / 2) * (fh + gap);
      rr(ctx, fx, fy, fw, fh, 14 * s);
      ctx.fillStyle = 'rgba(245,158,11,0.12)';
      ctx.fill();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 2 * s;
      ctx.stroke();
      ctx.font = `800 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`✓ ${ft.slice(0, 24)}`, fx + fw / 2, fy + fh / 2);
    });

    const ctaH = 74 * s, ctaY = cardY + cardH - ctaH - 58 * s;
    rr(ctx, ix, ctaY, iw, ctaH, 18 * s);
    ctx.fillStyle = acc;
    ctx.fill();
    ctx.font = `900 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(cfg.cta.slice(0, 38), W / 2, ctaY + ctaH / 2 + 1);
    ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(cfg.brand, W / 2, cardY + cardH - 26 * s);
  }

  // ==================== ARCHETYPE 11: ANTI-AI FORMAT-ADAPTIVE EVENT EDITORIAL ====================
  function drawKazeMarkCanvas(ctx, x, y, sz, col) {
    ctx.save();
    ctx.fillStyle = col;
    const px = (nx) => x + sz * (nx - 22.5) / 55.0;
    const py = (ny) => y + sz * (ny - 22.0) / 56.0;
    ctx.beginPath();
    ctx.moveTo(px(22.5), py(22)); ctx.lineTo(px(35), py(22)); ctx.lineTo(px(35), py(78)); ctx.lineTo(px(22.5), py(78));
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px(62), py(22)); ctx.lineTo(px(77.5), py(22)); ctx.lineTo(px(56.8), py(50)); ctx.lineTo(px(77.5), py(78));
    ctx.lineTo(px(62), py(78)); ctx.lineTo(px(41.3), py(50));
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px(66.8), py(41.2)); ctx.lineTo(px(77.5), py(50)); ctx.lineTo(px(66.8), py(58.8));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  let _grainPatternCanvas = null;
  function applySubtleCanvasGrain(ctx, W, H, opacity = 0.045) {
    if (!_grainPatternCanvas) {
      const g = document.createElement('canvas');
      g.width = 160; g.height = 160;
      const gx = g.getContext('2d');
      const imgData = gx.createImageData(160, 160);
      let seed = 202705;
      for (let i = 0; i < imgData.data.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const v = (seed >>> 24) & 255;
        imgData.data[i] = v; imgData.data[i + 1] = v; imgData.data[i + 2] = v; imgData.data[i + 3] = 255;
      }
      gx.putImageData(imgData, 0, 0);
      _grainPatternCanvas = g;
    }
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'overlay';
    const pat = ctx.createPattern(_grainPatternCanvas, 'repeat');
    if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  function drawEditorialEvent(ctx, W, H, cfg, s, logoImg, bgImg) {
    const ratio = cfg.ratio || 'feed';
    if (ratio === 'ppt') return drawProposalDeck(ctx, W, H, cfg, s);

    // Anti-AI Automatic Art Direction Routing (ZERO repetitive centered frosted boxes!)
    const sku = String(cfg.sku || '');
    if (sku === 'PACK_RAMADHAN_2027' || sku === 'PACK_LEBARAN_2027' || sku === 'PACK_VALENTINE_2027' || sku === 'PACK_KARTINI_GURU_IBU' || sku === 'PACK_WISUDA_GRAD') {
      return drawAgencyVariant(ctx, W, H, { ...cfg, layoutMode: 'kinfolk_paper' }, s, logoImg, bgImg);
    }
    if (sku === 'PACK_MERDEKA_82' || sku === 'PACK_PENSI_PEMUDA') {
      return drawAgencyVariant(ctx, W, H, { ...cfg, layoutMode: 'vct_brutalist' }, s, logoImg, bgImg);
    }
    if (cfg.light) {
      return drawAgencyVariant(ctx, W, H, { ...cfg, layoutMode: 'apple_minimal' }, s, logoImg, bgImg);
    }
    return drawAgencyVariant(ctx, W, H, { ...cfg, layoutMode: 'a24_cinema' }, s, logoImg, bgImg);
  }

  // ==================== 2026 AGENCY LAYOUT OVERRIDES (BENTO 2.0 / SWISS / VOGUE / KINETIC / SPLIT / ARCH / MINIMAL) ====================
  const ARTWORKS = [
    { label: 'Auto (Bawaan Produk)', src: '', light: null },
    { label: 'Art Deco Tahun Baru Gold', src: '/assets/templates/tpl_newyear_2027.webp', light: false },
    { label: 'Emerald Ramadhan Lentera', src: '/assets/templates/tpl_ramadhan_lebaran.webp', light: false },
    { label: 'Imperial Imlek Merah Emas', src: '/assets/templates/tpl_imlek_lunar.webp', light: false },
    { label: 'Botanical Rose Valentine', src: '/assets/templates/tpl_valentine_rose.webp', light: true },
    { label: 'Merdeka Heritage Pita', src: '/assets/templates/tpl_merdeka_82.webp', light: true },
    { label: 'Terracotta Idul Adha', src: '/assets/templates/tpl_idul_adha_santri.webp', light: false },
    { label: 'Batik Kawung Melati', src: '/assets/templates/tpl_kartini_ibu.webp', light: true },
    { label: 'Royal Wisuda Navy Laurel', src: '/assets/templates/tpl_wisuda_grad.webp', light: true },
    { label: 'Liquid Chrome Pensi Youth', src: '/assets/templates/tpl_pensi_pemuda.webp', light: false },
    { label: '3D Electric Harbolnas', src: '/assets/templates/tpl_harbolnas_sale.webp', light: false },
    { label: 'Evergreen Holiday Luxe', src: '/assets/templates/tpl_natal_yearend.webp', light: false },
    { label: 'Ivory Luxury Wedding', src: '/assets/templates/tpl_wedding_ivory.webp', light: true },
    { label: 'Artisan Coffee UMKM', src: '/assets/templates/tpl_umkm_cafe.webp', light: true },
    { label: 'Rose Beauty Skincare', src: '/assets/templates/tpl_beauty_rose.webp', light: true },
    { label: 'Emerald Properti Residence', src: '/assets/templates/tpl_property_emerald.webp', light: true },
    { label: 'Shopee Commerce Amber', src: '/assets/templates/tpl_shopee_amber.webp', light: false },
    { label: 'Creator Neon Studio', src: '/assets/templates/tpl_creator_neon.webp', light: false },
    { label: 'Cyber Tactical Esports', src: '/assets/templates/tpl_esports_cyber.webp', light: false },
    { label: 'Nordic Clean CV & Deck', src: '/assets/templates/tpl_cv_nordic.webp', light: true },
    { label: 'Warm Campus Editorial', src: '/assets/templates/tpl_student_campus.webp', light: true },
    { label: 'Kids Pastel Activity', src: '/assets/templates/tpl_kids_pastel.webp', light: true },
    { label: 'Obsidian Sultan Gold', src: '/assets/templates/tpl_sultan_obsidian.webp', light: false },
  ];

  function drawAgencyVariant(ctx, W, H, cfg, s, logoImg, bgImg) {
    const mode = cfg.layoutMode;
    const acc = cfg.accent || '#0A0A0B';
    const isLight = Boolean(cfg.light);
    const pad = Math.round(W * 0.072);
    const cx = W / 2;
    const fg = isLight ? '#0a0a0b' : '#ffffff';
    const subCol = isLight ? '#52525b' : '#d4d4d8';
    const op = cfg.glassOpacity != null ? cfg.glassOpacity : 0.84;

    if (mode === 'apple_minimal') {
      // APPLE KEYNOTE MINIMAL — Pure #F5F5F7 gallery canvas, crisp monochrome type, framed photo inset!
      ctx.fillStyle = '#F5F5F7';
      ctx.fillRect(0, 0, W, H);
      drawKazeMarkCanvas(ctx, pad, pad * 0.85, Math.round(34 * s), '#0A0A0B');
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#71717A';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'STUDIO EDITION').toUpperCase().slice(0, 34), W - pad, pad * 0.92);
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = Math.max(1, 1.5 * s);
      ctx.beginPath(); ctx.moveTo(pad, pad * 1.58); ctx.lineTo(W - pad, pad * 1.58); ctx.stroke();

      let y = pad * 2.05;
      const hSz = Math.round((cfg.titleSize || 72) * s * 0.96);
      ctx.font = fontSpec(cfg.font === 'serif' ? 'serif' : 'bold', hSz, '800');
      ctx.fillStyle = '#0A0A0B';
      ctx.textAlign = 'left';
      wrapLines(ctx, cfg.title, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.1);
      });
      y += 14 * s;
      ctx.font = `500 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#52525B';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(36 * s);
      });

      // Framed crisp gallery photo inset (zero thick colored border!)
      const photoY = Math.max(y + 28 * s, H * 0.42);
      const footArea = Math.round(135 * s);
      const photoH = Math.max(180 * s, H - photoY - footArea);
      if (bgImg) {
        ctx.save();
        rr(ctx, pad + 4 * s, photoY + 8 * s, W - pad * 2, photoH, 16 * s);
        ctx.fillStyle = 'rgba(10,10,11,0.08)';
        ctx.fill();
        rr(ctx, pad, photoY, W - pad * 2, photoH, 16 * s);
        ctx.clip();
        const ir = bgImg.width / bgImg.height, cr = (W - pad * 2) / photoH;
        let sw = bgImg.width, sh = bgImg.height, sx = 0, sy = 0;
        if (ir > cr) { sw = bgImg.height * cr; sx = (bgImg.width - sw) / 2; }
        else { sh = bgImg.width / cr; sy = (bgImg.height - sh) / 2; }
        ctx.drawImage(bgImg, sx, sy, sw, sh, pad, photoY, W - pad * 2, photoH);
        ctx.restore();
      }
      if (logoImg) {
        const lh = 56 * s, lw = Math.min(160 * s, (logoImg.width / logoImg.height) * lh);
        ctx.drawImage(logoImg, W - pad - lw - 16 * s, photoY + 16 * s, lw, lh);
      }

      const fy = H - pad * 1.4;
      ctx.strokeStyle = '#D4D4D8';
      ctx.beginPath(); ctx.moveTo(pad, fy - 18 * s); ctx.lineTo(W - pad, fy - 18 * s); ctx.stroke();
      ctx.font = `700 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0A0A0B';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.brand || '@brandkamu.id').slice(0, 30), pad, fy + 26 * s);

      const ctaT = (cfg.cta || 'COBA SEKARANG').slice(0, 26);
      ctx.font = `700 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
      const cw = Math.min(W * 0.46, ctx.measureText(ctaT).width + 52 * s);
      rr(ctx, W - pad - cw, fy - 2 * s, cw, 56 * s, 28 * s);
      ctx.fillStyle = '#0A0A0B';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(ctaT, W - pad - cw / 2, fy + 26 * s);
      applySubtleCanvasGrain(ctx, W, H, 0.035);
      return;
    }

    if (mode === 'a24_cinema') {
      // A24 CINEMA EDITORIAL — Full-bleed filmic scrim, zero box, huge lower-third serif + cinema billing line!
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(9,9,11,0.52)');
      g.addColorStop(0.32, 'rgba(9,9,11,0.12)');
      g.addColorStop(0.62, 'rgba(9,9,11,0.78)');
      g.addColorStop(1, 'rgba(9,9,11,0.96)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      drawKazeMarkCanvas(ctx, pad, pad * 0.85, Math.round(32 * s), '#FFFFFF');
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E4E4E7';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'A24 EDITORIAL').toUpperCase().slice(0, 34), W - pad, pad * 0.92);

      let y = Math.round(H * 0.56);
      const hSz = Math.round((cfg.titleSize || 78) * s * 1.04);
      ctx.font = fontSpec('serif', hSz, '800');
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      wrapLines(ctx, cfg.title, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.08);
      });
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.beginPath(); ctx.moveTo(pad, y + 16 * s); ctx.lineTo(W - pad, y + 16 * s); ctx.stroke();
      y += 42 * s;
      ctx.font = `500 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#D4D4D8';
      wrapLines(ctx, cfg.sub, W * 0.58).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(36 * s);
      });

      // Right crisp monochrome white pill CTA
      const ctaT = (cfg.cta || 'LIHAT DETAIL').slice(0, 24);
      ctx.font = `800 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
      const cw = Math.min(W * 0.36, ctx.measureText(ctaT).width + 44 * s);
      const ctaY = H - pad * 2.15;
      rr(ctx, W - pad - cw, ctaY, cw, 58 * s, 29 * s);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaT, W - pad - cw / 2, ctaY + 29 * s);

      // Authentic cinema bottom credit line
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, H - pad * 1.15); ctx.lineTo(W - pad, H - pad * 1.15); ctx.stroke();
      ctx.font = `700 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA';
      ctx.textAlign = 'left';
      ctx.fillText((cfg.brand || 'KAZEPLAY STUDIO').toUpperCase(), pad, H - pad * 0.72);
      ctx.textAlign = 'right';
      ctx.fillText('EDITION 2027', W - pad, H - pad * 0.72);
      applySubtleCanvasGrain(ctx, W, H, 0.06);
      return;
    }

    if (mode === 'kinfolk_paper') {
      // KINFOLK ARCHIVAL PAPER — Warm unbleached #F4F0E6 linen paper, 1px hairline border, serene serif!
      ctx.fillStyle = '#F4F0E6';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#D6CEBE';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.strokeRect(pad * 0.55, pad * 0.55, W - pad * 1.1, H - pad * 1.1);

      drawKazeMarkCanvas(ctx, pad, pad * 0.85, Math.round(28 * s), '#182A21');
      ctx.font = `700 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A88042';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'KINFOLK EDITION').toUpperCase().slice(0, 34), W - pad, pad * 0.9);

      const photoH = Math.round(H * 0.42);
      const photoY = Math.round(pad * 1.55);
      if (bgImg) {
        ctx.save();
        ctx.beginPath(); ctx.rect(pad, photoY, W - pad * 2, photoH); ctx.clip();
        const ir = bgImg.width / bgImg.height, cr = (W - pad * 2) / photoH;
        let sw = bgImg.width, sh = bgImg.height, sx = 0, sy = 0;
        if (ir > cr) { sw = bgImg.height * cr; sx = (bgImg.width - sw) / 2; }
        else { sh = bgImg.width / cr; sy = (bgImg.height - sh) / 2; }
        ctx.drawImage(bgImg, sx, sy, sw, sh, pad, photoY, W - pad * 2, photoH);
        ctx.restore();
      }

      let y = photoY + photoH + 38 * s;
      const hSz = Math.round((cfg.titleSize || 64) * s * 0.9);
      ctx.font = fontSpec('serif', hSz, '700');
      ctx.fillStyle = '#182A21';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title, W - pad * 2.2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, cx, y);
        y += Math.round(hSz * 1.12);
      });
      ctx.strokeStyle = '#A88042';
      ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.moveTo(cx - 72 * s, y + 12 * s); ctx.lineTo(cx + 72 * s, y + 12 * s); ctx.stroke();
      y += 36 * s;
      ctx.font = `500 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#5F6B62';
      wrapLines(ctx, cfg.sub, W - pad * 2.6).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, cx, y);
        y += Math.round(35 * s);
      });

      const ctaW = Math.min(W - pad * 3, 520 * s), ctaH = 60 * s, ctaY = H - pad * 2.15;
      ctx.fillStyle = '#182A21';
      ctx.fillRect(cx - ctaW / 2, ctaY, ctaW, ctaH);
      ctx.font = `700 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#F4F0E6';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'LIHAT KOLEKSI').slice(0, 32), cx, ctaY + ctaH / 2);
      ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#5F6B62';
      ctx.fillText((cfg.brand || 'KAZEPLAY STUDIO').toUpperCase(), cx, H - pad * 0.9);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return;
    }

    if (mode === 'vct_brutalist') {
      // VCT BRUTALIST 0PX — Matte Carbon #0C0C0E, Sharp 0px Corners, Diagonal Crimson Slash, 1px Broadcast Grid!
      ctx.fillStyle = '#0C0C0E';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc === '#0A0A0B' ? '#DC2626' : acc;
      ctx.beginPath();
      ctx.moveTo(W * 0.72, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.38); ctx.lineTo(W * 0.85, H * 0.38);
      ctx.closePath(); ctx.fill();

      if (bgImg) {
        const ax = Math.round(W * 0.61), ay = Math.round(pad * 1.45), aw = W - pad - ax, ah = aw;
        ctx.save();
        ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
        ctx.drawImage(bgImg, ax, ay, aw, ah);
        ctx.restore();
        ctx.strokeStyle = '#FAFAFA';
        ctx.lineWidth = 2 * s;
        ctx.strokeRect(ax, ay, aw, ah);
      }

      drawKazeMarkCanvas(ctx, pad, pad * 0.85, Math.round(32 * s), '#FAFAFA');
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('BROADCAST EDITION', pad + 46 * s, pad * 0.92);

      // Sharp 0px Tag Block
      const bTxt = (cfg.badge || 'LIVE DROP').toUpperCase().slice(0, 26);
      ctx.font = `800 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      const bw = ctx.measureText(bTxt).width + 32 * s;
      ctx.fillStyle = acc === '#0A0A0B' ? '#DC2626' : acc;
      ctx.fillRect(pad, pad * 1.8, bw, 42 * s);
      ctx.fillStyle = contrastOn(ctx.fillStyle);
      ctx.fillText(bTxt, pad + 16 * s, pad * 1.8 + 11 * s);

      let y = pad * 2.65;
      const hSz = Math.round((cfg.titleSize || 70) * s * 0.94);
      ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.fillStyle = '#FAFAFA';
      wrapLines(ctx, cfg.title.toUpperCase(), W * 0.52).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.06);
      });

      y = Math.max(y + 18 * s, H * 0.5);
      ctx.font = `500 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#A1A1AA';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(36 * s);
      });

      // Sharp 0px 3-Col Data Grid
      const gy = H - pad * 4.4, gh = Math.round(130 * s), gw = W - pad * 2;
      ctx.strokeStyle = '#2E2E35';
      ctx.lineWidth = 2 * s;
      ctx.strokeRect(pad, gy, gw, gh);
      const cols = String(cfg.sub || 'HD READY • EDIT DI HP • QRIS 3 DETIK').split(/[•|]/).map((x) => x.trim()).filter(Boolean);
      for (let i = 0; i < 3; i++) {
        const cx1 = pad + i * (gw / 3);
        if (i > 0) { ctx.beginPath(); ctx.moveTo(cx1, gy); ctx.lineTo(cx1, gy + gh); ctx.stroke(); }
        ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = i === 0 ? (acc === '#0A0A0B' ? '#DC2626' : acc) : '#71717A';
        ctx.fillText(`0${i + 1} / SPEC`, cx1 + 20 * s, gy + 24 * s);
        ctx.font = `800 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#FAFAFA';
        ctx.fillText((cols[i] || 'SIAP PAKAI').slice(0, 16), cx1 + 20 * s, gy + 64 * s);
      }

      // Sharp Full-Width High-Contrast White CTA Bar
      const ctaY = H - pad * 2.25;
      ctx.fillStyle = '#FAFAFA';
      ctx.fillRect(pad, ctaY, gw, 76 * s);
      ctx.font = `900 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#0C0C0E';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'DAFTAR SEKARANG').toUpperCase().slice(0, 36), cx, ctaY + 38 * s);
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA';
      ctx.textAlign = 'left';
      ctx.fillText((cfg.brand || 'KAZEPLAY').toUpperCase(), pad, H - pad * 0.72);
      applySubtleCanvasGrain(ctx, W, H, 0.05);
      return;
    }

    if (mode === 'linear_dark') {
      // LINEAR / VERCEL OBSIDIAN — Pure #09090B, 1px Architectural Frame, Monochrome White Pill!
      ctx.fillStyle = '#09090B';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.strokeRect(pad * 0.6, pad * 0.6, W - pad * 1.2, H - pad * 1.2);
      drawKazeMarkCanvas(ctx, pad, pad * 0.95, Math.round(32 * s), '#FAFAFA');
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('KAZEPLAY  /  PRO', pad + 44 * s, pad * 1.02);
      ctx.beginPath(); ctx.moveTo(pad * 0.6, pad * 1.72); ctx.lineTo(W - pad * 0.6, pad * 1.72); ctx.stroke();

      let y = pad * 2.25;
      ctx.fillStyle = '#D4D4D8';
      ctx.fillText((cfg.badge || 'STUDIO EDITION').toUpperCase().slice(0, 30), pad, y);
      y += 38 * s;
      const hSz = Math.round((cfg.titleSize || 68) * s * 0.92);
      ctx.font = `800 ${hSz}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#FAFAFA';
      wrapLines(ctx, cfg.title, W * 0.54).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.1);
      });
      if (bgImg) {
        const ax = Math.round(W * 0.62), ay = Math.round(pad * 2.25), aw = W - pad - ax, ah = Math.round(aw * 1.12);
        ctx.save();
        ctx.beginPath(); ctx.rect(ax, ay, aw, ah); ctx.clip();
        ctx.drawImage(bgImg, ax, ay, aw, ah);
        ctx.restore();
        ctx.strokeStyle = '#3F3F46';
        ctx.strokeRect(ax, ay, aw, ah);
      }
      y += 16 * s;
      ctx.font = `500 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#A1A1AA';
      wrapLines(ctx, cfg.sub, W * 0.54).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += 34 * s;
      });

      const ctaY = H - pad * 2.4;
      rr(ctx, pad, ctaY, Math.min(W - pad * 2, 540 * s), 76 * s, 38 * s);
      ctx.fillStyle = '#FAFAFA';
      ctx.fill();
      ctx.font = `800 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'AKSES SEKARANG').slice(0, 28), pad + Math.min(W - pad * 2, 540 * s) / 2, ctaY + 38 * s);
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#71717A';
      ctx.textAlign = 'left';
      ctx.fillText((cfg.brand || 'KAZEPLAY.VERCEL.APP').toUpperCase(), pad, H - pad * 0.95);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return;
    }

    if (mode === 'magazine') {
      // Full-Bleed Vogue Magazine Cover (artwork shines 100% sharp on upper half!)
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(9,13,26,0.28)');
      g.addColorStop(0.42, 'rgba(9,13,26,0.12)');
      g.addColorStop(0.68, 'rgba(9,13,26,0.82)');
      g.addColorStop(1, 'rgba(9,13,26,0.96)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2 * s;
      ctx.strokeRect(pad * 0.55, pad * 0.55, W - pad * 1.1, H - pad * 1.1);

      drawBadge(ctx, cfg.badge, cx, pad * 0.9, acc, s);
      let y = Math.round(H * 0.55);
      const hSz = Math.round((cfg.titleSize || 76) * s * 1.05);
      ctx.font = fontSpec(cfg.font || 'serif', hSz, '900');
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.08);
      });
      rr(ctx, pad, y + 10 * s, 140 * s, 6 * s, 3);
      ctx.fillStyle = acc;
      ctx.fill();
      y += 34 * s;
      ctx.font = `500 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#e2e8f0';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += 38 * s;
      });
      const ctaH = Math.round(76 * s);
      rr(ctx, pad, H - pad - ctaH - 36 * s, W - pad * 2, ctaH, 18 * s);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.font = `800 ${Math.round(27 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = contrastOn(acc);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 40), cx, H - pad - ctaH / 2 - 36 * s);
      ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(cfg.brand, cx, H - pad - 10 * s);
      return;
    }

    if (mode === 'swiss') {
      // Neo-Swiss Asymmetric Editorial Grid (Creative Market 2026 top-seller look)
      ctx.fillStyle = isLight ? `rgba(250,248,244,${Math.max(0.84, op)})` : `rgba(11,15,26,${Math.max(0.84, op)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc;
      ctx.fillRect(0, 0, Math.round(28 * s), H);
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2 * s;
      for (let gx = pad; gx < W; gx += Math.round(210 * s)) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      ctx.font = `900 ${Math.round(190 * s)}px "Playfair Display", Georgia, serif`;
      ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText('27', W - pad * 0.7, pad * 0.5);

      const lx = pad + 26 * s;
      ctx.font = `800 ${Math.round(21 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.textAlign = 'left';
      ctx.fillText(`01 / ${(cfg.badge || 'EDITORIAL').toUpperCase().slice(0, 34)}`, lx, pad + 18 * s);
      let y = pad + 92 * s;
      const hSz = Math.round((cfg.titleSize || 76) * s);
      ctx.font = fontSpec(cfg.font || 'serif', hSz, '900');
      ctx.fillStyle = fg;
      wrapLines(ctx, cfg.title, W - lx - pad).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, lx, y);
        y += Math.round(hSz * 1.1);
      });
      ctx.fillStyle = acc;
      ctx.fillRect(lx, y + 14 * s, 170 * s, 8 * s);
      y += 50 * s;
      ctx.font = `500 ${Math.round(29 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = subCol;
      wrapLines(ctx, cfg.sub, W - lx - pad).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, lx, y);
        y += 42 * s;
      });
      const ctaH = Math.round(78 * s);
      rr(ctx, lx, H - pad - ctaH - 42 * s, W - lx - pad, ctaH, 12 * s);
      ctx.fillStyle = isLight ? '#0f172a' : acc;
      ctx.fill();
      ctx.font = `800 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = isLight ? '#ffffff' : contrastOn(acc);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 42), lx + (W - lx - pad) / 2, H - pad - ctaH / 2 - 42 * s);
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = subCol;
      ctx.fillText(cfg.brand, lx, H - pad - 12 * s);
      return;
    }

    if (mode === 'bento') {
      // Bento 2.0 Asymmetric Modular Grid!
      ctx.fillStyle = isLight ? 'rgba(248,250,252,0.55)' : 'rgba(9,13,26,0.58)';
      ctx.fillRect(0, 0, W, H);
      const cw = W - pad * 2;
      const topH = Math.round(H * 0.44);
      const topY = pad;
      rr(ctx, pad, topY, cw, topH, 30 * s);
      ctx.fillStyle = isLight ? `rgba(255,255,255,${Math.max(0.86, op)})` : `rgba(13,19,35,${Math.max(0.84, op)})`;
      ctx.fill();
      ctx.lineWidth = 3 * s;
      ctx.strokeStyle = acc;
      ctx.stroke();

      let y = topY + 38 * s;
      y += drawBadge(ctx, cfg.badge, cx, y, acc, s) + 26 * s;
      const hSz = Math.round((cfg.titleSize || 68) * s * 0.92);
      ctx.font = fontSpec(cfg.font || 'bold', hSz, '900');
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title, cw - 72 * s).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, cx, y);
        y += Math.round(hSz * 1.1);
      });

      // Middle 3 Bento Feature Tiles split from subtitle bullets
      const parts = String(cfg.sub || 'Desain HD • Siap Edit • Siap Cetak').split(/[•|]/).map((x) => x.trim()).filter(Boolean);
      const tiles = [parts[0] || 'Kualitas Studio HD', parts[1] || 'Edit Cepat di Web', parts[2] || 'Siap Upload & Print'];
      const rowY = topY + topH + 18 * s;
      const rowH = Math.round(H * 0.21);
      const gap = 16 * s;
      const tw = (cw - gap * 2) / 3;
      tiles.forEach((t, i) => {
        const tx = pad + i * (tw + gap);
        rr(ctx, tx, rowY, tw, rowH, 22 * s);
        ctx.fillStyle = i === 1 ? acc : (isLight ? 'rgba(255,255,255,0.92)' : 'rgba(19,27,49,0.92)');
        ctx.fill();
        ctx.lineWidth = 2 * s;
        ctx.strokeStyle = i === 1 ? acc : (isLight ? '#cbd5e1' : 'rgba(255,255,255,0.16)');
        ctx.stroke();
        const tfg = i === 1 ? contrastOn(acc) : fg;
        ctx.font = `900 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = i === 1 ? contrastOn(acc) : acc;
        ctx.textAlign = 'left';
        ctx.fillText(`0${i + 1}`, tx + 22 * s, rowY + 24 * s);
        ctx.font = `700 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = tfg;
        wrapLines(ctx, t, tw - 40 * s).slice(0, 3).forEach((ln, li) => {
          ctx.fillText(ln, tx + 22 * s, rowY + 62 * s + li * 28 * s);
        });
      });

      // Bottom Full-Width Action Bento Tile
      const botY = rowY + rowH + 18 * s;
      const botH = H - botY - pad;
      rr(ctx, pad, botY, cw, botH, 24 * s);
      ctx.fillStyle = isLight ? '#0f172a' : 'rgba(13,19,35,0.92)';
      ctx.fill();
      ctx.strokeStyle = acc;
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.font = `800 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 42), cx, botY + botH * 0.42);
      ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.fillText(cfg.brand, cx, botY + botH * 0.76);
      return;
    }

    if (mode === 'split') {
      // Clean Split Showcase: Top 44% Pure Sharp Artwork + Bottom 56% Crisp Agency Card
      const splitY = Math.round(H * 0.44);
      ctx.fillStyle = isLight ? '#ffffff' : '#0b1120';
      ctx.fillRect(0, splitY, W, H - splitY);
      ctx.fillStyle = acc;
      ctx.fillRect(0, splitY, W, 10 * s);
      let y = splitY + 42 * s;
      ctx.font = `800 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'STUDIO SHOWCASE').toUpperCase(), pad, y);
      y += 38 * s;
      const hSz = Math.round((cfg.titleSize || 66) * s * 0.9);
      ctx.font = fontSpec(cfg.font || 'serif', hSz, '900');
      ctx.fillStyle = isLight ? '#0f172a' : '#ffffff';
      wrapLines(ctx, cfg.title, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.1);
      });
      y += 12 * s;
      ctx.font = `500 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = isLight ? '#475569' : '#cbd5e1';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += 36 * s;
      });
      const ctaH = Math.round(72 * s);
      rr(ctx, pad, H - pad - ctaH - 26 * s, W - pad * 2, ctaH, 16 * s);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.font = `800 ${Math.round(26 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = contrastOn(acc);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 40), cx, H - pad - ctaH / 2 - 26 * s);
      ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = isLight ? '#64748b' : '#94a3b8';
      ctx.fillText(cfg.brand, cx, H - pad * 0.55);
      return;
    }

    if (mode === 'kinetic') {
      // Kinetic Street / Gen-Z Poster (diagonal slashes + highlighted line)
      ctx.fillStyle = 'rgba(9,11,22,0.72)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = acc;
      ctx.beginPath(); ctx.moveTo(W * 0.72, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H * 0.34); ctx.lineTo(W * 0.86, H * 0.34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.lineTo(W * 0.24, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

      let y = pad + 26 * s;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      rr(ctx, pad, y, Math.min(W - pad * 2, 540 * s), 52 * s, 10 * s);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.font = `900 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = contrastOn(acc);
      ctx.fillText((cfg.badge || 'HOT DROP').toUpperCase().slice(0, 34), pad + 20 * s, y + 14 * s);
      y += 96 * s;

      const hSz = Math.round((cfg.titleSize || 80) * s * 1.04);
      ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      const lines = wrapLines(ctx, cfg.title.toUpperCase(), W - pad * 2).slice(0, 3);
      lines.forEach((ln, idx) => {
        if (idx === lines.length - 1) {
          const lw = Math.min(W - pad * 2, ctx.measureText(ln).width + 28 * s);
          rr(ctx, pad - 8 * s, y - 6 * s, lw, hSz * 1.12, 12 * s);
          ctx.fillStyle = acc;
          ctx.fill();
          ctx.fillStyle = contrastOn(acc);
        } else {
          ctx.fillStyle = '#ffffff';
        }
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.16);
      });
      y += 22 * s;
      ctx.font = `600 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#e2e8f0';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += 40 * s;
      });
      const ctaH = Math.round(80 * s);
      rr(ctx, pad, H - pad - ctaH - 38 * s, W - pad * 2, ctaH, 16 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.font = `900 ${Math.round(28 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#090b16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 40), cx, H - pad - ctaH / 2 - 38 * s);
      ctx.font = `700 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(cfg.brand, cx, H - pad - 10 * s);
      return;
    }

    if (mode === 'arch') {
      // Luxury Boutique Arch Print Frame
      const cardW = W - pad * 2, cardH = Math.round(H * 0.78), cardY = Math.round((H - cardH) / 2);
      const archR = Math.round(cardW / 2.2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pad, cardY + archR);
      ctx.arcTo(pad, cardY, pad + cardW / 2, cardY, archR);
      ctx.arcTo(pad + cardW, cardY, pad + cardW, cardY + archR, archR);
      ctx.lineTo(pad + cardW, cardY + cardH);
      ctx.lineTo(pad, cardY + cardH);
      ctx.closePath();
      ctx.fillStyle = isLight ? `rgba(255,253,248,${Math.max(0.88, op)})` : `rgba(11,22,32,${Math.max(0.86, op)})`;
      ctx.fill();
      ctx.lineWidth = 4 * s;
      ctx.strokeStyle = acc;
      ctx.stroke();
      ctx.restore();

      let y = cardY + Math.round(cardH * 0.22);
      y += drawBadge(ctx, cfg.badge, cx, y, acc, s) + 28 * s;
      const hSz = Math.round((cfg.titleSize || 70) * s * 0.94);
      ctx.font = fontSpec('serif', hSz, '800');
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title, cardW - 110 * s).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, cx, y);
        y += Math.round(hSz * 1.12);
      });
      rr(ctx, cx - 60 * s, y + 10 * s, 120 * s, 5 * s, 3);
      ctx.fillStyle = acc;
      ctx.fill();
      y += 38 * s;
      ctx.font = `500 ${Math.round(27 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = subCol;
      wrapLines(ctx, cfg.sub, cardW - 120 * s).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, cx, y);
        y += 38 * s;
      });
      const ctaH = Math.round(70 * s);
      rr(ctx, pad + 56 * s, cardY + cardH - ctaH - 54 * s, cardW - 112 * s, ctaH, 35 * s);
      ctx.fillStyle = acc;
      ctx.fill();
      ctx.font = `800 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = contrastOn(acc);
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 38), cx, cardY + cardH - ctaH / 2 - 54 * s);
      ctx.font = `700 ${Math.round(19 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = subCol;
      ctx.fillText(cfg.brand, cx, cardY + cardH - 22 * s);
      return;
    }

    // fallback: minimal gallery print
    drawEditorialEvent(ctx, W, H, { ...cfg, glassOpacity: Math.max(0.92, op) }, s, logoImg);
  }

  async function renderToCanvas(canvas, cfg) {
    const ratioObj = RATIOS[cfg.ratio || 'feed'] || RATIOS.feed;
    canvas.width = ratioObj.w;
    canvas.height = ratioObj.h;
    const ctx = canvas.getContext('2d');
    const W = ratioObj.w, H = ratioObj.h;
    const s = Math.min(W, H) / 1080;

    const [bgImg, logoImg] = await Promise.all([loadImg(cfg.artwork), loadImg(cfg.logoDataUrl)]);
    drawCoverBg(ctx, bgImg, W, H, Boolean(cfg.light));

    const def = DEFAULTS[cfg.sku] || {};
    const merged = { ...def, ...cfg };
    const arch = merged.archetype || 'editorial_event';

    if (merged.layoutMode && merged.layoutMode !== 'auto') {
      drawAgencyVariant(ctx, W, H, merged, s, logoImg, bgImg);
    } else if (arch === 'worksheet') drawWorksheet(ctx, W, H, merged, s);
    else if (arch === 'cv_ats') drawCvAts(ctx, W, H, merged, s);
    else if (arch === 'budget_planner') drawBudgetPlanner(ctx, W, H, merged, s);
    else if (arch === 'wedding_invite') drawWeddingInvite(ctx, W, H, merged, s);
    else if (arch === 'menu_pricelist') drawMenuPricelist(ctx, W, H, merged, s);
    else if (arch === 'esports_hud') drawEsportsHud(ctx, W, H, merged, s);
    else if (arch === 'commerce_frame') drawCommerceFrame(ctx, W, H, merged, s, logoImg);
    else if (arch === 'thumbnail_creator') drawThumbnailCreator(ctx, W, H, merged, s, logoImg);
    else if (arch === 'proposal_deck') drawProposalDeck(ctx, W, H, merged, s);
    else if (arch === 'sultan_bundle') drawAgencyVariant(ctx, W, H, { ...merged, layoutMode: 'linear_dark' }, s, logoImg, bgImg);
    else drawEditorialEvent(ctx, W, H, merged, s, logoImg, bgImg);

    // Protective Preview Watermark (vanishes automatically for Free Starter & paid orders!)
    if (!cfg.unlocked) {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-0.42);
      ctx.font = `800 ${Math.round(44 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = cfg.light ? 'rgba(15,23,42,0.10)' : 'rgba(255,255,255,0.12)';
      ctx.textAlign = 'center';
      ctx.fillText('KAZEPLAY STUDIO PREVIEW', 0, -Math.round(160 * s));
      ctx.fillText('KAZEPLAY STUDIO PREVIEW', 0, Math.round(180 * s));
      ctx.restore();
    }
  }

  function buildEditableWebsiteHTML(sku, wcfg) {
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const name = esc(wcfg.siteName || 'Kedai Kopi Nusantara');
    const tag = esc(wcfg.tagline || 'Produk berkualitas tinggi — langsung pesan cepat via WhatsApp.');
    const wa = String(wcfg.whatsapp || '6281234567890').replace(/[^0-9]/g, '') || '6281234567890';
    const acc = esc(wcfg.accent || '#0F766E');
    const items = [
      { n: esc(wcfg.item1 || 'Paket Best Seller A'), p: esc(wcfg.price1 || 'Rp 18.000'), b: 'BEST SELLER' },
      { n: esc(wcfg.item2 || 'Paket Favorit B'), p: esc(wcfg.price2 || 'Rp 24.000'), b: 'FAVORIT' },
      { n: esc(wcfg.item3 || 'Paket Komplit Hemat'), p: esc(wcfg.price3 || 'Rp 35.000'), b: 'HEMAT' },
    ];
    if (sku === 'PACK_WEB_LINK_BIO') {
      return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:radial-gradient(circle at 20% 0%,${acc},#090d16 62%);color:#fff;min-height:100vh;padding:40px 16px;text-align:center}.wrap{max-width:450px;margin:0 auto}.av{width:92px;height:92px;border-radius:50%;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;margin:0 auto 14px;border:3px solid rgba(255,255,255,.32);box-shadow:0 16px 36px rgba(0,0,0,.35)}.vb{display:inline-block;background:rgba(255,255,255,.14);font-size:11px;font-weight:800;padding:4px 12px;border-radius:99px;margin-bottom:8px;letter-spacing:.06em}h1{font-size:25px;margin-bottom:6px;font-weight:800}p{font-size:14px;opacity:.88;margin-bottom:24px;line-height:1.5}.lnk{display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.10);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.22);color:#fff;text-decoration:none;padding:16px 18px;border-radius:16px;margin-bottom:12px;font-weight:800;transition:.18s}.lnk:first-of-type{background:${acc};border-color:transparent;box-shadow:0 12px 26px rgba(0,0,0,.28)}.lnk:hover{transform:translateY(-2px)}</style></head>
<body><div class="wrap"><div class="av">${name.charAt(0).toUpperCase()}</div><span class="vb">✓ OFFICIAL VERIFIED LINK</span><h1>${name}</h1><p>${tag}</p>${items.map((it) => `<a class="lnk" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', info ' + it.n)}" target="_blank"><span>${it.n}</span><span style="opacity:.92;font-size:13px;">${it.p} ↗</span></a>`).join('')}</div></body></html>`;
    }
    const dark = sku === 'PACK_WEB_ESPORTS_HUB';
    const bg = dark ? '#090c14' : '#faf8f5';
    const card = dark ? '#121827' : '#ffffff';
    const fg = dark ? '#f8fafc' : '#0f172a';
    const mut = dark ? '#94a3b8' : '#475569';
    const bdr = dark ? 'rgba(255,255,255,.12)' : '#e2e8f0';
    return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:${bg};color:${fg};line-height:1.58}.nav{position:sticky;top:0;background:${dark ? 'rgba(9,12,20,.85)' : 'rgba(250,248,245,.88)'};backdrop-filter:blur(10px);border-bottom:1px solid ${bdr};padding:13px 20px;display:flex;justify-content:space-between;align-items:center}.wrap{max-width:960px;margin:0 auto;padding:26px 18px 72px}.hero{background:linear-gradient(135deg,${dark ? '#1e1028' : '#0f172a'},${acc});color:#fff;border-radius:26px;padding:38px 28px;margin-bottom:20px;box-shadow:0 20px 44px rgba(0,0,0,.16)}.hero h1{font-family:'Playfair Display',Georgia,serif;font-size:clamp(28px,5vw,42px);line-height:1.12;margin:10px 0}.bento{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px}@media(max-width:600px){.bento{grid-template-columns:1fr}}.stat{background:${card};border:1px solid ${bdr};border-radius:16px;padding:15px}.stat b{display:block;font-size:19px;color:${acc}}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.card{background:${card};border:1px solid ${bdr};border-radius:20px;padding:22px;display:flex;flex-direction:column;justify-content:space-between;gap:14px}.tag{display:inline-block;background:${acc}22;color:${acc};font-size:10.5px;font-weight:800;padding:4px 10px;border-radius:99px;margin-bottom:8px}.price{font-size:21px;font-weight:800;color:${acc}}.btn{display:inline-block;background:${acc};color:#fff;text-decoration:none;font-weight:800;padding:12px 18px;border-radius:12px;text-align:center}</style></head>
<body><div class="nav"><strong>${name}</strong><a style="color:${acc};font-weight:800;text-decoration:none;font-size:13px;" href="https://wa.me/${wa}" target="_blank">Chat WA ↗</a></div>
<div class="wrap"><div class="hero"><div style="display:inline-block;background:rgba(255,255,255,.18);padding:4px 12px;border-radius:99px;font-size:11px;font-weight:800;letter-spacing:.08em;">OFFICIAL WEBSITE • INSTANT WHATSAPP</div><h1>${name}</h1><p style="opacity:.92;margin-bottom:18px;max-width:600px;">${tag}</p><a class="btn" style="background:#fff;color:${acc};" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya tertarik info & pemesanan!')}" target="_blank">Hubungi via WhatsApp ↗</a></div>
<div class="bento"><div class="stat"><b>4.9 / 5.0 ★</b><small style="color:${mut}">Dipercaya Pelanggan</small></div><div class="stat"><b>Fast Response</b><small style="color:${mut}">Order Otomatis ke WA</small></div><div class="stat"><b>100% Resmi</b><small style="color:${mut}">Siap Melayani Tiap Hari</small></div></div>
<div class="grid">${items.map((it) => `<div class="card"><div><span class="tag">${it.b}</span><h3 style="margin-bottom:5px;">${it.n}</h3><p style="font-size:13.5px;color:${mut};">Kualitas terbaik, siap pesan langsung tanpa antre lewat WhatsApp.</p></div><div><div class="price" style="margin-bottom:10px;">${it.p}</div><a class="btn" style="display:block;" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya mau pesan ' + it.n)}" target="_blank">Pesan via WA ↗</a></div></div>`).join('')}</div></div></body></html>`;
  }

  const ARCHETYPE_UI = {
    cv_ats: {
      ratios: [
        { id: 'poster', label: '📄 Dokumen CV A4 (Siap Lamar)' },
        { id: 'ppt', label: '💼 Slide Portfolio (16:9)' },
        { id: 'story', label: '📱 Kartu Profil HP (9:16)' },
        { id: 'feed', label: '🖼️ Ringkasan CV (1:1)' },
      ],
      labels: { badge: 'Status / Header CV', title: 'Nama Lengkap & Gelar', sub: 'Posisi | Email | WA | Kota', cta: 'Status Ketersediaan Kerja', brand: 'Link LinkedIn / Portfolio' },
      defaultExport: 'pdf',
    },
    worksheet: {
      ratios: [
        { id: 'poster', label: '📄 Lembar Cetak A4 (PAUD/TK)' },
        { id: 'feed', label: '🎴 Kartu Flashcard (1:1)' },
        { id: 'ppt', label: '📊 Slide Mengajar (16:9)' },
        { id: 'story', label: '📱 Latihan di HP (9:16)' },
      ],
      labels: { badge: 'Kategori Lembar Kerja', title: 'Judul Aktivitas Anak', sub: 'Instruksi Untuk Anak / Bunda', cta: 'Pesan Pujian / Kolom Nilai', brand: 'Nama PAUD / TK / Pengajar' },
      defaultExport: 'pdf',
    },
    budget_planner: {
      ratios: [
        { id: 'poster', label: '📄 Planner Cetak A4' },
        { id: 'story', label: '📱 Tracker HP (9:16)' },
        { id: 'ppt', label: '📊 Dashboard Bulanan (16:9)' },
        { id: 'feed', label: '🖼️ Ringkasan Budget (1:1)' },
      ],
      labels: { badge: 'Judul / Periode Planner', title: 'Nama Rencana Keuangan', sub: 'Pemasukan | Pengeluaran | Tabungan', cta: 'Target Tabungan / Dana Darurat', brand: 'Catatan / Nama Pemilik' },
      defaultExport: 'pdf',
    },
    wedding_invite: {
      ratios: [
        { id: 'story', label: '📱 Undangan WA / Story (9:16)' },
        { id: 'poster', label: '💌 Kartu Cetak A4 (3:4)' },
        { id: 'feed', label: '🖼️ Save The Date (1:1)' },
        { id: 'ppt', label: '🖥️ Layar Resepsi (16:9)' },
      ],
      labels: { badge: 'Tajuk Acara / Undangan', title: 'Nama Mempelai / Yang Beracara', sub: 'Tanggal • Jam • Nama Lokasi', cta: 'Teks Tombol RSVP / Info', brand: 'Nama Keluarga / Penyelenggara' },
      defaultExport: 'png',
    },
    menu_pricelist: {
      ratios: [
        { id: 'poster', label: '📄 Menu / Pricelist A4' },
        { id: 'feed', label: '🖼️ Katalog IG Feed (1:1)' },
        { id: 'story', label: '📱 Menu IG Story (9:16)' },
        { id: 'ppt', label: '🖥️ Display TV / Kasir (16:9)' },
      ],
      labels: { badge: 'Kategori Menu / Layanan', title: 'Nama Toko / Usaha', sub: 'Daftar Item | Harga (pisahkan dengan •)', cta: 'Cara Order / Nomor WA', brand: 'Jam Buka / Instagram Toko' },
      defaultExport: 'pdf',
    },
    thumbnail_creator: {
      ratios: [
        { id: 'ppt', label: '🎬 YouTube Thumbnail (16:9)' },
        { id: 'story', label: '📱 Cover TikTok / Reels (9:16)' },
        { id: 'feed', label: '🖼️ Cover IG Feed (1:1)' },
        { id: 'poster', label: '📄 Poster Promo (3:4)' },
      ],
      labels: { badge: 'Stiker Hook / Viral Atas', title: 'Judul Besar Thumbnail (High-CTR)', sub: 'Sub-Hook Penarik Klik', cta: 'Ajakan Tonton / Episode', brand: 'Nama Channel / Kualitas' },
      defaultExport: 'jpg',
    },
    proposal_deck: {
      ratios: [
        { id: 'ppt', label: '📊 Slide Presentasi (16:9)' },
        { id: 'poster', label: '📄 Dokumen Cetak A4' },
        { id: 'feed', label: '🖼️ Ringkasan IG (1:1)' },
        { id: 'story', label: '📱 Story Presentasi (9:16)' },
      ],
      labels: { badge: 'Header / Nama Program', title: 'Judul Deck / Proposal / Acara', sub: '3 Poin Utama (pisahkan dengan •)', cta: 'Penanggung Jawab / Kontak', brand: 'Instansi / Kampus / Organisasi' },
      defaultExport: 'pdf',
    },
    commerce_frame: {
      ratios: [
        { id: 'feed', label: '🛒 Bingkai Shopee / Tokped (1:1)' },
        { id: 'story', label: '📱 Overlay TikTok Live (9:16)' },
        { id: 'ppt', label: '🖥️ Banner Toko (16:9)' },
        { id: 'poster', label: '📄 Katalog Promo A4' },
      ],
      labels: { badge: 'Pita Promo Atas (Gratis Ongkir)', title: 'Teks Diskon Utama', sub: 'Detail Promo / Voucher / COD', cta: 'Tombol Checkout / Keranjang', brand: 'Nama Toko / Garansi' },
      defaultExport: 'jpg',
    },
    esports_hud: {
      ratios: [
        { id: 'feed', label: '🎮 Poster Turnamen (1:1)' },
        { id: 'story', label: '📱 Story Pendaftaran (9:16)' },
        { id: 'poster', label: '📄 Poster Cetak A4' },
        { id: 'ppt', label: '🖥️ Overlay Live Stream (16:9)' },
      ],
      labels: { badge: 'Nama Game / Status Pendaftaran', title: 'Nama Turnamen Esports', sub: 'Prize Pool | Kuota Tim | Biaya Daftar', cta: 'Info Daftar & Nomor WA Panitia', brand: 'Penyelenggara / Info Live' },
      defaultExport: 'png',
    },
    sultan_bundle: {
      ratios: [
        { id: 'feed', label: '🔥 Katalog Promo (1:1)' },
        { id: 'story', label: '📱 Story Promo (9:16)' },
        { id: 'poster', label: '📄 Brosur Cetak A4' },
        { id: 'ppt', label: '📊 Slide Penawaran (16:9)' },
      ],
      labels: { badge: 'Label Paket Bundel', title: 'Judul Penawaran Utama', sub: '4 Fitur Unggulan (pisahkan dengan •)', cta: 'Harga Promo & CTA', brand: 'Nama Studio / Kontak' },
      defaultExport: 'png',
    },
    editorial_event: {
      ratios: [
        { id: 'feed', label: '🖼️ IG Feed (1:1)' },
        { id: 'story', label: '📱 IG Story / TikTok (9:16)' },
        { id: 'poster', label: '📄 Poster Cetak A4 (3:4)' },
        { id: 'ppt', label: '📊 Slide Acara (16:9)' },
      ],
      labels: { badge: 'Label / Nama Event', title: 'Judul Utama (bisa Enter)', sub: 'Detail Promo / Jadwal (pisahkan •)', cta: 'Tombol CTA / Harga / Kontak', brand: 'Nama Brand / IG / Instansi' },
      defaultExport: 'png',
    },
  };

  // Pure-JS 100% standards-compliant PDF 1.4 generator (Zero CDN!) — embeds high-res JPEG into exact print page size!
  function canvasToPdfBlob(canvas) {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const b64 = dataUrl.split(',')[1];
    const binStr = atob(b64);
    const imgBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) imgBytes[i] = binStr.charCodeAt(i);

    // Map canvas pixel ratio cleanly into PDF points (A4 width = 595.28pt, or widescreen 842pt)
    const ptW = canvas.width >= canvas.height ? 842 : 595.28;
    const ptH = Math.round((ptW * canvas.height / canvas.width) * 100) / 100;

    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0];
    let pos = 0;
    const pushStr = (s) => { const u = enc.encode(s); chunks.push(u); pos += u.length; };
    const pushBytes = (u) => { chunks.push(u); pos += u.length; };
    const startObj = (n) => { offsets[n] = pos; pushStr(`${n} 0 obj\n`); };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
    startObj(1); pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    startObj(2); pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    startObj(3); pushStr(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
    startObj(4);
    pushStr(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');
    const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
    startObj(5); pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

    const xrefPos = pos;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  // Export crisp SVG container (opens directly in Canva, Figma, Illustrator, CorelDraw!)
  function canvasToSvgBlob(canvas, title) {
    const dataUrl = canvas.toDataURL('image/png');
    const safeTitle = String(title || 'KazePlay Design').replace(/[<>&"]/g, '');
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">\n  <title>${safeTitle}</title>\n  <image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}" preserveAspectRatio="xMidYMid slice"/>\n</svg>`;
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  // Export Printable / Word-Compatible HTML Doc (great for CV ATS & Worksheets!)
  function canvasToDocHtmlBlob(canvas, title) {
    const dataUrl = canvas.toDataURL('image/png');
    const safeTitle = String(title || 'KazePlay Document').replace(/[<>&"]/g, '');
    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>${safeTitle}</title><style>@page{margin:0}body{margin:0;background:#fff;display:flex;justify-content:center;align-items:center}img{width:100%;max-width:210mm;height:auto;display:block}</style></head><body><img src="${dataUrl}" alt="${safeTitle}"/></body></html>`;
    return new Blob([html], { type: 'text/html;charset=utf-8' });
  }

  return { DEFAULTS, RATIOS, ARTWORKS, ARCHETYPE_UI, renderToCanvas, buildEditableWebsiteHTML, canvasToPdfBlob, canvasToSvgBlob, canvasToDocHtmlBlob };
})();
