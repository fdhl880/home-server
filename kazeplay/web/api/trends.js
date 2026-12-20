// Vercel Serverless Live Viral Trend Researcher v2 (`/api/trends`)
// Queries live Indonesian Google Trends + Viral Film + Pop-Culture RSS feeds and synthesizes
// theme-matched editorial design drops with bespoke real 35mm photography (`web/assets/trends/*.webp`),
// distinct visual moods (zero duplicates!), matching color palettes, and matching typography.

const UNSAFE = [
  'korupsi', 'pembunuhan', 'tewas', 'kecelakaan', 'meninggal', 'ditangkap',
  'polisi', 'judi', 'slot', 'gacor', 'togel', 'gubernur', 'bupati', 'partai',
  'dpr', 'pilkada', 'presiden', 'demo', 'bentrok', 'narkoba', 'kasus', 'tersangka',
  'kebakaran', 'banjir', 'gempa', 'bencana', 'perang', 'konflik', 'ilegal', 'lk21', 'indoxxi',
];

const MOODS = {
  mountain_cinema: {
    mood_key: 'mountain_cinema',
    theme_mood: 'Alpine Dawn 35mm (A24)',
    artwork_url: '/assets/trends/trend_mountain_cinema.webp',
    layout_mode: 'a24_cinema',
    accent_hex: '#D97706',
    font_style: 'serif',
    is_light: false,
  },
  indie_film_dusk: {
    mood_key: 'indie_film_dusk',
    theme_mood: 'Twilight Cinema 35mm (A24)',
    artwork_url: '/assets/trends/trend_indie_film_dusk.webp',
    layout_mode: 'a24_cinema',
    accent_hex: '#B91C1C',
    font_style: 'serif',
    is_light: false,
  },
  matchday_stadium: {
    mood_key: 'matchday_stadium',
    theme_mood: 'Stadium Night 800T (Brutalist)',
    artwork_url: '/assets/trends/trend_matchday_stadium.webp',
    layout_mode: 'vct_brutalist',
    accent_hex: '#DC2626',
    font_style: 'impact',
    is_light: false,
  },
  matcha_culinary: {
    mood_key: 'matcha_culinary',
    theme_mood: 'Kinfolk Slow-Bar Paper',
    artwork_url: '/assets/trends/trend_matcha_culinary.webp',
    layout_mode: 'kinfolk_paper',
    accent_hex: '#2F4F3E',
    font_style: 'serif',
    is_light: true,
  },
  career_desk: {
    mood_key: 'career_desk',
    theme_mood: 'Apple Minimal Career',
    artwork_url: '/assets/trends/trend_career_desk.webp',
    layout_mode: 'apple_minimal',
    accent_hex: '#0A0A0B',
    font_style: 'clean',
    is_light: true,
  },
  stage_pop: {
    mood_key: 'stage_pop',
    theme_mood: 'Festival Twilight 35mm',
    artwork_url: '/assets/trends/trend_stage_pop.webp',
    layout_mode: 'a24_cinema',
    accent_hex: '#2563EB',
    font_style: 'bold',
    is_light: false,
  },
  beauty_lifestyle: {
    mood_key: 'beauty_lifestyle',
    theme_mood: 'Aesop Travertine Editorial',
    artwork_url: '/assets/trends/trend_beauty_lifestyle.webp',
    layout_mode: 'kinfolk_paper',
    accent_hex: '#B45309',
    font_style: 'serif',
    is_light: true,
  },
  hamper_festive: {
    mood_key: 'hamper_festive',
    theme_mood: 'Kinfolk Rattan Heritage',
    artwork_url: '/assets/trends/trend_hamper_festive.webp',
    layout_mode: 'kinfolk_paper',
    accent_hex: '#8C6B32',
    font_style: 'serif',
    is_light: true,
  },
};

function withMood(drop, key) {
  return { ...drop, ...(MOODS[key] || MOODS.indie_film_dusk) };
}

