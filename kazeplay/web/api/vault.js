// Vercel Serverless Function: 5-Year Calendar Roadmap & 1-of-1 Sold-Out / Auto-Restock Vault State
const FIVE_YEAR_ROADMAP = [
  { year: 2027, hijri: '1448H', imlek_year: '2578', hut_ri: 82, art_direction: '12-Legends Archival Print System', palette: '#F4EFE6 / #141413 / #B84224', motion_preset: 'saul_bass_print', key_dates: { imlek: '2027-02-06', ramadhan: '2027-02-08', lebaran: '2027-03-10', idul_adha: '2027-05-17', merdeka: '2027-08-17', harbolnas: '2027-11-11', natal: '2027-12-25' } },
  { year: 2028, hijri: '1449H', imlek_year: '2579', hut_ri: 83, art_direction: 'Neo-Constructivist Cut-Paper & Vermilion', palette: '#111216 / #EFECE4 / #CC331E', motion_preset: 'paul_rand_wit', key_dates: { imlek: '2028-01-26', ramadhan: '2028-01-28', lebaran: '2028-02-27', idul_adha: '2028-05-05', merdeka: '2028-08-17', harbolnas: '2028-11-11', natal: '2028-12-25' } },
  { year: 2029, hijri: '1450H', imlek_year: '2580', hut_ri: 84, art_direction: 'Nusantara Woodcut & Indigo Tenun', palette: '#14213D / #F4E8D1 / #C8553D', motion_preset: 'nusantara_print', key_dates: { ramadhan: '2029-01-16', imlek: '2029-02-13', lebaran: '2029-02-14', idul_adha: '2029-04-24', merdeka: '2029-08-17', harbolnas: '2029-11-11', natal: '2029-12-25' } },
  { year: 2030, hijri: '1451H–1452H', imlek_year: '2581', hut_ri: 85, art_direction: 'Swiss Unigrid Kinetic & Cobalt', palette: '#1A46B8 / #F5F4F0 / #E59500', motion_preset: 'vignelli_grid', key_dates: { ramadhan: '2030-01-05', imlek: '2030-02-03', lebaran: '2030-02-04', idul_adha: '2030-04-13', merdeka: '2030-08-17', harbolnas: '2030-11-11', natal: '2030-12-25', ramadhan_2: '2030-12-26' } },
  { year: 2031, hijri: '1452H–1453H', imlek_year: '2582', hut_ri: 86, art_direction: 'Functional Limestone & Obsidian Foil', palette: '#0E0F12 / #EBE7DF / #DFB96B', motion_preset: 'rams_instrument', key_dates: { imlek: '2031-01-23', lebaran: '2031-01-24', idul_adha: '2031-04-02', merdeka: '2031-08-17', harbolnas: '2031-11-11', natal: '2031-12-25' } },
];

const VAULT_EDITIONS = [
  { edition_num: 1, edition_code: 'ED-27A', year: 2027, style_label: '12-Legends Archival Print', accent_override: '#B84224' },
  { edition_num: 2, edition_code: 'ED-28B', year: 2028, style_label: 'Saul Bass Cut-Paper Vermilion', accent_override: '#CC331E' },
  { edition_num: 3, edition_code: 'ED-29C', year: 2029, style_label: 'Nusantara Woodcut Indigo', accent_override: '#C8553D' },
  { edition_num: 4, edition_code: 'ED-30D', year: 2030, style_label: 'Swiss Unigrid Cobalt', accent_override: '#1A46B8' },
  { edition_num: 5, edition_code: 'ED-31E', year: 2031, style_label: 'Rams Limestone & Gold Foil', accent_override: '#DFB96B' },
];

module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
  const backend = (process.env.TERMUX_BACKEND_URL || '').trim().replace(/\/$/, '');
  if (backend) {
    try {
      const r = await fetch(`${backend}/api/vault`, { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const d = await r.json();
        return res.status(200).json({ ...d, five_year_roadmap: d.five_year_roadmap || FIVE_YEAR_ROADMAP, vault_editions: VAULT_EDITIONS });
      }
    } catch (_) {}
  }
  return res.status(200).json({
    ok: true,
    exclusive_policy: '1-of-1 Sold-Out & Auto-Restock Vault (5 Tahun · 2027–2031)',
    five_year_roadmap: FIVE_YEAR_ROADMAP,
    vault_editions: VAULT_EDITIONS,
    editions_map: {},
    sold_archive: [],
  });
};
