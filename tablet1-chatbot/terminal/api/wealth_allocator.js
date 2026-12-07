'use strict';
/**
 * ===========================================================================
 * BLOOMBERG SINGLE FAMILY OFFICE — PLUANG-NATIVE TIERED CAPITAL ALLOCATOR
 * ===========================================================================
 * Practical, institutional, zero-micro-splitting wealth roadmap tailored for
 * Indonesian Pluang + Bank IDR investors:
 *
 *  - TAHAP 1 (Emergency Fund < Rp 2.000.000):
 *      100% savings -> Separate Bank / Digital Bank IDR until Rp 2.000.000 is
 *      secured (zero market risk, 24/7 liquid), while displaying a live Preview
 *      of Stage 2 Pluang targets (VOO + BTC Spot or VOO + Emas).
 *
 *  - TAHAP 2 — GIGI 1 INVESTASI (Emergency >= Rp 2 Juta, Net Worth < Rp 10 Juta):
 *      Focused 2-Asset Buffett + Pluang plan (NO 5-way micro-splitting!):
 *        • BALANCED: VOO (S&P 500 ETF, 70-80%) + BTC Spot Pluang (20-30%)
 *        • CALM:     VOO (S&P 500 ETF, 75%)    + Emas Digital Pluang (25%)
 *
 *  - TAHAP 3 — GIGI 2 INVESTASI (Rp 10 Juta <= Net Worth < Rp 100 Juta):
 *      3-Asset Pluang Hybrid: VOO (S&P 500) + Emas Digital Pluang + BTC Spot (or SGOV)
 *
 *  - TAHAP 4 — GIGI 3 FORTRESS (Net Worth >= Rp 100 Juta):
 *      Full 4-Pillar Wall Street Pluang-Native:
 *        SGOV (US 0-3M T-Bills) + VOO/QQQ + Emas Digital Pluang + BTC/ETH Spot
 *
 * Backed by live Yahoo Finance technicals, macro regime detection, 500-path
 * inflation-adjusted Monte Carlo simulation, and FOMC/CPI macro event radar.
 * ===========================================================================
 */

const yahooP = require('./providers/yahoo');

const CACHE_TTL_MS = 5 * 60 * 1000;
const EMERGENCY_FLOOR_IDR = 2_000_000; // User-defined Rp 2 Juta safe shield before investing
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

