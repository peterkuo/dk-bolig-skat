import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCalculatorEngine } from './calculator-kit/runtime/engine.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const calc = require(path.join(root, 'calc.js'));
const shell = require(path.join(root, 'calc-shell.js'));
const descriptor = require(path.join(root, 'calc-descriptor.js'));
const descriptorJson = JSON.parse(read('tools/calculator-kit/descriptor.json'));
const oracles = JSON.parse(read('tools/oracles/index.json'));
const { messages } = require(path.join(root, 'locales.js'));

const BASE_DEFAULTS = Object.fromEntries(descriptor.inputs.map(f => [f.id, String(f.default)]));

test('R219 test scope is versioned, linked and confirmed', () => {
  const profile = JSON.parse(read('tools/test-profile.json'));
  assert.equal(profile.status, 'confirmed');
  assert.equal(profile.checkedVersion, 'v002');
  assert.ok(Array.isArray(profile.tasks) && profile.tasks.length >= 1);
  assert.match(read('docs/HANDOFF.md'), /test-profile\.json/);
  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
});

test('HTML invariants, zero inline styles, mobile first-screen 3 metrics, manual copy box, and SHA-256 CSP offline bundle', () => {
  const html = read('index.html');
  assert.match(html, /<html\b[^>]*\blang="da"[^>]*\bdata-region="DK"/);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.match(html, /<dialog\b[^>]*\bid="aboutDialog"[^>]*\baria-labelledby="aboutTitle"/);
  assert.match(html, /id="msTotalVal"/);
  assert.match(html, /id="msEvVal"/);
  assert.match(html, /id="msGsVal"/);
  assert.match(html, /id="manualCopyBox"/);
  const offline = read('offline.html');
  assert.match(offline, /Content-Security-Policy/);
  assert.match(offline, /sha256-/);
  assert.doesNotMatch(offline, /unsafe-inline/i);
  assert.deepStrictEqual(descriptor, descriptorJson);
});

test('Trilingual da + en + zh-TW dictionary completeness (including update & recovery keys)', () => {
  const daKeys = Object.keys(messages.da).sort();
  const enKeys = Object.keys(messages.en).sort();
  const zhKeys = Object.keys(messages['zh-TW']).sort();
  assert.deepStrictEqual(enKeys, daKeys);
  assert.deepStrictEqual(zhKeys, daKeys);
  const html = read('index.html');
  for (const [, field] of html.matchAll(/data-text="([^"]+)"/g)) {
    assert.ok(messages.da[field], `Missing da.${field}`);
    assert.ok(messages.en[field], `Missing en.${field}`);
    assert.ok(messages['zh-TW'][field], `Missing zh-TW.${field}`);
  }
  for (const k of ['checking', 'latest', 'updated', 'updateFailed', 'conflictNotice', 'corruptNotice', 'clearFailedNotice', 'clearCorruptOnly', 'manualCopyLabel']) {
    assert.ok(messages.da[k] && messages.en[k] && messages['zh-TW'][k], `missing key ${k}`);
  }
});

test('T1-URGENT statutory regression guards: 2026 Ejendomsværdiskat (80% base, 5.1‰/14.0‰ at DKK 9,007,000) AND municipal Grundskyld', () => {
  const std = calc.computeDkBoligSkat({ propertyValDkk: '4000000.00', landValDkk: '1500000.00', municipalPromille: '7.4' }, { evaluationDate: '2026-06-01' });
  assert.equal(std.ok, true);
  assert.equal(std.evTaxDkk, 1632000, '4M * 80% * 5.1‰ = DKK 16,320.00');
  assert.equal(std.gsTaxDkk, 888000, '1.5M * 80% * 7.4‰ = DKK 8,880.00');
  assert.equal(std.totalHousingTaxDkk, 2520000, 'Total = DKK 25,200.00');

  const atLimit = calc.computeDkBoligSkat({ propertyValDkk: '11258750.00', landValDkk: '3000000.00', municipalPromille: '5.1' }, { evaluationDate: '2026-06-01' });
  assert.equal(atLimit.ok, true);
  assert.equal(atLimit.taxablePropertyBaseDkk, 900700000);
  assert.equal(atLimit.evTaxDkk, 4593570);
  assert.equal(atLimit.gsTaxDkk, 1224000);
  assert.equal(atLimit.totalHousingTaxDkk, 5817570);
  assert.equal(atLimit.aboveProgressionLimit, false);

  const high = calc.computeDkBoligSkat({ propertyValDkk: '15000000.00', landValDkk: '4000000.00', municipalPromille: '6.0' }, { evaluationDate: '2026-06-01' });
  assert.equal(high.ok, true);
  assert.equal(high.evTaxDkk, 8783770);
  assert.equal(high.gsTaxDkk, 1920000);
  assert.equal(high.totalHousingTaxDkk, 10703770);
  assert.equal(high.aboveProgressionLimit, true);
});

