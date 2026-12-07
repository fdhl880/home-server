'use strict';
/**
 * ===========================================================================
 * BLOOMBERG SINGLE FAMILY OFFICE — SMART CAPITAL ALLOCATOR & MONTE CARLO ENGINE
 * ===========================================================================
 * Transforms FIN <GO> from a static 40/60 tracker into a live institutional
 * Wealth-Tech Allocation Engine driven by real-time Macro, Technical, and
 * Fundamental metrics:
 *  - Stage-Aware Capital Split (Runway <3m Fortress -> 3-6m Balanced -> >=6m Compound)
 *  - Live Macro Regime Detection (DXY, US10Y, USD/IDR, BI Rate / SBN 10Y)
 *  - 5-Pillar Multi-Asset Scoring (SBN/RDPU, US Equities, Gold, IDX Blue-Chips, Crypto Spot)
 *  - Technical + Valuation Entry Timing Signals (SEROK BERTAHAP / DCA RUTIN / WAIT PULLBACK)
 *  - 500-Path Log-Normal Monte Carlo (Nominal & Inflation-Adjusted Real IDR: P10 / P50 / P90)
 *  - Upcoming High-Impact Macro Calendar (FOMC / US CPI) & Futures Risk-Cap Drift Audit
 * ===========================================================================
 */

const yahooP = require('./providers/yahoo');

const CACHE_TTL_MS = 5 * 60 * 1000;
let _marketCache = { ts: 0, data: null };

// Official 2026-2027 high-impact US macro events (aligned with features/macro_calendar.py)
const MACRO_EVENTS_UTC = [
  { id: 'FOMC-2026-12', name: 'FOMC Rate Decision (Dec 2026)', impact: 'CRITICAL', utc: '2026-12-09T19:00:00Z' },
  { id: 'CPI-2026-12', name: 'US CPI Inflation Report', impact: 'HIGH', utc: '2026-12-10T13:30:00Z' },
  { id: 'CPI-2027-01', name: 'US CPI Inflation Report', impact: 'HIGH', utc: '2027-01-13T13:30:00Z' },
  { id: 'FOMC-2027-01', name: 'FOMC Rate Decision (Jan 2027)', impact: 'CRITICAL', utc: '2027-01-27T19:00:00Z' },
  { id: 'CPI-2027-02', name: 'US CPI Inflation Report', impact: 'HIGH', utc: '2027-02-10T13:30:00Z' },
  { id: 'CPI-2027-03', name: 'US CPI Inflation Report', impact: 'HIGH', utc: '2027-03-10T12:30:00Z' },
  { id: 'FOMC-2027-03', name: 'FOMC Rate Decision (Mar 2027)', impact: 'CRITICAL', utc: '2027-03-17T18:00:00Z' },
  { id: 'CPI-2027-04', name: 'US CPI Inflation Report', impact: 'HIGH', utc: '2027-04-13T12:30:00Z' },
  { id: 'FOMC-2027-04', name: 'FOMC Rate Decision (Apr 2027)', impact: 'CRITICAL', utc: '2027-04-28T18:00:00Z' },
  { id: 'FOMC-2027-06', name: 'FOMC Rate Decision (Jun 2027)', impact: 'CRITICAL', utc: '2027-06-16T18:00:00Z' },
  { id: 'FOMC-2027-07', name: 'FOMC Rate Decision (Jul 2027)', impact: 'CRITICAL', utc: '2027-07-28T18:00:00Z' },
  { id: 'FOMC-2027-09', name: 'FOMC Rate Decision (Sep 2027)', impact: 'CRITICAL', utc: '2027-09-15T18:00:00Z' },
  { id: 'FOMC-2027-10', name: 'FOMC Rate Decision (Oct 2027)', impact: 'CRITICAL', utc: '2027-10-27T18:00:00Z' },
  { id: 'FOMC-2027-12', name: 'FOMC Rate Decision (Dec 2027)', impact: 'CRITICAL', utc: '2027-12-08T19:00:00Z' },
];

// Macro & Indonesian fixed-income reference baselines (updated with live Yahoo FX/Yields)
const MACRO_BENCHMARKS = {
  biRatePct: 6.0,
  sbn10yYieldPct: 7.88,
  sbnRetailYieldPct: 6.85,
  rdpuYieldPct: 5.8,
  idInflationPct: 3.2,
  spxForwardPe: 17.6,
  bbcaPe: 11.8,
  bbcaPbv: 2.4,
  bbcaDivPct: 5.7,
  bbriPe: 7.8,
  bbriPbv: 1.3,
  bbriDivPct: 10.5,
};

