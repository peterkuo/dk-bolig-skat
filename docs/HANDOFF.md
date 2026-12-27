# dk-bolig-skat 接手紀錄

## 版本與發布狀態

- **專案 Slug**：`dk-bolig-skat`
- **顯示名稱**：DK Tinglysning & Boligskat（丹麥買房登記費與房產稅）
- **版本**：`v001 · Beta`
- **地區分類**：**(A) 類硬法規地區限定**（`data-region="DK"`，Denmark）
- **法規年度**：`2025-2026`（`LAW_META.reviewDue = '2026-12-31'`，適用 `Skattestyrelsen` / `Vurderingsstyrelsen` / `Tinglysningsretten`）
- **發布狀態**：**已完成本機提交，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（尚無遠端倉，未執行 `gh repo create` 或 `git push`）。

## 硬防線與評審團 2.1 驗收結果

- `node tools/prepare-preview.mjs`：`Preview v001`（含 `offline.html` 一致）
- `node --test tools/verify.mjs`：**19 / 19 全數通過**（含 `LAW_META`、`Date.UTC` 跨年度檢測、`Tinglysningsafgift` 2025/2026 進位與抵減、`Ejendomsværdiskat` 0.51%/1.4% 80% 估值、雙語回退、`directory-names.json` 18 語、SW 與離線白名單）
- `node ..\webapp-kit\tools\stability-lint.mjs . --strict`：**PASS（0 error / 0 warn）**
- `node ..\webapp-kit\tools\stability-smoke.mjs dk-bolig-skat`：**PASS（8 / 8 關）**
- **無頭實機雙端量測**（Edge Headless，隔離上下文並設定 `Browser.setDownloadBehavior: deny`）：
  - 桌機 `1280×800`：`scrollHeight: 814`、`shRatio: 1.02`、`headerHeight: 44px`、`scrollWidth === clientWidth`（無水平溢位）
  - 手機 `390×844`：`headerHeight: 44px`（≤ 56px）、`scrollWidth: 390`、Tab 1 `shRatio: 1.24`、Tab 2 `shRatio: 1.74`
- **獨立唯讀「評審團 2.1」閉環分數**：**95 / 100（PASS，零 P0 / P1 / P2）**
  - 第 1 輪：93 / 100（零 P0/P1；回報 3 項 P2：桌機三欄小卡 `kr.` 折行、明細表硬編碼千分位與小數點、手機 `#mobileShareBtn` 雙行折行）
  - 第 2 輪（修繕後複驗）：**95 / 100（零 P0 / P1 / P2）**，合規底線燈號 R105 / R110 / R099 / R053 / R127 / R130 / R203 全數 PASS。

## 適用條件與待轉正事項

- **Beta 期雙語豁免**：UI 語系為 `APP_LANGS = ['da', 'en']`，首選不支援依 `languages.md` 嚴格回退 `en`；`#language` 已依 `R127` 收折於「？」彈窗頂端。
- **轉正式版前待辦**：依 `languages.md` 與 `PERSONA-QA.md` 補齊全 18 語系 UI 翻譯、實機 iPhone Safari / Android Chrome / iPad 安裝與 `window.print()` A4 實測，並摘除 `Beta` 標記。

## 公開清單 18 語系一句話自然簡介草稿（R040）

