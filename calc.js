/* Auto-generated single-engine calc.js by webapp-kit/tools/compile-calc.mjs (v1.2).
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.dkBoligSkatCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('dk-bolig-skat: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const LAW_META = Object.freeze({
    ruleSetId: "dk-bolig-skat-2026",
    region: "DK",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-12-31",
    reviewDue: "2027-01-15",
    authority: "Vurderingsstyrelsen & Skattestyrelsen (vurderingsportalen.dk / skat.dk)",
    officialUrl: "https://www.vurderingsportalen.dk/ejerbolig/boligskat/",
    currency: "DKK",
    timeZone: "Europe/Copenhagen"
  });

  const STORAGE_KEYS = Object.freeze({
    stateV2: 'dk-bolig-skat-state-v2',
    mirrorV2: 'dk-bolig-skat-mirror-v2',
    optIn: 'dk-bolig-skat-optin-v2',
    optInGen: 'dk-bolig-skat-optingen-v2',
    lang: 'dk-bolig-skat-lang-v1'
  });

  const DEFAULTS = Object.freeze({
  "propertyValDkk": "4000000.00",
  "landValDkk": "1500000.00",
  "municipalPromille": "7.4"
});

  const PRESETS = Object.freeze({
  "standard4m": {
    "propertyValDkk": "4000000.00",
    "landValDkk": "1500000.00",
    "municipalPromille": "7.4"
  },
  "copenhagen5m": {
    "propertyValDkk": "5000000.00",
    "landValDkk": "1000000.00",
    "municipalPromille": "5.1"
  },
  "boundary9m": {
    "propertyValDkk": "11258750.00",
    "landValDkk": "3000000.00",
    "municipalPromille": "5.1"
  },
  "luxury15m": {
    "propertyValDkk": "15000000.00",
    "landValDkk": "4000000.00",
    "municipalPromille": "6.0"
  }
});

  const DEFAULT_EVAL_DATE = '2026-06-01';

  function createDefaultRuntimeState() {
    return { ...DEFAULTS };
  }

  function normalizeOutputVal(v) {
    if (typeof v === 'bigint') {
      const n = Number(v);
      return Number.isSafeInteger(n) ? n : v.toString();
    }
    return v;
  }

  function evaluate(input, options) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, reason: 'invalid-input', errorField: null, errors: [] };
    }
    const evalDate = (options && Object.prototype.hasOwnProperty.call(options, 'evaluationDate') && options.evaluationDate !== undefined)
      ? options.evaluationDate
      : DEFAULT_EVAL_DATE;

    const res = engine.evaluate(input, { evaluationDate: evalDate });
    if (!res || !res.actionsAllowed) {
      const firstErr = Array.isArray(res?.errors) && res.errors.length ? res.errors[0] : null;
      return {
        ok: false,
        reason: res?.reason || firstErr?.code || 'validation-error',
        errorField: res?.errorField || firstErr?.field || (res?.reason === 'invalid-evaluation-date' ? 'evaluationDate' : null),
        errors: res?.errors || []
      };
    }

    const out = {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate
    };
    for (const [k, v] of Object.entries(res.snapshot.outputs || {})) {
      out[k] = normalizeOutputVal(v);
    }
    return out;
  }

  function evaluateRuntimeWithDrafts(state, drafts, options) {
    const merged = { ...(state || DEFAULTS), ...(drafts || {}) };
    return evaluate(merged, options);
  }

  function isValidStateV2(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    for (const k of Object.keys(DEFAULTS)) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
      if (typeof raw[k] !== 'string' && typeof raw[k] !== 'number') return false;
    }
    return evaluate(raw).ok === true;
  }

  return Object.freeze({
    LAW_META,
    STORAGE_KEYS,
    DEFAULTS,
    PRESETS,
    DEFAULT_EVAL_DATE,
    createDefaultRuntimeState,
    isValidStateV2,
    compute: evaluate,
    computeDkBoligSkat: evaluate,
    evaluateRuntimeWithDrafts
  });
});
