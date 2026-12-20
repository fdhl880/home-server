// Vercel Serverless Live Viral Trend Researcher (`/api/trends`)
// Queries live Indonesian Google Trends + Viral Film & Pop-Culture RSS feeds directly from Edge/Node,
// caches cleanly for 1 hour (`s-maxage=3600`), and outputs brand-safe Anti-AI Editorial Design Drops.

const UNSAFE = [
  'korupsi', 'pembunuhan', 'tewas', 'kecelakaan', 'meninggal', 'ditangkap',
  'polisi', 'judi', 'slot', 'gacor', 'togel', 'gubernur', 'bupati', 'partai',
  'dpr', 'pilkada', 'presiden', 'demo', 'bentrok', 'narkoba', 'kasus', 'tersangka',
  'kebakaran', 'banjir', 'gempa', 'bencana', 'perang', 'konflik', 'ilegal', 'lk21', 'indoxxi',
];

const FALLBACK_DROPS = [
  {
    id: 'TREND_CINEMA_A24',
    category: 'FILM_BIOSKOP',
    category_label: 'Film & Bioskop Hits',
    topic: 'Estetika Poster Film Horor & Drama Bioskop Indonesia',
    design_badge: 'TREND DROP • A24 CINEMA',
    design_title: 'MALAM PULANG\nKE KAMPUNG',
    design_sub: 'Review Film & Jadwal Nobar Komunitas • Gaya Editorial A24 Minimalis • Siap Edit Judul & Tanggal',
    design_cta: 'BOOKING NOBAR / BACA REVIEW',
    design_brand: '@CINEMACLUB.ID',
    layout_mode: 'a24_cinema',
    accent_hex: '#B91C1C',
    is_light: false,
    target_sku: 'PACK_PENSI_PEMUDA',
    tiktok_hook: 'Poster film bioskop Indonesia yang lagi viral ternyata cuma butuh 3 elemen tipografi ini.',
  },
  {
    id: 'TREND_CPNS_KARIER',
    category: 'KARIER_CPNS',
    category_label: 'Karier & CPNS Viral',
    topic: 'Persiapan Formasi CPNS & Rekrutmen BUMN',
    design_badge: 'TREND DROP • APPLE MINIMAL',
    design_title: 'LOLOS SCREENING\nHRD & BUMN',
    design_sub: 'Format CV ATS Harvard Clean • Surat Lamaran Resmi • Checklist Dokumen CPNS & Magang',
    design_cta: 'EDIT CV ATS SEKARANG',
    design_brand: 'KAZEPLAY CAREER EDITION',
    layout_mode: 'apple_minimal',
    accent_hex: '#0A0A0B',
    is_light: true,
    target_sku: 'PACK_CV_ATS_PRO',
    tiktok_hook: 'Lagi rame rekrutmen & CPNS — berhenti pakai CV penuh warna yang langsung ditolak sistem ATS.',
  },
  {
    id: 'TREND_MATCHDAY_SPORTS',
    category: 'SPORTS_MATCHDAY',
    category_label: 'Matchday & Nobar',
    topic: 'Poster Nobar Bola & Matchday Besar Akhir Pekan',
    design_badge: 'TREND DROP • MATCHDAY BRUTALIST',
    design_title: 'NOBAR BIG MATCH\nMALAM INI',
    design_sub: 'Kick-Off 21.00 WIB • Layar Lebar HD + Paket Kopi & Snack • Reservasi Meja Terbatas',
    design_cta: 'RESERVASI MEJA WA',
    design_brand: '@KEDAINOBAR.ID',
    layout_mode: 'vct_brutalist',
    accent_hex: '#DC2626',
    is_light: false,
    target_sku: 'PACK_ESPORTS_TOURNEY',
    tiktok_hook: 'Cafe kamu ngadain nobar bola tapi posternya masih kaku? Pakai gaya editorial brutalist ini.',
  },
  {
    id: 'TREND_KINFOLK_CAFE',
    category: 'VIRAL_UMKM',
    category_label: 'F&B & Cafe Viral',
    topic: 'Estetika Slow-Bar Matcha & Artisan Coffee',
    design_badge: 'TREND DROP • KINFOLK PAPER',
    design_title: 'SLOW BAR MENU\nEDISI TERBATAS',
    design_sub: 'Ceremonial Matcha Latte | Rp 28.000 • Dirty Espresso Oat | Rp 24.000 • Salt Bread Warm | Rp 18.000',
    design_cta: 'LIHAT MENU & ORDER WA',
    design_brand: 'SLOW BAR COFFEE • 08.00–22.00',
    layout_mode: 'kinfolk_paper',
    accent_hex: '#2F4F3E',
    is_light: true,
    target_sku: 'PACK_UMKM_CAFE',
    tiktok_hook: 'Kenapa kedai kopi estetik di Jaksel & Bali kelihatan mahal? Rahasianya di ruang kosong & kertas menu ini.',
  },
];

