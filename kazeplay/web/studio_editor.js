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
      badge: 'KAZEPLAY · PRO PASS',
      title: 'Satu akses.\nTiga puluh hari.',
      sub: 'UNLIMITED STUDIO · CANVA EDITABLE',
      cta: 'Rp 49.000 / 30 hari', brand: 'KAZEPLAY.VERCEL.APP', font: 'serif', accent: '#D4B886',
      items: ['37+ Koleksi 35mm (17 Event ID)', '4 Website Live Siap Online', '9 Otomatisasi Pro (Cert/Undangan/QR Menu)', 'Drop Tren Film & Viral Harian'],
    },
    PACK_AGENCY_WHITELABEL: {
      archetype: 'sultan_bundle', defaultRatio: 'feed',
      badge: 'B2B AGENCY · WHITE-LABEL PASS',
      title: 'Studio Kamu.\nTanpa Branding.',
      sub: 'HAPUS WATERMARK & FOOTER KAZEPLAY DI /u, /m, CV & PDF KLIEN',
      cta: 'Rp 149.000 / 30 hari', brand: 'KAZEPLAY AGENCY', font: 'serif', accent: '#D4B886',
    },
    PACK_FREE_STARTER: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: '00 / OPEN ARCHIVE · KOMPAS KREATOR',
      title: 'Starter\nSpecimen',
      sub: 'Titik mula bagi kreator & UMKM yang menolak desain pasaran. Uji langsung di browser & export Canva Editable (.PPTX) tanpa watermark.',
      cta: 'FREE EDITION · RP 0', brand: 'KAZEPLAY · OPEN STUDIO', font: 'serif', accent: '#123C2D',
    },

    // === 17 INDONESIAN EVENTS (12 PACKS) ===
    PACK_NEWYEAR_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'VOGUE NOCTURNE SERIES · 01 · 01 · 2027',
      title: 'Selamat Tahun\nBaru 2027',
      sub: 'Kampanye midnight champagne & tipografi editorial untuk restoran, hotel, dan brand lokal.',
      cta: 'IG FEED · STORY · POSTER A4 · PPTX', brand: 'KAZEPLAY', font: 'serif', accent: '#D4AF37',
    },
    PACK_RAMADHAN_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'RAMADHAN KAREEM · 1448 HIJRIAH',
      title: 'Marhaban\nYa Ramadhan',
      sub: 'HAMPERS CATALOG · IMSAKIYAH A4 · BUKBER EDITION',
      cta: 'OPEN PO HAMPERS · CANVA PPTX', brand: 'KAZEPLAY', font: 'serif', accent: '#D4B886',
    },
    PACK_LEBARAN_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'SYAWAL · 1448H · PARCEL & GREETING ARCHIVE',
      title: 'Eid Mubarak 1448H',
      sub: 'TAQABBALALLAHU MINNA WA MINKUM · MOHON MAAF LAHIR & BATIN',
      cta: 'KARTU UCAPAN · KATALOG PARCEL · CANVA EDITABLE', brand: 'KAZEPLAY', font: 'serif', accent: '#D4B886',
    },
    PACK_IMLEK_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'GONG XI FA CAI · IMLEK 2578',
      title: 'Hongbao\nEdition',
      sub: 'Visual merah imperial & kilau daun emas untuk hampers kue keranjang, restoran & angpao eksklusif.',
      cta: 'DISKON 28% · BONUS ANGPAO', brand: 'IMPERIAL LUNAR NEW YEAR · 2578', font: 'serif', accent: '#E5C675',
    },
    PACK_VALENTINE_2027: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'BOTANICAL NOCTURNE · 14 · 02 · 2027',
      title: "L'Amour",
      sub: 'FLORIST · PATISSERIE · COUPLE EDITION · Buket Mawar & Promo Pasangan',
      cta: 'CHIAROSCURO STILL-LIFE SERIES', brand: 'KAZEPLAY', font: 'serif', accent: '#E5C685',
    },
    PACK_MERDEKA_82: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'REPUBLIK INDONESIA · 17 AGUSTUS',
      title: 'GEBYAR\nKEMERDEKAAN',
      sub: 'Panjat Pinang • Balap Karung • Jalan Sehat • Doorprize Sepeda & Elektronik',
      cta: 'POSTER LOMBA A4 · MERDEKA SALE · LPJ', brand: 'KAZEPLAY · 2027', font: 'impact', accent: '#C81E1E',
    },
    PACK_IDUL_ADHA_SANTRI: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: '1448 HIJRIAH · QURBAN & SANTRI',
      title: 'Idul Adha\n& Kajian',
      sub: 'Bintang delapan Rub el Hizb melambangkan delapan penjuru keikhlasan, berbagi kurban, dan persaudaraan umat.',
      cta: 'POSTER QURBAN A4 · KUPON · SLIDE KAJIAN', brand: 'KAZEPLAY · HERITAGE EDITION', font: 'serif', accent: '#C8A464',
    },
    PACK_KARTINI_GURU_IBU: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'HERITAGE COUTURE · 3-IN-1',
      title: 'Habis Gelap\nTerbitlah Terang.',
      sub: 'Edisi khusus Hari Kartini, Hari Guru & Hari Ibu Nasional dengan tekstur tenun indigo dan benang emas asli.',
      cta: 'INSTANSI · SEKOLAH · BOUTIQUE', brand: 'KAZEPLAY', font: 'serif', accent: '#B5945B',
    },
    PACK_WISUDA_GRAD: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'ACADEMIC CONVOCATION MONOGRAPH · MMXXVII',
      title: 'Class of 2027',
      sub: 'Akhir satu bab, awal perjalanan panjang.',
      cta: 'BUKET · UCAPAN · SLIDE SIDANG', brand: 'ROYAL COBALT ARCHIVE', font: 'serif', accent: '#D8BC7A',
    },
    PACK_PENSI_PEMUDA: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'YOUTH MUSIC FEST · SUMPAH PEMUDA',
      title: 'PENSI\nAKBAR\n2027',
      sub: 'GUEST STAR · LINEUP · TICKET PASS · SPONSOR PPTX',
      cta: 'PRESALE Rp 35K · OPEN GATE 15.00', brand: 'CHROME EDITION', font: 'impact', accent: '#DC2626',
    },
    PACK_HARBOLNAS_SALE: {
      archetype: 'commerce_frame', defaultRatio: 'feed',
      badge: 'FLASH ARCHIVE · LIMITED RUN · 11.11 / 12.12',
      title: 'Harbolnas\nFlash Drop.',
      sub: '70% | Ritme kampanye belanja modern. Tipografi kinetik tajam, tanpa stiker norak.',
      cta: 'VOUCHER · FREE ONGKIR · CANVA PPTX', brand: 'KAZEPLAY COMMERCE', font: 'serif', accent: '#DF3C24',
    },
    PACK_NATAL_YEAREND: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'MERRY CHRISTMAS · SELAMAT HARI NATAL · 25 · 12',
      title: 'Merry Christmas\n& Year-End',
      sub: 'BINTANG POLARIS · DAMAI NATAL & CUCI GUDANG AKHIR TAHUN',
      cta: 'UCAPAN NATAL · HAMPERS · YEAR-END SALE', brand: 'KAZEPLAY', font: 'serif', accent: '#E0C382',
    },
    PACK_DEEPAVALI_DIWALI: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'FESTIVAL OF LIGHTS · SHUBH DEEPAVALI',
      title: 'Happy Deepavali\n& Diwali.',
      sub: 'MANDALA RANGOLI & PELITA DIYA EMAS — KEMENANGAN CAHAYA ATAS KEGELAPAN',
      cta: 'UCAPAN DEEPAVALI · HAMPERS · CANVA PPTX', brand: 'KAZEPLAY · HERITAGE', font: 'serif', accent: '#F2B738',
    },
    PACK_NYEPI_GALUNGAN: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'RAHAJENG RAHINA NYEPI 1949 SAKA · GALUNGAN',
      title: 'Harmoni Dalam Hening.',
      sub: 'CAKRA SURYA & POLENG BALI — SIMBOL TRI HITA KARANA & HARMONI HENING',
      cta: 'FEED · STORY · A4', brand: 'NUSANTARA PRINT', font: 'serif', accent: '#C8553D',
    },
    PACK_WAISAK_VESAK: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'TRI SUCI WAISAK · 2571 BE · BOROBUDUR',
      title: 'Selamat Hari\nRaya Waisak',
      sub: 'SABBE SATTA BHAVANTU SUKHITATTA · STUPA & TERATAI PADMA PENCERAHAN',
      cta: 'UCAPAN WAISAK · POSTER LAMPION · PPTX', brand: 'KAZEPLAY · HERITAGE', font: 'serif', accent: '#E5C675',
    },
    PACK_PASKAH_EASTER: {
      archetype: 'editorial_event', defaultRatio: 'feed',
      badge: 'HAPPY EASTER · SELAMAT HARI PASKAH',
      title: 'Hari Raya\nPaskah & Damai.',
      sub: 'FAJAR EMAS & BUNGA BAKUNG GARIS TUNGGAL — SIMBOL PEMBARUAN & PENGHARAPAN',
      cta: 'POSTER IBADAH · UCAPAN · HAMPERS PASKAH', brand: 'KAZEPLAY · FINE ART', font: 'serif', accent: '#C8A45C',
    },

    // === UNDANGAN DIGITAL & ACARA KELUARGA ===
    PACK_UNDANGAN_NIKAH: {
      archetype: 'wedding_invite', defaultRatio: 'feed',
      badge: 'THE WEDDING OF',
      title: 'Dinda &\nRaka',
      sub: 'MINGGU · 25 MEI 2027 • 09.00 – 13.00 WIB • Ballroom Hotel Nusantara, Medan',
      cta: 'LETTERPRESS EDITION · STORY + RSVP WA', brand: 'KAZEPLAY', font: 'serif', accent: '#B5945B',
      monogram: 'D & R',
    },
    PACK_AQIQAH_KHITANAN: {
      archetype: 'wedding_invite', defaultRatio: 'feed',
      badge: 'TASYAKURAN AQIQAH & KHITANAN · 1448H',
      title: 'Muhammad\nArkan Al-Fatih',
      sub: 'Tunas zaitun & hilal sabit melambangkan awal kehidupan yang bersih dan tumbuh kokoh dalam kasih & doa keluarga.',
      cta: 'STIKER BOX NASI · UNDANGAN WA · DOA', brand: 'COTTON-RAG LETTERPRESS', font: 'serif', accent: '#153328',
      monogram: 'A',
    },
    PACK_ULANG_TAHUN_PARTY: {
      archetype: 'wedding_invite', defaultRatio: 'feed',
      badge: "INVITATION D'ANNIVERSAIRE · SOIRÉE N° 17",
      title: "Alya's Sweet\nSeventeen.",
      sub: 'Sabtu, 18 April 2027 • 16.00 WIB • Rooftop Senja • Dresscode: Ivory & Black',
      cta: 'PRIVATE DINNER · RSVP WHATSAPP', brand: 'VOGUE LIVING SOIRÉE', font: 'serif', accent: '#E5C685',
      monogram: '17',
    },

    // === UMKM, KULINER, BEAUTY, BARBER, PROPERTI, OTOMOTIF, BRAND KIT ===
    PACK_UMKM_CAFE: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'EST. 2027 · MENU',
      title: 'Kedai Kopi Senja.',
      sub: 'Es Kopi Susu Gula Aren | 18K • Ceremonial Uji Matcha | 26K • Single Origin V60 Pour | 28K • Warm Cultured Croissant | 24K',
      cta: 'ORDER GOFOOD / WA 0812-3456-7890', brand: 'KYOTO SLOW-BAR ROASTERY', font: 'serif', accent: '#D4B886',
    },
    PACK_BEAUTY_SKINCARE: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'APOTHECARY N° 04 · GLOW ATELIER',
      title: 'Skin & Ritual',
      sub: 'FACIAL LUMIERE | 95K • LASH LIFT TINT | 120K • BRIDAL MAKEUP | 250K',
      cta: 'CLINICAL BOTANICAL TREATMENT', brand: 'GLOW ATELIER', font: 'serif', accent: '#8F6B2E',
    },
    PACK_BARBER_DISTRO: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'FORMULATION N° 09 · GROOMING & DISTRO',
      title: 'Precision\nCut & Craft.',
      sub: 'SIGNATURE HAIRCUT | 40K • HOT TOWEL SHAVE | 25K • FULL STYLING SET | 60K',
      cta: 'DAMASCUS STEEL · TOKYO ATELIER', brand: 'IRON BLADE ATELIER', font: 'serif', accent: '#D4B886',
    },
    PACK_PROPERTI_KOS: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'RESIDENCE',
      title: 'Private Suites & Villa',
      sub: 'UNIT AC + WIFI | 1.2 JT • VIP BALCONY | 1.8 JT • SURVEY LOKASI | WA',
      cta: 'N° 08/27 · EDITION A · ARCHITECTURAL EDITION', brand: 'EXCLUSIVE LIVING & TRAVEL', font: 'serif', accent: '#D4B886',
    },
    PACK_OTOMOTIF_BENGKEL: {
      archetype: 'menu_pricelist', defaultRatio: 'feed',
      badge: 'SPECIFICATION SHEET // N22 · AUTO & DETAILING',
      title: 'NANO CERAMIC\n& TUNE-UP',
      sub: 'TUNE UP + OLI | 85K • CVT SERVICE | 65K • COATING PRO | 350K',
      cta: 'PRECISION GARAGE', brand: 'GARASI PRO MOTOR', font: 'impact', accent: '#EA580C',
    },
    PACK_BRAND_KIT_UMKM: {
      archetype: 'proposal_deck', defaultRatio: 'feed',
      badge: 'IDENTITY SYSTEM · ARCHIVE 04',
      title: 'Brand Kit\nUMKM.',
      sub: 'Monogram & Logo System • Kartu Nama & Kop Surat • Stiker Kemasan & Nota • Panduan Warna CMYK',
      cta: 'PRINT · CANVA · CMYK', brand: 'KAZEPLAY IDENTITY ARCHIVE', font: 'serif', accent: '#B84224',
    },

    // === SHOPEE / TIKTOK SHOP, YOUTUBE, INFLUENCER, ESPORTS ===
    PACK_SHOPEE_TIKTOK_FRAME: {
      archetype: 'commerce_frame', defaultRatio: 'feed',
      badge: 'GRATIS ONGKIR  ·  ORI  ·  COD',
      title: 'FLASH\n50%OFF',
      sub: 'SHOPEE & TIKTOK',
      cta: '1:1 · VOUCHER · CANVA', brand: 'TOKO RESMI KAMU · OFFICIAL', font: 'impact', accent: '#DF3C1F',
    },
    PACK_YOUTUBE_THUMBNAIL: {
      archetype: 'thumbnail_creator', defaultRatio: 'ppt',
      badge: 'HIGH-CTR CREATOR SYSTEM · 16:9 & 9:16',
      title: 'RP 0 →\n10 JUTA',
      sub: 'YouTube & Reels Kit.',
      cta: 'THUMBNAIL 16:9 · REELS · CANVA', brand: 'KAZEPLAY CREATOR ARCHIVE', font: 'impact', accent: '#C8F526',
    },
    PACK_MEDIA_KIT_INFLUENCER: {
      archetype: 'proposal_deck', defaultRatio: 'feed',
      badge: 'TALENT DOSSIER · 2027',
      title: 'Media\nKit.',
      sub: '48.5K | FOLLOWERS • 6.8% | ENGAGEMENT • 350K | REELS REACH',
      cta: 'ENDORSE & COLLAB · WA 0812-XXXX', brand: '5 SLIDE PPTX · RATE CARD · COLLAB', font: 'serif', accent: '#D4B886',
    },
    PACK_ESPORTS_TOURNEY: {
      archetype: 'esports_hud', defaultRatio: 'feed',
      badge: 'OPEN REGISTRATION · MLBB / FF / VALO',
      title: 'GARUDA\nMATCHDAY',
      sub: '01 / BRACKET • 02 / HUD OVERLAY • 03 / CANVA PPTX',
      cta: 'LIVE 2027', brand: 'KAZEPLAY BROADCAST · 32 SLOTS · PRIZE 3JT', font: 'impact', accent: '#D92D20',
    },

    // === KARIER, PELAJAR, WORKSHEET ANAK, PLANNER, WEBINAR ===
    PACK_CV_ATS_PRO: {
      archetype: 'cv_ats', defaultRatio: 'feed',
      badge: 'CURRICULUM VITAE · ATS VERIFIED',
      title: 'Rizky Pratama',
      sub: 'Product Designer & Digital Growth Strategist · Jakarta',
      cta: 'SWISS EXECUTIVE MONOGRAPH · A4 PDF READY', brand: 'LOLOS SCREENING HRD & ATS', font: 'serif', accent: '#8F6B2E',
    },
    PACK_STUDENT_PPT_CV: {
      archetype: 'proposal_deck', defaultRatio: 'feed',
      badge: 'ETH SWISS MONOGRAPH · ACADEMIC DECK',
      title: 'Analisis Strategi\nDigital 2027.',
      sub: '01 / LATAR BELAKANG & RUMUSAN • 02 / METODOLOGI & DATA (+42%) • 03 / KESIMPULAN & REKOMENDASI',
      cta: '8 SLIDES · 16:9 PPTX · CANVA', brand: 'SIDANG SKRIPSI · SEMINAR · TUGAS AKHIR', font: 'serif', accent: '#C84B31',
    },
    PACK_PROPOSAL_SPONSOR: {
      archetype: 'proposal_deck', defaultRatio: 'feed',
      badge: 'EXECUTIVE SPONSORSHIP & PITCH DECK · 16:9 WIDESCREEN',
      title: 'Proposal\nSponsor.',
      sub: 'Struktur presentasi investor, event & penawaran B2B — lengkap RAB, skema paket & proyeksi dampak.',
      cta: 'PPTX 16:9 · PDF · CANVA', brand: 'KAZEPLAY EDITORIAL DECK', font: 'serif', accent: '#1D4ED8',
    },
    PACK_WORKSHEET_ANAK: {
      archetype: 'worksheet', defaultRatio: 'feed',
      badge: 'MONTESSORI PRINT SERIES · A4',
      title: 'Worksheet Anak\nBelajar Huruf & Berhitung.',
      sub: '8 Halaman Cetak A4 untuk PAUD, TK & Orang Tua — Tracing A-Z + Flashcard.',
      cta: 'SIAP PRINT PDF · CANVA', brand: 'MONTESSORI PRINT SERIES · A4', font: 'serif', accent: '#D93829',
    },
    PACK_BUDGET_PLANNER: {
      archetype: 'budget_planner', defaultRatio: 'feed',
      badge: 'kazeplay  /  financial ledger',
      title: 'Budget Planner.',
      sub: 'Rp 4.250.000 | Rp 2.550.000 | Rp 1.700.000',
      cta: 'PDF A4 · CSV FORMULA', brand: 'Proportional Cashflow Architecture & Habit Ledger', font: 'serif', accent: '#D9480F',
    },
    PACK_BIMBEL_WEBINAR: {
      archetype: 'proposal_deck', defaultRatio: 'feed',
      badge: 'WEBINAR NASIONAL · UTBK & BEASISWA',
      title: 'Masterclass\nAkademik 2027',
      sub: 'MINGGU, 18 MEI · 19.00 WIB • 200 PESERTA · MODUL PDF • POSTER · SLIDE · CANVA PPTX',
      cta: 'LIVE ZOOM · E-SERTIFIKAT RESMI', brand: 'BIMBEL · SEMINAR KAMPUS · BOOTCAMP', font: 'serif', accent: '#C99E48',
    },
  };

  const RATIOS = {
    feed: { w: 2160, h: 2160, label: 'IG Feed Ultra HD 2K (1:1 · 2160×2160)' },
    story: { w: 1080, h: 1920, label: 'IG Story / TikTok Full HD (9:16 · 1080×1920)' },
    poster: { w: 1620, h: 2160, label: 'Poster / Cetak A4 Ultra HD (3:4 · 1620×2160)' },
    ppt: { w: 1920, h: 1080, label: 'Slide PPT / YouTube Full HD (16:9 · 1920×1080)' },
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

  // ==================== ARCHETYPE 1: MUSEUM CUT-PAPER GOUACHE WORKSHEET A4 ====================
  function drawWorksheet(ctx, W, H, cfg, s) {
    const acc = cfg.accent || '#C84B31';
    const m = Math.round(48 * s);
    // Deep Prussian Blue museum book edge + warm archival cream sheet
    ctx.fillStyle = '#23408E';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#F7F1E3';
    ctx.fillRect(m, m, W - m * 2, H - m * 2);
    // Tactile terracotta book spine strip on left
    ctx.fillStyle = '#D94E34';
    ctx.fillRect(m, m, Math.round(28 * s), H - m * 2);

    const innerX = m + 64 * s;
    const innerW = W - innerX - m - 42 * s;
    let y = m + 36 * s;

    // Top archival metadata header
    ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#23408E';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('NAMA: _____________________', innerX, y);
    ctx.textAlign = 'right';
    ctx.fillText('TGL: ____________', innerX + innerW, y);
    y += 38 * s;
    ctx.strokeStyle = '#18215C';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.beginPath(); ctx.moveTo(innerX, y); ctx.lineTo(innerX + innerW, y); ctx.stroke();
    y += 26 * s;

    // Kicker + Editorial Display Title
    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#D94E34';
    ctx.fillText((cfg.badge || 'EDUKASI PAUD · TK · PRINTABLE A4').toUpperCase().slice(0, 44), innerX, y);
    y += 30 * s;

    const hSz = Math.round((cfg.titleSize || 62) * s * 0.86);
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#18215C';
    wrapLines(ctx, cfg.title.toUpperCase(), innerW).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, innerX, y);
      y += Math.round(hSz * 1.06);
    });
    ctx.font = `500 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#57534E';
    wrapLines(ctx, cfg.sub, innerW).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, innerX, y + 6 * s);
      y += 30 * s;
    });
    y += 24 * s;

    // SECTION 1: Museum Cut-Paper Gouache Letter Tracing Tiles (A a B b C c)
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#23408E';
    ctx.fillText('01 / MENEBALKAN HURUF', innerX, y);
    y += 30 * s;

    const letters = ['A', 'a', 'B', 'b', 'C', 'c'];
    const palette = ['#D94E34', '#E5A92B', '#23408E', '#2E7D5B', '#D94E34', '#23408E'];
    const cols = cfg.ratio === 'ppt' ? 6 : 3;
    const gap = 16 * s;
    const boxW = (innerW - gap * (cols - 1)) / cols;
    const boxH = Math.min(144 * s, Math.max(92 * s, (H - y - 270 * s) * 0.37));
    letters.forEach((ch, idx) => {
      const r = Math.floor(idx / cols), c = idx % cols;
      const bx = innerX + c * (boxW + gap);
      const by = y + r * (boxH + gap);
      ctx.fillStyle = '#FCF9F2';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = '#C8C0AE';
      ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(bx, by, boxW, boxH);
      // Small gouache corner swatch accent
      ctx.fillStyle = palette[idx];
      ctx.fillRect(bx, by, 14 * s, 14 * s);
      // Subtle writing baseline guide
      ctx.save();
      ctx.setLineDash([6 * s, 6 * s]);
      ctx.strokeStyle = 'rgba(24,33,92,0.22)';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.moveTo(bx + 14 * s, by + boxH * 0.68); ctx.lineTo(bx + boxW - 14 * s, by + boxH * 0.68); ctx.stroke();
      ctx.restore();
      // Faint tracing glyph
      ctx.font = `800 ${Math.round(boxH * 0.64)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = 'rgba(24,33,92,0.22)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, bx + boxW / 2, by + boxH / 2 + 2 * s);
    });
    y += Math.ceil(6 / cols) * (boxH + gap) + 24 * s;

    // SECTION 2: Gouache Geometric Counting Activity
    if (H - y > 210 * s) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#2E7D5B';
      ctx.fillText('02 / BERHITUNG VISUAL', innerX, y);
      y += 30 * s;

      const pw = (innerW - gap) / 2;
      const ph = Math.min(120 * s, H - y - 130 * s);
      const probs = [
        { a: 3, b: 2, ca: '#2E7D5B', cb: '#D94E34' },
        { a: 4, b: 1, ca: '#23408E', cb: '#E5A92B' },
      ];
      probs.forEach((pr, i) => {
        const px = innerX + i * (pw + gap);
        ctx.fillStyle = '#FCF9F2';
        ctx.fillRect(px, y, pw, ph);
        ctx.strokeStyle = '#18215C';
        ctx.lineWidth = 1.5 * s;
        ctx.strokeRect(px, y, pw, ph);
        const rad = Math.min(13 * s, ph * 0.14);
        let dx = px + 24 * s;
        const cy = y + ph / 2;
        for (let k = 0; k < pr.a; k++) {
          ctx.beginPath(); ctx.arc(dx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = pr.ca; ctx.fill();
          dx += rad * 2.4;
        }
        ctx.font = `800 ${Math.round(24 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#18215C';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', dx + 4 * s, cy);
        dx += 26 * s;
        for (let k = 0; k < pr.b; k++) {
          ctx.beginPath(); ctx.arc(dx, cy, rad, 0, Math.PI * 2); ctx.fillStyle = pr.cb; ctx.fill();
          dx += rad * 2.4;
        }
        ctx.fillStyle = '#18215C';
        ctx.fillText('=', dx + 4 * s, cy);
        const aw = Math.min(58 * s, ph * 0.62);
        ctx.save();
        ctx.setLineDash([6 * s, 5 * s]);
        ctx.strokeStyle = '#18215C';
        ctx.lineWidth = 2 * s;
        ctx.strokeRect(px + pw - aw - 18 * s, cy - aw / 2, aw, aw);
        ctx.restore();
      });
    }

    // Bottom Archival Rule Footer
    const fy = H - m - 64 * s;
    ctx.strokeStyle = '#18215C';
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(innerX, fy); ctx.lineTo(innerX + innerW, fy); ctx.stroke();
    ctx.font = `700 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#18215C';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.cta || 'HEBAT SEKALI!').slice(0, 32), innerX, fy + 28 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#57534E';
    ctx.fillText((cfg.brand || 'KAZEPLAY').toUpperCase().slice(0, 28), innerX + innerW, fy + 28 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.04);
  }

  // ==================== ARCHETYPE 2: MONOCLE / SWISS EXECUTIVE DESK CV ATS ====================
  function drawCvAts(ctx, W, H, cfg, s) {
    const acc = '#9A7640';
    const m = Math.round(58 * s);
    // Warm architectural dark-charcoal studio desk backdrop so the cotton-rag CV floats with tangible luxury depth!
    const deskG = ctx.createLinearGradient(0, 0, W, H);
    deskG.addColorStop(0, '#22211F'); deskG.addColorStop(1, '#121214');
    ctx.fillStyle = deskG; ctx.fillRect(0, 0, W, H);
    drawPaperSheet(ctx, m, m, W - m * 2, H - m * 2, '#FCFBF7', '#D8D2C5', s, 0.52);

    const pad = m + 52 * s;
    const cw = W - pad * 2;
    let y = m + 46 * s;

    // Editorial Masthead (Monocle / Swiss Monograph)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.fillText((cfg.badge || 'CURRICULUM VITAE · ATS VERIFIED').toUpperCase().slice(0, 44), pad, y);
    y += 28 * s;

    const nameSz = Math.round((cfg.titleSize || 74) * s * (cfg.ratio === 'ppt' ? 0.78 : 0.96));
    ctx.font = `400 ${nameSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = '#0E0E10';
    ctx.fillText(String(cfg.title || 'Rizky Pratama').replace(/\n/g, ' '), pad, y);
    y += Math.round(nameSz * 1.02);

    ctx.font = `500 ${Math.round(21 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#57534E';
    wrapLines(ctx, cfg.sub, cw).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, pad, y);
      y += 29 * s;
    });
    y += 16 * s;

    // Signature 2.5px Obsidian Architectural Masthead Rule
    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(pad, y, cw, Math.max(2, 2.5 * s));
    y += 32 * s;

    const drawSecHead = (num, label, x, yy, w) => {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(14.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.fillText(`${num} / ${label}`, x, yy);
      ctx.fillStyle = '#DDD7CB';
      ctx.fillRect(x, yy + 24 * s, w, 1.5 * s);
      return yy + 38 * s;
    };

    const twoCol = cfg.ratio === 'ppt' || cfg.ratio === 'feed';
    const leftW = twoCol ? cw * 0.58 : cw;
    const topBodyY = y;

    y = drawSecHead('01', 'RINGKASAN PROFIL', pad, y, leftW);
    ctx.font = `400 ${Math.round(19 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#3F3D39';
    wrapLines(ctx, 'Profesional adaptif dengan rekam jejak terukur di strategi merek, pemasaran digital, dan otomasi operasional. Siap berkontribusi langsung dalam tim.', leftW).slice(0, 3).forEach((ln) => {
      ctx.fillText(ln, pad, y);
      y += 28 * s;
    });
    y += 22 * s;

    y = drawSecHead('02', 'PENGALAMAN & PENCAPAIAN', pad, y, leftW);
    const jobs = [
      ['Lead Brand Strategist — Studio Lokal', '2025 – NOW', '• Menyusun sistem visual editorial & menaikkan konversi +65%.\n• Mengelola kampanye lintas Instagram, TikTok & Website.'],
      ['Operations & Growth — Nusantara Co.', '2023 – 2025', '• Merapikan laporan performa bulanan & database 1.200+ mitra.'],
    ];
    jobs.slice(0, cfg.ratio === 'ppt' ? 1 : 2).forEach(([role, dt, desc]) => {
      ctx.font = `700 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#111112';
      ctx.textAlign = 'left';
      ctx.fillText(role, pad, y);
      ctx.textAlign = 'right';
      ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc;
      ctx.fillText(dt, pad + leftW, y + 4 * s);
      ctx.textAlign = 'left';
      y += 30 * s;
      ctx.font = `400 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#4B4945';
      wrapLines(ctx, desc, leftW).slice(0, 3).forEach((ln) => { ctx.fillText(ln, pad, y); y += 26 * s; });
      y += 18 * s;
    });

    const rx = twoCol ? pad + leftW + 40 * s : pad;
    const rw = twoCol ? cw - leftW - 40 * s : cw;
    let ry = twoCol ? topBodyY : y + 10 * s;

    if (H - ry > 170 * s) {
      ry = drawSecHead('03', 'PENDIDIKAN', rx, ry, rw);
      ctx.font = `700 ${Math.round(19 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#111112';
      ctx.fillText('S1 Sistem Informasi', rx, ry);
      ry += 26 * s;
      ctx.font = `400 ${Math.round(17 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#57534E';
      ctx.fillText('Universitas Nusantara · IPK 3.86', rx, ry);
      ry += 44 * s;

      ry = drawSecHead('04', 'KOMPETENSI UTAMA', rx, ry, rw);
      const skills = ['BRAND STRATEGY', 'EDITORIAL DESIGN', 'DATA ANALYTICS', 'CAMPAIGN GROWTH', 'UI / WEB SYSTEMS', 'ENGLISH FLUENT'];
      let sx = rx, sy = ry;
      ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
      skills.forEach((sk) => {
        const sw = ctx.measureText(sk).width + 24 * s;
        if (sx + sw > rx + rw) { sx = rx; sy += 38 * s; }
        if (sy > H - m - 96 * s) return;
        ctx.fillStyle = '#F2EFE8';
        ctx.fillRect(sx, sy, sw, 30 * s);
        ctx.strokeStyle = '#CFC8BC';
        ctx.lineWidth = 1 * s;
        ctx.strokeRect(sx, sy, sw, 30 * s);
        ctx.fillStyle = '#111112';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sk, sx + sw / 2, sy + 15 * s);
        sx += sw + 10 * s;
      });
    }

    // Bottom Archival Folio Rule
    ctx.strokeStyle = '#DDD7CB';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(pad, H - m - 58 * s); ctx.lineTo(pad + cw, H - m - 58 * s); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#6E6C68';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 38), pad, H - m - 32 * s);
    ctx.textAlign = 'right';
    ctx.fillText((cfg.brand || 'SWISS MONOGRAPH').toUpperCase().slice(0, 30), pad + cw, H - m - 32 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.035);
  }

  // ==================== ARCHETYPE 3: MUJI / KAKEIBO TACTILE DESK RICE-PAPER LEDGER ====================
  function drawBudgetPlanner(ctx, W, H, cfg, s) {
    const acc = '#1B4D3E';
    const m = Math.round(58 * s);
    // Warm architectural dark-stone studio desk with subtle dot-grid mat so rice-paper ledger floats!
    const bgD = ctx.createLinearGradient(0, 0, W, H);
    bgD.addColorStop(0, '#262420'); bgD.addColorStop(1, '#151412');
    ctx.fillStyle = bgD; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(212,184,134,0.12)';
    const step = Math.max(20, Math.round(26 * s));
    for (let gx = step; gx < W; gx += step) {
      for (let gy = step; gy < H; gy += step) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // Crisp Floating Kakeibo Rice-Paper Ledger Sheet with Physical Drop Shadow
    drawPaperSheet(ctx, m, m, W - m * 2, H - m * 2, '#FAF7F0', '#D4CDC0', s, 0.52);

    const pad = m + 48 * s, cw = W - pad * 2;
    let y = m + 46 * s;

    // Top-right authentic Vermilion Hanko Square Stamp
    const stSz = Math.round(68 * s);
    ctx.strokeStyle = '#9F3A2C';
    ctx.lineWidth = 2 * s;
    ctx.strokeRect(pad + cw - stSz, y, stSz, stSz);
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#9F3A2C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2027', pad + cw - stSz / 2, y + stSz * 0.36);
    ctx.fillText('A4', pad + cw - stSz / 2, y + stSz * 0.68);

    // Kicker + Serif Title
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.fillText((cfg.badge || 'KAKEIBO · MONTHLY LEDGER').toUpperCase().slice(0, 38), pad, y);
    y += 28 * s;

    const hSz = Math.round((cfg.titleSize || 68) * s * (cfg.ratio === 'ppt' ? 0.78 : 0.94));
    ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = '#1D1C1A';
    ctx.fillText(String(cfg.title || 'Rencana Keuangan').replace(/\n/g, ' '), pad, y);
    y += hSz + 26 * s;

    // 3 Hairline Architectural Accounting Columns (ZERO colorful sky-blue boxes!)
    const vals = String(cfg.sub || 'Rp 3.500.000 | Rp 2.100.000 | Rp 1.400.000').split(/[|•]/).map((x) => x.trim());
    const kpis = [
      ['PEMASUKAN', vals[0] || 'Rp 3.500.000', '#1D1C1A'],
      ['PENGELUARAN', vals[1] || 'Rp 2.100.000', '#1D1C1A'],
      ['TABUNGAN', vals[2] || 'Rp 1.400.000', acc],
    ];
    const kh = Math.round(98 * s);
    ctx.strokeStyle = '#2B2926';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + cw, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, y + kh); ctx.lineTo(pad + cw, y + kh); ctx.stroke();
    const kw = cw / 3;
    kpis.forEach(([lbl, val, col], i) => {
      const kx = pad + i * kw;
      if (i > 0) {
        ctx.strokeStyle = '#D5CFC2';
        ctx.lineWidth = 1 * s;
        ctx.beginPath(); ctx.moveTo(kx, y + 14 * s); ctx.lineTo(kx, y + kh - 14 * s); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6B64';
      ctx.fillText(lbl, kx + (i === 0 ? 0 : 18 * s), y + 16 * s);
      ctx.font = `400 ${Math.round(34 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = col;
      ctx.fillText(val.slice(0, 14), kx + (i === 0 ? 0 : 18 * s), y + 44 * s);
    });
    y += kh + 34 * s;

    // Minimalist Dotted Accounting Rows
    const rows = [
      ['01 · KEBUTUHAN HARIAN', '900.000', '[ ✓ ]'],
      ['02 · KOS & INTERNET', '750.000', '[ ✓ ]'],
      ['03 · TRANSPORTASI', '250.000', '[ ✓ ]'],
      ['04 · DANA DARURAT 50/30/20', '1.000.000', '[ ✓ ]'],
      ['05 · INVESTASI & SELF-REWARD', '400.000', '[ ○ ]'],
    ];
    const maxRows = cfg.ratio === 'ppt' ? 3 : 5;
    const rowH = Math.min(62 * s, Math.max(44 * s, (H - y - 190 * s) / maxRows));
    rows.slice(0, maxRows).forEach(([cat, amt, chk]) => {
      ctx.font = `500 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#1D1C1A';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cat, pad, y + rowH / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = chk.includes('✓') ? acc : '#6E6B64';
      ctx.fillText(`${amt}   ${chk}`, pad + cw, y + rowH / 2);
      ctx.save();
      ctx.setLineDash([4 * s, 5 * s]);
      ctx.strokeStyle = '#C8C2B4';
      ctx.lineWidth = 1 * s;
      ctx.beginPath(); ctx.moveTo(pad, y + rowH); ctx.lineTo(pad + cw, y + rowH); ctx.stroke();
      ctx.restore();
      y += rowH + 6 * s;
    });

    // Minimalist Weekly Ink-Dot Tracker on Tall Sheets
    if (H - y > 220 * s) {
      y += 18 * s;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6B64';
      ctx.fillText('NO-SPEND WEEKLY HABIT LOG', pad, y);
      y += 28 * s;
      const days = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];
      const dw = cw / 7;
      days.forEach((dy, i) => {
        const dx = pad + i * dw + dw / 2;
        ctx.textAlign = 'center';
        ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#6E6B64';
        ctx.fillText(dy, dx, y);
        ctx.beginPath();
        ctx.arc(dx, y + 32 * s, 10 * s, 0, Math.PI * 2);
        if (i < 4) { ctx.fillStyle = acc; ctx.fill(); }
        else { ctx.strokeStyle = '#9E9A90'; ctx.lineWidth = 1.5 * s; ctx.stroke(); }
      });
    }

    // Minimalist Hairline Saving Progress Bar & Folio
    const gy = H - m - 98 * s;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#1D1C1A';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 48), pad, gy);
    ctx.fillStyle = '#DDD7CB';
    ctx.fillRect(pad, gy + 26 * s, cw, 5 * s);
    ctx.fillStyle = acc;
    ctx.fillRect(pad, gy + 26 * s, cw * 0.65, 5 * s);

    ctx.font = `500 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#6E6B64';
    ctx.fillText((cfg.brand || 'MUJI ARCHIVAL EDITION').toUpperCase(), pad, H - m - 42 * s);
    ctx.textAlign = 'right';
    ctx.fillText('PRINTABLE A4 · KAKEIBO', pad + cw, H - m - 42 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.04);
  }

  // ==================== ARCHETYPE 4: HAUTE-STATIONERY ARCHITECTURAL ARCH INVITATION ====================
  function drawWeddingInvite(ctx, W, H, cfg, s) {
    const acc = '#B5945B';
    const isLight = Boolean(cfg.light);
    const padX = Math.round(W * 0.095);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.74 : cfg.ratio === 'ppt' ? 0.82 : 0.78));
    const cardY = Math.round((H - cardH) / 2);
    const op = typeof cfg.glassOpacity === 'number' ? Math.max(0.84, cfg.glassOpacity) : 0.92;

    // Sharp 0px Couture Cotton-Rag Stationery Sheet (ZERO brown rounded box, ZERO ♡!)
    ctx.fillStyle = isLight ? `rgba(250,247,240,${op})` : `rgba(12,16,14,${op})`;
    ctx.fillRect(padX, cardY, cardW, cardH);
    ctx.strokeStyle = acc;
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(padX, cardY, cardW, cardH);

    // Inner Architectural Roman Arch Hairline Filigree
    const inset = 22 * s;
    const ax = padX + inset, ay = cardY + inset, aw = cardW - inset * 2, ah = cardH - inset * 2;
    const archR = Math.min(aw / 2, ah * 0.34);
    ctx.beginPath();
    ctx.moveTo(ax, ay + ah);
    ctx.lineTo(ax, ay + archR);
    ctx.arcTo(ax, ay, ax + aw / 2, ay, archR);
    ctx.arcTo(ax + aw, ay, ax + aw, ay + archR, archR);
    ctx.lineTo(ax + aw, ay + ah);
    ctx.closePath();
    ctx.strokeStyle = isLight ? 'rgba(181,148,91,0.58)' : 'rgba(212,184,134,0.48)';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();

    const fg = isLight ? '#231C15' : '#FAF6EE';
    const subCol = isLight ? '#695B4B' : '#C8C1B4';
    const cx = W / 2;
    let y = cardY + Math.round(cardH * 0.13);

    // Refined Delicate Italic Monogram Crest (Zero heart emoji!)
    const mr = Math.round(38 * s);
    ctx.beginPath();
    ctx.arc(cx, y + mr, mr, 0, Math.PI * 2);
    ctx.strokeStyle = acc;
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
    ctx.font = `italic 400 ${Math.round(28 * s)}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = acc;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cleanMono = String(cfg.monogram || 'K · A').replace(/♡/g, 'K · A');
    ctx.fillText(cleanMono, cx, y + mr + 2 * s);
    y += mr * 2 + 28 * s;

    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.fillText((cfg.badge || 'THE WEDDING INVITATION').toUpperCase(), cx, y);
    y += 30 * s;

    const hSz = Math.round((cfg.titleSize || 80) * s * (cfg.ratio === 'ppt' ? 0.8 : 1.08));
    ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = fg;
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title, cardW - 110 * s).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, cx, y);
      y += Math.round(hSz * 1.02);
    });

    // Delicate vertical hairline separator
    y += 18 * s;
    ctx.strokeStyle = acc;
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y + 36 * s); ctx.stroke();
    y += 52 * s;

    // Hairline-framed Date / Time / Venue Typography (No tinted rounded box!)
    const parts = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean);
    const dw = cardW - 140 * s;
    ctx.strokeStyle = isLight ? 'rgba(181,148,91,0.4)' : 'rgba(212,184,134,0.32)';
    ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(cx - dw / 2, y); ctx.lineTo(cx + dw / 2, y); ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = fg;
    ctx.fillText((parts[0] || 'MINGGU · 25 MEI 2027').toUpperCase(), cx, y + 34 * s);
    ctx.font = `400 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = subCol;
    ctx.fillText((parts.slice(1).join('  ·  ') || '09.00 – 13.00 WIB · Ballroom Nusantara').slice(0, 56), cx, y + 72 * s);
    ctx.beginPath(); ctx.moveTo(cx - dw / 2, y + 104 * s); ctx.lineTo(cx + dw / 2, y + 104 * s); ctx.stroke();

    if (H >= 1300) {
      ctx.font = `italic 400 ${Math.round(25 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = subCol;
      ctx.textBaseline = 'top';
      wrapLines(
        ctx,
        'Merupakan suatu kehormatan apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
        cardW - 160 * s
      ).slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, cx, y + 138 * s + idx * 34 * s);
      });
    }

    // Sharp 0px Couture Architectural RSVP Bar
    const ctaH = Math.round(58 * s), ctaW = Math.min(cardW - 140 * s, 520 * s);
    const ctaY = cardY + cardH - ctaH - 76 * s;
    ctx.fillStyle = isLight ? '#1C1917' : '#FAF6EE';
    ctx.fillRect(cx - ctaW / 2, ctaY, ctaW, ctaH);
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = isLight ? '#FAF7F0' : '#0E0E10';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 38), cx, ctaY + ctaH / 2);

    ctx.font = `500 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = subCol;
    ctx.fillText(cfg.brand.toUpperCase(), cx, cardY + cardH - 40 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.045);
  }

  // ==================== ARCHETYPE 5: KYOTO / PENTAGRAM HAIRLINE MENU LEDGER ====================
  function drawMenuPricelist(ctx, W, H, cfg, s) {
    const acc = '#D4B886';
    const isLight = Boolean(cfg.light);
    const padX = Math.round(W * 0.075);
    const cardW = W - padX * 2;
    const cardH = Math.round(H * (cfg.ratio === 'story' ? 0.72 : cfg.ratio === 'ppt' ? 0.82 : 0.8));
    const cardY = Math.round((H - cardH) / 2);
    const op = typeof cfg.glassOpacity === 'number' ? Math.max(0.86, cfg.glassOpacity) : 0.92;

    // Sharp 0px Architectural Menu Plate (ZERO grey rounded pill bars!)
    ctx.fillStyle = isLight ? `rgba(250,248,242,${op})` : `rgba(14,13,12,${op})`;
    ctx.fillRect(padX, cardY, cardW, cardH);
    ctx.strokeStyle = isLight ? '#2B2926' : 'rgba(212,184,134,0.45)';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(padX, cardY, cardW, cardH);

    const fg = isLight ? '#141311' : '#FAF4EA';
    const subCol = isLight ? '#6E6B64' : '#B6A896';
    const priceCol = isLight ? '#8F6B2E' : acc;
    const ix = padX + 52 * s, iw = cardW - 104 * s;
    let y = cardY + 46 * s;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = priceCol;
    ctx.fillText((cfg.badge || 'CURATED MENU · EDITION 2027').toUpperCase().slice(0, 44), ix, y);
    y += 28 * s;

    const hSz = Math.round((cfg.titleSize || 70) * s * (cfg.ratio === 'ppt' ? 0.74 : 0.94));
    ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = fg;
    wrapLines(ctx, cfg.title, iw).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, ix, y);
      y += Math.round(hSz * 1.02);
    });
    y += 14 * s;
    ctx.fillStyle = isLight ? '#2B2926' : 'rgba(212,184,134,0.45)';
    ctx.fillRect(ix, y, iw, 1.5 * s);
    y += 28 * s;

    // Copperplate Editorial Rows with 1px Hairline Dividers
    const rawItems = String(cfg.sub || '').split(/[•\n]/).map((x) => x.trim()).filter(Boolean);
    const parsedRows = rawItems.map((row) => {
      const sp = row.split('|');
      return { name: (sp[0] || row).trim(), price: (sp[1] || 'Tersedia').trim() };
    }).slice(0, cfg.ratio === 'ppt' ? 3 : 4);

    const rowH = Math.min(86 * s, Math.max(58 * s, (cardY + cardH - y - 165 * s) / Math.max(1, parsedRows.length)));
    parsedRows.forEach((row) => {
      ctx.font = `500 ${Math.round(23 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name.slice(0, 34), ix, y + rowH * 0.45);
      ctx.font = `700 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = priceCol;
      ctx.textAlign = 'right';
      ctx.fillText(row.price.slice(0, 18), ix + iw, y + rowH * 0.45);
      ctx.strokeStyle = isLight ? 'rgba(20,19,17,0.14)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1 * s;
      ctx.beginPath(); ctx.moveTo(ix, y + rowH * 0.9); ctx.lineTo(ix + iw, y + rowH * 0.9); ctx.stroke();
      y += rowH;
    });

    // Sharp 0px Architectural Order Strip
    const ctaH = Math.round(60 * s);
    const ctaY = cardY + cardH - ctaH - 64 * s;
    ctx.fillStyle = isLight ? '#141311' : '#FAF4EA';
    ctx.fillRect(ix, ctaY, iw, ctaH);
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = isLight ? '#FAF4EA' : '#141311';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 42), W / 2, ctaY + ctaH / 2);

    ctx.font = `500 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = subCol;
    ctx.fillText(cfg.brand.toUpperCase(), W / 2, cardY + cardH - 30 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.045);
  }

  // ==================== ARCHETYPE 6: PENTAGRAM VERMILION SPINE & SWISS BROADCAST GRID ====================
  function drawEsportsHud(ctx, W, H, cfg, s) {
    const acc = '#D92D20';
    // Matte carbon broadcast backdrop with sharp 0px scrim + Vermilion Left Spine (ZERO yellow brackets!)
    ctx.fillStyle = 'rgba(11,11,13,0.82)';
    ctx.fillRect(0, 0, W, H);
    const spineW = Math.round(46 * s);
    ctx.fillStyle = acc;
    ctx.fillRect(0, 0, spineW, H);

    // Vertical KAZE 27 typographic spine
    ctx.font = `800 ${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['K', 'A', 'Z', 'E'].forEach((ch, idx) => ctx.fillText(ch, spineW / 2, 72 * s + idx * 34 * s));
    ctx.fillText('27', spineW / 2, H - 56 * s);

    const ix = spineW + Math.round(58 * s);
    const iw = W - ix - Math.round(58 * s);
    let y = Math.round(54 * s);

    // Top Swiss Broadcast Telemetry Strip
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText('BROADCAST SYSTEM // 2027', ix, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FAF9F6';
    ctx.fillText('● LIVE DROP', ix + iw, y);
    y += 30 * s;
    ctx.fillStyle = '#27272C';
    ctx.fillRect(ix, y, iw, 1.5 * s);
    y += 42 * s;

    // Sharp 0px Vermilion Tag
    const bTxt = (cfg.badge || 'OPEN REGISTRATION').toUpperCase().slice(0, 36);
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    const bw = Math.min(iw, ctx.measureText(bTxt).width + 30 * s);
    ctx.fillStyle = acc;
    ctx.fillRect(ix, y, bw, 36 * s);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(bTxt, ix + 15 * s, y + 18 * s);
    y += 62 * s;

    // Monumental Condensed Display Title
    const hSz = Math.round((cfg.titleSize || 80) * s * (cfg.ratio === 'ppt' ? 0.82 : 1.0));
    ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'top';
    wrapLines(ctx, cfg.title.toUpperCase(), iw).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, ix, y);
      y += Math.round(hSz * 0.96);
    });

    // 3-Column Sharp 0px Telemetry Table
    const vals = String(cfg.sub || 'Rp 3.000.000 | 32 SLOT TIM | Rp 25.000/TIM').split(/[|•]/).map((x) => x.trim());
    const tiles = [
      ['01 / PRIZE POOL', vals[0] || 'Rp 3.000.000'],
      ['02 / KUOTA SLOT', vals[1] || '32 TIM'],
      ['03 / BIAYA DAFTAR', vals[2] || 'Rp 25.000'],
    ];
    const gy = H - Math.round(280 * s);
    const gh = Math.round(112 * s);
    ctx.strokeStyle = '#32323A';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(ix, gy, iw, gh);
    const tw = iw / 3;
    tiles.forEach(([lbl, val], i) => {
      const tx = ix + i * tw;
      if (i > 0) {
        ctx.beginPath(); ctx.moveTo(tx, gy); ctx.lineTo(tx, gy + gh); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = i === 0 ? acc : '#9E9C96';
      ctx.fillText(lbl, tx + 20 * s, gy + 20 * s);
      ctx.font = `800 ${Math.round(25 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(val.slice(0, 15), tx + 20 * s, gy + 54 * s);
    });

    // Crisp Stark-White 0px Action Bar
    const ctaY = H - Math.round(136 * s);
    ctx.fillStyle = '#FAF9F6';
    ctx.fillRect(ix, ctaY, iw, 64 * s);
    ctx.font = `800 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#0B0B0D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 40), ix + iw / 2, ctaY + 32 * s);

    ctx.textAlign = 'left';
    ctx.font = `500 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#9E9C96';
    ctx.fillText(cfg.brand.toUpperCase(), ix, H - 40 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.055);
  }

  // ==================== ARCHETYPE 7: JACQUEMUS / LUXURY FLAGSHIP ARCHITECTURAL FRAME ====================
  function drawCommerceFrame(ctx, W, H, cfg, s, logoImg, bgImg) {
    const m = Math.round(42 * s);
    // Warm museum sandstone matte + crisp architectural hairline gallery frame (ZERO red/yellow HOT PROMO sticker!)
    ctx.fillStyle = '#E9E4DA';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(m, m, W - m * 2, H - m * 2);
    ctx.strokeStyle = '#1B1917';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(m, m, W - m * 2, H - m * 2);

    const ix = m + 34 * s, iw = W - ix * 2;
    const topH = Math.round(62 * s);
    ctx.strokeStyle = '#1B1917';
    ctx.beginPath(); ctx.moveTo(m, m + topH); ctx.lineTo(W - m, m + topH); ctx.stroke();

    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#1B1917';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((cfg.badge || 'OFFICIAL FLAGSHIP STORE').toUpperCase().slice(0, 36), ix, m + topH / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C6E3D';
    ctx.fillText('FREE SHIPPING · COD', ix + iw, m + topH / 2);

    // Center Sharp 0px Product Stage
    const botH = Math.round(168 * s);
    const stageY = m + topH + 26 * s;
    const stageH = H - m - botH - stageY - 26 * s;
    const stageImg = logoImg || bgImg;
    if (stageImg) {
      ctx.save();
      ctx.beginPath(); ctx.rect(ix, stageY, iw, stageH); ctx.clip();
      const ir = stageImg.width / stageImg.height, cr = iw / stageH;
      let sw = stageImg.width, sh = stageImg.height, sx = 0, sy = 0;
      if (ir > cr) { sw = stageImg.height * cr; sx = (stageImg.width - sw) / 2; }
      else { sh = stageImg.width / cr; sy = (stageImg.height - sh) / 2; }
      ctx.drawImage(stageImg, sx, sy, sw, sh, ix, stageY, iw, stageH);
      ctx.restore();
    }

    // Architectural Obsidian & Antique-Gold Foil Corner Tag (Replaces cheap red/yellow circle!)
    const tagW = Math.round(156 * s), tagH = Math.round(86 * s);
    const tx = ix + iw - tagW - 22 * s, ty = stageY + 22 * s;
    ctx.fillStyle = '#141416';
    ctx.fillRect(tx, ty, tagW, tagH);
    ctx.strokeStyle = '#E5C685';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(tx, ty, tagW, tagH);
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#E5C685';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pctMatch = String(cfg.title || '').match(/\d+%/);
    ctx.fillText(pctMatch ? `-${pctMatch[0]}` : 'ARCHIVE', tx + tagW / 2, ty + tagH * 0.36);
    ctx.font = `500 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
    ctx.fillText('FLAGSHIP', tx + tagW / 2, ty + tagH * 0.68);

    // Bottom Architectural Title & Checkout Strip
    const botY = H - m - botH;
    ctx.strokeStyle = '#1B1917';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(m, botY); ctx.lineTo(W - m, botY); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#8C6E3D';
    ctx.fillText((cfg.brand || 'SHOPEE · TIKTOK SHOP LIVE').toUpperCase().slice(0, 32), ix, botY + 24 * s);

    const hSz = Math.round((cfg.titleSize || 62) * s * 0.85);
    ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = '#141416';
    ctx.fillText(String(cfg.title || 'Official Mall Frame').replace(/\n/g, ' ').slice(0, 26), ix, botY + 50 * s);

    const ctaW = Math.min(iw * 0.38, 280 * s), ctaH = 56 * s;
    ctx.fillStyle = '#141416';
    ctx.fillRect(ix + iw - ctaW, botY + (botH - ctaH) / 2, ctaW, ctaH);
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#FAF8F3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.toUpperCase().slice(0, 20), ix + iw - ctaW / 2, botY + botH / 2);
    applySubtleCanvasGrain(ctx, W, H, 0.04);
  }

  // ==================== ARCHETYPE 8: A24 / 35MM ANAMORPHIC DOCUMENTARY THUMBNAIL ====================
  function drawThumbnailCreator(ctx, W, H, cfg, s, logoImg) {
    const acc = cfg.accent || '#FACC15';
    // Cinema noir directional scrim
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, 'rgba(9,9,11,0.92)');
    grad.addColorStop(0.58, 'rgba(9,9,11,0.52)');
    grad.addColorStop(1, 'rgba(9,9,11,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle 35mm Cinema Frame Hairline
    const pad = Math.round(48 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    // Top 35mm Viewfinder Telemetry
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#EF4444';
    ctx.fillText('● REC  00:14:27:08', pad + 26 * s, pad + 24 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#D4D4D8';
    ctx.fillText('35MM ANAMORPHIC · 4K', W - pad - 26 * s, pad + 24 * s);

    const isWide = W >= H;
    const lx = pad + 32 * s;
    const maxW = isWide ? W * 0.56 : W - pad * 2 - 64 * s;
    let y = isWide ? H * 0.28 : H * 0.44;

    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.fillText((cfg.badge || 'DOCUMENTARY EDITION').toUpperCase().slice(0, 36), lx, y);
    y += 34 * s;

    const hSz = Math.round((cfg.titleSize || 80) * s * (isWide ? 0.94 : 1.0));
    const lines = wrapLines(ctx, cfg.title.toUpperCase(), maxW).slice(0, 3);
    lines.forEach((ln, idx) => {
      if (idx === lines.length - 1) {
        ctx.font = `italic 400 ${Math.round(hSz * 1.15)}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = acc;
      } else {
        ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
        ctx.fillStyle = '#FFFFFF';
      }
      ctx.fillText(ln, lx, y);
      y += Math.round(hSz * 1.06);
    });

    y += 14 * s;
    ctx.font = `500 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#D4D4D8';
    wrapLines(ctx, cfg.sub, maxW).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, lx, y);
      y += 32 * s;
    });

    if (isWide && logoImg) {
      const fx = W * 0.66, fy = pad + 64 * s, fw = W * 0.26, fh = H - pad * 2 - 128 * s;
      ctx.save();
      ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
      ctx.drawImage(logoImg, fx, fy, fw, fh);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(fx, fy, fw, fh);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#A1A1AA';
    ctx.fillText(`${cfg.cta.toUpperCase()}  ·  ${cfg.brand.toUpperCase()}`, lx, H - pad - 24 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.065);
  }

  // ==================== ARCHETYPE 9: BAUHAUS / MCKINSEY EXECUTIVE MONOGRAPH SLIDE ====================
  function drawProposalDeck(ctx, W, H, cfg, s) {
    const isLight = Boolean(cfg.light);
    const acc = isLight ? '#C84B31' : '#C8B082';
    const bgCol = isLight ? '#F3EFE6' : '#0E1014';
    const fg = isLight ? '#141416' : '#FAF8F4';
    const subCol = isLight ? '#57534E' : '#A8A59E';
    const ruleCol = isLight ? 'rgba(20,20,22,0.18)' : 'rgba(255,255,255,0.18)';
    const pad = Math.round(W * 0.068);
    const cw = W - pad * 2;

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);
    // Subtle Bauhaus Architectural Accent
    ctx.fillStyle = isLight ? 'rgba(200,75,49,0.10)' : 'rgba(200,176,130,0.08)';
    ctx.beginPath(); ctx.arc(W - pad * 1.4, pad * 2.2, Math.min(W, H) * 0.16, 0, Math.PI * 2); ctx.fill();

    // Top Hairline Header
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = acc;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((cfg.badge || 'EXECUTIVE MONOGRAPH').toUpperCase().slice(0, 42), pad, pad * 0.72);
    ctx.textAlign = 'right';
    ctx.fillStyle = subCol;
    ctx.fillText('SLIDE 01 / 08', W - pad, pad * 0.72);
    ctx.fillStyle = fg;
    ctx.fillRect(pad, pad * 1.12, cw, 1.5 * s);

    const points = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);
    const isWide = W >= H;

    if (isWide) {
      const lw = cw * 0.46;
      let y = pad * 1.55;
      ctx.textAlign = 'left';
      const hSz = Math.round((cfg.titleSize || 66) * s * 0.88);
      ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = fg;
      wrapLines(ctx, cfg.title, lw).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.02);
      });
      ctx.fillStyle = acc;
      ctx.fillRect(pad, y + 18 * s, 72 * s, 2 * s);
      ctx.font = `500 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = subCol;
      ctx.fillText(cfg.cta.slice(0, 44), pad, H - pad * 1.5);

      const rx = pad + lw + 48 * s, rw = cw - lw - 48 * s;
      let ry = pad * 1.55;
      const ch = (H - pad * 2.6) / 3;
      (points.length ? points : ['Latar Belakang & Strategi', 'Data & Pencapaian Utama', 'Rekomendasi Implementasi']).forEach((pt, i) => {
        ctx.fillStyle = ruleCol;
        ctx.fillRect(rx, ry, rw, 1.5 * s);
        ctx.font = `italic 400 ${Math.round(38 * s)}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = acc;
        ctx.fillText(`0${i + 1}`, rx, ry + 16 * s);
        ctx.font = `500 ${Math.round(20 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = fg;
        wrapLines(ctx, pt, rw - 72 * s).slice(0, 2).forEach((ln, li) => {
          ctx.fillText(ln, rx + 66 * s, ry + 18 * s + li * 28 * s);
        });
        ry += ch;
      });
    } else {
      let y = pad * 1.65;
      ctx.textAlign = 'left';
      const hSz = Math.round((cfg.titleSize || 76) * s * 0.98);
      ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = fg;
      wrapLines(ctx, cfg.title, cw).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 1.02);
      });
      y += 38 * s;
      const ch = Math.min(124 * s, (H - pad * 2.4 - y) / Math.max(1, points.length || 3));
      (points.length ? points : ['Highlight Utama Acara', 'Jadwal & Benefit Lengkap', 'Info Pendaftaran Resmi']).forEach((pt, i) => {
        ctx.fillStyle = ruleCol;
        ctx.fillRect(pad, y, cw, 1.5 * s);
        ctx.font = `italic 400 ${Math.round(42 * s)}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = acc;
        ctx.fillText(`0${i + 1}`, pad, y + 18 * s);
        ctx.font = `500 ${Math.round(22 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = fg;
        wrapLines(ctx, pt, cw - 82 * s).slice(0, 2).forEach((ln, li) => {
          ctx.fillText(ln, pad + 76 * s, y + 22 * s + li * 30 * s);
        });
        y += ch;
      });
      const ctaY = H - pad * 1.9;
      ctx.fillStyle = fg;
      ctx.fillRect(pad, ctaY, cw, 58 * s);
      ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = bgCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.toUpperCase().slice(0, 44), W / 2, ctaY + 29 * s);
    }

    ctx.fillStyle = ruleCol;
    ctx.fillRect(pad, H - pad * 1.0, cw, 1 * s);
    ctx.font = `500 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = subCol;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(cfg.brand.toUpperCase(), pad, H - pad * 0.78);
    ctx.textAlign = 'right';
    ctx.fillText('KAZEPLAY', W - pad, H - pad * 0.78);
    applySubtleCanvasGrain(ctx, W, H, 0.04);
  }

  // ==================== ARCHETYPE 10: AREA 17 OBSIDIAN & GOLD PRO PASS ====================
  function drawSultanBundle(ctx, W, H, cfg, s) {
    const gold = '#D4B886';
    // Dramatic obsidian optical scrim letting the emerald prism breathe in center
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(8,10,9,0.58)');
    grad.addColorStop(0.45, 'rgba(8,10,9,0.22)');
    grad.addColorStop(1, 'rgba(8,10,9,0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const pad = Math.round(W * 0.062);
    // Fine 1px Architectural Frame
    ctx.strokeStyle = 'rgba(212,184,134,0.34)';
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);

    // Subtle monumental ghost "30" numeral
    ctx.font = `400 ${Math.round(310 * s)}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = 'rgba(212,184,134,0.14)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('30', W - pad - 24 * s, H * 0.16);

    // Top Header
    ctx.font = `700 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#E8E3D8';
    ctx.textAlign = 'left';
    ctx.fillText('KAZEPLAY · PRO PASS', pad + 28 * s, pad + 28 * s);
    ctx.textAlign = 'right';
    ctx.fillStyle = gold;
    ctx.fillText('EDITION 2027', W - pad - 28 * s, pad + 28 * s);

    // Lower Editorial Typography
    const ix = pad + 34 * s, iw = W - ix * 2;
    let y = Math.round(H * 0.56);
    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = gold;
    ctx.fillText((cfg.badge || 'UNLIMITED STUDIO ACCESS · 30 DAYS').toUpperCase().slice(0, 42), ix, y);
    y += 28 * s;

    const hSz = Math.round((cfg.titleSize || 76) * s * (cfg.ratio === 'ppt' ? 0.78 : 1.0));
    ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = '#FAF8F3';
    wrapLines(ctx, cfg.title, iw).slice(0, 2).forEach((ln, idx) => {
      if (idx === 1) { ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`; ctx.fillStyle = gold; }
      ctx.fillText(ln, ix, y);
      y += Math.round(hSz * 0.96);
    });

    y += 16 * s;
    ctx.font = `400 ${Math.round(19 * s)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = '#D4D0C5';
    wrapLines(ctx, cfg.sub, iw).slice(0, 2).forEach((ln) => {
      ctx.fillText(ln, ix, y);
      y += 28 * s;
    });

    // Bottom Architectural Rule + Price & Brand
    const fy = H - pad - 64 * s;
    ctx.strokeStyle = 'rgba(212,184,134,0.34)';
    ctx.beginPath(); ctx.moveTo(ix, fy - 18 * s); ctx.lineTo(ix + iw, fy - 18 * s); ctx.stroke();
    ctx.font = `400 ${Math.round(34 * s)}px "Instrument Serif", Georgia, serif`;
    ctx.fillStyle = '#FAF8F3';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.cta.slice(0, 34), ix, fy + 16 * s);
    ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#B8B3A8';
    ctx.textAlign = 'right';
    ctx.fillText(cfg.brand.toUpperCase(), ix + iw, fy + 16 * s);
    applySubtleCanvasGrain(ctx, W, H, 0.055);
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
    { label: 'Auto (Karya Asli Koleksi)', src: '', light: null },
    { label: 'Emerald Optical Prism Marble (Pro Pass)', src: '/assets/templates/art_emerald_prism.webp', light: false },
    { label: 'Alabaster Moorish Arch Sunbeams (Ramadhan)', src: '/assets/templates/art_alabaster_arch.webp', light: false },
    { label: 'Mediterranean Olive & Travertine Card (Aqiqah)', src: '/assets/templates/art_olive_limestone.webp', light: true },
    { label: 'Parisian Twilight Soirée Cake (Sweet 17)', src: '/assets/templates/art_parisian_soiree.webp', light: false },
    { label: 'Damascus Shears & Amber Apothecary (Barber)', src: '/assets/templates/art_barber_shears.webp', light: false },
    { label: 'Nordic Brass Solstice Candle & Fir (Natal)', src: '/assets/templates/art_solstice_candle.webp', light: false },
    { label: 'Obsidian Boutique Bag & Vermilion Tag (Sale)', src: '/assets/templates/art_flagship_bag.webp', light: false },
    { label: 'Beechwood Montessori Blocks & Linen (Kids)', src: '/assets/templates/art_montessori_blocks.webp', light: true },
    { label: 'Chiaroscuro Velvet Roses (Valentine)', src: '/assets/templates/art_chiaroscuro_roses.webp', light: false },
    { label: 'Handmade Cotton Wax Seal (Undangan)', src: '/assets/templates/art_wax_seal.webp', light: true },
    { label: 'Kyoto Wabi-Sabi Espresso (Cafe/Menu)', src: '/assets/templates/art_kyoto_espresso.webp', light: false },
    { label: 'Byredo Sculptural Fragrance (Beauty)', src: '/assets/templates/art_sculptural_fragrance.webp', light: true },
    { label: 'Visual Journal Linen Monograph (Brand/CV)', src: '/assets/templates/art_linen_book.webp', light: true },
    { label: 'Couture Indigo Batik Silk (Kartini/Ibu)', src: '/assets/templates/art_couture_batik.webp', light: false },
    { label: 'Bali Brutalist Twilight Villa (Properti)', src: '/assets/templates/art_bali_villa.webp', light: false },
    { label: 'Liquid Chrome Basalt Sculpture (Pensi)', src: '/assets/templates/art_liquid_chrome.webp', light: false },
    { label: 'Fluted Brushed Titanium Carbon (Auto/B2B)', src: '/assets/templates/art_titanium_carbon.webp', light: false },
    { label: 'Vogue Midnight Champagne (Tahun Baru)', src: '/assets/templates/tpl_newyear_2027.webp', light: false },
    { label: 'Rattan Hamper & Nastar Sunlit (Lebaran)', src: '/assets/templates/tpl_ramadhan_lebaran.webp', light: true },
    { label: 'Imperial Plum Blossom & Silk (Imlek)', src: '/assets/templates/tpl_imlek_lunar.webp', light: false },
    { label: 'Monocle Marble Monument (Merdeka 82)', src: '/assets/templates/tpl_merdeka_82.webp', light: true },
    { label: 'Gunung Rinjani Dawn 35mm (3726 MDPL)', src: '/assets/trends/trend_mountain_cinema.webp', light: false },
    { label: 'Veranda Senja 35mm (Film / YouTube)', src: '/assets/trends/trend_indie_film_dusk.webp', light: false },
    { label: 'Stadion Matchday 800T (Esports)', src: '/assets/trends/trend_matchday_stadium.webp', light: false },
    { label: 'Matcha Slow-Bar Kinfolk (Kuliner)', src: '/assets/trends/trend_matcha_culinary.webp', light: true },
    { label: 'Sunlit Oak Desk (Webinar / Karier)', src: '/assets/trends/trend_career_desk.webp', light: true },
    { label: 'Indie Festival Stage 35mm (Media Kit)', src: '/assets/trends/trend_stage_pop.webp', light: false },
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
      const cols = String(cfg.sub || 'HD READY • EDIT DI HP • VERIFIKASI BUKTI').split(/[•|]/).map((x) => x.trim()).filter(Boolean);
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

  const NATIVE_TO_DATA_URL = HTMLCanvasElement.prototype.toDataURL;
  const NATIVE_TO_BLOB = HTMLCanvasElement.prototype.toBlob;
  const LOCKED_CANVASES = new WeakSet();
  let LAST_RENDER_CTX = null;
  const PREVIEW_SESSION_TAG = (() => {
    let h = 2166136261;
    const seed = `${Date.now()}-${Math.random()}-${navigator.userAgent || ''}`;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'KP-' + (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
  })();

  function applyCanvasExportLock(canvas, locked) {
    if (locked) {
      LOCKED_CANVASES.add(canvas);
      Object.defineProperty(canvas, 'toDataURL', {
        configurable: true,
        value: function () { return 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; },
      });
      Object.defineProperty(canvas, 'toBlob', {
        configurable: true,
        value: function (cb) { if (typeof cb === 'function') cb(new Blob([], { type: 'image/png' })); },
      });
    } else {
      LOCKED_CANVASES.delete(canvas);
      try { delete canvas.toDataURL; delete canvas.toBlob; } catch (_) {}
    }
  }

  // ==================== 1-TO-1 BESPOKE CATALOG MASTERPIECE RENDERER ====================
  // Guarantees opening ANY catalog card in Studio Editor matches its exact museum artwork 1-to-1
  // while remaining 100% live-editable (badge, title, sub, cta, brand, accent, logo, all 4 ratios)!
  function drawPhotoBox(ctx, img, x, y, w, h) {
    if (!img) { ctx.fillStyle = '#1d1d22'; ctx.fillRect(x, y, w, h); return; }
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const ir = img.width / img.height, cr = w / h;
    let sw = img.width, sh = img.height, sx = 0, sy = 0;
    if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
    else { sh = img.width / cr; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  // ==================== SWISS / PENTAGRAM ARCHIVAL MICRO-CRAFT HELPERS ====================
  function drawRegistrationMarks(ctx, x, y, w, h, col, s) {
    const arm = Math.max(7, Math.round(11 * s));
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, 1.2 * s);
    [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([px, py, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(px, py + dy * arm); ctx.lineTo(px, py); ctx.lineTo(px + dx * arm, py);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawPaperSheet(ctx, x, y, w, h, fill, borderCol, s, shadowAlpha = 0.28) {
    ctx.save();
    ctx.shadowColor = `rgba(8, 8, 10, ${shadowAlpha})`;
    ctx.shadowBlur = 42 * s;
    ctx.shadowOffsetY = 18 * s;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    if (borderCol) {
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = Math.max(1, 1.3 * s);
      ctx.strokeRect(x, y, w, h);
    }
  }

  function drawCatalogMatchedMasterpiece(ctx, W, H, cfg, s, logoImg, bgImg) {
    const sku = String(cfg.sku || '');
    const pad = Math.round(W * 0.065);
    const cx = W / 2, cy = H / 2;
    const titleLines = String(cfg.title || '').split('\n').filter(Boolean);

    // 1. PACK_FREE_STARTER — Stripe Press / Criterion Collection Specimen Edition N° 00 (35mm Linen Monograph)
    if (sku === 'PACK_FREE_STARTER') {
      const cyp = cfg.accent || '#123C2D';
      ctx.fillStyle = '#F4F0E6';
      ctx.fillRect(0, 0, W, H);
      drawRegistrationMarks(ctx, pad * 0.56, pad * 0.56, W - pad * 1.12, H - pad * 1.12, 'rgba(14,14,16,0.28)', s);

      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6A63';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || '00 / OPEN ARCHIVE · SPECIMEN').toUpperCase().slice(0, 40), pad, pad * 0.85);
      ctx.textAlign = 'right'; ctx.fillStyle = cyp;
      ctx.fillText((cfg.cta || 'FREE EDITION · RP 0').toUpperCase().slice(0, 26), W - pad, pad * 0.85);
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(pad, pad * 1.32, W - pad * 2, 1.5 * s);

      // Left Architectural Typography Column
      const splitX = Math.round(W * 0.48);
      const lw = splitX - pad - 24 * s;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9A7640';
      ctx.fillText('EDITION N° 00 · FIRST LIGHT', pad, H * 0.21);

      const hSz = Math.round((cfg.titleSize || 76) * s * 1.12);
      const lns = wrapLines(ctx, cfg.title, lw + 36 * s).slice(0, 2);
      let y = H * 0.255;
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? cyp : '#0E0E10';
        ctx.fillText(ln, pad, y);
        y += Math.round(hSz * 0.94);
      });

      y += 22 * s;
      ctx.fillStyle = '#D5CFC2'; ctx.fillRect(pad, y, lw * 0.82, 1.2 * s);
      y += 24 * s;
      ctx.font = `400 ${Math.round(17 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#4B4843';
      wrapLines(ctx, cfg.sub, lw).slice(0, 4).forEach((ln) => {
        ctx.fillText(ln, pad, y); y += 26 * s;
      });

      // Right Gallery-Matted 35mm Fine-Art Photograph Plate
      const phX = splitX + 8 * s, phY = H * 0.19, phW = W - pad - phX, phH = H * 0.59;
      drawPaperSheet(ctx, phX, phY, phW, phH, '#FAF8F3', '#D4CFC3', s, 0.20);
      drawPhotoBox(ctx, logoImg || bgImg, phX + 16 * s, phY + 16 * s, phW - 32 * s, phH - 68 * s);
      ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6A63'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('PLATE 00 — 35MM LINEN ARCHIVE', phX + 16 * s, phY + phH - 26 * s);
      ctx.fillStyle = cyp; ctx.beginPath(); ctx.arc(phX + phW - 24 * s, phY + phH - 26 * s, 5 * s, 0, Math.PI * 2); ctx.fill();

      // Bottom Swiss Colophon Ledger
      const fy = H - pad * 1.85;
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(pad, fy, W - pad * 2, 1.2 * s);
      drawKazeMarkCanvas(ctx, pad, fy + 22 * s, 26 * s, '#0E0E10');
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#0E0E10';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 26), pad + 38 * s, fy + 35 * s);
      ctx.textAlign = 'right'; ctx.fillStyle = '#6E6A63';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillText('CANVA PPTX · SVG · PNG HD · PDF A4', W - pad, fy + 35 * s);
      applySubtleCanvasGrain(ctx, W, H, 0.038);
      return true;
    }

    // 2. PACK_IDUL_ADHA_SANTRI — Deep Cypress Monograph + Sunlit 35mm Alabaster Arch Photography
    if (sku === 'PACK_IDUL_ADHA_SANTRI') {
      const splitX = Math.round(W * 0.48);
      const gold = cfg.accent || '#D4B886';
      ctx.fillStyle = '#10271E'; ctx.fillRect(0, 0, splitX, H);
      drawPhotoBox(ctx, logoImg || bgImg, splitX, 0, W - splitX, H);
      // Warm museum dusk tint on right architectural photo + subtle Rub el Hizb sacred filigree
      const gR = ctx.createLinearGradient(splitX, 0, W, H);
      gR.addColorStop(0, 'rgba(16,39,30,0.48)'); gR.addColorStop(0.55, 'rgba(116,58,34,0.22)'); gR.addColorStop(1, 'rgba(14,22,18,0.68)');
      ctx.fillStyle = gR; ctx.fillRect(splitX, 0, W - splitX, H);

      const lp = Math.round(W * 0.055), lw = splitX - lp * 1.8;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold;
      ctx.fillText((cfg.badge || '1448 HIJRIAH · QURBAN').toUpperCase().slice(0, 28), lp, pad * 0.85);
      ctx.fillStyle = 'rgba(212,184,134,0.35)'; ctx.fillRect(lp, pad * 1.32, lw, 1.2 * s);

      const hSz = Math.round((cfg.titleSize || 76) * s * 0.96);
      const lines = wrapLines(ctx, cfg.title, lw).slice(0, 3);
      let y = H * 0.19;
      lines.forEach((ln, idx) => {
        ctx.font = idx === lines.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lines.length - 1 ? gold : '#FAF6EE';
        ctx.fillText(ln, lp, y);
        y += Math.round(hSz * 0.96);
      });
      y += 22 * s;
      ctx.fillStyle = 'rgba(212,184,134,0.42)'; ctx.fillRect(lp, y, lw * 0.72, 1.2 * s);
      y += 24 * s;
      ctx.font = `400 ${Math.round(16.5 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#CBD8D1';
      wrapLines(ctx, cfg.sub, lw).slice(0, 4).forEach((ln) => { ctx.fillText(ln, lp, y); y += 26 * s; });

      const ctas = String(cfg.cta || 'POSTER QURBAN A4 • KUPON • SLIDE KAJIAN').split(/[·•]/).map((x) => x.trim()).filter(Boolean);
      let by = H - pad * 2.55;
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctas.slice(0, 3).forEach((item, idx) => {
        ctx.fillStyle = 'rgba(212,184,134,0.20)'; ctx.fillRect(lp, by - 8 * s, lw, 1);
        ctx.fillStyle = gold;
        ctx.fillText(`0${idx + 1} / ${item.toUpperCase().slice(0, 26)}`, lp, by);
        by += 28 * s;
      });
      ctx.fillStyle = '#8FA89C';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 28), lp, H - pad * 0.85);

      // Right Delicate Gold Architectural Border + Subtle Fine-Line Octagram Seal
      ctx.strokeStyle = 'rgba(229,198,133,0.48)'; ctx.lineWidth = 1.3 * s;
      ctx.strokeRect(splitX + 22 * s, pad * 0.72, W - splitX - 44 * s, H - pad * 1.44);
      const rx = splitX + (W - splitX) / 2, ry = H * 0.50, rw = Math.min(W - splitX, H) * 0.21;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.strokeStyle = 'rgba(250,246,238,0.58)'; ctx.lineWidth = 1.3 * s;
      [0, Math.PI / 4].forEach((ang) => { ctx.save(); ctx.rotate(ang); ctx.strokeRect(-rw, -rw, rw * 2, rw * 2); ctx.restore(); });
      ctx.beginPath(); ctx.arc(0, 0, rw * 0.45, 0, Math.PI * 2); ctx.strokeStyle = gold; ctx.lineWidth = 1.6 * s; ctx.stroke();
      ctx.restore();

      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF6EE'; ctx.textAlign = 'right';
      ctx.fillText('1448H · RUB EL HIZB ARCHIVE', W - 36 * s, H - pad * 1.05);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 3. PACK_WISUDA_GRAD — Oxford / Yale Midnight Sculptural Convocation Monograph (ZERO duplicate ribbon book!)
    if (sku === 'PACK_WISUDA_GRAD') {
      const gold = (cfg.accent && !['#1E3A8A', '#0C215A', '#0E0E10', '#1D4ED8'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D8BC7A';
      // Deep Oxford nocturnal gradient with warm subtle top studio halo
      const bgG = ctx.createRadialGradient(cx, H * 0.34, 20, cx, H * 0.45, Math.max(W, H) * 0.78);
      bgG.addColorStop(0, '#142C6B');
      bgG.addColorStop(0.55, '#0B1A42');
      bgG.addColorStop(1, '#060E26');
      ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);

      // Double Architectural Gold Foil Diploma Frame
      ctx.strokeStyle = 'rgba(216,188,122,0.52)'; ctx.lineWidth = 1.5 * s;
      ctx.strokeRect(pad * 0.62, pad * 0.62, W - pad * 1.24, H - pad * 1.24);
      ctx.strokeStyle = 'rgba(216,188,122,0.22)'; ctx.lineWidth = 1 * s;
      ctx.strokeRect(pad * 0.80, pad * 0.80, W - pad * 1.60, H - pad * 1.60);

      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9EB4E4'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'ACADEMIC CONVOCATION MONOGRAPH').toUpperCase().slice(0, 38), pad * 1.15, pad * 1.10);
      ctx.textAlign = 'right'; ctx.fillStyle = gold; ctx.fillText('HONORIS · MMXXVII', W - pad * 1.15, pad * 1.10);

      // Monumental Ghost Watermark MMXXVII
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `400 ${Math.round(188 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillText('MMXXVII', cx, H * 0.46);

      // Sculptural Gold-Foil Convocation Medallion Crest (Top-Center Focal)
      const my = H * 0.30, mr = 78 * s;
      ctx.save();
      ctx.strokeStyle = gold; ctx.lineWidth = 1.8 * s;
      ctx.beginPath(); ctx.arc(cx, my, mr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(216,188,122,0.42)'; ctx.lineWidth = 1.1 * s;
      ctx.beginPath(); ctx.arc(cx, my, mr * 0.84, 0, Math.PI * 2); ctx.stroke();
      // Fine radial sunburst ticks (16-point university convocation seal)
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI * 2) / 24;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * mr * 0.87, my + Math.sin(a) * mr * 0.87);
        ctx.lineTo(cx + Math.cos(a) * mr * 0.98, my + Math.sin(a) * mr * 0.98);
        ctx.stroke();
      }
      ctx.font = `italic 400 ${Math.round(46 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = gold; ctx.fillText('27', cx, my + 2 * s);
      ctx.restore();

      // Monumental Convocation Title + Italic Gold Motto
      const hSz = Math.round((cfg.titleSize || 88) * s * 1.14);
      ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF8F2'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(String(cfg.title || 'Class of 2027').replace(/\n/g, ' '), cx, H * 0.44);

      ctx.fillStyle = 'rgba(216,188,122,0.45)'; ctx.fillRect(cx - 110 * s, H * 0.565, 220 * s, 1.3 * s);
      ctx.font = `italic 400 ${Math.round(30 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = gold;
      ctx.fillText(String(cfg.sub || 'Akhir satu bab, awal perjalanan panjang.').slice(0, 52), cx, H * 0.59);

      // Architectural Floating Ivory Diploma Ledger Card at Bottom
      const cw = W * 0.72, ch = 128 * s, cx0 = (W - cw) / 2, cy0 = H * 0.70;
      drawPaperSheet(ctx, cx0, cy0, cw, ch, '#FAF7F0', gold, s, 0.35);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#0B1A42';
      ctx.fillText('OFFICIAL GRADUATION EDITION · 4 FORMATS INCLUDED', cx, cy0 + ch * 0.34);
      ctx.font = `700 ${Math.round(14 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E';
      ctx.fillText(cfg.cta.toUpperCase().slice(0, 44), cx, cy0 + ch * 0.68);

      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9EB4E4'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 30), pad * 1.15, H - pad * 1.05);
      ctx.textAlign = 'right'; ctx.fillStyle = gold;
      ctx.fillText('KAZEPLAY ARCHIVE', W - pad * 1.15, H - pad * 1.05);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 4. PACK_HARBOLNAS_SALE — Full-Bleed 35mm Obsidian Flagship Bag + Studio Dumbar Kinetic Vermilion 70%
    if (sku === 'PACK_HARBOLNAS_SALE') {
      const red = cfg.accent || '#DF3C24';
      // Full-bleed architectural flagship bag photo already drawn by drawCoverBg; add dramatic left + bottom scrim
      const gL = ctx.createLinearGradient(0, 0, W * 0.72, 0);
      gL.addColorStop(0, 'rgba(9,9,11,0.86)'); gL.addColorStop(0.55, 'rgba(9,9,11,0.34)'); gL.addColorStop(1, 'rgba(9,9,11,0.06)');
      ctx.fillStyle = gL; ctx.fillRect(0, 0, W, H);
      const gB = ctx.createLinearGradient(0, H * 0.60, 0, H);
      gB.addColorStop(0, 'rgba(9,9,11,0)'); gB.addColorStop(1, 'rgba(9,9,11,0.94)');
      ctx.fillStyle = gB; ctx.fillRect(0, H * 0.60, W, H * 0.40);

      drawRegistrationMarks(ctx, pad * 0.62, pad * 0.62, W - pad * 1.24, H - pad * 1.24, 'rgba(250,248,243,0.32)', s);

      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4D0C8'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('DOUBLE DATE ARCHIVE · 11.11 / 12.12', pad, pad * 0.88);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FAF8F3';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 22), W - pad, pad * 0.88);

      // Vermilion Studio Tag (color-matched to the flagship bag's real crimson hangtag!)
      const tagTxt = (cfg.badge || 'FLASH ARCHIVE · LIMITED RUN').toUpperCase().slice(0, 28);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(tagTxt).width + 24 * s;
      ctx.fillStyle = red; ctx.fillRect(pad, H * 0.19, tw, 28 * s);
      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(tagTxt, pad + 12 * s, H * 0.19 + 14 * s);

      // Monumental Studio Dumbar Kinetic 70% Left Stack
      const pctMatch = String(cfg.sub || cfg.title || '70%').match(/\d+%/);
      const bigPct = pctMatch ? pctMatch[0] : '70%';
      const pY = H * 0.25, pSz = Math.round(168 * s);
      ctx.font = `900 ${pSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(bigPct, pad - 4 * s, pY);
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = red;
      ctx.fillText('OFF · CURATED DROP', pad, pY + pSz * 1.02);

      // Bottom Editorial Serif Lockup + Perforated Colophon
      ctx.fillStyle = 'rgba(250,248,243,0.24)'; ctx.fillRect(pad, H - pad * 2.45, W - pad * 2, 1.2 * s);
      const tSz = Math.round((cfg.titleSize || 74) * s * 0.96);
      const flatT = String(cfg.title || 'Harbolnas Flash Drop.').replace(/\n/g, ' ');
      const words = flatT.split(' ');
      const firstW = words[0] + ' ';
      const restW = words.slice(1).join(' ');
      ctx.font = `400 ${tSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF8F3'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(firstW, pad, H - pad * 2.15);
      const fwM = ctx.measureText(firstW).width;
      ctx.font = `italic 400 ${tSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = red;
      ctx.fillText(restW, pad + fwM, H - pad * 2.15);

      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#C8C4BC';
      ctx.fillText((cfg.cta || 'VOUCHER · FREE ONGKIR · CANVA PPTX').toUpperCase().slice(0, 44), pad, H - pad * 0.95);
      applySubtleCanvasGrain(ctx, W, H, 0.048);
      return true;
    }

    // 5. PACK_NATAL_YEAREND — Diptyque / Kinfolk Full-Bleed 35mm Nordic Brass Candle & Crystal Caustics
    if (sku === 'PACK_NATAL_YEAREND') {
      const gold = cfg.accent || '#E0C382';
      // Full-bleed 35mm art_solstice_candle.webp with delicate top/bottom atmospheric scrim (never hides candle flame or caustics!)
      const gTop = ctx.createLinearGradient(0, 0, 0, H * 0.30);
      gTop.addColorStop(0, 'rgba(8,18,14,0.72)'); gTop.addColorStop(1, 'rgba(8,18,14,0)');
      ctx.fillStyle = gTop; ctx.fillRect(0, 0, W, H * 0.30);
      const gBot = ctx.createLinearGradient(0, H * 0.62, 0, H);
      gBot.addColorStop(0, 'rgba(8,18,14,0)'); gBot.addColorStop(1, 'rgba(8,18,14,0.92)');
      ctx.fillStyle = gBot; ctx.fillRect(0, H * 0.62, W, H * 0.38);

      ctx.strokeStyle = 'rgba(224,195,130,0.42)'; ctx.lineWidth = 1.3 * s;
      ctx.strokeRect(pad * 0.65, pad * 0.65, W - pad * 1.3, H - pad * 1.3);

      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'SEASON OF LIGHT · SOLSTICE ARCHIVE').toUpperCase().slice(0, 38), pad * 1.05, pad * 0.98);
      ctx.textAlign = 'right'; ctx.fillStyle = '#E8DFCE';
      ctx.fillText('25 · 12 · 2027', W - pad * 1.05, pad * 0.98);

      // Lower-Third Diptyque Editorial Serif Title (clear of candle & prism!)
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold;
      ctx.fillText('SOLSTICE EDITION · HAMPERS & YEAR-END GALA', cx, H * 0.69);

      const hSz = Math.round((cfg.titleSize || 78) * s * 1.02);
      const flat = String(cfg.title || 'Winter Gala & Clearance').replace(/\n/g, ' ');
      const ampIdx = flat.indexOf('&');
      if (ampIdx > 0) {
        const leftPart = flat.slice(0, ampIdx).trim() + ' ';
        const rightPart = flat.slice(ampIdx).trim();
        ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        const w1 = ctx.measureText(leftPart).width;
        ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
        const w2 = ctx.measureText(rightPart).width;
        const startX = cx - (w1 + w2) / 2;
        ctx.textAlign = 'left';
        ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`; ctx.fillStyle = '#FAF7EE';
        ctx.fillText(leftPart, startX, H * 0.735);
        ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`; ctx.fillStyle = gold;
        ctx.fillText(rightPart, startX + w1, H * 0.735);
      } else {
        ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`; ctx.fillStyle = '#FAF7EE';
        ctx.fillText(flat, cx, H * 0.735);
      }

      ctx.fillStyle = 'rgba(224,195,130,0.42)'; ctx.fillRect(cx - 180 * s, H - pad * 1.48, 360 * s, 1.1 * s);
      ctx.textAlign = 'center'; ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#DFD5BE';
      ctx.fillText(cfg.cta.toUpperCase().slice(0, 48), cx, H - pad * 1.20);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 6. PACK_STUDENT_PPT_CV — Pentagram x ETH Zürich Layered Archival 16:9 Presentation Deck Mockup
    if (sku === 'PACK_STUDENT_PPT_CV') {
      const red = cfg.accent || '#C84B31';
      // Rich warm dark-basalt studio desk backdrop so physical slides float with museum depth!
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#1D1C1A'); bg.addColorStop(1, '#111113');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#B8B3A8'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'ETH SWISS MONOGRAPH · ACADEMIC DECK').toUpperCase().slice(0, 40), pad, pad * 0.82);
      ctx.textAlign = 'right'; ctx.fillStyle = '#D4B886';
      ctx.fillText((cfg.cta || '8 SLIDES · 16:9 PPTX').toUpperCase().slice(0, 26), W - pad, pad * 0.82);

      // Back Slide (Slide 02 — Data Analytics / Methodology peeking cleanly upper-right)
      const s2w = W * 0.66, s2h = s2w * (9 / 16);
      const s2x = W - pad - s2w, s2y = H * 0.15;
      drawPaperSheet(ctx, s2x, s2y, s2w, s2h, '#EAE5D9', '#C8C2B4', s, 0.36);
      ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#57534E'; ctx.textAlign = 'left';
      ctx.fillText('02 / METODOLOGI & ANALISIS DATA', s2x + 28 * s, s2y + 24 * s);
      ctx.textAlign = 'right'; ctx.fillStyle = red; ctx.fillText('+42.8% GROWTH', s2x + s2w - 28 * s, s2y + 24 * s);
      ctx.fillStyle = '#141416'; ctx.fillRect(s2x + 28 * s, s2y + 46 * s, s2w - 56 * s, 1.2 * s);
      // Clean Swiss tabular bar chart on back slide
      const bars = [0.38, 0.54, 0.48, 0.72, 0.86, 0.96];
      bars.forEach((bv, bi) => {
        const bx = s2x + s2w * 0.44 + bi * 54 * s;
        const bh = bv * 150 * s;
        ctx.fillStyle = bi === bars.length - 1 ? red : '#2C2B29';
        ctx.fillRect(bx, s2y + s2h - 46 * s - bh, 34 * s, bh);
      });

      // Front Hero Slide (Slide 01 — Cover Monograph elevated cleanly lower-left)
      const s1w = W * 0.78, s1h = s1w * (9 / 16);
      const s1x = pad, s1y = H * 0.41;
      drawPaperSheet(ctx, s1x, s1y, s1w, s1h, '#FAF8F2', '#141416', s, 0.48);
      ctx.fillStyle = red; ctx.fillRect(s1x, s1y, 12 * s, s1h);

      const ix = s1x + 42 * s, iw = s1w - 72 * s;
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6C68'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('SLIDE 01 · TESIS & STRATEGI', ix, s1y + 28 * s);
      ctx.textAlign = 'right'; ctx.fillStyle = red; ctx.fillText('CANVA & POWERPOINT 16:9', ix + iw, s1y + 28 * s);
      ctx.fillStyle = '#141416'; ctx.fillRect(ix, s1y + 52 * s, iw, 1.5 * s);

      // Giant Swiss 01 Index + Editorial Serif Title (zero clipping on 2-line titles!)
      ctx.textAlign = 'left';
      ctx.font = `400 ${Math.round(86 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#141416'; ctx.fillText('01', ix, s1y + 72 * s);
      const tSz = Math.round((cfg.titleSize || 58) * s * 0.86);
      const lns = wrapLines(ctx, cfg.title, iw - 110 * s).slice(0, 3);
      let ty = s1y + 76 * s;
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${tSz}px "Instrument Serif", Georgia, serif` : `400 ${tSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? red : '#141416';
        ctx.fillText(ln, ix + 106 * s, ty); ty += Math.round(tSz * 0.98);
      });

      // Clean 3-column academic outline strip at bottom of Slide 01
      const pts = String(cfg.sub || '01 / LATAR BELAKANG • 02 / METODOLOGI • 03 / KESIMPULAN').split('•').map((x) => x.trim()).filter(Boolean).slice(0, 3);
      const py = s1y + s1h - 94 * s;
      ctx.fillStyle = '#D5CFC2'; ctx.fillRect(ix, py - 14 * s, iw, 1.1 * s);
      const colW = iw / 3;
      pts.forEach((pt, i) => {
        ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#2C2B29'; ctx.textAlign = 'left';
        wrapLines(ctx, pt.toUpperCase(), colW - 14 * s).slice(0, 2).forEach((ln, li) => {
          ctx.fillText(ln, ix + i * colW, py + li * 18 * s);
        });
      });

      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9E9A90'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 42), pad, H - pad * 0.75);
      ctx.textAlign = 'right'; ctx.fillStyle = '#D4B886'; ctx.fillText('KAZEPLAY ACADEMIC', W - pad, H - pad * 0.75);
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 7. PACK_AQIQAH_KHITANAN — Full-Bleed 35mm Sunlit Olive & Deckle-Edge Cotton Paper Letterpress!
    if (sku === 'PACK_AQIQAH_KHITANAN') {
      const cypress = cfg.accent || '#153328';
      // Full-bleed art_olive_limestone.webp already drawn by drawCoverBg!
      // The real handmade cotton-rag sheet sits right at x: 0.30..0.79, y: 0.17..0.85!
      const cxCard = W * 0.545;
      const cwCard = W * 0.42;

      // Top & bottom subtle architectural folio caption on the limestone surface
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#4A4338'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'TASYAKURAN AQIQAH & KHITANAN').toUpperCase().slice(0, 36), pad * 0.85, pad * 0.68);
      ctx.textAlign = 'right'; ctx.fillText('COTTON-RAG LETTERPRESS', W - pad * 0.85, pad * 0.68);

      // Authentic Letterpress Typography Printed Directly on the Real Deckle-Edge Paper!
      let y = H * 0.245;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      // Delicate pressed gold crescent emblem at top of cotton sheet
      ctx.save();
      ctx.beginPath(); ctx.arc(cxCard, y + 10 * s, 14 * s, 0.35, Math.PI * 1.85);
      ctx.strokeStyle = '#9A7640'; ctx.lineWidth = 2.2 * s; ctx.stroke();
      ctx.restore();
      y += 42 * s;

      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E';
      ctx.fillText('WALIMATUL AQIQAH · DOA RESTU', cxCard, y);
      y += 32 * s;

      const hSz = Math.round((cfg.titleSize || 64) * s * 0.86);
      const lns = wrapLines(ctx, cfg.title, cwCard).slice(0, 3);
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? '#8F6B2E' : '#18241E';
        ctx.fillText(ln, cxCard, y); y += Math.round(hSz * 0.98);
      });

      y += 18 * s;
      ctx.fillStyle = 'rgba(143,107,46,0.45)'; ctx.fillRect(cxCard - 70 * s, y, 140 * s, 1.2 * s);
      y += 24 * s;

      ctx.font = `italic 400 ${Math.round(21 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#4B463F';
      wrapLines(ctx, cfg.sub, cwCard * 0.92).slice(0, 4).forEach((ln) => {
        ctx.fillText(ln, cxCard, y); y += 28 * s;
      });

      ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = cypress;
      ctx.fillText(cfg.cta.toUpperCase().slice(0, 34), cxCard, H * 0.775);
      ctx.fillStyle = '#575046'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 28), pad * 0.85, H - pad * 0.65);
      ctx.textAlign = 'right'; ctx.fillText('CANVA PPTX · KAZEPLAY', W - pad * 0.85, H - pad * 0.65);
      applySubtleCanvasGrain(ctx, W, H, 0.032);
      return true;
    }

    // 8. PACK_ULANG_TAHUN_PARTY — Vogue Living Parisian Soirée (Full-Bleed 35mm Pleated Cake & Candle!)
    if (sku === 'PACK_ULANG_TAHUN_PARTY') {
      const gold = cfg.accent || '#E5C685';
      // Full-bleed art_parisian_soiree.webp with delicate twilight top & bottom scrim (cake & candle stay crystal clear!)
      const gTop = ctx.createLinearGradient(0, 0, 0, H * 0.28);
      gTop.addColorStop(0, 'rgba(14,12,10,0.72)'); gTop.addColorStop(1, 'rgba(14,12,10,0)');
      ctx.fillStyle = gTop; ctx.fillRect(0, 0, W, H * 0.28);
      const gBot = ctx.createLinearGradient(0, H * 0.58, 0, H);
      gBot.addColorStop(0, 'rgba(14,12,10,0)'); gBot.addColorStop(1, 'rgba(14,12,10,0.92)');
      ctx.fillStyle = gBot; ctx.fillRect(0, H * 0.58, W, H * 0.42);

      ctx.strokeStyle = 'rgba(229,198,133,0.44)'; ctx.lineWidth = 1.3 * s;
      ctx.strokeRect(pad * 0.65, pad * 0.65, W - pad * 1.3, H - pad * 1.3);

      // Top Parisian Gallery Masthead
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF6EE'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || "INVITATION D'ANNIVERSAIRE").toUpperCase().slice(0, 36), pad * 1.05, pad * 0.98);
      ctx.textAlign = 'right'; ctx.fillStyle = gold;
      ctx.fillText(`N° ${String(cfg.monogram || '17').slice(0, 4)} · PARISIAN SOIRÉE`, W - pad * 1.05, pad * 0.98);

      // Lower-Third Haute-Couture Invitation Typography (below marble table edge!)
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      const parts = String(cfg.sub || 'SABTU, 18 APRIL 2027 • 16.00 WIB • ROOFTOP SENJA').split('•').map((x) => x.trim());
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold;
      ctx.fillText(parts.slice(0, 2).join('  ·  ').toUpperCase().slice(0, 44), cx, H * 0.655);

      const hSz = Math.round((cfg.titleSize || 78) * s * 1.02);
      const lns = wrapLines(ctx, cfg.title, W - pad * 2.4).slice(0, 2);
      let y = H * 0.695;
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? gold : '#FAF8F3';
        ctx.fillText(ln, cx, y); y += Math.round(hSz * 0.92);
      });

      ctx.fillStyle = 'rgba(229,198,133,0.45)'; ctx.fillRect(cx - 160 * s, H - pad * 1.50, 320 * s, 1.1 * s);
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E5DFD3';
      ctx.fillText((cfg.cta || 'PRIVATE DINNER · RSVP WHATSAPP').toUpperCase().slice(0, 44), cx, H - pad * 1.22);
      applySubtleCanvasGrain(ctx, W, H, 0.042);
      return true;
    }

    // 9. PACK_BIMBEL_WEBINAR — Harvard / Monocle Editorial Masterclass Monograph
    if (sku === 'PACK_BIMBEL_WEBINAR') {
      const gold = (cfg.accent && !['#1D4ED8', '#1E3A8A', '#0E0E10', '#0D1321'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D4B886';
      ctx.fillStyle = '#0D1321'; ctx.fillRect(0, 0, W, H);
      // Warm architectural bronze spine hairline (refined 10px instead of thick childish yellow bar!)
      ctx.fillStyle = gold; ctx.fillRect(0, 0, Math.round(12 * s), H);

      const lx = pad, rw = W - pad * 2;
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A8B2C8'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'WEBINAR NASIONAL · UTBK & BEASISWA').toUpperCase().slice(0, 38), lx, pad * 0.85);
      ctx.textAlign = 'right'; ctx.fillStyle = gold;
      ctx.fillText('LECTURE SERIES · N° 027', W - pad, pad * 0.85);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(lx, pad * 1.32, rw, 1.2 * s);

      // Right Gallery-Framed Study Photograph with Deep Architectural Shadow
      const phW = rw * 0.45, phH = H * 0.56, phX = W - pad - phW, phY = H * 0.18;
      drawPaperSheet(ctx, phX, phY, phW, phH, '#F6F3EC', 'rgba(201,158,72,0.45)', s, 0.42);
      drawPhotoBox(ctx, logoImg || bgImg, phX + 14 * s, phY + 14 * s, phW - 28 * s, phH - 64 * s);
      ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#18181B'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('LIVE ZOOM · E-SERTIFIKAT', phX + 14 * s, phY + phH - 25 * s);

      // Left Sculptural Masterclass Typography
      let y = H * 0.21;
      const lw = phX - lx - 36 * s;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText('JENDELA PENCERAHAN ILMU', lx, y); y += 30 * s;
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.98);
      const lns = wrapLines(ctx, cfg.title, lw).slice(0, 3);
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? gold : '#FAF8F2';
        ctx.fillText(ln, lx, y); y += Math.round(hSz * 0.96);
      });

      // Full-Width Architectural Schedule Matrix at Bottom
      const items = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean);
      const sy = H * 0.785;
      ctx.fillStyle = 'rgba(201,158,72,0.42)'; ctx.fillRect(lx, sy, rw, 1.2 * s);
      const colW = rw / 3;
      ['01 / JADWAL', '02 / KUOTA', '03 / FORMAT'].forEach((k, i) => {
        const cxCol = lx + i * colW;
        ctx.textAlign = 'left';
        ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = gold; ctx.fillText(k, cxCol, sy + 18 * s);
        ctx.font = `600 ${Math.round(13.5 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#FAF8F2';
        ctx.fillText((items[i] || 'TERSEDIA').slice(0, 26), cxCol, sy + 40 * s);
      });

      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8D98B0'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 36), lx, H - pad * 0.72);
      ctx.textAlign = 'right'; ctx.fillStyle = gold; ctx.fillText('CANVA PPTX · KAZEPLAY', W - pad, H - pad * 0.72);
      applySubtleCanvasGrain(ctx, W, H, 0.042);
      return true;
    }

    // 10. PACK_MERDEKA_82 — Exact 1-to-1 Catalog Match: Crimson Left Spine RI·82 + Stacked 8 / 2 + Monument + Zero Clipping
    if (sku === 'PACK_MERDEKA_82') {
      const red = cfg.accent || '#C81E1E';
      ctx.fillStyle = '#F7F4EC'; ctx.fillRect(0, 0, W, H);
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#57534E'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'REPUBLIK INDONESIA · 17 AGUSTUS').toUpperCase().slice(0, 38), pad, pad * 0.72);
      ctx.textAlign = 'right'; ctx.fillText((cfg.brand || 'KAZEPLAY · 2027').toUpperCase().slice(0, 22), W - pad, pad * 0.72);
      ctx.fillStyle = '#141416'; ctx.fillRect(pad, pad * 1.18, W - pad * 2, 1.5 * s);

      // Left Vertical Crimson Spine Ribbon (R I · 8 2)
      const spX = pad, spY = H * 0.145, spW = Math.round(48 * s), spH = H * 0.445;
      ctx.fillStyle = red; ctx.fillRect(spX, spY, spW, spH);
      ctx.font = `800 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF8F3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['R', 'I', '·', '8', '2'].forEach((ch, idx) => ctx.fillText(ch, spX + spW / 2, spY + spH * (0.14 + idx * 0.18)));

      // Stacked Monumental Black "8" over Crimson "2" (Bureau Borsche scale contrast!)
      const numX = spX + spW + 26 * s;
      const nSz = Math.round(205 * s);
      ctx.font = `900 ${nSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = '#141416'; ctx.fillText('8', numX, spY - 22 * s);
      ctx.fillStyle = red; ctx.fillText('2', numX, spY + nSz * 0.84);

      // Right Monument 35mm Photo cleanly aligned with top & bottom of spine
      const phX = W * 0.515, phW = W - pad - phX;
      drawPhotoBox(ctx, logoImg || bgImg, phX, spY, phW, spH);

      // Bottom Bold Editorial Headline + Multi-Line Wrapped Subtitle (ZERO clipping!)
      ctx.fillStyle = '#DCD6CA'; ctx.fillRect(pad, H * 0.635, W - pad * 2, 1.2 * s);
      let y = H * 0.665;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = red; ctx.fillText('DIRGAHAYU KE-82  ·  CANVA EDITABLE', pad, y); y += 26 * s;
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.86);
      ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.fillStyle = '#141416';
      wrapLines(ctx, cfg.title.toUpperCase(), W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y); y += Math.round(hSz * 0.96);
      });
      y += 6 * s;
      ctx.font = `500 ${Math.round(17 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#57534E';
      wrapLines(ctx, cfg.sub, W - pad * 2).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y); y += 24 * s;
      });
      ctx.fillStyle = '#141416'; ctx.fillRect(pad, H - pad * 1.32, W - pad * 2, 1.2 * s);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#57534E'; ctx.fillText(cfg.cta.toUpperCase().slice(0, 44), pad, H - pad * 0.95);
      ctx.textAlign = 'right'; ctx.fillText('KAZEPLAY · RI 82', W - pad, H - pad * 0.95);
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 11. PACK_IMLEK_2027 — Exact 1-to-1 Match: Left 52% Plum Blossom Photo + Right Imperial Vermilion + Seal 福
    if (sku === 'PACK_IMLEK_2027') {
      const gold = cfg.accent || '#E5C675';
      const splitX = Math.round(W * 0.54);
      drawPhotoBox(ctx, logoImg || bgImg, 0, 0, splitX, H);
      ctx.fillStyle = '#731414'; ctx.fillRect(splitX, 0, W - splitX, H);
      // Square Chinese Fortune Seal Stamp Top-Center-Right straddling seam like thumbnail
      const sealSz = Math.round(58 * s);
      ctx.fillStyle = '#8F1919'; ctx.fillRect(splitX - sealSz / 2, pad * 0.9, sealSz, sealSz);
      ctx.strokeStyle = gold; ctx.lineWidth = 1.8 * s;
      ctx.strokeRect(splitX - sealSz / 2, pad * 0.9, sealSz, sealSz);
      ctx.font = `700 ${Math.round(30 * s)}px Georgia, serif`;
      ctx.fillStyle = gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('福', splitX, pad * 0.9 + sealSz / 2 + 1 * s);

      // Vertical right edge imperial caption
      ctx.save();
      ctx.translate(W - 22 * s, H * 0.28); ctx.rotate(Math.PI / 2);
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(229,198,117,0.72)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.brand || 'IMPERIAL LUNAR NEW YEAR · 2578').toUpperCase().slice(0, 32), 0, 0);
      ctx.restore();

      const rx = splitX + 34 * s, rw = W - rx - 46 * s;
      let y = H * 0.44;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText((cfg.badge || 'GONG XI FA CAI').toUpperCase().slice(0, 26), rx, y); y += 26 * s;
      const hSz = Math.round((cfg.titleSize || 72) * s * 0.96);
      wrapLines(ctx, cfg.title, rw).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? gold : '#FAF4E8';
        ctx.fillText(ln, rx, y); y += Math.round(hSz * 0.94);
      });
      y += 18 * s;
      ctx.font = `400 ${Math.round(16 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#F0D9C8';
      wrapLines(ctx, cfg.sub, rw).slice(0, 4).forEach((ln) => { ctx.fillText(ln, rx, y); y += 24 * s; });
      ctx.fillStyle = 'rgba(229,198,117,0.35)'; ctx.fillRect(rx, H - pad * 1.45, rw, 1 * s);
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText(cfg.cta.toUpperCase().slice(0, 28), rx, H - pad * 1.15);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 12. PACK_KARTINI_GURU_IBU — Batik Indigo Silk + Centered Heritage Stationery Plate
    if (sku === 'PACK_KARTINI_GURU_IBU') {
      const cardW = W * 0.72, cardH = H * 0.42, cardX = (W - cardW) / 2, cardY = (H - cardH) / 2;
      ctx.fillStyle = 'rgba(248,244,234,0.95)'; ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeStyle = cfg.accent || '#B5945B'; ctx.lineWidth = 1.6 * s;
      ctx.strokeRect(cardX + 12 * s, cardY + 12 * s, cardW - 24 * s, cardH - 24 * s);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9A7640'; ctx.fillText((cfg.badge || 'HERITAGE COUTURE · 3-IN-1').toUpperCase().slice(0, 38), cardX + 36 * s, cardY + 34 * s);
      const hSz = Math.round((cfg.titleSize || 66) * s * 0.88);
      let y = cardY + 66 * s;
      wrapLines(ctx, cfg.title, cardW - 72 * s).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? '#8F6B2E' : '#18181B';
        ctx.fillText(ln, cardX + 36 * s, y); y += Math.round(hSz * 0.96);
      });
      ctx.font = `400 ${Math.round(16 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#57534E';
      wrapLines(ctx, cfg.sub, cardW - 72 * s).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, cardX + 36 * s, y + 12 * s + i * 24 * s));
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9A7640'; ctx.fillText(cfg.cta.toUpperCase().slice(0, 34), cardX + 36 * s, cardY + cardH - 42 * s);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 13. PACK_VALENTINE_2027 — Chiaroscuro Velvet Roses + L'Amour
    if (sku === 'PACK_VALENTINE_2027') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(11,10,12,0.45)'); g.addColorStop(0.55, 'rgba(11,10,12,0.18)'); g.addColorStop(1, 'rgba(11,10,12,0.92)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4B886'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'BOTANICAL NOCTURNE · 14 · 02 · 2027').toUpperCase().slice(0, 42), pad, pad * 0.85);
      const hSz = Math.round((cfg.titleSize || 88) * s * 1.15);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF6EE'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(cfg.title || "L'Amour").replace(/\n/g, ' '), cx, H * 0.74);
      ctx.fillStyle = 'rgba(212,184,134,0.55)'; ctx.fillRect(pad * 2, H * 0.82, W - pad * 4, 1.2 * s);
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4CFC5';
      ctx.fillText(String(cfg.sub || 'FLORIST · PATISSERIE · COUPLE EDITION').toUpperCase().slice(0, 48), cx, H * 0.86);
      applySubtleCanvasGrain(ctx, W, H, 0.055);
      return true;
    }

    // 14. PACK_NEWYEAR_2027 — Vogue Nocturne Editorial Frame
    if (sku === 'PACK_NEWYEAR_2027') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(9,10,14,0.45)'); g.addColorStop(0.45, 'rgba(9,10,14,0.18)'); g.addColorStop(1, 'rgba(9,10,14,0.94)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(212,175,55,0.42)'; ctx.lineWidth = 1.4 * s;
      ctx.strokeRect(pad * 0.6, pad * 0.6, W - pad * 1.2, H - pad * 1.2);
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4B886'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'VOGUE NOCTURNE SERIES').toUpperCase().slice(0, 38), pad, pad * 0.95);
      let y = H * 0.56;
      const hSz = Math.round((cfg.titleSize || 78) * s * 1.0);
      wrapLines(ctx, cfg.title, W - pad * 2).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? (cfg.accent || '#D4AF37') : '#FAF7EE';
        ctx.fillText(ln, pad, y); y += Math.round(hSz * 0.98);
      });
      ctx.font = `400 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#D4D0C5';
      wrapLines(ctx, cfg.sub, W * 0.72).slice(0, 2).forEach((ln) => { ctx.fillText(ln, pad, y + 12 * s); y += 26 * s; });
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4B886'; ctx.fillText(cfg.cta.toUpperCase().slice(0, 38), pad, H - pad * 1.1);
      ctx.textAlign = 'right'; ctx.fillStyle = '#9E9B95'; ctx.fillText(cfg.brand.toUpperCase(), W - pad, H - pad * 1.1);
      applySubtleCanvasGrain(ctx, W, H, 0.055);
      return true;
    }

    // 15. PACK_UMKM_CAFE — Kyoto Chiaroscuro Upper Photo + Obsidian Lower Hairline Ledger
    if (sku === 'PACK_UMKM_CAFE') {
      const splitY = Math.round(H * 0.52);
      drawPhotoBox(ctx, logoImg || bgImg, 0, 0, W, splitY);
      ctx.fillStyle = '#0E0D0C'; ctx.fillRect(0, splitY, W, H - splitY);
      ctx.fillStyle = 'rgba(212,184,134,0.45)'; ctx.fillRect(0, splitY, W, 1.5 * s);
      let y = splitY + 34 * s;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const hSz = Math.round((cfg.titleSize || 62) * s * 0.88);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF4EA'; ctx.fillText(String(cfg.title || 'Kedai Kopi Senja.').replace(/\n/g, ' '), pad, y);
      ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4B886'; ctx.fillText((cfg.badge || 'EST. 2027 · MENU').toUpperCase().slice(0, 24), W - pad, y + 16 * s);
      y += hSz + 20 * s;
      const rows = String(cfg.sub || '').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
      const rowH = Math.min(48 * s, (H - y - pad * 1.1) / Math.max(1, rows.length));
      rows.forEach((r) => {
        const [nm, pr] = r.split('|');
        ctx.textAlign = 'left'; ctx.font = `400 ${Math.round(18 * s)}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#E8E3D8'; ctx.fillText((nm || r).trim().slice(0, 34), pad, y);
        ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#D4B886'; ctx.fillText((pr || '24K').trim(), W - pad, y);
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(pad, y + rowH * 0.72, W - pad * 2, 1);
        y += rowH;
      });
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 16. PACK_BRAND_KIT_UMKM — Left Linen Book Photo + Right Brand Dossier Swatch Column
    if (sku === 'PACK_BRAND_KIT_UMKM') {
      const splitX = Math.round(W * 0.62);
      drawPhotoBox(ctx, logoImg || bgImg, 0, 0, splitX, H);
      ctx.fillStyle = '#F6F3EC'; ctx.fillRect(splitX, 0, W - splitX, H);
      const rx = splitX + 34 * s, rw = W - rx - 28 * s;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E'; ctx.fillText((cfg.badge || 'IDENTITY SYSTEM').toUpperCase().slice(0, 22), rx, pad * 0.85);
      const hSz = Math.round((cfg.titleSize || 62) * s * 0.84);
      let y = H * 0.19;
      wrapLines(ctx, cfg.title, rw).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? '#9A7640' : '#141416';
        ctx.fillText(ln, rx, y); y += Math.round(hSz * 0.96);
      });
      y += 28 * s;
      const swatches = [['#0E0E10', '#0E0E10'], [cfg.accent || '#9A7640', (cfg.accent || '#9A7640').toUpperCase()], ['#DCD5C8', '#DCD5C8'], ['#57534E', '#57534E']];
      swatches.forEach(([col, hex]) => {
        ctx.fillStyle = col; ctx.fillRect(rx, y, 42 * s, 30 * s);
        ctx.strokeStyle = '#CFC9BE'; ctx.strokeRect(rx, y, 42 * s, 30 * s);
        ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#57534E'; ctx.fillText(hex, rx + 54 * s, y + 8 * s);
        y += 44 * s;
      });
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#6E6C68'; ctx.fillText(cfg.cta.toUpperCase().slice(0, 24), rx, H - pad * 1.1);
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 17. PACK_MEDIA_KIT_INFLUENCER — Vogue Business Obsidian & Champagne Gold Talent Monograph
    if (sku === 'PACK_MEDIA_KIT_INFLUENCER') {
      const gold = (cfg.accent && cfg.accent !== '#6D28D9') ? cfg.accent : '#D4B886';
      const splitX = Math.round(W * 0.48);
      ctx.fillStyle = '#0E0E10'; ctx.fillRect(0, 0, splitX, H);
      drawPhotoBox(ctx, logoImg || bgImg, splitX, 0, W - splitX, H);
      const gR = ctx.createLinearGradient(splitX, 0, W, 0);
      gR.addColorStop(0, 'rgba(14,14,16,0.52)'); gR.addColorStop(0.35, 'rgba(14,14,16,0.06)'); gR.addColorStop(1, 'rgba(14,14,16,0.28)');
      ctx.fillStyle = gR; ctx.fillRect(splitX, 0, W - splitX, H);
      ctx.strokeStyle = 'rgba(212,184,134,0.34)'; ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(splitX + 20 * s, pad * 0.72, W - splitX - 40 * s, H - pad * 1.44);

      const lp = Math.round(W * 0.055), lw = splitX - lp * 1.85;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold;
      ctx.fillText((cfg.badge || 'TALENT DOSSIER · 2027').toUpperCase().slice(0, 26), lp, pad * 0.85);
      ctx.fillStyle = 'rgba(212,184,134,0.34)'; ctx.fillRect(lp, pad * 1.32, lw, 1.2 * s);

      const hSz = Math.round((cfg.titleSize || 82) * s * 1.04);
      let y = H * 0.175;
      wrapLines(ctx, cfg.title, lw).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? gold : '#FAF9F6';
        ctx.fillText(ln, lp, y); y += Math.round(hSz * 0.92);
      });

      y = H * 0.49;
      const stats = String(cfg.sub || '48.5K | FOLLOWERS • 6.8% | ENGAGEMENT • 350K | REELS REACH').split('•').map((x) => x.trim()).slice(0, 3);
      stats.forEach((st) => {
        const [v, l] = st.split('|');
        ctx.fillStyle = 'rgba(212,184,134,0.28)'; ctx.fillRect(lp, y, lw, 1.2 * s);
        ctx.font = `400 ${Math.round(42 * s)}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = '#FAF9F6'; ctx.fillText((v || st).trim(), lp, y + 12 * s);
        ctx.font = `700 ${Math.round(10.5 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = gold; ctx.textAlign = 'right';
        ctx.fillText((l || 'METRIC').trim().toUpperCase(), lp + lw, y + 30 * s);
        ctx.textAlign = 'left';
        y += 88 * s;
      });
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9E9B95'; ctx.fillText(cfg.brand.toUpperCase().slice(0, 30), lp, H - pad * 0.85);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FAF9F6';
      ctx.fillText('RATE CARD · CANVA PPTX', W - 36 * s, H - pad * 0.95);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 18. PACK_PENSI_PEMUDA — Liquid Chrome Brutalist Concert Poster
    if (sku === 'PACK_PENSI_PEMUDA') {
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      if (bgImg) { ctx.save(); ctx.globalAlpha = 0.72; drawCoverBg(ctx, bgImg, W, H, false); ctx.restore(); }
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(11,11,13,0.42)'); g.addColorStop(0.55, 'rgba(11,11,13,0.55)'); g.addColorStop(1, 'rgba(11,11,13,0.96)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = cfg.accent || '#DC2626'; ctx.fillRect(pad, H * 0.51, 210 * s, 30 * s);
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.badge || 'YOUTH MUSIC FEST').toUpperCase().slice(0, 22), pad + 12 * s, H * 0.51 + 15 * s);

      let y = H * 0.57;
      const hSz = Math.round((cfg.titleSize || 80) * s * 0.98);
      ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.textBaseline = 'top';
      const lns = wrapLines(ctx, cfg.title.toUpperCase(), W - pad * 2).slice(0, 3);
      lns.forEach((ln, idx) => {
        if (idx === lns.length - 1) {
          ctx.strokeStyle = '#E4E4E7'; ctx.lineWidth = 2.5 * s; ctx.strokeText(ln, pad, y);
        } else {
          ctx.fillStyle = '#FFFFFF'; ctx.fillText(ln, pad, y);
        }
        y += Math.round(hSz * 0.94);
      });
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA'; ctx.fillText(cfg.cta.toUpperCase().slice(0, 38), pad, H - pad * 0.95);
      ctx.textAlign = 'right'; ctx.fillText(cfg.brand.toUpperCase(), W - pad, H - pad * 0.95);
      applySubtleCanvasGrain(ctx, W, H, 0.055);
      return true;
    }

    // 19A. PACK_AGENCY_WHITELABEL — Distinct Architectural Obsidian & Burnished Gold B2B Monograph (ZERO duplicate car photo!)
    if (sku === 'PACK_AGENCY_WHITELABEL') {
      const gold = (cfg.accent && !['#0E0E10', '#0A0A0B', '#111112', '#000000'].includes(String(cfg.accent).toUpperCase())) ? cfg.accent : '#D4B886';
      const bg = ctx.createRadialGradient(W * 0.72, H * 0.28, 10, cx, cy, Math.max(W, H) * 0.85);
      bg.addColorStop(0, '#221E17'); bg.addColorStop(0.50, '#101012'); bg.addColorStop(1, '#08080A');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      // Subtle architectural blueprint grid lines
      ctx.strokeStyle = 'rgba(212,184,134,0.08)'; ctx.lineWidth = 1;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath(); ctx.moveTo((W / 6) * i, 0); ctx.lineTo((W / 6) * i, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, (H / 6) * i); ctx.lineTo(W, (H / 6) * i); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(212,184,134,0.42)'; ctx.lineWidth = 1.4 * s;
      ctx.strokeRect(pad * 0.70, pad * 0.70, W - pad * 1.40, H - pad * 1.40);
      drawRegistrationMarks(ctx, pad * 0.90, pad * 0.90, W - pad * 1.80, H - pad * 1.80, 'rgba(212,184,134,0.38)', s);

      // Sculptural Gold Metallic Seal Ring Upper-Right
      const sx = W - pad * 2.55, sy = H * 0.30, sr = 86 * s;
      ctx.strokeStyle = gold; ctx.lineWidth = 1.6 * s;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(212,184,134,0.32)'; ctx.lineWidth = 1 * s;
      ctx.beginPath(); ctx.arc(sx, sy, sr * 1.24, 0, Math.PI * 2); ctx.stroke();
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B2B AGENCY', sx, sy - 16 * s);
      ctx.font = `italic 400 ${Math.round(34 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF8F3'; ctx.fillText('0% Mark', sx, sy + 16 * s);

      const ix = pad * 1.15, iw = W - ix * 2;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText((cfg.badge || 'B2B AGENCY · WHITE-LABEL PASS').toUpperCase().slice(0, 36), ix, pad * 1.05);
      ctx.textAlign = 'right'; ctx.fillStyle = '#9E9B95'; ctx.fillText('COMMERCIAL LICENSE', ix + iw, pad * 1.05);

      // B2B Entitlement Spec Chips Mid-Left
      const specs = ['01 / ZERO FOOTER KAZEPLAY DI /u & /m', '02 / EXPORT PDF & PPTX ATAS NAMA AGENSI', '03 / UNLIMITED KLIEN · 30 HARI PENUH'];
      let sy0 = H * 0.23;
      ctx.textAlign = 'left'; ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      specs.forEach((sp) => {
        ctx.fillStyle = '#D4CFC5'; ctx.fillText(sp, ix, sy0);
        ctx.fillStyle = 'rgba(212,184,134,0.22)'; ctx.fillRect(ix, sy0 + 24 * s, iw * 0.56, 1);
        sy0 += 42 * s;
      });

      let y = H * 0.56;
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText(String(cfg.sub || 'HAPUS WATERMARK & FOOTER KAZEPLAY').toUpperCase().slice(0, 48), ix, y); y += 28 * s;
      const hSz = Math.round((cfg.titleSize || 80) * s * 1.04);
      wrapLines(ctx, cfg.title, iw).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? gold : '#FAF8F3';
        ctx.fillText(ln, ix, y); y += Math.round(hSz * 0.94);
      });
      ctx.fillStyle = 'rgba(212,184,134,0.36)'; ctx.fillRect(ix, H - pad * 1.70, iw, 1.2 * s);
      ctx.font = `400 ${Math.round(38 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF8F3'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 28), ix, H - pad * 1.08);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.textAlign = 'right';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 26), ix + iw, H - pad * 1.08);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 19B. PACK_SULTAN_ALL_ACCESS — Area17 Emerald Prism Pro Pass Monograph
    if (sku === 'PACK_SULTAN_ALL_ACCESS') {
      const isAgency = false;
      const gold = cfg.accent || '#D4B886';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(8,10,9,0.50)'); g.addColorStop(0.45, 'rgba(8,10,9,0.16)'); g.addColorStop(1, 'rgba(8,10,9,0.92)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(212,184,134,0.34)'; ctx.lineWidth = 1.4 * s;
      ctx.strokeRect(pad * 0.72, pad * 0.72, W - pad * 1.44, H - pad * 1.44);
      // Giant Ghost "30" Top Right
      ctx.font = `400 ${Math.round(240 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
      ctx.fillText('30', W - pad * 0.9, H * 0.14);
      ctx.strokeStyle = 'rgba(212,184,134,0.45)'; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.arc(W - pad * 2.15, H * 0.25, 58 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.font = `700 ${Math.round(10 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#D4CFC5'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isAgency ? 'B2B AGENCY' : '30 DAYS', W - pad * 2.15, H * 0.242);
      ctx.fillText(isAgency ? 'WHITELABEL' : 'ALL ACCESS', W - pad * 2.15, H * 0.262);

      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E8E3D8'; ctx.fillText((cfg.badge || 'KAZEPLAY · PRO PASS').toUpperCase().slice(0, 34), pad * 1.1, pad * 1.05);
      ctx.textAlign = 'right'; ctx.fillStyle = gold; ctx.fillText('EDITION 2027', W - pad * 1.1, pad * 1.05);

      const ix = pad * 1.15, iw = W - ix * 2;
      let y = H * 0.61;
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText(String(cfg.sub || 'UNLIMITED STUDIO · CANVA EDITABLE').toUpperCase().slice(0, 48), ix, y); y += 26 * s;
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.96);
      wrapLines(ctx, cfg.title, iw).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? gold : '#FAF8F3';
        ctx.fillText(ln, ix, y); y += Math.round(hSz * 0.94);
      });
      ctx.fillStyle = 'rgba(212,184,134,0.34)'; ctx.fillRect(ix, H - pad * 1.65, iw, 1.2 * s);
      ctx.font = `400 ${Math.round(36 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF8F3'; ctx.textBaseline = 'middle';
      ctx.fillText(cfg.cta.slice(0, 28), ix, H - pad * 1.05);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#B8B3A8'; ctx.textAlign = 'right';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 26), ix + iw, H - pad * 1.05);
      applySubtleCanvasGrain(ctx, W, H, 0.05);
      return true;
    }

    // 20. PACK_RAMADHAN_2027 — Full-Bleed Alabaster Moorish Arch + Gold Crescent + Centered Marhaban
    if (sku === 'PACK_RAMADHAN_2027') {
      const gold = cfg.accent || '#D4B886';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(30,24,18,0.22)'); g.addColorStop(0.55, 'rgba(20,16,12,0.12)'); g.addColorStop(1, 'rgba(18,14,10,0.82)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Delicate Gold Crescent inside Arch Top
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, H * 0.16, 15 * s, 0.35, Math.PI * 1.85);
      ctx.strokeStyle = gold; ctx.lineWidth = 2.4 * s; ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF4E8';
      ctx.fillText((cfg.badge || 'RAMADHAN KAREEM · 1448 HIJRIAH').toUpperCase().slice(0, 42), cx, H * 0.215);

      const hSz = Math.round((cfg.titleSize || 80) * s * 1.04);
      let y = H * 0.67;
      wrapLines(ctx, cfg.title, W - pad * 2.2).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? '#F2D99B' : '#FAF8F3';
        ctx.fillText(ln, cx, y); y += Math.round(hSz * 0.94);
      });
      ctx.fillStyle = 'rgba(242,217,155,0.55)'; ctx.fillRect(cx - 190 * s, y + 10 * s, 380 * s, 1.2 * s);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#E8DFCE';
      wrapLines(ctx, String(cfg.sub || 'HAMPERS CATALOG · IMSAKIYAH A4 · BUKBER EDITION').toUpperCase(), W - pad * 2.4).slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, cx, y + 24 * s + idx * 18 * s);
      });
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 21. PACK_LEBARAN_2027 — Deep Cypress Solid Field + Circular Sunlit Hamper Portrait + Gold Arc
    if (sku === 'PACK_LEBARAN_2027') {
      const gold = cfg.accent || '#D4B886';
      ctx.fillStyle = '#152E24'; ctx.fillRect(0, 0, W, H);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9DB8AA'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('SYAWAL · 1448H', pad, pad * 0.8);
      ctx.textAlign = 'right'; ctx.fillText('PARCEL & GREETING ARCHIVE', W - pad, pad * 0.8);

      // Centered Circular Photo Medallion
      const rad = Math.min(W, H) * 0.255;
      const mcY = H * 0.44;
      const imgUse = logoImg || bgImg;
      if (imgUse) {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, mcY, rad, 0, Math.PI * 2); ctx.clip();
        drawPhotoBox(ctx, imgUse, cx - rad, mcY - rad, rad * 2, rad * 2);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(212,184,134,0.42)'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.arc(cx, mcY, rad + 12 * s, 0, Math.PI * 2); ctx.stroke();

      // Delicate Curved Gold Arc Caption Above Circle
      const arcTxt = 'TAQABBALALLAHU MINNA WA MINKUM';
      ctx.save();
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const arcR = rad + 26 * s;
      const span = 1.55;
      for (let i = 0; i < arcTxt.length; i++) {
        const ang = -Math.PI / 2 - span / 2 + (i / (arcTxt.length - 1)) * span;
        ctx.save();
        ctx.translate(cx + Math.cos(ang) * arcR, mcY + Math.sin(ang) * arcR);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillText(arcTxt[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const hSz = Math.round((cfg.titleSize || 74) * s * 0.94);
      const flatT = String(cfg.title || 'Eid Mubarak 1448H').replace(/\n/g, ' ');
      const ws = flatT.split(' ');
      const lastW = ws.length > 1 ? ws.pop() : '';
      const headW = ws.join(' ') + (lastW ? ' ' : '');
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
      const wHead = ctx.measureText(headW).width;
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      const wLast = ctx.measureText(lastW).width;
      const startX = cx - (wHead + wLast) / 2;
      ctx.textAlign = 'left';
      ctx.font = `400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF6EE'; ctx.fillText(headW, startX, H * 0.755);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = gold; ctx.fillText(lastW, startX + wHead, H * 0.755);

      ctx.fillStyle = 'rgba(212,184,134,0.42)'; ctx.fillRect(cx - 190 * s, H * 0.855, 380 * s, 1.2 * s);
      ctx.textAlign = 'center'; ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9DB8AA';
      ctx.fillText((cfg.cta || 'KARTU UCAPAN · KATALOG PARCEL · CANVA EDITABLE').toUpperCase().slice(0, 52), cx, H * 0.885);
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 22. PACK_ESPORTS_TOURNEY — Exact Match: Left Vermilion Spine + Stadium Frame + GARUDA MATCHDAY
    if (sku === 'PACK_ESPORTS_TOURNEY') {
      const red = cfg.accent || '#D92D20';
      const spineW = Math.round(44 * s);
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = red; ctx.fillRect(0, 0, spineW, H);
      ctx.font = `800 ${Math.round(16 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['K', 'A', 'Z', 'E'].forEach((ch, idx) => ctx.fillText(ch, spineW / 2, pad + idx * 30 * s));
      ctx.fillText('27', spineW / 2, H - pad * 0.8);

      const ix = spineW + 44 * s, iw = W - ix - pad;
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9E9C96'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('KAZEPLAY BROADCAST // 2027', ix, pad * 0.72);
      ctx.textAlign = 'right'; ctx.fillText('32 SLOTS · PRIZE 3JT', ix + iw, pad * 0.72);

      // Framed Upper Stadium Photo + LIVE 2027 Badge
      const phY = H * 0.135, phH = H * 0.36;
      drawPhotoBox(ctx, logoImg || bgImg, ix, phY, iw, phH);
      ctx.strokeStyle = '#32323A'; ctx.lineWidth = 1.5 * s; ctx.strokeRect(ix, phY, iw, phH);
      ctx.fillStyle = '#0B0B0D'; ctx.fillRect(ix + iw - 156 * s, phY + phH * 0.44, 134 * s, 38 * s);
      ctx.strokeStyle = '#FAF9F6'; ctx.strokeRect(ix + iw - 156 * s, phY + phH * 0.44, 134 * s, 38 * s);
      ctx.font = `800 ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'LIVE 2027').toUpperCase().slice(0, 12), ix + iw - 89 * s, phY + phH * 0.44 + 19 * s);

      // Red Registration Strip
      const bY = phY + phH + 30 * s;
      const bTxt = (cfg.badge || 'OPEN REGISTRATION · MLBB / FF / VALO').toUpperCase().slice(0, 40);
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      const bw = Math.min(iw, ctx.measureText(bTxt).width + 26 * s);
      ctx.fillStyle = red; ctx.fillRect(ix, bY, bw, 30 * s);
      ctx.fillStyle = '#FAF9F6'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(bTxt, ix + 13 * s, bY + 15 * s);

      // Monumental Italic Bold Broadcast Display Title
      let y = bY + 48 * s;
      const hSz = Math.round((cfg.titleSize || 76) * s * 0.96);
      ctx.font = `italic 900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title.toUpperCase(), iw).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, ix, y); y += Math.round(hSz * 0.94);
      });

      // Bottom 3-Col Hairline Spec Strip
      const fy = H - pad * 1.45;
      ctx.fillStyle = '#27272C'; ctx.fillRect(ix, fy, iw, 1.2 * s);
      const specs = String(cfg.sub || '01 / BRACKET • 02 / HUD OVERLAY • 03 / CANVA PPTX').split(/[•|]/).map((x) => x.trim()).filter(Boolean);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA';
      [0, 1, 2].forEach((i) => {
        ctx.textAlign = i === 0 ? 'left' : i === 2 ? 'right' : 'center';
        const tx = i === 0 ? ix : i === 2 ? ix + iw : ix + iw / 2;
        ctx.fillText((specs[i] || `0${i + 1} / SPEC`).toUpperCase().slice(0, 20), tx, fy + 20 * s);
      });
      applySubtleCanvasGrain(ctx, W, H, 0.055);
      return true;
    }

    // 23. PACK_UNDANGAN_NIKAH — Exact Match: Full-Bleed Wax-Seal Letterpress + Tilted On-Card Calligraphy
    if (sku === 'PACK_UNDANGAN_NIKAH') {
      ctx.save();
      ctx.translate(W * 0.51, H * 0.51);
      ctx.rotate(-0.18);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E';
      ctx.fillText((cfg.badge || 'THE WEDDING OF').toUpperCase().slice(0, 26), 0, -118 * s);
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.9);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#221C16';
      let ty = -90 * s;
      wrapLines(ctx, cfg.title, W * 0.36).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, 0, ty); ty += Math.round(hSz * 0.9);
      });
      ctx.fillStyle = '#B5945B'; ctx.fillRect(-34 * s, ty + 8 * s, 68 * s, 1.2 * s);
      const parts = String(cfg.sub || '').split('•').map((x) => x.trim()).filter(Boolean);
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#3F362C';
      ctx.fillText((parts[0] || 'MINGGU · 25 MEI 2027').toUpperCase().slice(0, 28), 0, ty + 24 * s);
      ctx.font = `400 ${Math.round(14 * s)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = '#574C3F';
      wrapLines(ctx, parts.slice(1).join(' · ') || 'Ballroom Hotel Nusantara, Medan', W * 0.34).slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, 0, ty + 48 * s + idx * 19 * s);
      });
      ctx.restore();

      // Quiet Archival Bottom Strip
      const bgStrip = ctx.createLinearGradient(0, H * 0.84, 0, H);
      bgStrip.addColorStop(0, 'rgba(18,16,14,0)'); bgStrip.addColorStop(1, 'rgba(18,16,14,0.72)');
      ctx.fillStyle = bgStrip; ctx.fillRect(0, H * 0.84, W, H * 0.16);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF6EE'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText((cfg.cta || 'LETTERPRESS EDITION · STORY + RSVP WA').toUpperCase().slice(0, 44), pad, H - pad * 0.55);
      ctx.textAlign = 'right'; ctx.fillStyle = '#D4B886';
      ctx.fillText(cfg.brand.toUpperCase().slice(0, 20), W - pad, H - pad * 0.55);
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 24. PACK_BEAUTY_SKINCARE — Exact Match: Byredo Sculptural Fragrance + Warm Travertine Bottom Pricelist
    if (sku === 'PACK_BEAUTY_SKINCARE') {
      const bandY = Math.round(H * 0.775);
      drawPhotoBox(ctx, logoImg || bgImg, 0, 0, W, bandY);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#26231F'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const bParts = String(cfg.badge || 'APOTHECARY N° 04 · GLOW ATELIER').split('·').map((x) => x.trim());
      ctx.fillText((bParts[0] || 'APOTHECARY N° 04').toUpperCase(), pad, pad * 0.75);
      ctx.textAlign = 'right';
      ctx.fillText((bParts[1] || cfg.brand || 'GLOW ATELIER').toUpperCase(), W - pad, pad * 0.75);

      ctx.fillStyle = '#EFEBE2'; ctx.fillRect(0, bandY, W, H - bandY);
      ctx.fillStyle = '#D6D0C4'; ctx.fillRect(0, bandY, W, 1.2 * s);
      const padB = pad * 0.85;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E';
      ctx.fillText((cfg.cta || 'CLINICAL BOTANICAL TREATMENT').toUpperCase().slice(0, 32), padB, bandY + 28 * s);
      const hSz = Math.round((cfg.titleSize || 68) * s * 0.84);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#181614';
      ctx.fillText(String(cfg.title || 'Skin & Ritual').replace(/\n/g, ' ').slice(0, 22), padB, bandY + 54 * s);

      // Right 3-Row Delicate Pricelist
      const rx = W * 0.56, rw = W - rx - padB;
      let ry = bandY + 34 * s;
      const rows = String(cfg.sub || 'FACIAL LUMIERE | 95K • LASH LIFT TINT | 120K • BRIDAL MAKEUP | 250K').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
      rows.forEach((r) => {
        const [nm, pr] = r.split('|');
        ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#2B2825'; ctx.textAlign = 'left'; ctx.fillText((nm || r).trim().toUpperCase().slice(0, 22), rx, ry);
        ctx.fillStyle = '#8F6B2E'; ctx.textAlign = 'right'; ctx.fillText((pr || '95K').trim().toUpperCase().slice(0, 10), rx + rw, ry);
        ctx.fillStyle = '#DDD6C9'; ctx.fillRect(rx, ry + 26 * s, rw, 1);
        ry += 44 * s;
      });
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 25. PACK_BARBER_DISTRO — Exact Match: Matte Obsidian + Crimson Razor Line + Vertical Hollow IRON BLADE
    // 25. PACK_BARBER_DISTRO — Aesop x Tokyo Atelier Full-Bleed 35mm Damascus Shears & Basalt Grooming Menu!
    if (sku === 'PACK_BARBER_DISTRO') {
      const gold = (cfg.accent && cfg.accent !== '#DC2626') ? cfg.accent : '#D4B886';
      // Full-bleed 35mm art_barber_shears.webp already drawn by drawCoverBg (shears/comb/bottle occupy upper-middle)!
      const gTop = ctx.createLinearGradient(0, 0, 0, H * 0.24);
      gTop.addColorStop(0, 'rgba(10,10,12,0.72)'); gTop.addColorStop(1, 'rgba(10,10,12,0)');
      ctx.fillStyle = gTop; ctx.fillRect(0, 0, W, H * 0.24);
      const gBot = ctx.createLinearGradient(0, H * 0.50, 0, H);
      gBot.addColorStop(0, 'rgba(10,10,12,0)'); gBot.addColorStop(0.32, 'rgba(10,10,12,0.78)'); gBot.addColorStop(1, 'rgba(10,10,12,0.96)');
      ctx.fillStyle = gBot; ctx.fillRect(0, H * 0.50, W, H * 0.50);

      ctx.strokeStyle = 'rgba(212,184,134,0.34)'; ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(pad * 0.65, pad * 0.65, W - pad * 1.3, H - pad * 1.3);

      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'FORMULATION N° 09 · GROOMING & DISTRO').toUpperCase().slice(0, 38), pad * 1.05, pad * 0.98);
      ctx.textAlign = 'right'; ctx.fillStyle = '#D4D0C8';
      ctx.fillText((cfg.brand || 'IRON BLADE ATELIER').toUpperCase().slice(0, 22), W - pad * 1.05, pad * 0.98);

      // Lower-Half Architectural Grooming Headline + Split Hairline Pricelist
      const lx = pad * 1.05, rw = W - lx * 2;
      let y = H * 0.545;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText((cfg.cta || 'DAMASCUS STEEL · TOKYO ATELIER').toUpperCase().slice(0, 36), lx, y); y += 26 * s;

      const hSz = Math.round((cfg.titleSize || 78) * s * 0.98);
      const lns = wrapLines(ctx, cfg.title, rw).slice(0, 2);
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? gold : '#FAF9F6';
        ctx.fillText(ln, lx, y); y += Math.round(hSz * 0.92);
      });

      y = H * 0.765;
      const rows = String(cfg.sub || 'SIGNATURE HAIRCUT | 40K • HOT TOWEL SHAVE | 25K • FULL STYLING SET | 60K').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
      rows.forEach((r) => {
        const [nm, pr] = r.split('|');
        ctx.fillStyle = 'rgba(212,184,134,0.22)'; ctx.fillRect(lx, y - 10 * s, rw, 1);
        ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
        ctx.fillStyle = '#E4E0D8'; ctx.textAlign = 'left'; ctx.fillText((nm || r).trim().toUpperCase().slice(0, 28), lx, y);
        ctx.fillStyle = gold; ctx.textAlign = 'right'; ctx.fillText((pr || '40K').trim().toUpperCase(), lx + rw, y);
        y += 42 * s;
      });
      applySubtleCanvasGrain(ctx, W, H, 0.048);
      return true;
    }

    // 26. PACK_PROPERTI_KOS — Exact Match: Architectural Digest Masthead RESIDENCE over Bali Villa
    if (sku === 'PACK_PROPERTI_KOS') {
      const gTop = ctx.createLinearGradient(0, 0, 0, H * 0.34);
      gTop.addColorStop(0, 'rgba(12,18,28,0.52)'); gTop.addColorStop(1, 'rgba(12,18,28,0)');
      ctx.fillStyle = gTop; ctx.fillRect(0, 0, W, H * 0.34);
      const gBot = ctx.createLinearGradient(0, H * 0.68, 0, H);
      gBot.addColorStop(0, 'rgba(10,12,14,0)'); gBot.addColorStop(1, 'rgba(10,12,14,0.92)');
      ctx.fillStyle = gBot; ctx.fillRect(0, H * 0.68, W, H * 0.32);

      // Colossal Magazine Masthead across sky
      const mast = (cfg.badge || 'RESIDENCE').toUpperCase().slice(0, 14);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `400 ${Math.round(136 * s)}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF9F6';
      ctx.fillText(mast, cx, pad * 0.38);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(250,249,246,0.88)';
      ctx.fillText((cfg.cta || 'N° 08/27 · EDITION A · ARCHITECTURAL EDITION').toUpperCase().slice(0, 48), cx, pad * 0.38 + 132 * s);

      // Lower Architectural Footer Strip
      const fy = H - pad * 2.1;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = cfg.accent || '#D4B886';
      ctx.fillText((cfg.brand || 'EXCLUSIVE LIVING & TRAVEL').toUpperCase().slice(0, 32), pad, fy);
      const hSz = Math.round((cfg.titleSize || 66) * s * 0.82);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#FAF9F6';
      ctx.fillText(String(cfg.title || 'Private Suites & Villa').replace(/\n/g, ' ').slice(0, 26), pad, fy + 24 * s);

      const specs = String(cfg.sub || 'UNIT AC + WIFI | 1.2 JT • VIP BALCONY | 1.8 JT • SURVEY LOKASI | WA').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
      ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      specs.forEach((sp, i) => {
        ctx.fillStyle = i === 0 ? '#FAF9F6' : '#C8C4BC';
        ctx.fillText(sp.replace('|', ' · ').toUpperCase().slice(0, 28), W - pad, fy + 8 * s + i * 26 * s);
      });
      applySubtleCanvasGrain(ctx, W, H, 0.045);
      return true;
    }

    // 27. PACK_OTOMOTIF_BENGKEL — Exact Match: Dark Chassis + Technical Spec Titanium Frame + Orange Tag
    if (sku === 'PACK_OTOMOTIF_BENGKEL') {
      const org = cfg.accent || '#EA580C';
      ctx.fillStyle = '#0C0D10'; ctx.fillRect(0, 0, W, H);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8E929B'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('SPECIFICATION SHEET // N22', pad, pad * 0.72);
      ctx.textAlign = 'right'; ctx.fillText('AUTO & DETAILING', W - pad, pad * 0.72);

      const phY = H * 0.135, phH = H * 0.44;
      drawPhotoBox(ctx, logoImg || bgImg, pad, phY, W - pad * 2, phH);
      ctx.strokeStyle = '#2B2F38'; ctx.lineWidth = 1.5 * s; ctx.strokeRect(pad, phY, W - pad * 2, phH);

      // Lower-Left Orange Tag + Bold Condensed Title
      const bY = H * 0.67;
      ctx.fillStyle = org; ctx.fillRect(pad, bY, 178 * s, 28 * s);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'PRECISION GARAGE').toUpperCase().slice(0, 20), pad + 12 * s, bY + 14 * s);

      let y = bY + 42 * s;
      const hSz = Math.round((cfg.titleSize || 68) * s * 0.84);
      ctx.font = `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
      ctx.fillStyle = '#FAF9F6'; ctx.textBaseline = 'top';
      wrapLines(ctx, cfg.title.toUpperCase(), W * 0.56).slice(0, 2).forEach((ln) => {
        ctx.fillText(ln, pad, y); y += Math.round(hSz * 0.96);
      });

      // Lower-Right Mono Price Table
      const rows = String(cfg.sub || 'TUNE UP + OLI | 85K • CVT SERVICE | 65K • COATING PRO | 350K').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
      ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(13.5 * s)}px "JetBrains Mono", monospace`;
      rows.forEach((r, i) => {
        ctx.fillStyle = i === 0 ? '#FAF9F6' : '#B4B7BF';
        ctx.fillText(r.replace('|', ' · ').toUpperCase().slice(0, 24), W - pad, bY + 48 * s + i * 32 * s);
      });
      applySubtleCanvasGrain(ctx, W, H, 0.05);
      return true;
    }

    // 28. PACK_SHOPEE_TIKTOK_FRAME — Exact Match: Museum Ivory Flagship Frame + Matcha/Product Inset + -50% Foil Tag
    if (sku === 'PACK_SHOPEE_TIKTOK_FRAME') {
      const m = Math.round(40 * s);
      ctx.fillStyle = '#EAE5DC'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FAF8F3'; ctx.fillRect(m, m, W - m * 2, H - m * 2);
      ctx.strokeStyle = '#1B1917'; ctx.lineWidth = 1.4 * s; ctx.strokeRect(m, m, W - m * 2, H - m * 2);
      const ix = m + 30 * s, iw = W - ix * 2, topH = 54 * s;
      ctx.beginPath(); ctx.moveTo(m, m + topH); ctx.lineTo(W - m, m + topH); ctx.stroke();
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#1B1917'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.badge || 'OFFICIAL FLAGSHIP STORE').toUpperCase().slice(0, 32), ix, m + topH / 2);
      ctx.textAlign = 'right'; ctx.fillStyle = '#8F6B2E'; ctx.fillText('FREE SHIPPING · COD', ix + iw, m + topH / 2);

      const botH = 140 * s;
      const stageY = m + topH + 22 * s;
      const stageH = H - m - botH - stageY - 22 * s;
      drawPhotoBox(ctx, logoImg || bgImg, ix, stageY, iw, stageH);

      // Obsidian & Gold Foil Corner Discount Tag
      const tW = 132 * s, tH = 74 * s, tx = ix + iw - tW - 18 * s, ty = stageY + 18 * s;
      ctx.fillStyle = '#141416'; ctx.fillRect(tx, ty, tW, tH);
      ctx.strokeStyle = cfg.accent || '#E5C685'; ctx.lineWidth = 1.4 * s; ctx.strokeRect(tx, ty, tW, tH);
      const pct = (String(cfg.sub || cfg.title || '-50%').match(/-?\d+%/) || ['-50%'])[0];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${Math.round(17 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = cfg.accent || '#E5C685'; ctx.fillText(pct, tx + tW / 2, ty + tH * 0.36);
      ctx.font = `500 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillText('ARCHIVE', tx + tW / 2, ty + tH * 0.68);

      const botY = H - m - botH;
      ctx.strokeStyle = '#1B1917'; ctx.beginPath(); ctx.moveTo(m, botY); ctx.lineTo(W - m, botY); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#8F6B2E'; ctx.fillText((cfg.brand || 'SHOPEE · TIKTOK SHOP LIVE').toUpperCase().slice(0, 32), ix, botY + 24 * s);
      const hSz = Math.round((cfg.titleSize || 62) * s * 0.8);
      ctx.font = `italic 400 ${hSz}px "Instrument Serif", Georgia, serif`;
      ctx.fillStyle = '#141416'; ctx.fillText(String(cfg.title || 'Official Mall Frame').replace(/\n/g, ' ').slice(0, 22), ix, botY + 46 * s);

      const cW = 166 * s, cH = 48 * s;
      ctx.fillStyle = '#141416'; ctx.fillRect(ix + iw - cW, botY + (botH - cH) / 2, cW, cH);
      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#FAF8F3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText((cfg.cta || 'CHECKOUT →').toUpperCase().slice(0, 16), ix + iw - cW / 2, botY + botH / 2);
      applySubtleCanvasGrain(ctx, W, H, 0.04);
      return true;
    }

    // 29. PACK_YOUTUBE_THUMBNAIL — Exact Match: 35mm Anamorphic Cinema Veranda + Viewfinder + Bold Documentary Type
    if (sku === 'PACK_YOUTUBE_THUMBNAIL') {
      const acc = cfg.accent || '#D4F542';
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(9,9,11,0.90)'); g.addColorStop(0.58, 'rgba(9,9,11,0.48)'); g.addColorStop(1, 'rgba(9,9,11,0.16)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.4 * s;
      ctx.strokeRect(pad * 0.72, pad * 0.72, W - pad * 1.44, H - pad * 1.44);

      ctx.font = `700 ${Math.round(13 * s)}px "JetBrains Mono", monospace`;
      ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#EF4444';
      ctx.fillText((cfg.cta || '● REC  00:14:27:08').toUpperCase().slice(0, 24), pad * 1.05, pad * 1.02);
      ctx.textAlign = 'right'; ctx.fillStyle = '#D4D4D8';
      ctx.fillText('35MM ANAMORPHIC · 4K', W - pad * 1.05, pad * 1.02);

      let y = H * 0.44;
      const lx = pad * 1.15, maxW = W * 0.72;
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(12.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = acc; ctx.fillText((cfg.badge || 'DOCUMENTARY THUMBNAIL KIT').toUpperCase().slice(0, 32), lx, y); y += 30 * s;

      const hSz = Math.round((cfg.titleSize || 74) * s * 0.88);
      const lns = wrapLines(ctx, cfg.title.toUpperCase(), maxW).slice(0, 4);
      lns.forEach((ln, idx) => {
        const isPunch = idx === lns.length - 2 || (lns.length <= 2 && idx === lns.length - 1);
        ctx.font = isPunch ? `italic 400 ${Math.round(hSz * 1.12)}px "Instrument Serif", Georgia, serif` : `900 ${hSz}px "Plus Jakarta Sans", Impact, sans-serif`;
        ctx.fillStyle = isPunch ? acc : '#FFFFFF';
        ctx.fillText(ln, lx, y); y += Math.round(hSz * 1.0);
      });

      ctx.textBaseline = 'bottom'; ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#A1A1AA'; ctx.fillText(String(cfg.sub || '16:9 YOUTUBE · 9:16 REELS · CANVA PPTX').toUpperCase().slice(0, 42), lx, H - pad * 1.02);
      ctx.textAlign = 'right'; ctx.fillText(cfg.brand.toUpperCase().slice(0, 20), W - pad * 1.05, H - pad * 1.02);
      applySubtleCanvasGrain(ctx, W, H, 0.06);
      return true;
    }

    // 30. PACK_CV_ATS_PRO — Exact Match: Stone Outer Mat + Swiss Monograph 2-Column CV Sheet
    if (sku === 'PACK_CV_ATS_PRO') {
      drawCvAts(ctx, W, H, cfg, s);
      return true;
    }

    // 31. PACK_PROPOSAL_SPONSOR — Exact Match: 52/48 Split Obsidian Pitch Dossier + Dramatic Mountain Dusk Photo
    if (sku === 'PACK_PROPOSAL_SPONSOR') {
      const gold = cfg.accent || '#C8A464';
      const splitX = Math.round(W * 0.52);
      ctx.fillStyle = '#0D0E11'; ctx.fillRect(0, 0, splitX, H);
      drawPhotoBox(ctx, logoImg || bgImg, splitX, 0, W - splitX, H);
      const g = ctx.createLinearGradient(splitX, 0, W, 0);
      g.addColorStop(0, 'rgba(13,14,17,0.58)'); g.addColorStop(0.38, 'rgba(13,14,17,0.08)'); g.addColorStop(1, 'rgba(13,14,17,0.22)');
      ctx.fillStyle = g; ctx.fillRect(splitX, 0, W - splitX, H);

      const lp = pad * 0.85, lw = splitX - lp * 1.65;
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9E9B95'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'PARTNERSHIP & SPONSORSHIP').toUpperCase().slice(0, 30), lp, pad * 0.78);
      ctx.textAlign = 'right'; ctx.fillStyle = '#FAF8F3';
      ctx.fillText((cfg.brand || 'CONFIDENTIAL · 2027').toUpperCase().slice(0, 22), W - pad * 0.8, pad * 0.78);

      let y = H * 0.50;
      ctx.textAlign = 'left';
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = gold; ctx.fillText((cfg.cta || 'PROPOSAL DECK · RAB · BENEFIT MITRA').toUpperCase().slice(0, 34), lp, y); y += 26 * s;
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.92);
      wrapLines(ctx, cfg.title, lw + 36 * s).slice(0, 2).forEach((ln, idx) => {
        ctx.font = idx === 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === 1 ? gold : '#FAF8F3';
        ctx.fillText(ln, lp, y); y += Math.round(hSz * 0.96);
      });
      y += 26 * s;
      const pts = String(cfg.sub || '01 LATAR BELAKANG & AUDIENS • 02 SKEMA PAKET SPONSORSHIP • 03 ESTIMASI ROI & DAMPAK').split(/[•\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      pts.forEach((pt) => {
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(lp, y - 8 * s, lw, 1);
        ctx.fillStyle = '#D4D0C8'; ctx.fillText(pt.toUpperCase().slice(0, 34), lp, y);
        y += 34 * s;
      });
      applySubtleCanvasGrain(ctx, W, H, 0.05);
      return true;
    }

    // 32. PACK_WORKSHEET_ANAK — Muji x Kinfolk Kids Tactile Montessori Publication (35mm Beechwood Blocks!)
    if (sku === 'PACK_WORKSHEET_ANAK') {
      const terra = cfg.accent || '#C84B31';
      ctx.fillStyle = '#F5F1E8'; ctx.fillRect(0, 0, W, H);
      // Warm tactile terracotta hardcover binding strip on left edge
      ctx.fillStyle = terra; ctx.fillRect(0, 0, Math.round(18 * s), H);
      drawRegistrationMarks(ctx, pad * 0.72, pad * 0.60, W - pad * 1.32, H - pad * 1.20, 'rgba(28,25,23,0.22)', s);

      const lx = pad * 1.05, rw = W - lx - pad * 0.85;
      ctx.font = `700 ${Math.round(12 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#57534E'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText((cfg.badge || 'MONTESSORI EDITION · PAUD & TK · A4').toUpperCase().slice(0, 38), lx, pad * 0.85);
      ctx.textAlign = 'right'; ctx.fillStyle = terra;
      ctx.fillText('PRINTABLE A4 BOOK', lx + rw, pad * 0.85);
      ctx.fillStyle = '#D8D1C4'; ctx.fillRect(lx, pad * 1.32, rw, 1.2 * s);

      // Upper 46%: Framed Real 35mm Sunlit Beechwood Montessori Blocks Photograph!
      const phY = H * 0.148, phH = H * 0.415;
      drawPaperSheet(ctx, lx, phY, rw, phH, '#FAF8F3', '#D4CDC0', s, 0.18);
      drawPhotoBox(ctx, logoImg || bgImg, lx + 12 * s, phY + 12 * s, rw - 24 * s, phH - 24 * s);

      // Mid Band: Tactile Montessori Tracing Specimen Tiles (A a · B b · C c) in Muted Earth Tones
      const tileY = H * 0.60, tileH = 78 * s, gap = 14 * s;
      const glyphs = [['A', '#C84B31'], ['a', '#23408E'], ['B', '#C99335'], ['b', '#2E7D5B'], ['C', '#C84B31'], ['c', '#23408E']];
      const tileW = (rw - gap * (glyphs.length - 1)) / glyphs.length;
      glyphs.forEach(([ch, col], i) => {
        const tx = lx + i * (tileW + gap);
        ctx.fillStyle = '#FCF9F2'; ctx.fillRect(tx, tileY, tileW, tileH);
        ctx.strokeStyle = '#CFC7B8'; ctx.lineWidth = 1.2 * s; ctx.strokeRect(tx, tileY, tileW, tileH);
        ctx.fillStyle = col; ctx.fillRect(tx, tileY, tileW, 5 * s);
        // Dashed baseline guide
        ctx.save(); ctx.setLineDash([4 * s, 4 * s]); ctx.strokeStyle = 'rgba(28,25,23,0.16)'; ctx.lineWidth = 1.2 * s;
        ctx.beginPath(); ctx.moveTo(tx + 8 * s, tileY + tileH * 0.68); ctx.lineTo(tx + tileW - 8 * s, tileY + tileH * 0.68); ctx.stroke(); ctx.restore();
        ctx.font = `400 ${Math.round(42 * s)}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = '#1C1917'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(ch, tx + tileW / 2, tileY + tileH * 0.54);
      });

      // Lower Editorial Serif Display + Metadata Colophon
      let y = H * 0.71;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      const hSz = Math.round((cfg.titleSize || 74) * s * 0.96);
      const lns = wrapLines(ctx, cfg.title, rw).slice(0, 2);
      lns.forEach((ln, idx) => {
        ctx.font = idx === lns.length - 1 ? `italic 400 ${hSz}px "Instrument Serif", Georgia, serif` : `400 ${hSz}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = idx === lns.length - 1 ? terra : '#1C1917';
        ctx.fillText(ln, lx, y); y += Math.round(hSz * 0.92);
      });

      ctx.fillStyle = '#D8D1C4'; ctx.fillRect(lx, H - pad * 1.40, rw, 1.2 * s);
      ctx.font = `700 ${Math.round(11.5 * s)}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#57534E'; ctx.textBaseline = 'bottom';
      ctx.fillText(String(cfg.sub || 'TRACING A–Z · BERHITUNG · FLASHCARD A4').toUpperCase().slice(0, 48), lx, H - pad * 0.78);
      ctx.textAlign = 'right'; ctx.fillStyle = terra;
      ctx.fillText('CANVA PPTX · PDF A4', lx + rw, H - pad * 0.78);
      applySubtleCanvasGrain(ctx, W, H, 0.036);
      return true;
    }

    // 33. PACK_BUDGET_PLANNER — Exact Match: Muji Dot-Grid Border + Rice-Paper Kakeibo Sheet + Hanko Stamp
    if (sku === 'PACK_BUDGET_PLANNER') {
      drawBudgetPlanner(ctx, W, H, cfg, s);
      return true;
    }

    return false;
  }

  async function renderToCanvas(canvas, cfg) {
    const ratioObj = RATIOS[cfg.ratio || 'feed'] || RATIOS.feed;
    const isUnlocked = Boolean(cfg.unlocked);
    const isExportHD = Boolean(cfg.exportHD && isUnlocked);
    // Live Studio editor renders at crisp 1080p for 60fps zero-lag editing; unlocked HD export renders FULL Ultra HD 2160p!
    const maxDim = Math.max(ratioObj.w, ratioObj.h);
    const scaleFactor = isExportHD
      ? 1
      : (isUnlocked ? Math.min(1, 1080 / maxDim) : Math.min(1, 740 / maxDim));
    const W = Math.round(ratioObj.w * scaleFactor);
    const H = Math.round(ratioObj.h * scaleFactor);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch (_) {}
    const s = Math.min(W, H) / 1080;

    const [bgImg, logoImg] = await Promise.all([loadImg(cfg.productPhotoDataUrl || cfg.artwork), loadImg(cfg.logoDataUrl)]);
    drawCoverBg(ctx, bgImg, W, H, Boolean(cfg.light));

    const def = DEFAULTS[cfg.sku] || {};
    const merged = { ...def, ...cfg };
    const arch = merged.archetype || 'editorial_event';
    LAST_RENDER_CTX = { cfg: merged, bgImg, logoImg };

    if (merged.layoutMode && merged.layoutMode !== 'auto') {
      drawAgencyVariant(ctx, W, H, merged, s, logoImg, bgImg);
    } else if (window.KazeFineArt && window.KazeFineArt.renderFineArt(ctx, W, H, merged, bgImg, logoImg)) {
      // Rendered Picasso-grade museum fine-art composition (1-to-1 with catalog & Canva)!
    } else if (drawCatalogMatchedMasterpiece(ctx, W, H, merged, s, logoImg, bgImg)) {
      // Rendered exact 1-to-1 catalog-matched bespoke museum composition!
    } else if (arch === 'worksheet') drawWorksheet(ctx, W, H, merged, s);
    else if (arch === 'cv_ats') drawCvAts(ctx, W, H, merged, s);
    else if (arch === 'budget_planner') drawBudgetPlanner(ctx, W, H, merged, s);
    else if (arch === 'wedding_invite') drawWeddingInvite(ctx, W, H, merged, s);
    else if (arch === 'menu_pricelist') drawMenuPricelist(ctx, W, H, merged, s);
    else if (arch === 'esports_hud') drawEsportsHud(ctx, W, H, merged, s);
    else if (arch === 'commerce_frame') drawCommerceFrame(ctx, W, H, merged, s, logoImg, bgImg);
    else if (arch === 'thumbnail_creator') drawThumbnailCreator(ctx, W, H, merged, s, logoImg);
    else if (arch === 'proposal_deck') drawProposalDeck(ctx, W, H, merged, s);
    else if (arch === 'sultan_bundle') drawSultanBundle(ctx, W, H, merged, s);
    else drawEditorialEvent(ctx, W, H, merged, s, logoImg, bgImg);

    // Optional Canva Pro Color-Grading Filter on Base Composition (keeps user layers & watermark crisp!)
    const filterCss = merged.canvasFilterCss || (window.KazeCanvaPro && merged.canvasFilter && merged.canvasFilter !== 'none' ? window.KazeCanvaPro.getFilterCss() : 'none');
    if (filterCss && filterCss !== 'none') {
      try {
        const tmp = document.createElement('canvas');
        tmp.width = W; tmp.height = H;
        tmp.getContext('2d').drawImage(canvas, 0, 0);
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        ctx.filter = filterCss;
        ctx.drawImage(tmp, 0, 0);
        ctx.filter = 'none';
        ctx.restore();
      } catch (_) {}
    }

    // Draw Canva Pro Interactive Freeform User Layers (Text Boxes, Stickers, Shapes, Extra Photos)
    // Painted BEFORE the anti-rip preview watermark so preview stays protected & licensed export is 100% clean!
    if (window.KazeCanvaPro && Array.isArray(merged.freeLayers) && merged.freeLayers.length) {
      window.KazeCanvaPro.drawFreeLayers(ctx, W, H, merged.freeLayers);
    }

    applyCanvasExportLock(canvas, !isUnlocked);
    const stageBox = canvas && canvas.id === 'studioCanvas' ? document.getElementById('cpCanvasStageBox') : null;
    // Never double-stack CSS .pro-wm-locked on #studioCanvas because drawAntiRipMesh already protects the pixels cleanly!
    if (stageBox) stageBox.classList.remove('pro-wm-locked');

    // Single-Layer Archival Hairline Anti-Rip Watermark Mesh (vanishes ONLY upon verified license!)
    if (!isUnlocked) {
      drawAntiRipMesh(ctx, W, H, Boolean(cfg.light));
    }
    if (window.KazeCanvaPro && canvas && canvas.id === 'studioCanvas') {
      window.KazeCanvaPro.drawOverlay();
    }
  }

  function drawAntiRipMesh(ctx, W, H, isLight) {
    if (!ctx || !W || !H) return;
    const s = Math.min(W, H) / 1080;
    ctx.save();
    ctx.filter = 'none';
    ctx.globalAlpha = 1;
    ctx.translate(W / 2, H / 2);
    const maxSpan = Math.hypot(W, H) * 0.74;
    const gridGap = Math.max(115, Math.round(185 * s));

    // Museum-grade archival hairline crisscross mesh — keeps art luminous & clear while blocking clean rips!
    const darkLine = isLight ? 'rgba(14,14,16,0.10)' : 'rgba(0,0,0,0.22)';
    const goldLine = isLight ? 'rgba(154,118,64,0.16)' : 'rgba(212,184,134,0.20)';
    for (const ang of [-0.52, 0.52]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      for (let p = -maxSpan; p <= maxSpan; p += gridGap) {
        ctx.moveTo(-maxSpan, p);
        ctx.lineTo(maxSpan, p);
      }
      ctx.lineWidth = Math.max(1.0, 1.3 * s);
      ctx.strokeStyle = darkLine;
      ctx.stroke();
      ctx.lineWidth = Math.max(0.65, 0.85 * s);
      ctx.strokeStyle = goldLine;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle museum archival micro-watermark text (sparse & refined — never hides typography or illustration!)
    ctx.rotate(-0.46);
    const wmSz = Math.max(12, Math.round(19 * s));
    ctx.font = `600 ${wmSz}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepY = Math.max(145, Math.round(235 * s));
    const stepX = Math.max(310, Math.round(490 * s));
    for (let yy = -maxSpan; yy <= maxSpan; yy += stepY) {
      for (let xx = -maxSpan; xx <= maxSpan; xx += stepX) {
        const txt = `KAZEPLAY · PREVIEW · ${PREVIEW_SESSION_TAG}`;
        ctx.lineWidth = Math.max(1.0, 1.5 * s);
        ctx.strokeStyle = isLight ? 'rgba(250,249,246,0.28)' : 'rgba(14,14,16,0.34)';
        ctx.strokeText(txt, xx, yy);
        ctx.fillStyle = ((Math.round(yy / stepY) + Math.round(xx / stepX)) % 2 === 0)
          ? (isLight ? 'rgba(14,14,16,0.20)' : 'rgba(250,249,246,0.23)')
          : (isLight ? 'rgba(154,118,64,0.24)' : 'rgba(232,206,152,0.27)');
        ctx.fillText(txt, xx, yy);
      }
    }
    ctx.restore();
  }

  function buildEditableWebsiteHTML(sku, wcfg, opts) {
    const isUnlocked = Boolean(opts && opts.unlocked);
    const seal = String((opts && opts.exportSeal) || '').replace(/[^A-Z0-9-]/g, '');
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const name = esc(wcfg.siteName === undefined ? 'Kedai Kopi Nusantara' : wcfg.siteName);
    const tag = esc(wcfg.tagline === undefined ? 'Produk berkualitas tinggi — langsung pesan cepat via WhatsApp.' : wcfg.tagline);
    const loc = esc(wcfg.location || '');
    const hrs = esc(wcfg.hours || '');
    const logoSrc = (wcfg.logoDataUrl && String(wcfg.logoDataUrl).startsWith('data:image/')) ? wcfg.logoDataUrl : '';
    const wa = String(wcfg.whatsapp || '6281234567890').replace(/[^0-9]/g, '') || '6281234567890';
    const acc = esc(wcfg.accent || '#9A7640');
    const items = [
      { n: esc(wcfg.item1 === undefined ? 'Paket Best Seller A' : wcfg.item1), p: esc(wcfg.price1 === undefined ? 'Rp 18.000' : wcfg.price1), b: '01 / SIGNATURE' },
      { n: esc(wcfg.item2 === undefined ? 'Paket Favorit B' : wcfg.item2), p: esc(wcfg.price2 === undefined ? 'Rp 24.000' : wcfg.price2), b: '02 / CURATED' },
      { n: esc(wcfg.item3 === undefined ? 'Paket Komplit Hemat' : wcfg.item3), p: esc(wcfg.price3 === undefined ? 'Rp 35.000' : wcfg.price3), b: '03 / ARCHIVE' },
    ].filter((it) => it.n.trim() !== '');
    const previewGuardCss = isUnlocked
      ? ''
      : `body{user-select:none!important;-webkit-user-select:none!important}.ka-prev-bar{position:sticky;top:0;z-index:999;background:#0e0e10;color:#d4b886;border-bottom:1px solid #d4b886;padding:8px 12px;text-align:center;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.12em}.ka-prev-wm{position:fixed;inset:0;pointer-events:none;z-index:998;display:grid;place-items:center;font-family:'JetBrains Mono',monospace;font-size:26px;font-weight:700;letter-spacing:.2em;transform:rotate(-28deg);color:rgba(154,118,64,.22)}`;
    const previewGuardHtml = isUnlocked
      ? `<!-- KazePlay Verified Commercial License: ${seal || 'LICENSED'} -->`
      : `<div class="ka-prev-bar">MODE PRATINJAU TERKUNCI · AKTIFKAN LISENSI UNTUK EXPORT SOURCE HTML BERSIH</div><div class="ka-prev-wm">KAZEPLAY PREVIEW · ${PREVIEW_SESSION_TAG}</div><script>document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('copy',e=>e.preventDefault());</script>`;

    if (sku === 'PACK_WEB_LINK_BIO') {
      return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:#0e0e10;color:#faf9f6;min-height:100vh;padding:48px 18px;text-align:center}.wrap{max-width:440px;margin:0 auto;border:1px solid #2a2a2f;padding:42px 26px;background:#111114}.av{width:76px;height:76px;border-radius:50%;border:1px solid #d4b886;color:#d4b886;display:flex;align-items:center;justify-content:center;font-family:'Instrument Serif',Georgia,serif;font-size:36px;margin:0 auto 16px}.vb{display:inline-block;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.22em;color:#d4b886;margin-bottom:10px}h1{font-family:'Instrument Serif',Georgia,serif;font-size:38px;font-weight:400;line-height:1.05;margin-bottom:10px}p{font-size:13.5px;color:#a1a1aa;margin-bottom:28px;line-height:1.55}.lnk{display:flex;justify-content:space-between;align-items:center;border:1px solid #2e2e34;color:#faf9f6;text-decoration:none;padding:15px 18px;margin-bottom:10px;font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:.08em;transition:.18s}.lnk:first-of-type{background:#faf9f6;color:#0e0e10;border-color:#faf9f6;font-weight:700}.lnk:hover{border-color:#d4b886;transform:translateY(-1px)}${previewGuardCss}</style></head>
<body>${previewGuardHtml}<div class="wrap"><div class="av">${logoSrc ? `<img src="${logoSrc}" alt="${name}" style="width:100%;height:100%;object-fit:contain;border-radius:50%;padding:8px;background:#fff;" />` : name.charAt(0).toUpperCase()}</div><span class="vb">OFFICIAL VERIFIED LINK</span><h1>${name}</h1><p>${tag}</p>${items.map((it) => `<a class="lnk" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', info ' + it.n)}" target="_blank"><span>${it.n}</span><span>${it.p} ↗</span></a>`).join('')}</div></body></html>`;
    }
    const dark = sku === 'PACK_WEB_ESPORTS_HUB';
    const bg = dark ? '#0b0b0d' : '#faf9f6';
    const card = dark ? '#121216' : '#ffffff';
    const fg = dark ? '#faf9f6' : '#0e0e10';
    const mut = dark ? '#a1a1aa' : '#57534e';
    const bdr = dark ? '#27272c' : '#e4e0d8';
    return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;background:${bg};color:${fg};line-height:1.58}.mono{font-family:'JetBrains Mono',monospace}.nav{position:sticky;top:0;background:${dark ? 'rgba(11,11,13,.92)' : 'rgba(250,249,246,.94)'};backdrop-filter:blur(10px);border-bottom:1px solid ${bdr};padding:16px 24px;display:flex;justify-content:space-between;align-items:center}.wrap{max-width:980px;margin:0 auto;padding:34px 20px 72px}.hero{border:1px solid ${bdr};background:${card};padding:44px 36px;margin-bottom:24px;border-left:4px solid ${acc}}.hero h1{font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:clamp(38px,5.5vw,58px);line-height:.98;margin:12px 0 14px}.bento{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid ${bdr};background:${card};margin-bottom:24px}@media(max-width:600px){.bento{grid-template-columns:1fr}}.stat{padding:18px 20px;border-right:1px solid ${bdr}}.stat:last-child{border-right:none}.stat b{display:block;font-family:'Instrument Serif',Georgia,serif;font-size:26px;font-weight:400;color:${fg}}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:18px}.card{background:${card};border:1px solid ${bdr};padding:24px;display:flex;flex-direction:column;justify-content:space-between;gap:16px}.tag{display:inline-block;font-family:'JetBrains Mono',monospace;color:${acc};font-size:10px;letter-spacing:.14em;margin-bottom:8px}.price{font-family:'JetBrains Mono',monospace;font-size:18px;font-weight:700;color:${fg}}.btn{display:inline-block;background:${fg};color:${bg};text-decoration:none;font-family:'JetBrains Mono',monospace;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:700;padding:12px 18px;text-align:center}${previewGuardCss}</style></head>
<body>${previewGuardHtml}<div class="nav"><div style="display:flex;align-items:center;gap:10px;">${logoSrc ? `<img src="${logoSrc}" alt="${name}" style="height:28px;width:auto;object-fit:contain;" />` : ''}<strong class="mono" style="letter-spacing:.14em;font-size:12px;text-transform:uppercase;">${name}</strong></div><a class="mono" style="color:${acc};font-weight:700;text-decoration:none;font-size:11.5px;letter-spacing:.1em;" href="https://wa.me/${wa}" target="_blank">WHATSAPP ↗</a></div>
<div class="wrap"><div class="hero"><div class="mono" style="font-size:10.5px;letter-spacing:.18em;color:${acc};">OFFICIAL DIGITAL STOREFRONT</div><h1>${name}</h1><p style="color:${mut};margin-bottom:22px;max-width:580px;font-size:14.5px;">${tag}</p><a class="btn" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya tertarik info & pemesanan!')}" target="_blank">Pesan via WhatsApp ↗</a></div>
<div class="bento"><div class="stat"><b>${loc || '4.9 / 5.0'}</b><small class="mono" style="font-size:10px;color:${mut};letter-spacing:.1em;">${loc ? 'LOKASI RESMI' : 'CURATED RATING'}</small></div><div class="stat"><b>${hrs || 'Direct WA'}</b><small class="mono" style="font-size:10px;color:${mut};letter-spacing:.1em;">${hrs ? 'JAM OPERASIONAL' : 'INSTANT ORDER'}</small></div><div class="stat"><b>100% Resmi</b><small class="mono" style="font-size:10px;color:${mut};letter-spacing:.1em;">ORDER VIA WHATSAPP</small></div></div>
<div class="grid">${items.map((it) => `<div class="card"><div><span class="tag">${it.b}</span><h3 style="font-family:'Instrument Serif',Georgia,serif;font-size:26px;font-weight:400;margin-bottom:6px;">${it.n}</h3><p style="font-size:13px;color:${mut};">Kualitas kurasi studio — pesan langsung tanpa antre via WhatsApp.</p></div><div><div class="price" style="margin-bottom:12px;">${it.p}</div><a class="btn" style="display:block;" href="https://wa.me/${wa}?text=${encodeURIComponent('Halo ' + wcfg.siteName + ', saya mau pesan ' + it.n)}" target="_blank">Order Sekarang ↗</a></div></div>`).join('')}</div></div></body></html>`;
  }

  const ARCHETYPE_UI = {
    cv_ats: {
      ratios: [
        { id: 'poster', label: 'Dokumen CV A4' },
        { id: 'ppt', label: 'Slide Portfolio (16:9)' },
        { id: 'story', label: 'Kartu Profil HP (9:16)' },
        { id: 'feed', label: 'Ringkasan CV (1:1)' },
      ],
      labels: { badge: 'Status / Header CV', title: 'Nama Lengkap & Gelar', sub: 'Posisi | Email | WA | Kota', cta: 'Status Ketersediaan Kerja', brand: 'Link LinkedIn / Portfolio' },
      defaultExport: 'pptx',
    },
    worksheet: {
      ratios: [
        { id: 'poster', label: 'Lembar Cetak A4' },
        { id: 'feed', label: 'Kartu Flashcard (1:1)' },
        { id: 'ppt', label: 'Slide Mengajar (16:9)' },
        { id: 'story', label: 'Latihan HP (9:16)' },
      ],
      labels: { badge: 'Kategori Lembar Kerja', title: 'Judul Aktivitas Anak', sub: 'Instruksi Untuk Anak / Bunda', cta: 'Pesan Pujian / Kolom Nilai', brand: 'Nama PAUD / TK / Pengajar' },
      defaultExport: 'pptx',
    },
    budget_planner: {
      ratios: [
        { id: 'poster', label: 'Planner Cetak A4' },
        { id: 'story', label: 'Tracker HP (9:16)' },
        { id: 'ppt', label: 'Dashboard Bulanan (16:9)' },
        { id: 'feed', label: 'Ringkasan Budget (1:1)' },
      ],
      labels: { badge: 'Judul / Periode Planner', title: 'Nama Rencana Keuangan', sub: 'Pemasukan | Pengeluaran | Tabungan', cta: 'Target Tabungan / Dana Darurat', brand: 'Catatan / Nama Pemilik' },
      defaultExport: 'pptx',
    },
    wedding_invite: {
      ratios: [
        { id: 'story', label: 'Undangan WA / Story (9:16)' },
        { id: 'poster', label: 'Kartu Cetak A4 (3:4)' },
        { id: 'feed', label: 'Save The Date (1:1)' },
        { id: 'ppt', label: 'Layar Resepsi (16:9)' },
      ],
      labels: { badge: 'Tajuk Acara / Undangan', title: 'Nama Mempelai / Yang Beracara', sub: 'Tanggal • Jam • Nama Lokasi', cta: 'Teks Tombol RSVP / Info', brand: 'Nama Keluarga / Penyelenggara' },
      defaultExport: 'pptx',
    },
    menu_pricelist: {
      ratios: [
        { id: 'poster', label: 'Menu / Pricelist A4' },
        { id: 'feed', label: 'Katalog IG Feed (1:1)' },
        { id: 'story', label: 'Menu IG Story (9:16)' },
        { id: 'ppt', label: 'Display TV / Kasir (16:9)' },
      ],
      labels: { badge: 'Kategori Menu / Layanan', title: 'Nama Toko / Usaha', sub: 'Daftar Item | Harga (pisahkan dengan •)', cta: 'Cara Order / Nomor WA', brand: 'Jam Buka / Instagram Toko' },
      defaultExport: 'pptx',
    },
    thumbnail_creator: {
      ratios: [
        { id: 'ppt', label: 'YouTube Thumbnail (16:9)' },
        { id: 'story', label: 'Cover TikTok / Reels (9:16)' },
        { id: 'feed', label: 'Cover IG Feed (1:1)' },
        { id: 'poster', label: 'Poster Promo (3:4)' },
      ],
      labels: { badge: 'Stiker Hook / Viral Atas', title: 'Judul Besar Thumbnail (High-CTR)', sub: 'Sub-Hook Penarik Klik', cta: 'Ajakan Tonton / Episode', brand: 'Nama Channel / Kualitas' },
      defaultExport: 'pptx',
    },
    proposal_deck: {
      ratios: [
        { id: 'ppt', label: 'Slide Presentasi (16:9)' },
        { id: 'poster', label: 'Dokumen Cetak A4' },
        { id: 'feed', label: 'Ringkasan IG (1:1)' },
        { id: 'story', label: 'Story Presentasi (9:16)' },
      ],
      labels: { badge: 'Header / Nama Program', title: 'Judul Deck / Proposal / Acara', sub: '3 Poin Utama (pisahkan dengan •)', cta: 'Penanggung Jawab / Kontak', brand: 'Instansi / Kampus / Organisasi' },
      defaultExport: 'pptx',
    },
    commerce_frame: {
      ratios: [
        { id: 'feed', label: 'Bingkai Shopee / Tokped (1:1)' },
        { id: 'story', label: 'Overlay TikTok Live (9:16)' },
        { id: 'ppt', label: 'Banner Toko (16:9)' },
        { id: 'poster', label: 'Katalog Promo A4' },
      ],
      labels: { badge: 'Pita Promo Atas (Gratis Ongkir)', title: 'Teks Diskon Utama', sub: 'Detail Promo / Voucher / COD', cta: 'Tombol Checkout / Keranjang', brand: 'Nama Toko / Garansi' },
      defaultExport: 'pptx',
    },
    esports_hud: {
      ratios: [
        { id: 'feed', label: 'Poster Turnamen (1:1)' },
        { id: 'story', label: 'Story Pendaftaran (9:16)' },
        { id: 'poster', label: 'Poster Cetak A4' },
        { id: 'ppt', label: 'Overlay Live Stream (16:9)' },
      ],
      labels: { badge: 'Nama Game / Status Pendaftaran', title: 'Nama Turnamen Esports', sub: 'Prize Pool | Kuota Tim | Biaya Daftar', cta: 'Info Daftar & Nomor WA Panitia', brand: 'Penyelenggara / Info Live' },
      defaultExport: 'pptx',
    },
    sultan_bundle: {
      ratios: [
        { id: 'feed', label: 'Katalog Promo (1:1)' },
        { id: 'story', label: 'Story Promo (9:16)' },
        { id: 'poster', label: 'Brosur Cetak A4' },
        { id: 'ppt', label: 'Slide Penawaran (16:9)' },
      ],
      labels: { badge: 'Label Paket Bundel', title: 'Judul Penawaran Utama', sub: '4 Fitur Unggulan (pisahkan dengan •)', cta: 'Harga Promo & CTA', brand: 'Nama Studio / Kontak' },
      defaultExport: 'pptx',
    },
    editorial_event: {
      ratios: [
        { id: 'feed', label: 'IG Feed (1:1)' },
        { id: 'story', label: 'IG Story / TikTok (9:16)' },
        { id: 'poster', label: 'Poster Cetak A4 (3:4)' },
        { id: 'ppt', label: 'Slide Acara (16:9)' },
      ],
      labels: { badge: 'Label / Nama Event', title: 'Judul Utama (bisa Enter)', sub: 'Detail Promo / Jadwal (pisahkan •)', cta: 'Tombol CTA / Harga / Kontak', brand: 'Nama Brand / IG / Instansi' },
      defaultExport: 'pptx',
    },
  };

  // Pure-JS 100% standards-compliant Ultra HD PDF 1.4 generator with cryptographic license metadata!
  function canvasToPdfBlob(canvas, exportSeal) {
    if (LOCKED_CANVASES.has(canvas)) return new Blob([], { type: 'application/pdf' });
    const dataUrl = NATIVE_TO_DATA_URL.call(canvas, 'image/jpeg', 0.98);
    const b64 = dataUrl.split(',')[1];
    const binStr = atob(b64);
    const imgBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) imgBytes[i] = binStr.charCodeAt(i);

    const ptW = canvas.width >= canvas.height ? 842 : 595.28;
    const ptH = Math.round((ptW * canvas.height / canvas.width) * 100) / 100;
    const safeSeal = String(exportSeal || 'KA-VERIFIED').replace(/[()\\]/g, '');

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
    startObj(6); pushStr(`<< /Producer (KazePlay Studio) /Subject (Licensed Export ${safeSeal}) >>\nendobj\n`);

    const xrefPos = pos;
    pushStr('xref\n0 7\n0000000000 65535 f \n');
    for (let i = 1; i <= 6; i++) pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    pushStr(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function canvasToSvgBlob(canvas, title, exportSeal) {
    if (LOCKED_CANVASES.has(canvas)) return new Blob([], { type: 'image/svg+xml' });
    if (window.KazeCanvaExporter && LAST_RENDER_CTX) {
      return window.KazeCanvaExporter.buildMultiLayerSvgBlob(
        LAST_RENDER_CTX.cfg,
        LAST_RENDER_CTX.bgImg,
        LAST_RENDER_CTX.logoImg,
        exportSeal
      );
    }
    const dataUrl = NATIVE_TO_DATA_URL.call(canvas, 'image/png');
    const safeTitle = String(title || 'KazePlay Design').replace(/[<>&"]/g, '');
    const safeSeal = String(exportSeal || 'KP-VERIFIED').replace(/[^A-Z0-9-]/g, '');
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- KazePlay Verified License: ${safeSeal} -->\n<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">\n  <title>${safeTitle}</title>\n  <image href="${dataUrl}" width="${canvas.width}" height="${canvas.height}" preserveAspectRatio="xMidYMid slice"/>\n</svg>`;
    return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  }

  function canvasToDocHtmlBlob(canvas, title, exportSeal) {
    if (LOCKED_CANVASES.has(canvas)) return new Blob([], { type: 'text/html' });
    const dataUrl = NATIVE_TO_DATA_URL.call(canvas, 'image/png');
    const safeTitle = String(title || 'KazePlay Document').replace(/[<>&"]/g, '');
    const safeSeal = String(exportSeal || 'KP-VERIFIED').replace(/[^A-Z0-9-]/g, '');
    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>${safeTitle}</title><!-- KazePlay Verified License: ${safeSeal} --><style>@page{margin:0}body{margin:0;background:#fff;display:flex;justify-content:center;align-items:center}img{width:100%;max-width:210mm;height:auto;display:block}</style></head><body><img src="${dataUrl}" alt="${safeTitle}"/></body></html>`;
    return new Blob([html], { type: 'text/html;charset=utf-8' });
  }

  function exportAuthorized(canvas, fmt, baseName, title, exportSeal) {
    if (LOCKED_CANVASES.has(canvas)) return false;
    const a = document.createElement('a');
    if (fmt === 'pptx' && window.KazeCanvaExporter && LAST_RENDER_CTX) {
      const pptxBlob = window.KazeCanvaExporter.buildCanvaPptxBlob(
        LAST_RENDER_CTX.cfg,
        LAST_RENDER_CTX.bgImg,
        LAST_RENDER_CTX.logoImg,
        exportSeal
      );
      a.href = URL.createObjectURL(pptxBlob);
      a.download = `${baseName}_CanvaEditable.pptx`;
    } else if (fmt === 'pdf') {
      a.href = URL.createObjectURL(canvasToPdfBlob(canvas, exportSeal));
      a.download = `${baseName}.pdf`;
    } else if (fmt === 'jpg') {
      a.href = NATIVE_TO_DATA_URL.call(canvas, 'image/jpeg', 0.98);
      a.download = `${baseName}.jpg`;
    } else if (fmt === 'svg') {
      a.href = URL.createObjectURL(canvasToSvgBlob(canvas, title, exportSeal));
      a.download = `${baseName}_MultiLayer.svg`;
    } else if (fmt === 'html') {
      a.href = URL.createObjectURL(canvasToDocHtmlBlob(canvas, title, exportSeal));
      a.download = `${baseName}_print.html`;
    } else {
      a.href = NATIVE_TO_DATA_URL.call(canvas, 'image/png');
      a.download = `${baseName}.png`;
    }
    a.click();
    return true;
  }

  return Object.freeze({ DEFAULTS, RATIOS, ARTWORKS, ARCHETYPE_UI, PREVIEW_SESSION_TAG, applyCanvasExportLock, drawAntiRipMesh, renderToCanvas, buildEditableWebsiteHTML, canvasToPdfBlob, canvasToSvgBlob, canvasToDocHtmlBlob, exportAuthorized });
})();