test('All 34 independent-hand-calculation Oracles match BOTH computeDkBoligSkat AND native descriptor engine', () => {
  const engine = createCalculatorEngine(descriptor);
  assert.ok(oracles.cases.length >= 34);
  for (const c of oracles.cases) {
    assert.equal(c.origin, 'independent-hand-calculation');
    const opt = { evaluationDate: c.evaluationDate };
    const a = calc.computeDkBoligSkat(c.input, opt);
    assert.equal(a.ok, true, `calc.js failed on ${c.id}: ${a.reason}`);
    const bRes = engine.evaluate(c.input, opt);
    assert.ok(bRes && bRes.snapshot && bRes.snapshot.outputs, `descriptor engine failed on ${c.id}`);
    const b = bRes.snapshot.outputs;
    for (const [k, exp] of Object.entries(c.expected)) {
      if (typeof exp === 'number') {
        assert.strictEqual(typeof a[k], 'number', `calc.js type mismatch ${c.id}.${k} (got ${typeof a[k]})`);
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(Number(b[k]), exp, `descriptor mismatch ${c.id}.${k}`);
      } else {
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(b[k], exp, `descriptor mismatch ${c.id}.${k}`);
      }
    }
  }
});

test('Dual-layer input validation rejects malformed dates, out-of-window dates, grouped/3-decimal DKK, negative values, and out-of-range promille', () => {
  const engine = createCalculatorEngine(descriptor);

  const badCases = [
    [{ ...BASE_DEFAULTS, propertyValDkk: '-1.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, propertyValDkk: '500000000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, propertyValDkk: '4,000,000.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, propertyValDkk: '4000000.123' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, landValDkk: '-0.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, landValDkk: '500000000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, landValDkk: '1,500,000.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, landValDkk: '1500000.123' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, municipalPromille: '-0.1' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, municipalPromille: '30.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, municipalPromille: '7.125' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS }, '2026-02-30'],
    [{ ...BASE_DEFAULTS }, '2025-12-31'],
    [{ ...BASE_DEFAULTS }, '2027-01-01']
  ];

  for (const [inp, dt] of badCases) {
    assert.equal(calc.computeDkBoligSkat(inp, { evaluationDate: dt }).ok, false, `calc.js should reject ${JSON.stringify(inp)} @ ${dt}`);
    assert.equal(engine.evaluate(inp, { evaluationDate: dt }).actionsAllowed, false, `native engine should reject ${JSON.stringify(inp)} @ ${dt}`);
  }
});

test('Shell CSV formula-injection guard, clean share URL, and V2 storage opt-in/clear invariants', () => {
  assert.equal(shell.escapeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(shell.escapeCsvCell('+SUM(A1)'), `"'+SUM(A1)"`);
  assert.equal(shell.getCleanShareUrl('dk-bolig-skat', { protocol: 'file:', origin: 'null', pathname: '/x' }), 'https://peterkuo.github.io/dk-bolig-skat/');
  assert.equal(shell.getCleanShareUrl('dk-bolig-skat', { protocol: 'https:', origin: 'https://example.test', pathname: '/dk-bolig-skat/' }), 'https://example.test/dk-bolig-skat/');
  assert.equal(calc.isValidStateV2(null), false);
  assert.equal(calc.isValidStateV2({ ...BASE_DEFAULTS, municipalPromille: '99' }), false);
  assert.equal(calc.isValidStateV2(BASE_DEFAULTS), true);
  assert.equal(Object.keys(calc.PRESETS).length, 4);
  for (const [k, p] of Object.entries(calc.PRESETS)) {
    assert.equal(calc.computeDkBoligSkat(p).ok, true, `Preset ${k} must evaluate cleanly`);
  }
});