function computeTechStats(candles) {
  if (!Array.isArray(candles) || candles.length < 30) return null;
  const closes = candles.map(c => Number(c.c)).filter(v => Number.isFinite(v) && v > 0);
  if (closes.length < 30) return null;

  const n = closes.length;
  const last = closes[n - 1];
  const sma = (win) => {
    const slice = closes.slice(-Math.min(win, n));
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  };
  const sma50 = sma(50);
  const sma200 = sma(200);
  const high52w = Math.max(...closes.slice(-Math.min(252, n)));

  // 14-day RSI
  const period = Math.min(14, n - 1);
  let gains = 0, losses = 0;
  for (let i = n - period; i < n; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff > 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgG = gains / period;
  const avgL = losses / period;
  const rsi14 = avgL === 0 ? 100 : (100 - 100 / (1 + avgG / avgL));

  // 30d annualized volatility
  const vLen = Math.min(30, n - 1);
  const rets = [];
  for (let i = n - vLen; i < n; i++) {
    if (closes[i - 1] > 0) rets.push(Math.log(closes[i] / closes[i - 1]));
  }
  const meanR = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : 0;
  const varR = rets.length > 1
    ? rets.reduce((s, r) => s + Math.pow(r - meanR, 2), 0) / (rets.length - 1)
    : 0;
  const vol30Ann = Math.sqrt(varR) * Math.sqrt(252) * 100;

  const pctFrom = (idx) => {
    const base = closes[Math.max(0, n - 1 - idx)];
    return base > 0 ? +(((last / base) - 1) * 100).toFixed(1) : 0;
  };

  return {
    price: +last.toFixed(last >= 100 ? 2 : 4),
    ret1m: pctFrom(21),
    ret3m: pctFrom(63),
    ret1y: pctFrom(Math.min(251, n - 1)),
    sma50: +sma50.toFixed(2),
    sma200: +sma200.toFixed(2),
    vsSma50Pct: sma50 > 0 ? +(((last / sma50) - 1) * 100).toFixed(1) : 0,
    vsSma200Pct: sma200 > 0 ? +(((last / sma200) - 1) * 100).toFixed(1) : 0,
    dd52wPct: high52w > 0 ? +(((last / high52w) - 1) * 100).toFixed(1) : 0,
    rsi14: +rsi14.toFixed(1),
    vol30AnnPct: +vol30Ann.toFixed(1),
    live: true,
  };
}

async function fetchLiveMultiAssetSnapshot({ testMode = false, force = false } = {}) {
  const now = Date.now();
  if (!force && _marketCache.data && (now - _marketCache.ts) < CACHE_TTL_MS) {
    return _marketCache.data;
  }

  const fallback = {
    source: testMode ? 'TEST_BASELINE' : 'FALLBACK_BASELINE',
    ts: now,
    symbols: {
      '^GSPC': { price: 7297, ret1m: -5.1, ret3m: -5.5, ret1y: 6.2, vsSma50Pct: -3.5, vsSma200Pct: -1.0, dd52wPct: -6.7, rsi14: 40.3, vol30AnnPct: 27.1, live: false },
      'QQQ': { price: 654.4, ret1m: -5.4, ret3m: -9.0, ret1y: 4.6, vsSma50Pct: -6.3, vsSma200Pct: -4.5, dd52wPct: -13.9, rsi14: 43.6, vol30AnnPct: 41.9, live: false },
      'GC=F': { price: 3785.2, ret1m: -8.0, ret3m: -14.7, ret1y: -10.3, vsSma50Pct: -4.7, vsSma200Pct: -13.5, dd52wPct: -28.8, rsi14: 46.4, vol30AnnPct: 32.0, live: false },
      'BTC-USD': { price: 47147, ret1m: -27.3, ret3m: -45.0, ret1y: -47.8, vsSma50Pct: -31.1, vsSma200Pct: -33.2, dd52wPct: -51.4, rsi14: 22.2, vol30AnnPct: 66.1, live: false },
      'ETH-USD': { price: 1466.5, ret1m: -19.4, ret3m: -45.9, ret1y: -52.1, vsSma50Pct: -25.6, vsSma200Pct: -29.3, dd52wPct: -56.3, rsi14: 29.1, vol30AnnPct: 64.3, live: false },
      '^JKSE': { price: 5358, ret1m: 6.1, ret3m: -19.8, ret1y: -38.5, vsSma50Pct: -1.5, vsSma200Pct: -16.4, dd52wPct: -41.3, rsi14: 53.8, vol30AnnPct: 23.7, live: false },
      'BBCA.JK': { price: 6050, ret1m: 16.3, ret3m: -7.3, ret1y: -27.1, vsSma50Pct: 8.0, vsSma200Pct: -2.4, dd52wPct: -27.1, rsi14: 67.2, vol30AnnPct: 42.0, live: false },
      'BBRI.JK': { price: 3080, ret1m: 9.6, ret3m: -9.9, ret1y: -16.1, vsSma50Pct: 3.4, vsSma200Pct: -2.3, dd52wPct: -22.4, rsi14: 47.5, vol30AnnPct: 31.9, live: false },
      'DX-Y.NYB': { price: 104.63, ret1m: 3.0, ret3m: 5.9, ret1y: 5.6, vsSma50Pct: 1.9, vsSma200Pct: 4.3, dd52wPct: -0.4, rsi14: 65.5, vol30AnnPct: 5.2, live: false },
      '^TNX': { price: 5.02, ret1m: 2.6, ret3m: 5.0, ret1y: 22.2, vsSma50Pct: -0.9, vsSma200Pct: 8.2, dd52wPct: -5.4, rsi14: 39.5, vol30AnnPct: 19.2, live: false },
      'USDIDR=X': { price: 18385, ret1m: 5.2, ret3m: 4.5, ret1y: 10.2, vsSma50Pct: 2.4, vsSma200Pct: 4.1, dd52wPct: -0.1, rsi14: 60.2, vol30AnnPct: 32.2, live: false },
    },
  };

  if (testMode) return fallback;

  const syms = Object.keys(fallback.symbols);
  const results = await Promise.all(
    syms.map(async (sym) => {
      try {
        const res = await yahooP.kline(sym, '1d', 260);
        const st = computeTechStats(res && res.candles);
        if (st) return [sym, st];
      } catch (_) {}
      return [sym, fallback.symbols[sym]];
    })
  );

  const map = {};
  let liveCount = 0;
  for (const [sym, st] of results) {
    map[sym] = st;
    if (st && st.live) liveCount++;
  }

  const out = {
    source: liveCount >= 6 ? 'YAHOO_LIVE' : (liveCount > 0 ? 'YAHOO_PARTIAL' : 'FALLBACK_BASELINE'),
    liveSymbolsCount: liveCount,
    totalSymbolsCount: syms.length,
    ts: now,
    symbols: map,
  };
  _marketCache = { ts: now, data: out };
  return out;
}

function getUpcomingMacroEvents(nowMs = Date.now()) {
  const out = [];
  for (const ev of MACRO_EVENTS_UTC) {
    const evMs = Date.parse(ev.utc);
    if (!Number.isFinite(evMs)) continue;
    const hoursTo = (evMs - nowMs) / 3600000;
    if (hoursTo >= -2 && hoursTo <= 24 * 21) {
      out.push({
        ...ev,
        hoursToEvent: +hoursTo.toFixed(1),
        daysToEvent: +(hoursTo / 24).toFixed(1),
        imminent: hoursTo >= -2 && hoursTo <= 48,
      });
    }
  }
  return out.sort((a, b) => a.hoursToEvent - b.hoursToEvent).slice(0, 4);
}

// Deterministic fast PRNG (Mulberry32) so Monte Carlo percentiles stay smooth across UI refreshes
function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function runMonteCarloWealth({
  initialWealthIdr = 0,
  monthlyContribIdr = 400000,
  expectedAnnualReturn = 0.11,
  annualVolatility = 0.14,
  inflationAnnual = 0.032,
  horizonsYears = [1, 3, 5, 10],
  paths = 500,
} = {}) {
  const initW = Math.max(0, Number(initialWealthIdr) || 0);
  const pmt = Math.max(0, Number(monthlyContribIdr) || 0);
  const maxYr = Math.max(...horizonsYears, 10);
  const totalMonths = maxYr * 12;
  const dt = 1 / 12;
  const muM = (expectedAnnualReturn - 0.5 * annualVolatility * annualVolatility) * dt;
  const sigM = annualVolatility * Math.sqrt(dt);
  const rng = makeRng(20261207);

  // Sample Box-Muller normals cleanly
  const randNorm = () => {
    const u1 = Math.max(1e-9, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  const horizonBuckets = {};
  for (const yr of horizonsYears) horizonBuckets[yr] = [];

  for (let p = 0; p < paths; p++) {
    let w = initW;
    for (let m = 1; m <= totalMonths; m++) {
      const z = randNorm();
      const growth = Math.exp(muM + sigM * z);
      w = w * growth + pmt;
      if (m % 12 === 0 && horizonBuckets[m / 12]) {
        horizonBuckets[m / 12].push(w);
      }
    }
  }

  const pctAt = (sortedArr, q) => {
    if (!sortedArr.length) return 0;
    const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.floor(q * (sortedArr.length - 1))));
    return Math.round(sortedArr[idx]);
  };

  const projections = horizonsYears.map((yr) => {
    const arr = horizonBuckets[yr].sort((a, b) => a - b);
    const inflFactor = Math.pow(1 + inflationAnnual, yr);
    const principalIdr = Math.round(initW + pmt * yr * 12);
    const p10Nom = pctAt(arr, 0.10);
    const p50Nom = pctAt(arr, 0.50);
    const p90Nom = pctAt(arr, 0.90);
    return {
      years: yr,
      principalIdr,
      nominal: { p10Idr: p10Nom, p50Idr: p50Nom, p90Idr: p90Nom },
      real: {
        p10Idr: Math.round(p10Nom / inflFactor),
        p50Idr: Math.round(p50Nom / inflFactor),
        p90Idr: Math.round(p90Nom / inflFactor),
      },
      probHit10M: +(arr.filter(v => v >= 10_000_000).length / arr.length * 100).toFixed(1),
      probHit100M: +(arr.filter(v => v >= 100_000_000).length / arr.length * 100).toFixed(1),
    };
  });

  return {
    paths,
    expectedAnnualReturnPct: +(expectedAnnualReturn * 100).toFixed(2),
    annualVolatilityPct: +(annualVolatility * 100).toFixed(2),
    inflationAnnualPct: +(inflationAnnual * 100).toFixed(2),
    realExpectedCagrPct: +(((1 + expectedAnnualReturn) / (1 + inflationAnnual) - 1) * 100).toFixed(2),
    projections,
  };
}

function buildSmartCapitalAllocation({ summary, marketSnap, monthlyOverrideIdr = null, nowMs = Date.now() }) {
  const syms = (marketSnap && marketSnap.symbols) || {};
  const dxy = syms['DX-Y.NYB'] || { price: 104.5, ret3m: 5.0, vsSma200Pct: 4.0, rsi14: 60 };
  const tnx = syms['^TNX'] || { price: 4.9, ret1y: 15.0, vsSma200Pct: 6.0, rsi14: 50 };
  const usdidr = syms['USDIDR=X'] || { price: 18300, ret1y: 9.0, vsSma200Pct: 3.5, rsi14: 58 };
  const spx = syms['^GSPC'] || { price: 7297, ret3m: -5.5, ret1y: 6.2, vsSma50Pct: -3.5, vsSma200Pct: -1.0, dd52wPct: -6.7, rsi14: 40.3, vol30AnnPct: 27.1 };
  const qqq = syms['QQQ'] || { price: 654, ret3m: -9.0, ret1y: 4.6, vsSma50Pct: -6.3, vsSma200Pct: -4.5, dd52wPct: -13.9, rsi14: 43.6, vol30AnnPct: 41.9 };
  const gold = syms['GC=F'] || { price: 3785, ret3m: -14.7, ret1y: -10.3, vsSma50Pct: -4.7, vsSma200Pct: -13.5, dd52wPct: -28.8, rsi14: 46.4, vol30AnnPct: 32.0 };
  const ihsg = syms['^JKSE'] || { price: 5358, ret1m: 6.1, ret3m: -19.8, ret1y: -38.5, vsSma50Pct: -1.5, vsSma200Pct: -16.4, dd52wPct: -41.3, rsi14: 53.8, vol30AnnPct: 23.7 };
  const bbca = syms['BBCA.JK'] || { price: 6050, ret1m: 16.3, ret3m: -7.3, ret1y: -27.1, vsSma50Pct: 8.0, vsSma200Pct: -2.4, dd52wPct: -27.1, rsi14: 67.2, vol30AnnPct: 42.0 };
  const bbri = syms['BBRI.JK'] || { price: 3080, ret1m: 9.6, ret3m: -9.9, ret1y: -16.1, vsSma50Pct: 3.4, vsSma200Pct: -2.3, dd52wPct: -22.4, rsi14: 47.5, vol30AnnPct: 31.9 };
  const btc = syms['BTC-USD'] || { price: 47147, ret1m: -27.3, ret3m: -45.0, ret1y: -47.8, vsSma50Pct: -31.1, vsSma200Pct: -33.2, dd52wPct: -51.4, rsi14: 22.2, vol30AnnPct: 66.1 };
  const eth = syms['ETH-USD'] || { price: 1466, ret1m: -19.4, ret3m: -45.9, ret1y: -52.1, vsSma50Pct: -25.6, vsSma200Pct: -29.3, dd52wPct: -56.3, rsi14: 29.1, vol30AnnPct: 64.3 };

  // 1. Live Macro Regime Classification
  const highRates = tnx.price >= 4.50;
  const strongUsd = dxy.price >= 103.0 && dxy.vsSma200Pct > 0;
  const idrWeak = usdidr.ret1y >= 5.0 || usdidr.vsSma200Pct >= 2.0;

  let macroRegime = 'NEUTRAL_GROWTH';
  let macroTitle = 'Balanced Global Expansion';
  let macroSummaryId = 'Kondisi suku bunga dan dolar relatif seimbang — fokus DCA core berimbang lintas saham global, obligasi, dan emas.';
  if (highRates && strongUsd) {
    macroRegime = 'HAWKISH_STRONG_USD';
    macroTitle = 'Higher-for-Longer + Strong USD (Risk-Off)';
    macroSummaryId = `US10Y di ${tnx.price}% & DXY kuat (${dxy.price}), sementara USD/IDR di Rp ${Math.round(usdidr.price).toLocaleString('id-ID')} (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY) dan BI Rate ${MACRO_BENCHMARKS.biRatePct}%. Prioritaskan yield tinggi SBN/RDPU + hedge USD (S&P 500 & Emas), dan serok pelan aset diskon pasca volatilitas FOMC.`;
  } else if (!highRates && !strongUsd) {
    macroRegime = 'RISK_ON_EASING';
    macroTitle = 'Monetary Easing / Risk-On Liquidity';
    macroSummaryId = `Tekanan suku bunga & DXY mereda (${tnx.price}% / ${dxy.price}) — tingkatkan porsi ekuitas pertumbuhan (S&P 500 / QQQ), saham IDX, dan Spot BTC secara terukur.`;
  } else if (idrWeak) {
    macroRegime = 'IDR_DEPRECIATION_HEDGE';
    macroTitle = 'IDR FX Pressure — Multi-Currency Defense';
    macroSummaryId = `Rupiah tertekan di Rp ${Math.round(usdidr.price).toLocaleString('id-ID')} (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY) — wajib lindung nilai sebagian modal ke aset berbasis USD (S&P 500 & Emas) di samping yield SBN.`;
  }

  // 2. Stage-Aware Capital Split based on Personal Emergency Runway
  const fo = (summary && summary.familyOffice) || {};
  const bs = fo.balanceSheet || {};
  const ratios = fo.ratios || {};
  const runwayMo = Number(ratios.emergencyRunwayMonths || 0);
  const emergencyGapIdr = Number(bs.emergencyGapIdr || 0);
  const trueNetWorthIdr = Number(bs.trueNetWorthIdr || (summary && summary.totalIntegratedWealthIdr) || 0);
  const futuresRiskPct = Number(ratios.riskCapitalPct || 0);

  const defaultMonthlySave = Number((summary && summary.buffettPlan && summary.buffettPlan.payYourselfFirstIdr) || 400000);
  const monthlyCapitalIdr = Math.max(50000, Math.round(Number(monthlyOverrideIdr) || defaultMonthlySave));

  let stageCode, stageLabel, emergencySharePct, investSharePct, stageRuleId;
  if (runwayMo < 3.0) {
    stageCode = 'STAGE_1_FORTRESS_BUILD';
    stageLabel = 'Stage 1 — Bangun Benteng Darurat (<3 Bln Runway)';
    emergencySharePct = 65;
    investSharePct = 35;
    stageRuleId = `Runway darurat baru ${runwayMo.toFixed(1)} bulan (gap Rp ${Math.round(emergencyGapIdr).toLocaleString('id-ID')}). Kunci 65% tabungan bulanan ke RDPU/Dana Darurat sampai tembus >=3 bulan, sisanya 35% mulai DCA produktif.`;
  } else if (runwayMo < 6.0) {
    stageCode = 'STAGE_2_BALANCED_BUILD';
    stageLabel = 'Stage 2 — Transisi Seimbang (3–6 Bln Runway)';
    emergencySharePct = 40;
    investSharePct = 60;
    stageRuleId = `Runway ${runwayMo.toFixed(1)} bulan sudah cukup aman; arahkan 40% untuk menuntaskan Dana Darurat 6 bulan dan 60% langsung ke portofolio investasi produktif.`;
  } else {
    stageCode = 'STAGE_3_FULL_COMPOUNDING';
    stageLabel = 'Stage 3 — Full Wealth Compounding (>=6 Bln Runway)';
    emergencySharePct = 10;
    investSharePct = 90;
    stageRuleId = `Dana Darurat sudah kokoh (${runwayMo.toFixed(1)} bulan >= 6 bln). 90% tabungan bulanan langsung dipacu penuh ke portofolio compounding, 10% sebagai kas peluang (dry powder).`;
  }

  const emergencyMonthlyIdr = Math.round(monthlyCapitalIdr * emergencySharePct / 100);
  const investMonthlyIdr = Math.max(0, monthlyCapitalIdr - emergencyMonthlyIdr);

  // 3. Regime-Adaptive 5-Pillar Target Weights (sums strictly to 100%)
  let wFixed = 30, wUs = 25, wGold = 15, wIdx = 18, wCrypto = 12;
  if (macroRegime === 'HAWKISH_STRONG_USD') {
    wFixed = 35; wUs = 25; wGold = 15; wIdx = 15; wCrypto = 10;
  } else if (macroRegime === 'RISK_ON_EASING') {
    wFixed = 20; wUs = 30; wGold = 12; wIdx = 20; wCrypto = 18;
  } else if (macroRegime === 'IDR_DEPRECIATION_HEDGE') {
    wFixed = 30; wUs = 28; wGold = 20; wIdx = 12; wCrypto = 10;
  }

  // Upcoming Macro Events
  const upcomingEvents = getUpcomingMacroEvents(nowMs);
  const hasImminentFomc = upcomingEvents.some(e => e.imminent && e.impact === 'CRITICAL');

  // Helper for Technical + Fundamental Scoring & Action Badge
  const usAction = spx.rsi14 <= 45 && spx.dd52wPct <= -5
    ? { badge: 'DCA CORE RUTIN', tone: 'ok' }
    : spx.rsi14 >= 68
      ? { badge: 'WAIT PULLBACK', tone: 'warn' }
      : { badge: 'DCA NORMAL', tone: 'ok' };

  const goldAction = gold.dd52wPct <= -15 && gold.rsi14 <= 52
    ? { badge: hasImminentFomc ? 'CICIL PASCA-FOMC' : 'SEROK BERTAHAP', tone: 'ok' }
    : gold.rsi14 >= 70
      ? { badge: 'TAHAN / HOLD', tone: 'warn' }
      : { badge: 'DCA HEDGE', tone: 'ok' };

  const idxEntryNote = bbca.rsi14 >= 65
    ? `BBRI (RSI ${bbri.rsi14}) lebih dekat zona beli; BBCA (RSI ${bbca.rsi14}) tunggu pullback sehat.`
    : `BBCA (RSI ${bbca.rsi14}) & BBRI (RSI ${bbri.rsi14}) keduanya di area akumulasi value.`;
  const idxAction = (bbri.rsi14 <= 52 || ihsg.dd52wPct <= -20)
    ? { badge: 'SEROK VALUE + DIVIDEN', tone: 'ok' }
    : { badge: 'DCA SELEKTIF', tone: 'warn' };

  const cryptoAction = btc.rsi14 <= 30 && btc.dd52wPct <= -35
    ? { badge: hasImminentFomc ? 'DCA PELAN PASCA-FOMC' : 'DCA DEEP OVERSOLD', tone: 'warn' }
    : btc.rsi14 >= 72
      ? { badge: 'JANGAN KEJAR / TP', tone: 'no' }
      : { badge: 'DCA KECIL SPOT', tone: 'ok' };

  const pillars = [
    {
      id: 'FIXED_INCOME_ID',
      name: 'RDPU & SBN Ritel (SBR / ST / ORI)',
      instruments: 'Bibit RDPU, SBR014/ST, ORI',
      targetPct: wFixed,
      monthlyIdr: Math.round(investMonthlyIdr * wFixed / 100),
      expectedReturnPct: 6.5,
      volPct: 1.5,
      actionBadge: 'PRIORITAS #1 (BENTENG)',
      actionTone: 'ok',
      priceLabel: `Yield ~${MACRO_BENCHMARKS.rdpuYieldPct}–${MACRO_BENCHMARKS.sbnRetailYieldPct}%`,
      techMetrics: { ret3m: 1.6, ret1y: 6.5, vsSma200Pct: 0.0, dd52wPct: 0.0, rsi14: 50.0, vol30AnnPct: 1.2 },
      fundamentalNote: `BI Rate ${MACRO_BENCHMARKS.biRatePct}% & SBN 10Y ${MACRO_BENCHMARKS.sbn10yYieldPct}% (pajak kupon SBN 10%, dijamin negara). Yield bebas-stres terbaik + dry powder serok koreksi.`,
      technicalNote: 'Volatilitas mendekati nol — jangkar stabilitas portofolio saat DXY & suku bunga tinggi.',
    },
    {
      id: 'US_EQUITIES',
      name: 'Indeks Saham US (S&P 500 + QQQ)',
      instruments: 'VOO / SPY (75%) + QQQ (25%)',
      targetPct: wUs,
      monthlyIdr: Math.round(investMonthlyIdr * wUs / 100),
      expectedReturnPct: 11.5,
      volPct: Math.min(28, Math.max(15, spx.vol30AnnPct * 0.75)),
      actionBadge: usAction.badge,
      actionTone: usAction.tone,
      priceLabel: `SPX ${spx.price.toLocaleString('en-US')} | QQQ $${qqq.price}`,
      techMetrics: spx,
      fundamentalNote: `Forward P/E S&P 500 terkompresi ke ~${MACRO_BENCHMARKS.spxForwardPe}x (di bawah rata-rata 5th 19.7x) dengan proyeksi EPS +15% + lindung nilai otomatis USD (USD/IDR Rp ${Math.round(usdidr.price).toLocaleString('id-ID')}).`,
      technicalNote: `SPX pullback sehat ${spx.dd52wPct}% dari 52w high, dekat MA200 (${spx.vsSma200Pct >= 0 ? '+' : ''}${spx.vsSma200Pct}%), RSI14 ${spx.rsi14}.`,
    },
    {
      id: 'GOLD',
      name: 'Emas (XAU / Antam / Emas Digital)',
      instruments: 'Emas Fisik Antam / Pegadaian / PAXG',
      targetPct: wGold,
      monthlyIdr: Math.round(investMonthlyIdr * wGold / 100),
      expectedReturnPct: 9.0,
      volPct: Math.min(22, Math.max(12, gold.vol30AnnPct * 0.65)),
      actionBadge: goldAction.badge,
      actionTone: goldAction.tone,
      priceLabel: `XAU $${gold.price.toLocaleString('en-US')}/oz`,
      techMetrics: gold,
      fundamentalNote: `Tertekan jangka pendek oleh US10Y ${tnx.price}% & DXY ${dxy.price}, namun jangka menengah-panjang menjadi hedge utama terhadap depresiasi Rupiah (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY).`,
      technicalNote: `Diskon ${gold.dd52wPct}% dari 52w high (${gold.vsSma200Pct}% vs MA200, RSI14 ${gold.rsi14}) — cicil bertahap, bukan all-in sekaligus.`,
    },
    {
      id: 'IDX_BLUECHIP',
      name: 'Saham Blue-Chip Dividen IDX',
      instruments: 'BBCA & BBRI (Big Banks Value)',
      targetPct: wIdx,
      monthlyIdr: Math.round(investMonthlyIdr * wIdx / 100),
      expectedReturnPct: 12.5,
      volPct: Math.min(28, Math.max(16, ihsg.vol30AnnPct)),
      actionBadge: idxAction.badge,
      actionTone: idxAction.tone,
      priceLabel: `BBCA Rp ${Math.round(bbca.price).toLocaleString('id-ID')} | BBRI Rp ${Math.round(bbri.price).toLocaleString('id-ID')}`,
      techMetrics: bbri,
      fundamentalNote: `Valuasi historis murah: BBCA PER ${MACRO_BENCHMARKS.bbcaPe}x / PBV ${MACRO_BENCHMARKS.bbcaPbv}x (Div ~${MACRO_BENCHMARKS.bbcaDivPct}%); BBRI PER ${MACRO_BENCHMARKS.bbriPe}x / PBV ${MACRO_BENCHMARKS.bbriPbv}x (Div ~${MACRO_BENCHMARKS.bbriDivPct}%).`,
      technicalNote: `IHSG ${ihsg.price.toLocaleString('en-US')} (${ihsg.ret1m >= 0 ? '+' : ''}${ihsg.ret1m}% 1M rebound awal). ${idxEntryNote}`,
    },
    {
      id: 'CRYPTO_SPOT',
      name: 'Kripto Spot Non-Leverage (80% BTC / 20% ETH)',
      instruments: 'Spot BTC & ETH ONLY (Zero Leverage)',
      targetPct: wCrypto,
      monthlyIdr: Math.round(investMonthlyIdr * wCrypto / 100),
      expectedReturnPct: 18.0,
      volPct: Math.min(65, Math.max(40, btc.vol30AnnPct)),
      actionBadge: cryptoAction.badge,
      actionTone: cryptoAction.tone,
      priceLabel: `BTC $${Math.round(btc.price).toLocaleString('en-US')} | ETH $${Math.round(eth.price).toLocaleString('en-US')}`,
      techMetrics: btc,
      fundamentalNote: 'Pisahkan total dari modal trading Futures! Hanya untuk akumulasi jangka panjang 2–4 tahun tanpa risiko likuidasi.',
      technicalNote: `BTC turun ${btc.dd52wPct}% dari 52w high (${btc.vsSma200Pct}% vs MA200) dengan RSI Daily ${btc.rsi14} (zona ekstrem oversold — cicil pelan, jangan tangkap pisau all-in).`,
    },
  ];

  // Fix rounding residual on first pillar so IDR totals match investMonthlyIdr exactly
  const sumPillarIdr = pillars.reduce((s, p) => s + p.monthlyIdr, 0);
  if (pillars.length && investMonthlyIdr > 0 && sumPillarIdr !== investMonthlyIdr) {
    pillars[0].monthlyIdr += (investMonthlyIdr - sumPillarIdr);
  }

  // 4. Blended Portfolio Expected Return & Volatility (diversified correlation discount 0.72)
  const blendedReturn = pillars.reduce((s, p) => s + (p.targetPct / 100) * (p.expectedReturnPct / 100), 0);
  const weightedVar = pillars.reduce((s, p) => s + Math.pow((p.targetPct / 100) * (p.volPct / 100), 2), 0);
  // Add realistic cross-asset covariance buffer so portfolio vol sits ~11-16%
  const blendedVol = Math.max(0.06, Math.sqrt(weightedVar) * 1.45);

  const monteCarlo = runMonteCarloWealth({
    initialWealthIdr: Math.max(0, trueNetWorthIdr),
    monthlyContribIdr: monthlyCapitalIdr,
    expectedAnnualReturn: blendedReturn,
    annualVolatility: blendedVol,
    inflationAnnual: MACRO_BENCHMARKS.idInflationPct / 100,
    horizonsYears: [1, 3, 5, 10],
    paths: 500,
  });

  // 5. Portfolio Drift & Futures Risk-Cap Alerts
  const driftAlerts = [];
  if (emergencyGapIdr > 0) {
    driftAlerts.push({
      severity: runwayMo < 3 ? 'CRITICAL' : 'WARN',
      title: 'Emergency Runway Belum 6 Bulan',
      detail: `Runway saat ini ${runwayMo.toFixed(1)} bln (kekurangan Rp ${Math.round(emergencyGapIdr).toLocaleString('id-ID')}). Rutekan Rp ${emergencyMonthlyIdr.toLocaleString('id-ID')}/bln (${emergencySharePct}%) ke RDPU/Dana Darurat dulu.`,
    });
  }
  if (futuresRiskPct > 10.0) {
    driftAlerts.push({
      severity: futuresRiskPct > 30 ? 'CRITICAL' : 'WARN',
      title: 'Batas Aman Modal Futures (>10% Net Worth)',
      detail: `Eksposur Binance Futures saat ini ${futuresRiskPct.toFixed(1)}% dari Total Aset (batas sehat Family Office: <= 10%). Aktifkan Auto-Sweep Profit Vault ke Binance Spot & alirkan profit ke SBN/S&P 500.`,
    });
  }
  if (hasImminentFomc) {
    const ev = upcomingEvents.find(e => e.imminent && e.impact === 'CRITICAL');
    driftAlerts.push({
      severity: 'WARN',
      title: `Event Risiko Makro Dekat: ${ev.name}`,
      detail: `Rilis dalam ~${ev.hoursToEvent} jam (${ev.utc}). Pecah eksekusi beli aset berisiko (Emas/Saham US/BTC Spot) menjadi 2–3 termin setelah volatilitas FOMC mereda.`,
    });
  }
  if (!driftAlerts.length) {
    driftAlerts.push({
      severity: 'OK',
      title: 'Struktur Kapital Sehat & Terdiversifikasi',
      detail: 'Runway darurat dan batas risiko Futures berada dalam koridor aman Family Office. Lanjutkan DCA terjadwal & rebalancing tiap 3 bulan.',
    });
  }

  return {
    generatedAt: new Date(nowMs).toISOString(),
    marketSource: marketSnap ? marketSnap.source : 'BASELINE',
    liveSymbolsCount: marketSnap ? (marketSnap.liveSymbolsCount || 0) : 0,
    macro: {
      regime: macroRegime,
      title: macroTitle,
      summaryId: macroSummaryId,
      dxy: dxy.price,
      dxyRsi14: dxy.rsi14,
      us10yPct: tnx.price,
      usdIdr: Math.round(usdidr.price),
      usdIdr1yPct: usdidr.ret1y,
      biRatePct: MACRO_BENCHMARKS.biRatePct,
      sbn10yYieldPct: MACRO_BENCHMARKS.sbn10yYieldPct,
      inflationIdPct: MACRO_BENCHMARKS.idInflationPct,
    },
    stage: {
      code: stageCode,
      label: stageLabel,
      runwayMonths: runwayMo,
      emergencyGapIdr: Math.round(emergencyGapIdr),
      monthlyCapitalIdr,
      emergencySharePct,
      investSharePct,
      emergencyMonthlyIdr,
      investMonthlyIdr,
      ruleId: stageRuleId,
    },
    pillars,
    monteCarlo,
    driftAlerts,
    upcomingMacroEvents: upcomingEvents,
    futuresRiskCap: {
      currentPct: futuresRiskPct,
      recommendedMaxPct: 10.0,
      withinLimit: futuresRiskPct <= 10.0,
    },
  };
}

module.exports = {
  MACRO_EVENTS_UTC,
  MACRO_BENCHMARKS,
  computeTechStats,
  fetchLiveMultiAssetSnapshot,
  getUpcomingMacroEvents,
  runMonteCarloWealth,
  buildSmartCapitalAllocation,
};