function decodeEntities(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, '')
    .replace(/\s*[-–|]\s*[A-Za-z0-9._\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
}

function isBrandSafe(txt) {
  const low = String(txt || '').toLowerCase();
  if (low.length < 3) return false;
  return !UNSAFE.some((b) => low.includes(b));
}

async function fetchRssTitles(url, limit = 10) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5500);
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 KazePlayTrendResearcher/1.0' },
      signal: ctl.signal,
    });
    if (!r.ok) return [];
    const xml = await r.text();
    const out = [];
    const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
    let m;
    while ((m = itemRe.exec(xml)) !== null) {
      const tm = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(m[1]);
      if (tm && tm[1]) {
        const clean = decodeEntities(tm[1]);
        if (clean && !out.includes(clean)) out.push(clean);
        if (out.length >= limit) break;
      }
    }
    return out;
  } catch (_) {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function classifyToDrop(headline, sourceTag, idx) {
  if (!isBrandSafe(headline)) return null;
  const low = headline.toLowerCase();

  if (sourceTag === 'film' || /(film|bioskop|sinopsis|horor|series|drama|movie|tayang|pulang|nadia omara)/.test(low)) {
    const clean = headline.replace(/^(viral:|saksikan|daftar|\d+\s+film)\s*/i, '').trim();
    const disp = clean.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26) || 'EDISI FILM VIRAL';
    return {
      id: `TREND_FILM_${idx}`,
      category: 'FILM_BIOSKOP',
      category_label: 'Film & Bioskop Viral',
      topic: headline.slice(0, 72),
      source_headline: headline,
      design_badge: 'LIVE TREND • A24 CINEMA POSTER',
      design_title: disp,
      design_sub: `Terinspirasi gelombang viral: ${headline.slice(0, 68)} • Gaya poster sinematik A24 minimalis`,
      design_cta: 'TONTON REVIEW / JADWAL NOBAR',
      design_brand: '@CINEMAKAZE.ID',
      layout_mode: 'a24_cinema',
      accent_hex: '#B91C1C',
      is_light: false,
      target_sku: 'PACK_PENSI_PEMUDA',
      tiktok_hook: `Lagi viral banget soal "${clean.slice(0, 38)}" — pakai poster sinematik A24 ini buat konten review kamu!`,
    };
  }

  if (/(anime|manga|konser|musik|album|festival|kpop|cosplay|esport)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return {
      id: `TREND_POP_${idx}`,
      category: 'ANIME_POP',
      category_label: 'Pop Culture & Anime',
      topic: headline.slice(0, 72),
      source_headline: headline,
      design_badge: 'LIVE TREND • SWISS POP CULTURE',
      design_title: disp,
      design_sub: `Estetika editorial terinspirasi: ${headline.slice(0, 66)} • Bersih & siap edit langsung di HP`,
      design_cta: 'LIHAT DETAIL & KOLEKSI',
      design_brand: '@KAZECULTURE.ID',
      layout_mode: 'swiss',
      accent_hex: '#1D4ED8',
      is_light: true,
      target_sku: 'PACK_PENSI_PEMUDA',
      tiktok_hook: `Tren pop-culture minggu ini (${headline.slice(0, 34)}) — bikin feed kamu estetik minimalis tanpa terlihat AI!`,
    };
  }

  if (/(cpns|bumn|beasiswa|utbk|snbt|kuliah|loker|rekrutmen|kerja)/.test(low)) {
    const tag = headline.split(/\s+/).slice(0, 2).join(' ').toUpperCase();
    return {
      id: `TREND_CAREER_${idx}`,
      category: 'KARIER_CPNS',
      category_label: 'Karier & CPNS Viral',
      topic: headline.slice(0, 72),
      source_headline: headline,
      design_badge: 'LIVE TREND • HARVARD ATS CLEAN',
      design_title: `SIAP LOLOS\n${tag}`,
      design_sub: `Lagi dicari di Indonesia: ${headline.slice(0, 64)} • CV ATS bersih & langsung lolos screening HRD`,
      design_cta: 'BUAT CV ATS SEKARANG',
      design_brand: 'KAZEPLAY CAREER LAB',
      layout_mode: 'apple_minimal',
      accent_hex: '#0A0A0B',
      is_light: true,
      target_sku: 'PACK_CV_ATS_PRO',
      tiktok_hook: `Lagi trending di Google Indonesia: ${headline.slice(0, 40)}! Ini format CV ATS paling bersih buat lamar kerja.`,
    };
  }

  if (/(timnas|liga|fc|psv|united|madrid|barca|arsenal|chelsea|getafe|match|badminton|motogp)/.test(low)) {
    return {
      id: `TREND_MATCH_${idx}`,
      category: 'SPORTS_MATCHDAY',
      category_label: 'Matchday & Nobar',
      topic: `Nobar & Matchday: ${headline.slice(0, 52)}`,
      source_headline: headline,
      design_badge: 'LIVE TREND • MATCHDAY BRUTALIST',
      design_title: `MATCHDAY\n${headline.toUpperCase().slice(0, 18)}`,
      design_sub: 'Poster Nobar Cafe & Komunitas • Layar Lebar HD • Paket Kopi & Snack Spesial Malam Ini',
      design_cta: 'BOOKING MEJA NOBAR',
      design_brand: '@NOBARCLUB.ID',
      layout_mode: 'vct_brutalist',
      accent_hex: '#DC2626',
      is_light: false,
      target_sku: 'PACK_ESPORTS_TOURNEY',
      tiktok_hook: `Lagi rame banget soal ${headline.slice(0, 26)}! Cafe wajib pakai poster nobar gaya VCT brutalist ini.`,
    };
  }

  if (sourceTag === 'viral' || /(kopi|matcha|kuliner|makanan|skincare|fashion|promo|tiktok|viral|umkm)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return {
      id: `TREND_VIRAL_${idx}`,
      category: 'VIRAL_UMKM',
      category_label: 'Tren Viral Indonesia',
      topic: headline.slice(0, 72),
      source_headline: headline,
      design_badge: 'LIVE TREND • KINFOLK EDITORIAL',
      design_title: disp,
      design_sub: `Konten cepat tanggap tren: ${headline.slice(0, 66)} • Layout bersih ala majalah, anti-AI`,
      design_cta: 'EDIT TEMPLATE INI SEKARANG',
      design_brand: '@BRANDKAMU.ID',
      layout_mode: 'kinfolk_paper',
      accent_hex: '#2F4F3E',
      is_light: true,
      target_sku: 'PACK_UMKM_CAFE',
      tiktok_hook: `Cara numpang tren "${headline.slice(0, 36)}" biar jualan naik tapi desain tetap berkelas.`,
    };
  }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const [filmTitles, gtrendsTitles, viralTitles] = await Promise.all([
    fetchRssTitles('https://news.google.com/rss/search?q=film+viral+bioskop+indonesia&hl=id&gl=ID&ceid=ID:id', 10),
    fetchRssTitles('https://trends.google.com/trending/rss?geo=ID', 10),
    fetchRssTitles('https://news.google.com/rss/search?q=tren+viral+tiktok+anime+kuliner+indonesia&hl=id&gl=ID&ceid=ID:id', 10),
  ]);

  const sourcesOk = [];
  const signals = [];
  if (filmTitles.length) { sourcesOk.push('film'); filmTitles.forEach((t) => signals.push({ s: 'film', t })); }
  if (gtrendsTitles.length) { sourcesOk.push('gtrends'); gtrendsTitles.forEach((t) => signals.push({ s: 'gtrends', t })); }
  if (viralTitles.length) { sourcesOk.push('viral'); viralTitles.forEach((t) => signals.push({ s: 'viral', t })); }

  const drops = [];
  const catCounts = {};
  signals.forEach((sig, i) => {
    if (drops.length >= 6) return;
    const d = classifyToDrop(sig.t, sig.s, i + 1);
    if (!d) return;
    if ((catCounts[d.category] || 0) >= 2) return;
    catCounts[d.category] = (catCounts[d.category] || 0) + 1;
    drops.push(d);
  });

  const existing = new Set(drops.map((d) => d.category));
  for (const fb of FALLBACK_DROPS) {
    if (drops.length >= 6) break;
    if (!existing.has(fb.category)) {
      drops.push(fb);
      existing.add(fb.category);
    }
  }

  return res.status(200).json({
    ok: true,
    live: sourcesOk.length > 0,
    sources_ok: sourcesOk,
    fetched_at: new Date().toISOString(),
    drops: drops.slice(0, 6),
  });
};
