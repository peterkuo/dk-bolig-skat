'use strict';

// Denmark Home Buying Registration Duty (Tinglysningsafgift: Skøde & Pantebrev)
// & 2024+ Property Value Tax (Ejendomsværdiskat: 0.51% / 1.4% on 80% public valuation).
// All monetary amounts are calculated in integer øre (1 DKK = 100 øre) to avoid floating-point drift.

const LAW_META = Object.freeze({
  region: 'DK',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2026-12-31',
  authority: 'Skattestyrelsen & Vurderingsstyrelsen (skat.dk)',
  officialUrl: 'https://skat.dk/borger/bolig-og-ejendomme'
});

const TAX_YEAR_RULES = Object.freeze({
  '2025': Object.freeze({
    year: '2025',
    deedFixedOre: 185_000,               // 1,850 DKK
    deedRateBps: 60,                     // 0.60%
    mortgageFixedOre: 182_500,           // 1,825 DKK
    mortgageRateBps: 145,                // 1.45%
    valuationFactorPct: 80,              // 20% forsigtighedsprincip
    propLowRateBps: 51,                  // 0.51%
    propHighRateBps: 140,                // 1.40%
    progressionLimitOre: 920_000_000     // 9,200,000 DKK (after 20% reduction)
  }),
  '2026': Object.freeze({
    year: '2026',
    deedFixedOre: 185_000,               // 1,850 DKK
    deedRateBps: 60,                     // 0.60%
    mortgageFixedOre: 182_500,           // 1,825 DKK
    mortgageRateBps: 125,                // 1.25% (reduced from 1.45% on 2026-01-01)
    valuationFactorPct: 80,              // 20% forsigtighedsprincip
    propLowRateBps: 51,                  // 0.51%
    propHighRateBps: 140,                // 1.40%
    progressionLimitOre: 900_700_000     // 9,007,000 DKK (after 20% reduction)
  })
});

const MAX_ORE = 100_000_000_000; // 1,000,000,000.00 DKK

function parseIsoUtcMs(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(nowInput = new Date()) {
  const now = nowInput instanceof Date ? nowInput : new Date(nowInput);
  if (Number.isNaN(now.getTime())) return false;
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dueUtcMs = parseIsoUtcMs(LAW_META.reviewDue);
  if (!Number.isFinite(dueUtcMs)) return false;
  return todayUtcMs > dueUtcMs;
}

function clampOre(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_ORE, Math.max(0, Math.round(n)));
}

function parseDkkToOre(raw) {
  if (typeof raw === 'number') return clampOre(raw * 100, 0);
  const cleaned = String(raw ?? '').replace(/(?:kr\.?|dkk|\s)/gi, '').trim();
  if (!cleaned) return 0;
  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  let normalized = cleaned;
  if (lastComma > lastDot && lastDot !== -1) {
    normalized = cleaned.replaceAll('.', '').replace(',', '.');
  } else if (lastDot > lastComma && lastComma !== -1) {
    normalized = cleaned.replaceAll(',', '');
  } else if (lastComma !== -1) {
    normalized = /^\d{1,3}(,\d{3})+$/.test(cleaned)
      ? cleaned.replaceAll(',', '')
      : cleaned.replace(',', '.');
  } else if (lastDot !== -1) {
    normalized = /^\d{1,3}(\.\d{3})+$/.test(cleaned)
      ? cleaned.replaceAll('.', '')
      : cleaned;
  }
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return 0;
  return clampOre(num * 100, 0);
}

// Statutory Tinglysningsafgift rounds variable duty UP to nearest 100 DKK (10,000 øre).
// Pure integer arithmetic: (baseOre * rateBps) / 10,000 gives øre; dividing by 10,000 øre gives 100-DKK units.
function ceilToNearest100DkkOre(baseOre, rateBps) {
  const base = clampOre(baseOre, 0);
  if (base <= 0 || rateBps <= 0) return 0;
  const units = Math.floor((base * rateBps + 99_999_999) / 100_000_000);
  return units * 10_000;
}

function normalizeConfig(input = {}) {
  const taxYear = Object.hasOwn(TAX_YEAR_RULES, String(input.taxYear)) ? String(input.taxYear) : '2026';
  const priceOre = clampOre(input.priceOre, 350_000_000);       // 3,500,000 DKK default
  const mortgageOre = clampOre(input.mortgageOre, 280_000_000); // 2,800,000 DKK (80% LTV)
  const valuationOre = clampOre(input.valuationOre, priceOre);
  const transferCreditOre = clampOre(input.transferCreditOre, 0);
  const includeDeed = input.includeDeed !== false;
  return {
    taxYear,
    priceOre,
    mortgageOre,
    valuationOre,
    transferCreditOre,
    includeDeed
  };
}

