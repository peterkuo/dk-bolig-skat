# dk-bolig-skat — 協作與交接須知

- **語言規範**：AI 協作、交接與知識文件一律使用繁體中文（台灣）；公開 README、預設 HTML 與 GitHub About 使用英文。
- **地區分類**：**(A) 類硬法規地區限定**（`data-region="DK"`，僅適用丹麥 `Skattestyrelsen` / `Vurderingsstyrelsen` / `Tinglysningsretten` 規則）。
  - Beta 期（`v001 · Beta`）介面語系採雙語 `[da, en]`（`APP_LANGS = ['da', 'en']`），首選不支援時依 `languages.md` 嚴格回退 `en`；摘 `Beta` 轉正前須補齊全 18 語系 UI 與 `PERSONA-QA.md` 驗收。
  - `#language` 依 `R127` 收進「？」說明彈窗頂端，不在 `<header>` 常駐。
  - `tools/directory-names.json` 已填齊全部 18 語系簡短在地名稱並標示適用地區丹麥（DK）。
- **法規與計算約束（`R130` / `R132`）**：
  - `calc.js` 導出 `LAW_META`（`region: 'DK'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-01-01'`, `reviewDue: '2026-12-31'`）與 `isLawReviewDue()`（`Date.UTC` 比較）；逾期時頂端顯示低調黃色警示條並保持開放試算。
  - 所有金額一律以**整數 øre**（`1 DKK = 100 øre`）運算，杜絕浮點尾差；Tinglysningsafgift 變動稅率採純整數進位至最近 `100 DKK`（`ceilToNearest100DkkOre`）。
  - 2025 規則：Skøde `0.6% + 1,850 kr.`、Pantebrev `1.45% + 1,825 kr.`、Ejendomsværdiskat `0.51% / 1.4%`（80% 估值，門檻 `9,200,000 kr.`）；2026 規則（2026-01-01 起）：Pantebrev `1.25% + 1,825 kr.`、Ejendomsværdiskat 門檻 `9,007,000 kr.`。
- **導流與分享（`R110` / `R053`）**：
  - `#moreApps` 僅放置於「？」彈窗底部（`#feedback` 旁），不放主頁與 `<!-- web:install -->` 內。
  - `#shareBtn`（與手機 `#mobileShareBtn`）放於主頁結果高動機處，附帶 `#s=...` 隱私狀態連結與摘要文字。
- **獨立 Git 與交接**：本專案為獨立儲存庫（`main` 分支），開工與提交前請遵守 `webapp-kit/tools/lock.mjs` 取鎖規範與 `docs/HANDOFF.md`、`docs/KNOWLEDGE.md` 交接紀錄。
