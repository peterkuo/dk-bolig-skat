# DK Tinglysning & Boligskat (`dk-bolig-skat`)

Offline-first calculator for **Denmark home buying land registration duty (*Tinglysningsafgift*)** and **2024+ property value tax (*Ejendomsværdiskat*)**. Runs 100% locally in the browser with zero external requests or tracking in offline mode.

## Features

- **Tinglysningsafgift (Closing Duty)**:
  - **Skøde (Title Deed)**: DKK 1,850 fixed + 0.6% of purchase price, rounded up to the nearest DKK 100 (`ceilToNearest100DkkOre`). Includes an optional toggle for refinance / *andelsbolig* (no skøde).
  - **Pantebrev (Mortgage Deed)**: DKK 1,825 fixed + 1.45% (2025) or 1.25% (2026+, effective 1 Jan 2026), rounded up to the nearest DKK 100, with support for transferable existing mortgage duty credit (*afgiftspantebrev*).
- **2024+ Ejendomsværdiskat (Property Value Tax)**:
  - Applies the 20% *forsigtighedsprincip* (80% taxable basis of public property valuation).
  - Two-tier progressive calculation: **0.51%** up to the annual progression limit (DKK 9,200,000 in 2024–2025; DKK 9,007,000 in 2026) and **1.40%** above the limit, with annual and monthly equivalents.
- **Integer-øre precision**: All monetary math uses integer *øre* (1 DKK = 100 øre) with zero floating-point drift.
- **Share, Print & Export**: Privacy-preserving `#s=` URL fragment sharing, clipboard copy with offline `execCommand` fallback, clean A4 print stylesheet (`@media print`), and UTF-8 BOM CSV export with spreadsheet formula-injection protection.
- **Offline & Installable PWA**: Bilingual Danish (`da`) and English (`en`) Beta UI, single-file `offline.html` download, and Service Worker caching.

## Disclaimer

For local estimation and reference only; does not constitute official tax, legal, or financial advice. Always verify current rates and official assessments with **Skattestyrelsen / Vurderingsstyrelsen** ([skat.dk](https://skat.dk/borger/bolig-og-ejendomme)) and [tinglysning.dk](https://www.tinglysning.dk).

## Development & Verification

```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ..\webapp-kit\tools\stability-lint.mjs . --strict
node ..\webapp-kit\tools\stability-smoke.mjs .
```

## License

MIT License — see [LICENSE](./LICENSE).
