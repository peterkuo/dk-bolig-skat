'use strict';

const el = id => document.getElementById(id);
const storageKey = 'dk-bolig-skat.language';
const stateKey = 'dk-bolig-skat.state.v1';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

const DEFAULT_STATE = Object.freeze({
  taxYear: '2026',
  priceOre: 350_000_000,      // 3,500,000 DKK
  mortgageOre: 280_000_000,   // 2,800,000 DKK (80% LTV)
  valuationOre: 350_000_000,  // 3,500,000 DKK
  transferCreditOre: 0,
  includeDeed: true
});

const SAMPLE_LUXURY = Object.freeze({
  taxYear: '2026',
  priceOre: 1_250_000_000,    // 12,500,000 DKK
  mortgageOre: 1_000_000_000, // 10,000,000 DKK (80% LTV)
  valuationOre: 1_250_000_000,// 80% basis = 10,000,000 DKK (> 9,007,000 threshold -> triggers 1.4% tier!)
  transferCreditOre: 0,
  includeDeed: true
});

let state = loadInitialState();
let undoSnapshot = null;
let toastTimer = 0;
let activeTab = 'calc';
let lastEval = null;

function loadInitialState() {
  const fromHash = decodeHashState(location.hash);
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode errors cleanly.
  }
}

function encodeHashState(cfg) {
  const p = new URLSearchParams();
  p.set('y', cfg.taxYear);
  p.set('p', String(Math.round(cfg.priceOre / 100)));
  p.set('m', String(Math.round(cfg.mortgageOre / 100)));
  p.set('v', String(Math.round(cfg.valuationOre / 100)));
  if (cfg.transferCreditOre > 0) p.set('c', String(Math.round(cfg.transferCreditOre / 100)));
  if (!cfg.includeDeed) p.set('d', '0');
  return '#s=' + p.toString();
}

function decodeHashState(hashStr) {
  if (!hashStr || !hashStr.startsWith('#s=')) return null;
  try {
    const p = new URLSearchParams(hashStr.slice(3));
    return normalizeConfig({
      taxYear: p.get('y') || '2026',
      priceOre: Number(p.get('p')) * 100,
      mortgageOre: Number(p.get('m')) * 100,
      valuationOre: Number(p.get('v')) * 100,
      transferCreditOre: p.has('c') ? Number(p.get('c')) * 100 : 0,
      includeDeed: p.get('d') !== '0'
    });
  } catch {
    return null;
  }
}

function showToast(message, undoState = null) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (undoState && toastUndo) {
    undoSnapshot = normalizeConfig(undoState);
    toastUndo.hidden = false;
  } else if (toastUndo) {
    undoSnapshot = null;
    toastUndo.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (toastUndo) toastUndo.hidden = true;
    undoSnapshot = null;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, undoState ? 3500 : 1800);
}

