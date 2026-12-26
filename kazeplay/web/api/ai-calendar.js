// Vercel Serverless Function: AI Copywriter & 30-Day Indonesian UMKM Content Calendar Generator
// Uses server-verified HMAC-SHA256 license tokens (never trusts client-side unlocked booleans!).
const { verifyLicenseToken, checkRateLimit } = require('./_crypto_license');

const NICHE_TEMPLATES = {
  kuliner: {
    label: 'Kuliner & Cafe',
    tags: '#KulinerIndonesia #JajananViral #KopiSusu #UMKMKuliner #FoodiesID',
    hooks: [
      'Jujur, baru pertama kali nemu {produk} seenak ini di {kota}!',
      'Stop scroll! Ini alasan kenapa {produk} {brand} selalu ludes sebelum maghrib',
      'POV: Lagi capek banget, eh disuguhin {produk} hangat dari {brand}',
      'Bongkar rahasia di balik rasa nagih {produk} kami (tanpa pengawet!)',
      'Budget Rp 20rb-an bisa makan kenyang & enak? Cek menu {brand} ini!',
    ],
  },
  skincare: {
    label: 'Skincare & Beauty',
    tags: '#SkincareIndonesia #GlowingSkin #BeautyTipsID #SkincareLokal #PerawatanWajah',
    hooks: [
      '3 kesalahan pakai skincare yang bikin wajah tetap kusam — nomor 2 paling sering!',
      'Before vs After rutin 14 hari pakai {produk} dari {brand}!',
      'Buat kamu yang kulitnya sensitif, wajib tonton review jujur {produk} ini',
      'Nggak perlu klinik mahal, cukup 3 langkah simpel bareng {brand}',
      'Kenapa {produk} {brand} jadi rebutan pelanggan minggu ini?',
    ],
  },
  fashion: {
    label: 'Fashion & Thrift',
    tags: '#OOTDIndonesia #FashionLokal #OutfitKeren #ThriftID #BrandLokal',
    hooks: [
      '1 {produk} dari {brand} bisa di-styling jadi 3 outfit kece buat kuliah & hangout!',
      'Bahan adem, jahitan rapi, harga pelajar — cek detail {produk} {brand}',
      'Stop beli baju yang gampang melar! Ini bedanya kualitas {brand}',
      'POV: Outfit santai tapi kelihatan mahal pakai koleksi terbaru {brand}',
      'Stok terbatas! Warna best-seller {produk} baru restock hari ini!',
    ],
  },
  olshop: {
    label: 'Olshop Shopee & TikTok Shop',
    tags: '#RacunShopee #TikTokShopID #SpillProduk #GratisOngkir #FlashSaleID',
    hooks: [
      'Racun belanja paling worth-it bulan ini! Cek keranjang kuning {brand}',
      'Unboxing paket {produk} dari {brand} — real pict 100% sesuai foto!',
      'Jangan checkout sebelum klaim voucher promo {promo} dari {brand}!',
      'Bandingin harga toko sebelah vs {brand} — kualitas sama, hemat puluhan ribu!',
      'Testimoni asli pembeli ke-500 {produk} kami — bintang 4.9/5!',
    ],
  },
  jasa: {
    label: 'Jasa / Barber / Salon / Bengkel',
    tags: '#JasaProfesional #UMKMIndonesia #PromoLokal #ServiceTerbaik #BookingWA',
    hooks: [
      'Hasil pengerjaan {produk} di {brand} hari ini — rapi, cepat, bergaransi!',
      'Tanda-tanda kamu sudah waktunya mampir ke {brand} minggu ini!',
      'Berapa sih biaya {produk} di {brand}? Transparan dari awal, nol biaya tersembunyi!',
      'Behind the scene tim {brand} merawat pesanan pelanggan dengan teliti',
      'Khusus booking lewat WA hari ini dapat promo {promo} tanpa antre!',
    ],
  },
  properti: {
    label: 'Properti, Kos & Travel',
    tags: '#InfoKost #PropertiIndonesia #TravelHemat #InvestasiProperti #HunianNyaman',
    hooks: [
      'Room tour {produk} dari {brand} — bersih, strategis, dan fasilitas lengkap!',
      '3 hal wajib dicek sebelum pilih {produk} biar nggak nyesel di tengah jalan',
      'Update unit / kuota tersedia minggu ini di {brand} — sisa sedikit!',
      'Berapa jarak ke kampus / pusat kota dari {brand}? Cek video rute 30 detik ini!',
      'Promo spesial booking bulan ini: {promo} langsung lewat WA resmi {brand}!',
    ],
  },
};