| 語系 | 公開短名（`directory-names.json`） | 一句話自然簡介草稿 |
| --- | --- | --- |
| `en` | DK Deed Duty & Property Tax | Calculate Denmark home-buying registration duty (Tinglysningsafgift) and 2024+ property value tax (Ejendomsværdiskat) offline. |
| `zh-TW` | 丹麥買房登記費與房產稅 | 離線試算丹麥買房過戶／貸款登記費（Tinglysningsafgift）與 2024+ 房產價值稅（Ejendomsværdiskat），僅適用丹麥。 |
| `zh-CN` | 丹麦买房登记费与房产税 | 离线试算丹麦买房过户与贷款登记费（Tinglysningsafgift）及 2024+ 房产价值税（Ejendomsværdiskat），仅适用丹麦。 |
| `ja` | デンマーク不動産登記税・固定資産税 | デンマークの不動産登記税（Tinglysningsafgift）と2024年以降の評価額ベース住宅税（Ejendomsværdiskat）をオフライン試算。 |
| `ko` | 덴마크 주택 등기세·보유세 | 덴마크 주택 매수 등기세(Tinglysningsafgift)와 2024+ 재산가치세(Ejendomsværdiskat)를 오프라인으로 계산합니다(덴마크 전용). |
| `es` | Registro e Impuesto Vivienda DK | Calcula sin conexión el impuesto registral de compra de vivienda (Tinglysningsafgift) e Ejendomsværdiskat 2024+ en Dinamarca. |
| `pt` | Registro e Imposto Imóvel DK | Calcule offline a taxa de registro imobiliário (Tinglysningsafgift) e o imposto predial 2024+ (Ejendomsværdiskat) da Dinamarca. |
| `fr` | Frais Notaire & Taxe Immo DK | Calculez hors ligne les droits d’enregistrement (Tinglysningsafgift) et la taxe foncière 2024+ (Ejendomsværdiskat) au Danemark. |
| `de` | DK Grundbuch- & Grundsteuer | Berechnen Sie dänische Eintragungsgebühren (Tinglysningsafgift) und die Immobiliensteuer 2024+ (Ejendomsværdiskat) offline. |
| `it` | Imposta Casa & Mutuo DK | Calcola offline l’imposta di registro immobiliare (Tinglysningsafgift) e la tassa sulla casa 2024+ (Ejendomsværdiskat) in Danimarca. |
| `ru` | Налог на жильё в Дании | Офлайн-расчёт датской пошлины за регистрацию сделки (Tinglysningsafgift) и налога на недвижимость 2024+ (Ejendomsværdiskat). |
| `tr` | DK Tapu ve Konut Vergisi | Danimarka konut alımı tapu harcı (Tinglysningsafgift) ve 2024+ emlak değer vergisini (Ejendomsværdiskat) çevrimdışı hesaplayın. |
| `ar` | رسوم التسجيل وضريبة السكن بالدنمارك | احسب دون إنترنت رسوم تسجيل العقار والرهن العقاري وضريبة قيمة المسكن 2024+ في الدنمارك. |
| `hi` | डेनमार्क आवास पंजीकरण व कर | डेनमार्क में घर खरीद पंजीकरण शुल्क (Tinglysningsafgift) और 2024+ संपत्ति मूल्य कर (Ejendomsværdiskat) की ऑफ़लाइन गणना करें। |
| `bn` | ডেনমার্ক বাড়ি নিবন্ধন ও কর | ডেনমার্কে বাড়ি কেনার নিবন্ধন শুল্ক (Tinglysningsafgift) এবং ২০২৪+ সম্পত্তি মূল্য কর (Ejendomsværdiskat) অফলাইনে হিসাব করুন। |
| `id` | Bea Balik Nama & Pajak Rumah DK | Hitung bea pendaftaran rumah & KPR (Tinglysningsafgift) serta pajak properti 2024+ (Ejendomsværdiskat) Denmark secara offline. |
| `vi` | Phí trước bạ & Thuế nhà Đan Mạch | Tính ngoại tuyến phí đăng ký sang tên, thế chấp (Tinglysningsafgift) và thuế nhà ở 2024+ (Ejendomsværdiskat) tại Đan Mạch. |
| `th` | ค่าจดทะเบียนและภาษีบ้านเดนมาร์ก | คำนวณค่าธรรมเนียมจดทะเบียนโอน-จำนอง (Tinglysningsafgift) และภาษีบ้าน 2024+ (Ejendomsværdiskat) ของเดนมาร์กแบบออฟไลน์ |

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T20:03:22.336Z
- **GitHub 儲存庫**：https://github.com/peterkuo/dk-bolig-skat（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/dk-bolig-skat/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs dk-bolig-skat --sync --queue` 投遞至 `webApps` 待合批收錄。
