# LAW-SPEC: Denmark 2026 Property Taxes (Ejendomsværdiskat & Grundskyld) (`dk-bolig-skat`)

## 1. Metadata & Effective Window
- **App Slug**: `dk-bolig-skat`
- **Jurisdiction**: Denmark (DK — Vurderingsstyrelsen & Skattestyrelsen)
- **Statute / Scheme**: Ejendomsskatteloven (ESL) — 80% Caution Base (20% Forsigtighedsprincip), Ejendomsværdiskat 5.1‰ / 14.0‰ (2026 Progression Limit DKK 9,007,000), & Municipal Grundskyld
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: DKK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Vurderingsstyrelsen (Vurderingsportalen.dk) | Boligskattereglerne (20% Forsigtighedsprincip, 5,1‰ / 14‰ Ejendomsværdiskat & Grundskyld) | https://www.vurderingsportalen.dk/ejerbolig/boligskat/ |
| S2 | Skattestyrelsen (Skat.dk) | Ejendomsværdiskat (2026–2027 Progressionsgrænse DKK 9.007.000) | https://skat.dk/borger/bolig-og-ejendomme/ejendomsvaerdiskat |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `propertyValDkk` | number | `>= 0` | `4000000` | Public property valuation (*ejendomsværdi*) in DKK. |
| `landValDkk` | number | `>= 0` | `1500000` | Public land valuation (*grundværdi*) in DKK. |
| `municipalPromille` | number | `0..30` | `7.4` | Municipal land tax rate (*grundskyldspromille*, e.g. Copenhagen `5.1`, average `7.4`). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Caution Principle**: Taxable base = **`80%`** (`0.80`) of public valuation.
2. **Ejendomsværdiskat**: **`5.1‰`** (`0.0051`) up to **`DKK 9,007,000`** taxable base; **`14.0‰`** (`0.0140`) above.
3. **Grundskyld**: `0.80 × landValDkk × (municipalPromille / 1000)`.

### 3.3 Exact Calculation Algorithm
```text
bProp = 0.80 * propertyValDkk
bLand = 0.80 * landValDkk
evTaxDkk = round2(0.0051 * min(bProp, 9007000) + 0.0140 * max(0, bProp - 9007000))
gsTaxDkk = round2(bLand * (municipalPromille / 1000))
totalHousingTaxDkk = round2(evTaxDkk + gsTaxDkk)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Standard house DKK 4M / 1.5M land at 7.4‰ -> EV 16,320 + GS 8,880 = DKK 25,200)**: `propertyValDkk=4000000, landValDkk=1500000, municipalPromille=7.4, evTaxDkk=16320, gsTaxDkk=8880, totalHousingTaxDkk=25200` (S1).
2. **Case 2 (Copenhagen DKK 5M / 1M land at 5.1‰ -> EV 20,400 + GS 4,080 = DKK 24,480)**: `propertyValDkk=5000000, landValDkk=1000000, municipalPromille=5.1, totalHousingTaxDkk=24480` (S1).
3. **Case 3 (At 2026 progression boundary DKK 11,258,750 -> B_prop 9,007,000 -> EV 45,935.70)**: `propertyValDkk=11258750, landValDkk=3000000, municipalPromille=5.1, evTaxDkk=45935.7, gsTaxDkk=12240, totalHousingTaxDkk=58175.7` (S2).
4. **Case 4 (High-value DKK 15M / 4M land at 6.0‰ -> EV 87,837.70 + GS 19,200 = DKK 107,037.70)**: `propertyValDkk=15000000, landValDkk=4000000, municipalPromille=6.0, evTaxDkk=87837.7, gsTaxDkk=19200, totalHousingTaxDkk=107037.7` (S1, S2).
5. **Case 5 (Zero land value DKK 2.5M -> EV 10,200, GS 0, total DKK 10,200)**: `propertyValDkk=2500000, landValDkk=0, municipalPromille=7.4, totalHousingTaxDkk=10200` (S1).

## 5. Uncertainties & Open Questions
- Runtime discrepancy (`MISMATCH`, `HIGH`): `calc.js` (`calculateEjendomsvaerdiskat`) matches 2026 *ejendomsværdiskat* across all 5 cases (`80%` base, `5.1‰/14‰`, `DKK 9,007,000` limit), but `calc.js`, `app.js`, and `index.html` completely omit municipal *grundskyld* (`landValDkk`, `municipalPromille`, `gsTaxDkk`), causing `totalHousingTaxDkk` to diverge on Cases 1–4.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Denmark 2026 Ejendomsværdiskat (80% base, 5.1‰/14‰ at DKK 9,007,000) and municipal Grundskyld across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B8 DK | `implementation-bug` | MISMATCH (HIGH): calc.js matches 2026 Ejendomsværdiskat on Cases 1-5, but completely omits municipal Grundskyld (diverging on Cases 1-4 totals). | S1, S2 |
