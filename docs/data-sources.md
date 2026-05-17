# Data Sources

季更新自動抓取（Phase 4 n8n workflow `01_quarterly_main`），與一次性人工匯入（電信基期）。

## A. 自動季抓取

| # | 資料源 | 期望欄位 | 形式 | scraper | 更新公告 |
|---|--------|----------|------|---------|----------|
| 1 | 內政部戶政司：村里人口統計（依年齡層、性別） | 統計年月,縣市,鄉鎮市區,村里,戶數,人口數,0-4歲...100歲以上 | CSV | `src/scrapers/moi_population.js` | 月 |
| 2 | 衛福部健保署：特約醫事機構名錄 | 醫事機構代碼,醫事機構名稱,醫事機構種類,地址,電話,診療科別,經度,緯度 | CSV | `src/scrapers/nhi_facilities.js` | 月 |
| 3 | 衛福部健保署：特約機構申報案件數及金額 | 年月,醫事機構代碼,醫事機構名稱,申報案件數,申報點數,核定點數 | CSV | `src/scrapers/nhi_claims.js` | 月 |
| 4 | 桃園市民政局：戶政出生月統計 | 年月,鄉鎮市區,出生人數 | CSV | `src/scrapers/tycg_births.js` | 月 |
| 5 | 桃捷公司：A8 / A9 進出站人次 | 年月,站名,進站人次,出站人次 | CSV | `src/scrapers/airport_mrt.js` | 月 |
| 6 | Google Places API（Nearby Search + Place Details） | id, displayName, location, rating, userRatingCount, types, primaryType, businessStatus, formattedAddress | JSON | `src/scrapers/google_places.js` | 即時 |

**預估 Google API 季成本**：~NT$130（單一目標點，月成本均攤）。

### 加值資料源（已實作 scraper，pipeline 目前用預設值）

下列七個 scraper 已實作 + 單測，但尚未在 pipeline 中接入（pipeline 缺資料時自動用 `constants.js` 的預設值）：

| # | 資料源 | 用途 | scraper |
|---|--------|------|---------|
| 7  | 教育部學校基本資料 | 周邊國中小／高中位置 | `src/scrapers/moe_schools.js` |
| 8  | 衛福部長照機構名錄 | 65+ 需求 proxy | `src/scrapers/elderly_facilities.js` |
| 9  | 內政部不動產實價登錄 | 樂善里成交價／租金 | `src/scrapers/moi_realestate.js` |
| 10 | 財政部財政資料中心：龜山區發票統計 | 區域商業動能背景 | `src/scrapers/tycg_invoice.js` |
| 11 | 勞保局：勞保投保人數（行政區別） | 上班族口袋 | `src/scrapers/mol_labor.js` |
| 12 | 行政院主計處：家庭收支調查 | 平均所得校準 → `highIncomeRatio` | `src/scrapers/dgbas_income.js` |
| 13 | 工業局：華亞園區廠商員工數 | 健檢市場大型雇主 | `src/scrapers/moea_hwa_ya.js` |

## B. 一次性人工匯入

| # | 資料源 | 期望欄位 | 形式 | scraper | 更新方式 |
|---|--------|----------|------|---------|----------|
| 14 | 中華電信／遠傳／台哥大行動人流大數據 | 網格中心經度,網格中心緯度,日期類別,小時,年齡層,性別,人次 | CSV | `src/scrapers/telecom.js`（Phase 5.2 待實作） | 上傳到 Google Drive 指定資料夾，n8n `02_telecom_import` workflow 偵測後讀入 |

**預估一次性採購成本**：NT$10,000–30,000。Vendor 選擇待詢價。

## C. 抓取注意事項

1. **政府開放資料 URL 不固定**：data.gov.tw 的 CSV resource URL 偶爾改版。當 n8n workflow 失敗時優先檢查 URL 是否還活著。失敗回饋會由 `03_alert_on_failure` 透過 Email 通知。
2. **欄位異動**：若 CSV header 改名，scraper 會解析失敗。所有 scraper 都用 fixture 單測，加上整合測試（待補），確保 schema 變化能及早發現。
3. **編碼**：政府 CSV 偶見 Big5；n8n HTTP Request node 預期 UTF-8。若遇 Big5 → 抓取後先 iconv 轉碼。
4. **健保署敏感資料**：本專案只使用公開彙整統計，不接觸個人就診紀錄。