if (toastUndo) {
  toastUndo.onclick = () => {
    if (!undoSnapshot) return;
    state = normalizeConfig(undoSnapshot);
    undoSnapshot = null;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    syncInputsFromState();
    saveState();
    render();
  };
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatDkk(ore, code, withDecimals = false) {
  const val = ore / 100;
  const loc = code === 'da' ? 'da-DK' : 'en-US';
  const hasOre = withDecimals && Math.abs(ore % 100) !== 0;
  return val.toLocaleString(loc, {
    minimumFractionDigits: hasOre ? 2 : 0,
    maximumFractionDigits: hasOre ? 2 : 0
  }) + ' kr.';
}

function formatInputDkk(ore) {
  return String(Math.round(ore / 100));
}

function fillTemplate(tpl, vars) {
  let out = String(tpl || '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

function setActiveTab(tab) {
  activeTab = tab === 'breakdown' ? 'breakdown' : 'calc';
  el('tabCalc').setAttribute('aria-selected', String(activeTab === 'calc'));
  el('tabBreakdown').setAttribute('aria-selected', String(activeTab === 'breakdown'));
  el('panelInputs').classList.toggle('is-active', activeTab === 'calc');
  el('panelResults').classList.toggle('is-active', activeTab === 'breakdown');
}

function syncInputsFromState() {
  el('priceInput').value = formatInputDkk(state.priceOre);
  el('mortgageInput').value = formatInputDkk(state.mortgageOre);
  el('valuationInput').value = formatInputDkk(state.valuationOre);
  el('creditInput').value = formatInputDkk(state.transferCreditOre);
}

function updateToggleStates() {
  el('year2025Btn').setAttribute('aria-pressed', String(state.taxYear === '2025'));
  el('year2026Btn').setAttribute('aria-pressed', String(state.taxYear === '2026'));
  el('deedStdBtn').setAttribute('aria-pressed', String(state.includeDeed));
  el('deedSkipBtn').setAttribute('aria-pressed', String(!state.includeDeed));

  for (const btn of document.querySelectorAll('[data-price]')) {
    btn.classList.toggle('is-active', Number(btn.dataset.price) * 100 === state.priceOre);
  }
  const ltvPct = state.priceOre > 0 ? Math.round((state.mortgageOre / state.priceOre) * 100) : -1;
  for (const btn of document.querySelectorAll('[data-ltv]')) {
    const target = Math.round((state.priceOre * Number(btn.dataset.ltv)) / 100);
    btn.classList.toggle('is-active', Math.abs(target - state.mortgageOre) <= 100 || Number(btn.dataset.ltv) === ltvPct);
  }
  el('syncValBtn').classList.toggle('is-active', state.valuationOre === state.priceOre);
}

function updateReviewBanner(t) {
  const banner = el('lawReviewBanner');
  if (!banner) return;
  const due = isLawReviewDue(new Date());
  banner.hidden = !due;
  if (due) {
    el('lawReviewText').textContent = fillTemplate(t.reviewBanner, { due: LAW_META.reviewDue });
  }
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const res = evaluatePurchase(state);
  lastEval = res;
  const { config, tinglysning: tg, boligskat: bs } = res;

  updateToggleStates();
  updateReviewBanner(t);

  el('mortgageHint').textContent = fillTemplate(t.mortgageHint, { ltv: res.ltvPct.toFixed(1) });
  el('valuationHint').textContent = fillTemplate(t.valuationHint, { basis: formatDkk(bs.taxableBaseOre, code) });

  // Mobile sticky summary strip
  el('mvTinglysningOut').textContent = formatDkk(tg.totalTinglysningOre, code);
  el('mvAnnualTaxOut').textContent = formatDkk(bs.annualTaxOre, code, true);
  el('mvMonthlyOut').textContent = fillTemplate(t.mvMonthly, { monthly: formatDkk(bs.monthlyTaxOre, code, true) });

  // Hero totals
  el('heroTinglysningOut').textContent = formatDkk(tg.totalTinglysningOre, code);
  el('heroTinglysningSub').textContent = fillTemplate(t.heroTinglysningSub, {
    deed: formatDkk(tg.deedTotalOre, code),
    mortgage: formatDkk(tg.mortgageTotalOre, code)
  });
  el('heroAnnualTaxOut').textContent = formatDkk(bs.annualTaxOre, code, true);
  el('heroAnnualTaxSub').textContent = fillTemplate(t.heroAnnualTaxSub, {
    monthly: formatDkk(bs.monthlyTaxOre, code, true),
    eff: bs.effectiveValuationPct.toFixed(2)
  });

  // Three component cards
  el('deedBadge').textContent = tg.deedActive ? tg.deedRatePct.toFixed(1) + '%' : '0%';
  el('deedTotalOut').textContent = formatDkk(tg.deedTotalOre, code);
  el('deedFixedOut').textContent = formatDkk(tg.deedFixedOre, code);
  el('deedVarLabel').textContent = fillTemplate(t.lblVarFee, { rate: tg.deedRatePct.toFixed(1) });
  el('deedVarOut').textContent = formatDkk(tg.deedVarOre, code);
  const deedNote = el('deedNote');
  deedNote.hidden = tg.deedActive;
  if (!tg.deedActive) deedNote.textContent = t.lblNoDeed;

  el('mortgageBadge').textContent = tg.mortgageActive ? tg.mortgageRatePct.toFixed(2) + '%' : '0%';
  el('mortgageTotalOut').textContent = formatDkk(tg.mortgageTotalOre, code);
  el('mortgageFixedOut').textContent = formatDkk(tg.mortgageFixedOre, code);
  el('mortgageVarLabel').textContent = fillTemplate(t.lblVarFee, { rate: tg.mortgageRatePct.toFixed(2) });
  el('mortgageVarOut').textContent = formatDkk(tg.mortgageVarOre, code);
  const mortNote = el('mortgageNote');
  if (!tg.mortgageActive) {
    mortNote.hidden = false;
    mortNote.textContent = t.lblNoMortgage;
  } else if (tg.mortgageCreditUsedOre > 0) {
    mortNote.hidden = false;
    mortNote.textContent = fillTemplate(t.lblCreditApplied, { credit: formatDkk(tg.mortgageCreditUsedOre, code) });
  } else {
    mortNote.hidden = true;
  }

  el('taxAnnualOut').textContent = formatDkk(bs.annualTaxOre, code, true);
  el('taxBasisOut').textContent = formatDkk(bs.taxableBaseOre, code);
  el('taxTier1Out').textContent = formatDkk(bs.tier1TaxOre, code, true);
  el('taxTier2Out').textContent = formatDkk(bs.tier2TaxOre, code, true);

  // SVG stacked bar for closing duty split
  const totalWidth = 560;
  if (tg.totalTinglysningOre > 0) {
    const deedW = Math.round((tg.deedTotalOre / tg.totalTinglysningOre) * totalWidth);
    const mortW = Math.max(0, totalWidth - deedW);
    el('svgDeedBar').setAttribute('width', String(deedW));
    el('svgMortgageBar').setAttribute('x', String(deedW));
    el('svgMortgageBar').setAttribute('width', String(mortW));
  } else {
    el('svgDeedBar').setAttribute('width', '0');
    el('svgMortgageBar').setAttribute('x', '0');
    el('svgMortgageBar').setAttribute('width', '0');
  }

  // Progression threshold meter
  el('meterLimitLabel').textContent = fillTemplate(t.meterLimitLabel, { limit: formatDkk(bs.limitOre, code) });
  el('meterLimitMeta').textContent = formatDkk(bs.taxableBaseOre, code) + ' / ' + formatDkk(bs.limitOre, code);
  const pct = bs.limitOre > 0 ? Math.min(100, (bs.taxableBaseOre / bs.limitOre) * 100) : 0;
  const bar = el('tierBarFill');
  bar.style.width = pct.toFixed(1) + '%';
  bar.classList.toggle('is-over', bs.tier2BaseOre > 0);
  el('tierStatusNote').textContent = bs.tier2BaseOre > 0
    ? fillTemplate(t.meterTier2Active, { excess: formatDkk(bs.tier2BaseOre, code) })
    : fillTemplate(t.meterTier1Only, { headroom: formatDkk(bs.limitOre - bs.taxableBaseOre, code) });

  // Itemized table
  const rules = TAX_YEAR_RULES[config.taxYear];
  const fmtPct = pctStr => (code === 'da' ? pctStr.replace('.', ',') : pctStr);
  const rows = [
    [t.rowDeedFixed, tg.deedActive ? formatDkk(config.priceOre, code) : '—', tg.deedActive ? formatDkk(rules.deedFixedOre, code) : formatDkk(0, code), formatDkk(tg.deedFixedOre, code)],
    [t.rowDeedVar, tg.deedActive ? formatDkk(config.priceOre, code) : '—', fmtPct('0.6%') + ' ↑100 kr.', formatDkk(tg.deedVarOre, code)],
    [t.rowMortgageFixed, tg.mortgageActive ? formatDkk(config.mortgageOre, code) : '—', tg.mortgageActive ? formatDkk(rules.mortgageFixedOre, code) : formatDkk(0, code), formatDkk(tg.mortgageFixedOre, code)],
    [t.rowMortgageVar, formatDkk(tg.mortgageTaxableOre, code), fmtPct(tg.mortgageRatePct.toFixed(2) + '%') + ' ↑100 kr.', formatDkk(tg.mortgageVarOre, code)],
    [t.rowTaxTier1, formatDkk(bs.tier1BaseOre, code), fmtPct('0.51%'), formatDkk(bs.tier1TaxOre, code, true)],
    [t.rowTaxTier2, formatDkk(bs.tier2BaseOre, code), fmtPct('1.40%'), formatDkk(bs.tier2TaxOre, code, true)]
  ];
  const tbody = el('specTableBody');
  tbody.textContent = '';
  for (const [item, base, rule, amt] of rows) {
    const tr = document.createElement('tr');
    const c1 = document.createElement('td'); c1.textContent = item;
    const c2 = document.createElement('td'); c2.className = 'num'; c2.dir = 'ltr'; c2.textContent = base;
    const c3 = document.createElement('td'); c3.className = 'num'; c3.textContent = rule;
    const c4 = document.createElement('td'); c4.className = 'num'; c4.dir = 'ltr'; c4.textContent = amt;
    tr.append(c1, c2, c3, c4);
    tbody.append(tr);
  }
  const trTot = document.createElement('tr');
  trTot.className = 'is-total';
  const t1 = document.createElement('td'); t1.colSpan = 3; t1.textContent = t.rowFirstYear;
  const t2 = document.createElement('td'); t2.className = 'num'; t2.dir = 'ltr'; t2.textContent = formatDkk(res.firstYearTotalOre, code, true);
  trTot.append(t1, t2);
  tbody.append(trTot);
}

function buildSummaryText(res, code) {
  const t = messages[code];
  const { config, tinglysning: tg, boligskat: bs } = res;
  return fillTemplate(t.summaryTemplate, {
    year: config.taxYear,
    price: formatDkk(config.priceOre, code),
    mortgage: formatDkk(config.mortgageOre, code),
    credit: formatDkk(tg.mortgageCreditUsedOre, code),
    valuation: formatDkk(config.valuationOre, code),
    basis: formatDkk(bs.taxableBaseOre, code),
    deed: formatDkk(tg.deedTotalOre, code),
    mortDuty: formatDkk(tg.mortgageTotalOre, code),
    mortRate: tg.mortgageRatePct.toFixed(2),
    tinglysning: formatDkk(tg.totalTinglysningOre, code),
    annual: formatDkk(bs.annualTaxOre, code, true),
    monthly: formatDkk(bs.monthlyTaxOre, code, true)
  });
}

async function copyTextWithFallback(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

async function shareSummary() {
  const code = currentLang();
  const t = messages[code];
  const res = lastEval || evaluatePurchase(state);
  const hash = encodeHashState(res.config);
  const baseUrl = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const shareUrl = baseUrl ? baseUrl + hash : '';
  const shareLine = fillTemplate(t.shareTextTemplate, {
    year: res.config.taxYear,
    tinglysning: formatDkk(res.tinglysning.totalTinglysningOre, code),
    annual: formatDkk(res.boligskat.annualTaxOre, code, true),
    monthly: formatDkk(res.boligskat.monthlyTaxOre, code, true),
    price: formatDkk(res.config.priceOre, code)
  });
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(shareUrl
        ? { title: document.title, text: shareLine, url: shareUrl }
        : { title: document.title, text: shareLine });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const textToCopy = shareUrl ? shareLine + '\n' + shareUrl : shareLine;
  await copyTextWithFallback(textToCopy, t.shareCopied, t.shareFailed);
}

function escapeCsvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) s = '"' + s.replaceAll('"', '""') + '"';
  return s;
}

function exportCsv() {
  const code = currentLang();
  const t = messages[code];
  const res = lastEval || evaluatePurchase(state);
  const { config, tinglysning: tg, boligskat: bs } = res;
  const rows = [
    [t.colItem, t.colBase, t.colRule, t.colAmount],
    [t.rowDeedFixed, Math.round(config.priceOre / 100), '1850 DKK', (tg.deedFixedOre / 100).toFixed(2)],
    [t.rowDeedVar, Math.round(config.priceOre / 100), '0.60% ceil 100', (tg.deedVarOre / 100).toFixed(2)],
    [t.rowMortgageFixed, Math.round(config.mortgageOre / 100), '1825 DKK', (tg.mortgageFixedOre / 100).toFixed(2)],
    [t.rowMortgageVar, Math.round(tg.mortgageTaxableOre / 100), tg.mortgageRatePct.toFixed(2) + '% ceil 100', (tg.mortgageVarOre / 100).toFixed(2)],
    [t.rowTaxTier1, Math.round(bs.tier1BaseOre / 100), '0.51%', (bs.tier1TaxOre / 100).toFixed(2)],
    [t.rowTaxTier2, Math.round(bs.tier2BaseOre / 100), '1.40%', (bs.tier2TaxOre / 100).toFixed(2)],
    [t.rowFirstYear, '', config.taxYear, (res.firstYearTotalOre / 100).toFixed(2)]
  ];
  const csv = '\uFEFF' + rows.map(r => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `dk-bolig-skat-${config.taxYear}.csv`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.csvExported);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'dk-bolig-skat', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

// Event wiring
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();
el('tabCalc').onclick = () => setActiveTab('calc');
el('tabBreakdown').onclick = () => setActiveTab('breakdown');
el('goBreakdownBtn').onclick = () => setActiveTab('breakdown');

el('year2025Btn').onclick = () => { state.taxYear = '2025'; saveState(); render(); };
el('year2026Btn').onclick = () => { state.taxYear = '2026'; saveState(); render(); };
el('deedStdBtn').onclick = () => { state.includeDeed = true; saveState(); render(); };
el('deedSkipBtn').onclick = () => { state.includeDeed = false; saveState(); render(); };

let valuationLinked = state.valuationOre === state.priceOre;
el('priceInput').oninput = () => {
  const newPrice = parseDkkToOre(el('priceInput').value);
  state.priceOre = newPrice;
  if (valuationLinked) {
    state.valuationOre = newPrice;
    el('valuationInput').value = formatInputDkk(newPrice);
  }
  saveState();
  render();
};
el('mortgageInput').oninput = () => {
  state.mortgageOre = parseDkkToOre(el('mortgageInput').value);
  saveState();
  render();
};
el('valuationInput').oninput = () => {
  state.valuationOre = parseDkkToOre(el('valuationInput').value);
  valuationLinked = state.valuationOre === state.priceOre;
  saveState();
  render();
};
el('creditInput').oninput = () => {
  state.transferCreditOre = parseDkkToOre(el('creditInput').value);
  saveState();
  render();
};

for (const btn of document.querySelectorAll('[data-price]')) {
  btn.onclick = () => {
    const p = Number(btn.dataset.price) * 100;
    state.priceOre = p;
    if (valuationLinked) state.valuationOre = p;
    syncInputsFromState();
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-ltv]')) {
  btn.onclick = () => {
    const pct = Number(btn.dataset.ltv);
    state.mortgageOre = Math.round((state.priceOre * pct) / 100);
    syncInputsFromState();
    saveState();
    render();
  };
}

el('syncValBtn').onclick = () => {
  state.valuationOre = state.priceOre;
  valuationLinked = true;
  syncInputsFromState();
  saveState();
  render();
};

el('loadSampleBtn').onclick = () => {
  const prev = { ...state };
  state = normalizeConfig(SAMPLE_LUXURY);
  valuationLinked = true;
  syncInputsFromState();
  saveState();
  render();
  showToast(messages[currentLang()].sampleLoaded, prev);
};

el('resetBtn').onclick = () => {
  const prev = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  valuationLinked = true;
  syncInputsFromState();
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, prev);
};

el('shareBtn').onclick = shareSummary;
el('mobileShareBtn').onclick = shareSummary;
el('copySummaryBtn').onclick = () => {
  const code = currentLang();
  const t = messages[code];
  const res = lastEval || evaluatePurchase(state);
  copyTextWithFallback(buildSummaryText(res, code), t.copied, t.copyFailed);
};
el('printBtn').onclick = () => window.print();
el('exportCsvBtn').onclick = exportCsv;

syncInputsFromState();
translate();
