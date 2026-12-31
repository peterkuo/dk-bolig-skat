# HANDOFF — dk-bolig-skat

- **Status**: `PUBLISHED_UPGRADED_V1_2` (Published legacy repo upgraded to `calculator-kit v1.2`, pushed to `origin/main`)
- **Version**: `v002`
- **Updated**: `2026-12-31`
- **Shell**: `calculator-kit v1.1.0` / locked `v1.1.0-shell` (`SHELL_VERIFIED: true`, accent `#b91c1c` / `#fef2f2`, default lang `da`)
- **Law Spec**: `docs/LAW-SPEC.md` — `R0-VERIFIED` (`check-law-spec.mjs --require-r0-verified` PASS)
- **Statutory Fix (T1-URGENT #18)**: Added full 2026 municipal *grundskyld* (`landValDkk`, `municipalPromille` 0–30‰, 80% caution base, `gsTaxDkk`) alongside 2026 *ejendomsværdiskat* (80% caution base, 5.1‰ up to DKK 9,007,000 taxable base, 14.0‰ above) in exact BigInt øre with `HALF_UP` rounding.
- **Test Profile**: `tools/test-profile.json` (`R219 confirmed v002`)
- **Hard Gates**: All **8/8 PASS** via `run-all-gates.mjs dk-bolig-skat` (0 errors, 0 warnings, 34 independent hand-calculated Oracles, 6 R230 probes, CDP desktop/mobile/print `validMetrics: true`, `overflow: false`)
- **Independent Jury 2.2 Audit**: **96 / 100 PASS** (Round 1, 0 P0, 0 P1, 2 minor non-blocking P2 notes)
- **GitHub Repo**: `https://github.com/peterkuo/dk-bolig-skat` (`main` -> `https://peterkuo.github.io/dk-bolig-skat/`)