const PILLARS = [
  { type: 'Reels / TikTok Hook', format: 'Video 15–30 detik (Vertical 9:16)', time: '12.00 WIB', cta: 'Komen "MAU" atau klik link bio buat info lengkap!' },
  { type: 'Carousel Edukasi', format: 'IG Feed 5 Slide (1:1)', time: '18.30 WIB', cta: 'Simpan postingan ini biar nggak lupa & share ke temanmu!' },
  { type: 'Social Proof / Testimoni', format: 'IG Story + Feed Screenshot', time: '19.30 WIB', cta: 'Mau hasil/pengalaman yang sama? Chat WA kami sekarang!' },
  { type: 'Behind The Scene', format: 'Video POV / Timelapse 20 detik', time: '16.00 WIB', cta: 'Tulis di kolom komentar, kamu paling suka varian yang mana?' },
  { type: 'Hard-Selling Promo', format: 'Poster Promo HD + Stiker Link', time: '20.00 WIB', cta: 'Slot & stok terbatas! Order sekarang sebelum kehabisan!' },
  { type: 'FAQ / Jawab Keraguan', format: 'Talking Head / Teks di Layar', time: '11.30 WIB', cta: 'Masih ada pertanyaan lain? DM atau klik WhatsApp di bio!' },
];

function buildStructuredCalendar(nicheKey, brand, produk, promo, tone, kota, ctaLink) {
  const n = NICHE_TEMPLATES[nicheKey] || NICHE_TEMPLATES.kuliner;
  const b = (brand || 'Brand Kamu').trim().slice(0, 60);
  const pr = (produk || 'Produk Andalan').trim().slice(0, 80);
  const pm = (promo || 'Diskon 20% + Gratis Ongkir').trim().slice(0, 80);
  const kt = (kota || 'kotamu').trim().slice(0, 40);
  const ctaExtra = (ctaLink || '').trim().slice(0, 120);
  const tonePrefix =
    tone === 'elegan'
      ? 'Hadir dengan standar kualitas terbaik untuk Anda.'
      : tone === 'hardsell'
        ? 'PROMO TERBATAS HARI INI — JANGAN SAMPAI KEHABISAN!'
        : 'Serius deh, wajib banget cobain yang satu ini bareng bestie!';

  const days = [];
  for (let i = 1; i <= 30; i++) {
    const pil = PILLARS[(i - 1) % PILLARS.length];
    const rawHook = n.hooks[(i - 1) % n.hooks.length];
    const hook = rawHook
      .replace(/\{brand\}/g, b)
      .replace(/\{produk\}/g, pr)
      .replace(/\{promo\}/g, pm)
      .replace(/\{kota\}/g, kt);

    const visual =
      pil.type.includes('Video') || pil.type.includes('Hook')
        ? `Rekam close-up 3 detik pertama ${pr} dengan cahaya terang, pasang teks besar "${hook.slice(0, 42)}..." lalu tunjukkan hasil/detail produk.`
        : pil.type.includes('Carousel')
          ? `Slide 1 judul besar, Slide 2–4 jelaskan 3 keunggulan ${pr} di ${b}, Slide 5 tutup dengan info harga & promo ${pm}.`
          : pil.type.includes('Testimoni')
            ? `Tampilkan screenshot chat puas pelanggan / rating bintang 5 di atas background foto ${pr} yang bersih.`
            : pil.type.includes('Behind')
              ? `Rekam proses persiapan / packing pesanan ${b} dengan musik trending pelan dan teks cerita singkat.`
              : `Gunakan template editorial KAZEPLAY dengan kontras tajam, tulis besar "${pm}" dan nomor WhatsApp pemesanan.`;

    const caption = `${hook}\n\n${tonePrefix} Di ${b}, kami memastikan ${pr} selalu memberikan nilai terbaik untuk kamu.\n\n🔥 Penawaran spesial: ${pm}\n👉 ${pil.cta}${ctaExtra ? `\n🔗 ${ctaExtra}` : ''}\n\n${n.tags} #${b.replace(/[^a-zA-Z0-9]/g, '')}`;

    days.push({
      day: i,
      pillar: pil.type,
      format: pil.format,
      best_time: pil.time,
      hook,
      visual_idea: visual,
      caption,
    });
  }
  return { niche_label: n.label, brand: b, produk: pr, promo: pm, tone, days };
}

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, private');
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Use POST' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!checkRateLimit(`cal:${ip}`, 30, 60 * 1000)) {
    return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan. Coba lagi 1 menit.' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const niche = String(body.niche || 'kuliner').toLowerCase();
    const brand = String(body.brand || 'Kedai Kopi Senja').trim();
    const produk = String(body.produk || 'Es Kopi Susu Gula Aren').trim();
    const promo = String(body.promo || 'Beli 2 Gratis 1 Minggu Ini').trim();
    const tone = String(body.tone || 'santai').toLowerCase();
    const kota = String(body.kota || 'kotamu').trim();
    const ctaLink = String(body.ctaLink || '').trim();

    // Cryptographically verify license token server-side (blocks DevTools unlocked:true spoofing!)
    const tokens = Array.isArray(body.tokens) ? body.tokens.slice(0, 50) : (body.license_token ? [body.license_token] : []);
    let unlocked = false;
    for (const tok of tokens) {
      if (verifyLicenseToken(tok, 'SVC_AI_CALENDAR').valid) {
        unlocked = true;
        break;
      }
    }

    const cal = buildStructuredCalendar(niche, brand, produk, promo, tone, kota, ctaLink);
    return res.status(200).json({
      ok: true,
      ...cal,
      preview_only: !unlocked,
      days: unlocked ? cal.days : cal.days.slice(0, 3),
      total_days: 30,
    });
  } catch (err) {
    return res.status(400).json({ ok: false, error: 'Gagal membuat kalender konten.' });
  }
};