function calculateTinglysning(input = {}) {
  const cfg = normalizeConfig(input);
  const rules = TAX_YEAR_RULES[cfg.taxYear];

  const deedActive = cfg.includeDeed && cfg.priceOre > 0;
  const deedFixedOre = deedActive ? rules.deedFixedOre : 0;
  const deedVarOre = deedActive ? ceilToNearest100DkkOre(cfg.priceOre, rules.deedRateBps) : 0;
  const deedTotalOre = deedFixedOre + deedVarOre;

  const mortgageActive = cfg.mortgageOre > 0;
  const mortgageCreditUsedOre = mortgageActive ? Math.min(cfg.mortgageOre, cfg.transferCreditOre) : 0;
  const mortgageTaxableOre = mortgageActive ? Math.max(0, cfg.mortgageOre - mortgageCreditUsedOre) : 0;
  const mortgageFixedOre = mortgageActive ? rules.mortgageFixedOre : 0;
  const mortgageVarOre = mortgageActive ? ceilToNearest100DkkOre(mortgageTaxableOre, rules.mortgageRateBps) : 0;
  const mortgageTotalOre = mortgageFixedOre + mortgageVarOre;

  const totalTinglysningOre = deedTotalOre + mortgageTotalOre;

  return {
    taxYear: cfg.taxYear,
    deedActive,
    deedFixedOre,
    deedVarOre,
    deedTotalOre,
    deedRatePct: rules.deedRateBps / 100,
    mortgageActive,
    mortgageCreditUsedOre,
    mortgageTaxableOre,
    mortgageFixedOre,
    mortgageVarOre,
    mortgageTotalOre,
    mortgageRatePct: rules.mortgageRateBps / 100,
    totalTinglysningOre
  };
}

function calculateEjendomsvaerdiskat(valuationOreInput, taxYearInput = '2026') {
  const taxYear = Object.hasOwn(TAX_YEAR_RULES, String(taxYearInput)) ? String(taxYearInput) : '2026';
  const rules = TAX_YEAR_RULES[taxYear];
  const valuationOre = clampOre(valuationOreInput, 0);
  const taxableBaseOre = Math.round((valuationOre * rules.valuationFactorPct) / 100);
  const limitOre = rules.progressionLimitOre;

  const tier1BaseOre = Math.min(taxableBaseOre, limitOre);
  const tier2BaseOre = Math.max(0, taxableBaseOre - limitOre);

  const tier1TaxOre = Math.round((tier1BaseOre * rules.propLowRateBps) / 10_000);
  const tier2TaxOre = Math.round((tier2BaseOre * rules.propHighRateBps) / 10_000);
  const annualTaxOre = tier1TaxOre + tier2TaxOre;
  const monthlyTaxOre = Math.round(annualTaxOre / 12);
  const effectiveValuationPct = valuationOre > 0 ? (annualTaxOre / valuationOre) * 100 : 0;

  return {
    taxYear,
    valuationOre,
    taxableBaseOre,
    limitOre,
    tier1BaseOre,
    tier2BaseOre,
    tier1TaxOre,
    tier2TaxOre,
    annualTaxOre,
    monthlyTaxOre,
    effectiveValuationPct,
    lowRatePct: rules.propLowRateBps / 100,
    highRatePct: rules.propHighRateBps / 100
  };
}

function evaluatePurchase(input = {}) {
  const cfg = normalizeConfig(input);
  const tinglysning = calculateTinglysning(cfg);
  const boligskat = calculateEjendomsvaerdiskat(cfg.valuationOre, cfg.taxYear);
  const firstYearTotalOre = tinglysning.totalTinglysningOre + boligskat.annualTaxOre;
  const ltvPct = cfg.priceOre > 0 ? (cfg.mortgageOre / cfg.priceOre) * 100 : 0;
  return {
    config: cfg,
    tinglysning,
    boligskat,
    firstYearTotalOre,
    ltvPct
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    TAX_YEAR_RULES,
    MAX_ORE,
    isLawReviewDue,
    clampOre,
    parseDkkToOre,
    ceilToNearest100DkkOre,
    normalizeConfig,
    calculateTinglysning,
    calculateEjendomsvaerdiskat,
    evaluatePurchase
  };
}