const MACRO_BENCHMARKS = {
  biRatePct: 6.0,
  sgovYieldPct: 4.0,
  bankDigitalIdrYieldPct: 4.0,
  idInflationPct: 3.2,
  spxForwardPe: 17.6,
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
      'VOO': { price: 670.5, ret1m: -5.0, ret3m: -5.4, ret1y: 6.3, vsSma50Pct: -3.5, vsSma200Pct: -1.0, dd52wPct: -6.7, rsi14: 40.5, vol30AnnPct: 26.8, live: false },
      '^GSPC': { price: 7297, ret1m: -5.1, ret3m: -5.5, ret1y: 6.2, vsSma50Pct: -3.5, vsSma200Pct: -1.0, dd52wPct: -6.7, rsi14: 40.3, vol30AnnPct: 27.1, live: false },
      'QQQ': { price: 654.4, ret1m: -5.4, ret3m: -9.0, ret1y: 4.6, vsSma50Pct: -6.3, vsSma200Pct: -4.5, dd52wPct: -13.9, rsi14: 43.6, vol30AnnPct: 41.9, live: false },
      'SGOV': { price: 100.45, ret1m: 0.3, ret3m: 1.0, ret1y: 4.0, vsSma50Pct: 0.0, vsSma200Pct: 0.0, dd52wPct: -0.2, rsi14: 52.0, vol30AnnPct: 0.5, live: false },
      'GC=F': { price: 3785.2, ret1m: -8.0, ret3m: -14.7, ret1y: -10.3, vsSma50Pct: -4.7, vsSma200Pct: -13.5, dd52wPct: -28.8, rsi14: 46.4, vol30AnnPct: 32.0, live: false },
      'BTC-USD': { price: 47147, ret1m: -27.3, ret3m: -45.0, ret1y: -47.8, vsSma50Pct: -31.1, vsSma200Pct: -33.2, dd52wPct: -51.4, rsi14: 22.2, vol30AnnPct: 66.1, live: false },
      'ETH-USD': { price: 1466.5, ret1m: -19.4, ret3m: -45.9, ret1y: -52.1, vsSma50Pct: -25.6, vsSma200Pct: -29.3, dd52wPct: -56.3, rsi14: 29.1, vol30AnnPct: 64.3, live: false },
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
  annualVolatility = 0.16,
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

function buildSmartCapitalAllocation({
  summary,
  marketSnap,
  monthlyOverrideIdr = null,
  style = 'BALANCED', // 'BALANCED' (VOO + BTC Spot) | 'CALM' (VOO + Emas Pluang)
  emergencyFloorOverrideIdr = null,
  nowMs = Date.now(),
}) {
  const modeStyle = String(style || 'BALANCED').toUpperCase() === 'CALM' ? 'CALM' : 'BALANCED';
  const syms = (marketSnap && marketSnap.symbols) || {};
  const dxy = syms['DX-Y.NYB'] || { price: 104.63, ret3m: 5.9, vsSma200Pct: 4.3, rsi14: 65.5 };
  const tnx = syms['^TNX'] || { price: 5.02, ret1y: 22.2, vsSma200Pct: 8.2, rsi14: 39.5 };
  const usdidr = syms['USDIDR=X'] || { price: 18385, ret1y: 10.2, vsSma200Pct: 4.1, rsi14: 60.2 };
  const voo = syms['VOO'] || syms['^GSPC'] || { price: 670.5, ret3m: -5.4, ret1y: 6.3, vsSma50Pct: -3.5, vsSma200Pct: -1.0, dd52wPct: -6.7, rsi14: 40.5, vol30AnnPct: 26.8 };
  const spx = syms['^GSPC'] || voo;
  const qqq = syms['QQQ'] || { price: 654.4, ret3m: -9.0, ret1y: 4.6, vsSma50Pct: -6.3, vsSma200Pct: -4.5, dd52wPct: -13.9, rsi14: 43.6, vol30AnnPct: 41.9 };
  const sgov = syms['SGOV'] || { price: 100.45, ret3m: 1.0, ret1y: 4.0, vsSma50Pct: 0.0, vsSma200Pct: 0.0, dd52wPct: -0.2, rsi14: 52.0, vol30AnnPct: 0.5 };
  const gold = syms['GC=F'] || { price: 3785.2, ret3m: -14.7, ret1y: -10.3, vsSma50Pct: -4.7, vsSma200Pct: -13.5, dd52wPct: -28.8, rsi14: 46.4, vol30AnnPct: 32.0 };
  const btc = syms['BTC-USD'] || { price: 47147, ret1m: -27.3, ret3m: -45.0, ret1y: -47.8, vsSma50Pct: -31.1, vsSma200Pct: -33.2, dd52wPct: -51.4, rsi14: 22.2, vol30AnnPct: 66.1 };
  const eth = syms['ETH-USD'] || { price: 1466.5, ret1m: -19.4, ret3m: -45.9, ret1y: -52.1, vsSma50Pct: -25.6, vsSma200Pct: -29.3, dd52wPct: -56.3, rsi14: 29.1, vol30AnnPct: 64.3 };

  // 1. Live Macro Regime Classification
  const highRates = tnx.price >= 4.50;
  const strongUsd = dxy.price >= 103.0 && dxy.vsSma200Pct > 0;
  const idrWeak = usdidr.ret1y >= 5.0 || usdidr.vsSma200Pct >= 2.0;

  let macroRegime = 'NEUTRAL_GROWTH';
  let macroTitle = 'Balanced Global Expansion';
  let macroSummaryId = 'Kondisi suku bunga dan dolar relatif seimbang — cicil rutin aset core di Pluang sesuai jadwal bulanan.';
  if (highRates && strongUsd) {
    macroRegime = 'HAWKISH_STRONG_USD';
    macroTitle = 'Higher-for-Longer + Strong USD (Risk-Off)';
    macroSummaryId = `US10Y di ${tnx.price}% & DXY kuat (${dxy.price}), sementara USD/IDR di Rp ${Math.round(usdidr.price).toLocaleString('id-ID')} (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY). Aset USD di Pluang (VOO / SGOV / Emas) otomatis melindungi daya beli Rupiahmu, dan BTC diskon ${btc.dd52wPct}% (RSI ${btc.rsi14}).`;
  } else if (!highRates && !strongUsd) {
    macroRegime = 'RISK_ON_EASING';
    macroTitle = 'Monetary Easing / Risk-On Liquidity';
    macroSummaryId = `Tekanan suku bunga & DXY mereda (${tnx.price}% / ${dxy.price}) — lingkungan sangat mendukung pertumbuhan VOO (S&P 500) dan Spot BTC di Pluang.`;
  } else if (idrWeak) {
    macroRegime = 'IDR_DEPRECIATION_HEDGE';
    macroTitle = 'IDR FX Pressure — USD Asset Hedge';
    macroSummaryId = `Rupiah tertekan di Rp ${Math.round(usdidr.price).toLocaleString('id-ID')} (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY) — menabung di VOO / SGOV / Emas Pluang menjaga nilai tabunganmu dalam Dolar AS.`;
  }

  // 2. Emergency-First Rp 2 Juta + Capital-Tiered "Sistem Gigi Investasi"
  const fo = (summary && summary.familyOffice) || {};
  const bs = fo.balanceSheet || {};
  const ratios = fo.ratios || {};
  const emergencyFundIdr = Math.max(0, Number(bs.emergencyFundIdr || 0));
  const runwayMo = Number(ratios.emergencyRunwayMonths || 0);
  const trueNetWorthIdr = Math.max(0, Number(bs.trueNetWorthIdr || (summary && summary.totalIntegratedWealthIdr) || 0));
  const futuresRiskPct = Number(ratios.riskCapitalPct || 0);

  const emergencyFloorIdr = Math.max(500_000, Math.round(Number(emergencyFloorOverrideIdr) || EMERGENCY_FLOOR_IDR));
  const emergencyFloorGapIdr = Math.max(0, emergencyFloorIdr - emergencyFundIdr);
  const emergencyFloorPct = Math.min(100, +((emergencyFundIdr / emergencyFloorIdr) * 100).toFixed(1));

  const defaultMonthlySave = Number((summary && summary.buffettPlan && summary.buffettPlan.payYourselfFirstIdr) || 400000);
  const monthlyCapitalIdr = Math.max(50000, Math.round(Number(monthlyOverrideIdr) || defaultMonthlySave));
  const monthsToEmergencyFloor = emergencyFloorGapIdr > 0 ? Math.ceil(emergencyFloorGapIdr / monthlyCapitalIdr) : 0;

  let stageCode, stageLabel, tierNum, emergencySharePct, investSharePct, stageRuleId, isPreviewInvestment = false;
  if (emergencyFundIdr < emergencyFloorIdr) {
    stageCode = 'STAGE_1_EMERGENCY_FIRST';
    stageLabel = `Tahap 1 — Kumpulkan Dana Darurat Rp ${(emergencyFloorIdr / 1e6).toFixed(0)} Juta Dulu`;
    tierNum = 1;
    emergencySharePct = 100;
    investSharePct = 0;
    isPreviewInvestment = true;
    stageRuleId = `Dana Darurat di Bank baru Rp ${Math.round(emergencyFundIdr).toLocaleString('id-ID')} (${emergencyFloorPct}% dari target Rp ${emergencyFloorIdr.toLocaleString('id-ID')}, kurang Rp ${Math.round(emergencyFloorGapIdr).toLocaleString('id-ID')}). Fokus 100% tabungan bulanan (Rp ${monthlyCapitalIdr.toLocaleString('id-ID')}/bln) ke Rekening Bank / Bank Digital IDR terpisah dulu (~${monthsToEmergencyFloor} bulan lagi tembus Rp 2 Juta)! Setelah penuh, otomatis lanjut ke Tahap 2 di Pluang.`;
  } else if (trueNetWorthIdr < 10_000_000) {
    stageCode = 'STAGE_2_PLUANG_CORE_2';
    stageLabel = 'Tahap 2 (Gigi 1) — Fokus 2 Aset di Pluang (< Rp 10 Juta)';
    tierNum = 2;
    emergencySharePct = 0;
    investSharePct = 100;
    stageRuleId = `Perisai Dana Darurat Rp ${Math.round(emergencyFundIdr).toLocaleString('id-ID')} sudah aman! 100% tabungan bulanan langsung masuk Pluang ke 2 aset fokus saja (anti pecah receh, ala Warren Buffett + Pluang).`;
  } else if (trueNetWorthIdr < 100_000_000) {
    stageCode = 'STAGE_3_PLUANG_HYBRID_3';
    stageLabel = 'Tahap 3 (Gigi 2) — Hybrid 3 Aset Pluang (Rp 10Jt – 100Jt)';
    tierNum = 3;
    emergencySharePct = 0;
    investSharePct = 100;
    stageRuleId = `Kekayaan bersih sudah tembus Rp 10 Juta+! Naik ke Gigi 2 (3 Aset di Pluang): VOO (S&P 500) + Emas Digital Pluang + ${modeStyle === 'CALM' ? 'SGOV (US T-Bills)' : 'BTC Spot'}.`;
  } else {
    stageCode = 'STAGE_4_WALL_STREET_4';
    stageLabel = 'Tahap 4 (Gigi 3) — Full Wall Street Pluang-Native (>= Rp 100Jt)';
    tierNum = 4;
    emergencySharePct = 0;
    investSharePct = 100;
    stageRuleId = 'Kekayaan bersih >= Rp 100 Juta! Masuk Gigi 3 Benteng Wall Street (4 Pilar Pluang-Native): SGOV (US T-Bills) + VOO/QQQ + Emas Digital + Spot BTC/ETH.';
  }

  const emergencyMonthlyIdr = Math.round(monthlyCapitalIdr * emergencySharePct / 100);
  const investMonthlyIdr = Math.max(0, monthlyCapitalIdr - emergencyMonthlyIdr);
  // In Stage 1 (Emergency-First), preview monthly Rp for Stage 2 uses full monthlyCapitalIdr so user sees exact post-2M numbers
  const basisForPillarsIdr = isPreviewInvestment ? monthlyCapitalIdr : investMonthlyIdr;

  const upcomingEvents = getUpcomingMacroEvents(nowMs);
  const hasImminentFomc = upcomingEvents.some(e => e.imminent && e.impact === 'CRITICAL');

  // Action Signals
  const vooAction = spx.rsi14 <= 45 && spx.dd52wPct <= -5
    ? { badge: 'DCA CORE RUTIN', tone: 'ok' }
    : spx.rsi14 >= 68
      ? { badge: 'WAIT PULLBACK', tone: 'warn' }
      : { badge: 'DCA BULANAN', tone: 'ok' };

  const goldAction = gold.dd52wPct <= -15 && gold.rsi14 <= 52
    ? { badge: hasImminentFomc ? 'CICIL PASCA-FOMC' : 'CICIL BERTAHAP', tone: 'ok' }
    : gold.rsi14 >= 70
      ? { badge: 'TAHAN / HOLD', tone: 'warn' }
      : { badge: 'DCA HEDGE', tone: 'ok' };

  const btcAction = btc.rsi14 <= 30 && btc.dd52wPct <= -35
    ? { badge: hasImminentFomc ? 'CICIL PASCA-FOMC' : 'DISKON EKSTREM (SPOT)', tone: 'warn' }
    : btc.rsi14 >= 72
      ? { badge: 'JANGAN KEJAR / KURANGI', tone: 'no' }
      : { badge: 'DCA SPOT SANTAI', tone: 'ok' };

  const mkVoo = (pct) => ({
    id: 'PLUANG_VOO',
    name: 'VOO — ETF S&P 500 (Pluang Saham AS)',
    instruments: 'Pluang: VOO atau SPY (beli fraksional)',
    targetPct: pct,
    monthlyIdr: Math.round(basisForPillarsIdr * pct / 100),
    expectedReturnPct: 11.5,
    volPct: Math.min(26, Math.max(15, voo.vol30AnnPct * 0.72)),
    actionBadge: isPreviewInvestment ? `PREVIEW TAHAP 2 • ${vooAction.badge}` : vooAction.badge,
    actionTone: vooAction.tone,
    priceLabel: `VOO $${voo.price.toLocaleString('en-US')} (SPX ${spx.price.toLocaleString('en-US')})`,
    techMetrics: spx,
    fundamentalNote: `Resep asli Warren Buffett: 1 klik langsung punya 500 perusahaan terbesar AS (Forward P/E ~${MACRO_BENCHMARKS.spxForwardPe}x, di bawah rata-rata 5th 19.7x) + otomatis lindung nilai USD (Rp ${Math.round(usdidr.price).toLocaleString('id-ID')}).`,
    technicalNote: `Pullback sehat ${spx.dd52wPct}% dari 52w high, dekat MA200 (${spx.vsSma200Pct >= 0 ? '+' : ''}${spx.vsSma200Pct}%), RSI14 ${spx.rsi14}.`,
  });

  const mkBtc = (pct) => ({
    id: 'PLUANG_BTC_SPOT',
    name: 'BTC Spot — Non-Leverage (Pluang Kripto)',
    instruments: 'Pluang Kripto: BTC Spot ONLY (Nol Leverage)',
    targetPct: pct,
    monthlyIdr: Math.round(basisForPillarsIdr * pct / 100),
    expectedReturnPct: 18.0,
    volPct: Math.min(62, Math.max(40, btc.vol30AnnPct)),
    actionBadge: isPreviewInvestment ? `PREVIEW TAHAP 2 • ${btcAction.badge}` : btcAction.badge,
    actionTone: btcAction.tone,
    priceLabel: `BTC $${Math.round(btc.price).toLocaleString('en-US')}`,
    techMetrics: btc,
    fundamentalNote: 'Akselerator pertumbuhan jangka panjang 2–4 tahun. Pisahkan total dari modal trading Futures — uang dingin tanpa risiko likuidasi.',
    technicalNote: `Diskon ${btc.dd52wPct}% dari 52w high (${btc.vsSma200Pct}% vs MA200), RSI Daily ${btc.rsi14} — cicil santai tiap bulan, jangan all-in sekaligus.`,
  });

  const mkGold = (pct) => ({
    id: 'PLUANG_GOLD',
    name: 'Emas Digital (Pluang Emas)',
    instruments: 'Pluang: Emas Digital Fisik (Bappebti)',
    targetPct: pct,
    monthlyIdr: Math.round(basisForPillarsIdr * pct / 100),
    expectedReturnPct: 9.0,
    volPct: Math.min(20, Math.max(12, gold.vol30AnnPct * 0.60)),
    actionBadge: isPreviewInvestment ? `PREVIEW TAHAP 2 • ${goldAction.badge}` : goldAction.badge,
    actionTone: goldAction.tone,
    priceLabel: `XAU $${gold.price.toLocaleString('en-US')}/oz`,
    techMetrics: gold,
    fundamentalNote: `Penahan volatilitas yang lebih kalem dari saham/kripto + pelindung nilai langsung terhadap pelemahan Rupiah (${usdidr.ret1y >= 0 ? '+' : ''}${usdidr.ret1y}% YoY).`,
    technicalNote: `Diskon ${gold.dd52wPct}% dari 52w high (${gold.vsSma200Pct}% vs MA200), RSI14 ${gold.rsi14}.`,
  });

  const mkSgov = (pct) => ({
    id: 'PLUANG_SGOV',
    name: 'SGOV — US 0-3M T-Bills ETF (Pengganti RDPU di Pluang)',
    instruments: 'Pluang Saham AS: SGOV (atau SHV / BIL)',
    targetPct: pct,
    monthlyIdr: Math.round(basisForPillarsIdr * pct / 100),
    expectedReturnPct: 6.5, // ~4.0% USD yield + long-run IDR drift
    volPct: 5.5,
    actionBadge: 'KAS AMAN USD (~4%/THN)',
    actionTone: 'ok',
    priceLabel: `SGOV $${sgov.price} (Yield ~${MACRO_BENCHMARKS.sgovYieldPct}% USD/thn)`,
    techMetrics: sgov,
    fundamentalNote: 'Instrumen surat utang Pemerintah AS 0–3 bulan — persis tempat Warren Buffett memarkir kas Berkshire Hathaway. Harga nyaris datar, bagi dividen bulanan dalam USD.',
    technicalNote: 'Volatilitas harga USD mendekati 0% — jangkar likuiditas & amunisi serok saat pasar saham/kripto diskon.',
  });

  // Build exact Tiered Pillars (NO 5-way micro-splitting!)
  let pillars = [];
  if (tierNum <= 2) {
    // Stage 1 (Preview) & Stage 2 (Gigi 1 < Rp 10 Juta): Focused 2 Assets on Pluang!
    if (modeStyle === 'CALM') {
      pillars = [mkVoo(75), mkGold(25)];
    } else {
      const btcPct = btc.rsi14 >= 72 ? 20 : 30;
      pillars = [mkVoo(100 - btcPct), mkBtc(btcPct)];
    }
  } else if (tierNum === 3) {
    // Stage 3 (Gigi 2: Rp 10 Juta - Rp 100 Juta): Focused 3 Assets on Pluang!
    if (modeStyle === 'CALM') {
      pillars = [mkVoo(55), mkGold(25), mkSgov(20)];
    } else {
      pillars = [mkVoo(55), mkGold(25), mkBtc(20)];
    }
  } else {
    // Stage 4 (Gigi 3: >= Rp 100 Juta): Full 4-Pillar Wall Street Pluang-Native!
    if (modeStyle === 'CALM') {
      pillars = [mkSgov(35), mkVoo(40), mkGold(25)];
    } else {
      const btcObj = mkBtc(15);
      btcObj.name = 'BTC & ETH Spot 80/20 (Pluang Kripto)';
      btcObj.priceLabel = `BTC $${Math.round(btc.price).toLocaleString('en-US')} | ETH $${Math.round(eth.price).toLocaleString('en-US')}`;
      const vooObj = mkVoo(35);
      vooObj.name = 'VOO (75%) + QQQ (25%) — Pluang Saham AS';
      vooObj.priceLabel = `VOO $${voo.price} | QQQ $${qqq.price}`;
      pillars = [mkSgov(30), vooObj, mkGold(20), btcObj];
    }
  }

  // Exact IDR rounding fix
  const sumPillarIdr = pillars.reduce((s, p) => s + p.monthlyIdr, 0);
  if (pillars.length && basisForPillarsIdr > 0 && sumPillarIdr !== basisForPillarsIdr) {
    pillars[0].monthlyIdr += (basisForPillarsIdr - sumPillarIdr);
  }

  // Blended portfolio return & volatility (reflects Stage 2+ investment mix for 1-10Y compounding)
  const blendedReturn = pillars.reduce((s, p) => s + (p.targetPct / 100) * (p.expectedReturnPct / 100), 0);
  const weightedVar = pillars.reduce((s, p) => s + Math.pow((p.targetPct / 100) * (p.volPct / 100), 2), 0);
  const blendedVol = Math.max(0.08, Math.sqrt(weightedVar) * 1.25);

  const monteCarlo = runMonteCarloWealth({
    initialWealthIdr: Math.max(0, trueNetWorthIdr),
    monthlyContribIdr: monthlyCapitalIdr,
    expectedAnnualReturn: blendedReturn,
    annualVolatility: blendedVol,
    inflationAnnual: MACRO_BENCHMARKS.idInflationPct / 100,
    horizonsYears: [1, 3, 5, 10],
    paths: 500,
  });

  const driftAlerts = [];
  if (emergencyFundIdr < emergencyFloorIdr) {
    driftAlerts.push({
      severity: 'WARN',
      title: `Prioritas #1: Tuntaskan Dana Darurat Rp ${(emergencyFloorIdr / 1e6).toFixed(0)} Juta Dulu`,
      detail: `Terkumpul Rp ${Math.round(emergencyFundIdr).toLocaleString('id-ID')} (${emergencyFloorPct}%), kurang Rp ${Math.round(emergencyFloorGapIdr).toLocaleString('id-ID')} (~${monthsToEmergencyFloor} bulan lagi pada Rp ${monthlyCapitalIdr.toLocaleString('id-ID')}/bln). Simpan di Rekening Bank / Bank Digital IDR terpisah (bunga ~${MACRO_BENCHMARKS.bankDigitalIdrYieldPct}%/thn, cair 24/7).`,
    });
  } else {
    driftAlerts.push({
      severity: 'OK',
      title: `Perisai Dana Darurat Aman (Rp ${Math.round(emergencyFundIdr).toLocaleString('id-ID')})`,
      detail: 'Dana Darurat sudah memenuhi target minimum Rp 2 Juta. 100% tabungan bulanan sekarang aman dialirkan penuh ke Pluang!',
    });
  }
  if (futuresRiskPct > 10.0) {
    driftAlerts.push({
      severity: futuresRiskPct > 30 ? 'CRITICAL' : 'WARN',
      title: 'Batas Aman Modal Bot Futures (>10% Net Worth)',
      detail: `Eksposur Binance Futures saat ini ${futuresRiskPct.toFixed(1)}% dari Total Aset (batas sehat: <= 10%). Jangan pernah pakai Dana Darurat Rp 2 Juta untuk top-up Futures.`,
    });
  }
  if (hasImminentFomc) {
    const ev = upcomingEvents.find(e => e.imminent && e.impact === 'CRITICAL');
    driftAlerts.push({
      severity: 'WARN',
      title: `Event Risiko Makro Dekat: ${ev.name}`,
      detail: `Rilis dalam ~${ev.hoursToEvent} jam (${ev.utc}). Jika baru akan membeli VOO / BTC Spot di Pluang, lebih tenang tunggu 1–2 hari setelah volatilitas FOMC mereda.`,
    });
  }

  return {
    generatedAt: new Date(nowMs).toISOString(),
    platform: 'PLUANG_NATIVE',
    style: modeStyle,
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
      sgovYieldPct: MACRO_BENCHMARKS.sgovYieldPct,
      inflationIdPct: MACRO_BENCHMARKS.idInflationPct,
    },
    stage: {
      code: stageCode,
      tier: tierNum,
      label: stageLabel,
      isPreviewInvestment,
      runwayMonths: runwayMo,
      emergencyFundIdr: Math.round(emergencyFundIdr),
      emergencyFloorIdr,
      emergencyFloorGapIdr: Math.round(emergencyFloorGapIdr),
      emergencyFloorPct,
      monthsToEmergencyFloor,
      monthlyCapitalIdr,
      emergencySharePct,
      investSharePct,
      emergencyMonthlyIdr,
      investMonthlyIdr,
      previewMonthlyInvestIdr: basisForPillarsIdr,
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
  EMERGENCY_FLOOR_IDR,
  MACRO_EVENTS_UTC,
  MACRO_BENCHMARKS,
  computeTechStats,
  fetchLiveMultiAssetSnapshot,
  getUpcomingMacroEvents,
  runMonteCarloWealth,
  buildSmartCapitalAllocation,
};