const FALLBACK_DROPS = [
  withMood({
    id: 'TREND_MOUNTAIN_3726',
    category: 'FILM_BIOSKOP',
    category_label: 'Film & Alam Viral',
    topic: 'Film 3726 MDPL & Estetika Pendakian Gunung Rinjani',
    design_badge: 'TREND DROP • ALPINE CINEMA 35MM',
    design_title: '3726 MDPL:\nDI ATAS AWAN',
    design_sub: 'Review Film, Open Trip Gunung & Poster Nobar Komunitas • Foto Rinjani 35mm Asli',
    design_cta: 'NOBAR / OPEN TRIP',
    design_brand: '@CINEMAKAZE.ID',
    target_sku: 'PACK_NEWYEAR_2027',
    tiktok_hook: 'Lagi rame film 3726 MDPL — ini template poster 35mm gunung buat review atau open trip!',
  }, 'mountain_cinema'),
  withMood({
    id: 'TREND_CINEMA_DUSK',
    category: 'FILM_BIOSKOP',
    category_label: 'Film Horor & Drama ID',
    topic: 'Gelombang Film Misteri & Nostalgia Kampung Indonesia',
    design_badge: 'TREND DROP • A24 TWILIGHT FILM',
    design_title: 'MALAM PULANG\nKE KAMPUNG',
    design_sub: 'Poster Review Film, Podcast Misteri & Jadwal Nobar • Foto Veranda Senja 35mm',
    design_cta: 'TONTON REVIEW / JADWAL',
    design_brand: '@FILMCLUB.ID',
    target_sku: 'PACK_NEWYEAR_2027',
    tiktok_hook: 'Poster review film bioskop Indonesia yang kelihatan mahal ternyata kuncinya di tone 35mm ini.',
  }, 'indie_film_dusk'),
  withMood({
    id: 'TREND_CPNS_KARIER',
    category: 'KARIER_CPNS',
    category_label: 'Karier & CPNS Viral',
    topic: 'Persiapan Formasi CPNS & Rekrutmen BUMN',
    design_badge: 'TREND DROP • APPLE CAREER CLEAN',
    design_title: 'LOLOS SCREENING\nHRD & BUMN',
    design_sub: 'Format CV ATS Harvard Bersih • Surat Lamaran Resmi • Checklist Dokumen CPNS & Magang',
    design_cta: 'EDIT CV ATS SEKARANG',
    design_brand: 'KAZEPLAY CAREER LAB',
    target_sku: 'PACK_CV_ATS_PRO',
    tiktok_hook: 'Lagi rame rekrutmen & CPNS — berhenti pakai CV warna-warni yang langsung ditolak ATS.',
  }, 'career_desk'),
  withMood({
    id: 'TREND_MATCHDAY_SPORTS',
    category: 'SPORTS_MATCHDAY',
    category_label: 'Matchday & Nobar',
    topic: 'Poster Nobar Bola & Matchday Besar Akhir Pekan',
    design_badge: 'TREND DROP • STADIUM 800T',
    design_title: 'NOBAR BIG MATCH\nMALAM INI',
    design_sub: 'Kick-Off 21.00 WIB • Layar Lebar HD + Paket Kopi & Snack • Reservasi Meja Terbatas',
    design_cta: 'RESERVASI MEJA WA',
    design_brand: '@KEDAINOBAR.ID',
    target_sku: 'PACK_ESPORTS_TOURNEY',
    tiktok_hook: 'Cafe kamu ngadain nobar bola? Pakai poster stadion malam Cinestill 800T brutalist ini.',
  }, 'matchday_stadium'),
  withMood({
    id: 'TREND_KINFOLK_CAFE',
    category: 'VIRAL_UMKM',
    category_label: 'F&B & Slow-Bar Viral',
    topic: 'Estetika Slow-Bar Matcha & Kuliner Kekinian',
    design_badge: 'TREND DROP • KINFOLK SLOW-BAR',
    design_title: 'SLOW BAR MENU\nEDISI TERBATAS',
    design_sub: 'Ceremonial Matcha Latte | Rp 28.000 • Dirty Espresso Oat | Rp 24.000 • Artisanal Snack | Rp 18.000',
    design_cta: 'LIHAT MENU & ORDER WA',
    design_brand: 'SLOW BAR COFFEE • 08.00–22.00',
    target_sku: 'PACK_UMKM_CAFE',
    tiktok_hook: 'Kenapa kedai matcha & kopi Jaksel kelihatan mahal? Rahasianya di foto natural & kertas menu ini.',
  }, 'matcha_culinary'),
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
      headers: { 'User-Agent': 'Mozilla/5.0 KazePlayTrendResearcher/2.0' },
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

  if (/(3726|mdpl|rinjani|gunung|pendaki|puncak|alam|hiking)/.test(low)) {
    const clean = headline.replace(/^(viral:|saksikan|film)\s*/i, '').trim();
    const disp = clean.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26) || '3726 MDPL EDITION';
    return withMood({
      id: `TREND_MTN_${idx}`,
      category: 'FILM_BIOSKOP',
      category_label: 'Film & Alam Viral',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • ALPINE CINEMA 35MM',
      design_title: disp,
      design_sub: `Tema gunung 35mm menyesuaikan tren: ${headline.slice(0, 64)} • Siap edit review & open trip`,
      design_cta: 'NOBAR / OPEN TRIP',
      design_brand: '@CINEMAKAZE.ID',
      target_sku: 'PACK_NEWYEAR_2027',
    }, 'mountain_cinema');
  }

  if (sourceTag === 'film' || /(film|bioskop|sinopsis|horor|series|drama|movie|tayang|pulang|nadia omara)/.test(low)) {
    const clean = headline.replace(/^(viral:|saksikan|daftar|\d+\s+film)\s*/i, '').trim();
    const disp = clean.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26) || 'EDISI FILM VIRAL';
    return withMood({
      id: `TREND_FILM_${idx}`,
      category: 'FILM_BIOSKOP',
      category_label: 'Film & Bioskop Viral',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • A24 TWILIGHT CINEMA',
      design_title: disp,
      design_sub: `Tema sinema senja 35mm: ${headline.slice(0, 64)} • Cocok review film, podcast & nobar`,
      design_cta: 'TONTON REVIEW / NOBAR',
      design_brand: '@CINEMAKAZE.ID',
      target_sku: 'PACK_NEWYEAR_2027',
    }, 'indie_film_dusk');
  }

  if (/(anime|manga|konser|musik|koplo|album|festival|kpop|cosplay|pensi)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return withMood({
      id: `TREND_STAGE_${idx}`,
      category: 'ANIME_POP',
      category_label: 'Musik & Pop Culture',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • FESTIVAL 35MM',
      design_title: disp,
      design_sub: `Foto panggung 35mm menyesuaikan tren: ${headline.slice(0, 64)} • Siap edit poster acara & konten`,
      design_cta: 'INFO ACARA / LINEUP',
      design_brand: '@KAZECULTURE.ID',
      target_sku: 'PACK_PENSI_PEMUDA',
    }, 'stage_pop');
  }

  if (/(cpns|bumn|beasiswa|utbk|snbt|kuliah|loker|rekrutmen|kerja)/.test(low)) {
    const tag = headline.split(/\s+/).slice(0, 2).join(' ').toUpperCase();
    return withMood({
      id: `TREND_CAREER_${idx}`,
      category: 'KARIER_CPNS',
      category_label: 'Karier & CPNS Viral',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • APPLE CAREER CLEAN',
      design_title: `SIAP LOLOS\n${tag}`,
      design_sub: `Lagi dicari di Indonesia: ${headline.slice(0, 62)} • CV ATS bersih lolos screening HRD`,
      design_cta: 'BUAT CV ATS SEKARANG',
      design_brand: 'KAZEPLAY CAREER LAB',
      target_sku: 'PACK_CV_ATS_PRO',
    }, 'career_desk');
  }

  if (/(timnas|liga|fc|psv|united|madrid|barca|arsenal|chelsea|getafe|match|badminton|motogp|esport)/.test(low)) {
    return withMood({
      id: `TREND_MATCH_${idx}`,
      category: 'SPORTS_MATCHDAY',
      category_label: 'Matchday & Nobar',
      topic: `Nobar & Matchday: ${headline.slice(0, 52)}`,
      source_headline: headline,
      design_badge: 'LIVE TREND • STADIUM 800T',
      design_title: `MATCHDAY\n${headline.toUpperCase().slice(0, 18)}`,
      design_sub: 'Foto stadion malam Cinestill 800T • Poster Nobar Cafe & Komunitas • Layar Lebar HD',
      design_cta: 'BOOKING MEJA NOBAR',
      design_brand: '@NOBARCLUB.ID',
      target_sku: 'PACK_ESPORTS_TOURNEY',
    }, 'matchday_stadium');
  }

  if (/(skincare|beauty|makeup|fashion|outfit|glowing|parfum)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return withMood({
      id: `TREND_BEAUTY_${idx}`,
      category: 'VIRAL_UMKM',
      category_label: 'Beauty & Lifestyle',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • AESOP EDITORIAL',
      design_title: disp,
      design_sub: `Foto still-life travertine: ${headline.slice(0, 62)} • Siap edit katalog & promo`,
      design_cta: 'LIHAT KATALOG',
      design_brand: '@STUDIOBEAUTY.ID',
      target_sku: 'PACK_BEAUTY_SKINCARE',
    }, 'beauty_lifestyle');
  }

  if (/(ramadhan|lebaran|hampers|mudik|parcel|kue)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return withMood({
      id: `TREND_FEST_${idx}`,
      category: 'VIRAL_UMKM',
      category_label: 'Musiman & Hampers',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • KINFOLK HAMPERS',
      design_title: disp,
      design_sub: `Foto rotan & nastar alami: ${headline.slice(0, 62)} • Siap cetak & PO WA`,
      design_cta: 'OPEN PO HAMPERS',
      design_brand: '@HAMPERSKAZE.ID',
      target_sku: 'PACK_RAMADHAN_2027',
    }, 'hamper_festive');
  }

  if (sourceTag === 'viral' || /(seblak|kopi|matcha|kuliner|makanan|rasa|promo|tiktok|viral|umkm)/.test(low)) {
    const disp = headline.split(/\s+/).slice(0, 4).join(' ').toUpperCase().slice(0, 26);
    return withMood({
      id: `TREND_VIRAL_${idx}`,
      category: 'VIRAL_UMKM',
      category_label: 'Kuliner & Viral ID',
      topic: headline.slice(0, 74),
      source_headline: headline,
      design_badge: 'LIVE TREND • KINFOLK SLOW-BAR',
      design_title: disp,
      design_sub: `Konten cepat tanggap tren: ${headline.slice(0, 64)} • Foto natural editorial siap edit`,
      design_cta: 'EDIT TEMPLATE INI',
      design_brand: '@BRANDKAMU.ID',
      target_sku: 'PACK_UMKM_CAFE',
    }, 'matcha_culinary');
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
  const seenMoods = new Set();
  signals.forEach((sig, i) => {
    if (drops.length >= 6) return;
    const d = classifyToDrop(sig.t, sig.s, i + 1);
    if (!d) return;
    if (seenMoods.has(d.mood_key)) return;
    seenMoods.add(d.mood_key);
    drops.push(d);
  });

  for (const fb of FALLBACK_DROPS) {
    if (drops.length >= 6) break;
    if (!seenMoods.has(fb.mood_key)) {
      drops.push(fb);
      seenMoods.add(fb.mood_key);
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
