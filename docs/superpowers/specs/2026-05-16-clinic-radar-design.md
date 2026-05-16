# Clinic Radar — 桃園市龜山區樂善二路503號 診所選址持續監測儀表板

**Spec date:** 2026-05-16
**Status:** Draft (pending user review)
**Author:** Brainstorming session

---

## 1. 目的

針對「桃園市龜山區樂善二路503號」這個既定地點，建立一個**季更新、永久上線的 HTML 儀表板**，協助使用者評估在此開設下列四種診所的可行性：

- 家醫科
- 婦產科
- 自費高端健檢中心
- 精神科

儀表板須提供至**可評估轉換率與營業額**的資料粒度，並標示推估的不確定性，避免過度信任點估值。

## 2. 範圍

### In Scope
- 單一地址（樂善二路503號）的多科別並列評估
- 公開政府開放資料的自動季抓取
- Google Places API 的競品評分與評論彙整
- 一次性購買的電信行動人流大數據（手動匯入）
- 四科 TAM、市占率、季營收的推估
- 雷達圖、地圖、時序圖、可調試算 slider 的互動式 HTML
- 季快照歷史保存與時序比較

### Out of Scope (MVP)
- 多候選地址（架構預留，MVP 不啟用）
- 電信人流的月或季訂閱（僅一次性基期）
- 即時人流（Google Popular Times 等違反 TOS 的爬蟲）
- 健保自費市場的私營資料庫（TGI 等）
- 後端 API / 使用者註冊登入

## 3. 整體架構

```
┌─────────────────────┐
│  n8n Cloud (季排程)  │
│  每年 1/1 4/1 7/1   │
│  10/1 凌晨觸發      │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────────┐
│  Fetch Stage（並行抓取）                │
│  ├─ 政府開放資料 13 個 source           │
│  ├─ Google Places API                   │
│  └─ Sheets 讀取電信基期（如有）         │
└──────────┬──────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────┐
│  Calculate Stage（n8n Code node, JS）   │
│  ├─ 地理篩選（haversine）               │
│  ├─ 各科 TAM                            │
│  ├─ 競品強度 → 市占率                   │
│  ├─ 季營收推估                          │
│  └─ 四科適配分                          │
└──────────┬──────────────────────────────┘
           │
           ├─→ Google Sheets（歷史快照、原始資料）
           │
           ▼
┌─────────────────────────────────────────┐
│  Render Stage                           │
│  ├─ Mustache template 注入 data.json    │
│  └─ Push 到 GitHub repo（main 分支）    │
└──────────┬──────────────────────────────┘
           │
           ▼
    GitHub Pages 自動部署
    https://<user>.github.io/clinic-radar/
```

**運作週期**：n8n 季排程觸發 → 抓資料 → 算分 → 寫 Sheets → 重生 HTML → 推 GitHub → Pages 自動更新。

### 環境
- **執行平台**：n8n Cloud（已配置，instance `https://ww8chw.app.n8n.cloud`）
- **資料倉儲**：Google Sheets
- **靜態主機**：GitHub Pages
- **失敗通知**：Email（n8n 既有 SMTP/Gmail credential）

## 4. 資料源

### 4.1 自動季抓取（n8n 排程）

| # | 資料源 | 用途 | 取得方式 |
|---|--------|------|----------|
| 1 | 內政部戶政司：村里人口分齡 | 服務範圍人口基數 | CSV 下載 |
| 2 | 健保署：特約醫事機構名錄 | 周邊診所數、科別 | CSV 下載 |
| 3 | 健保署：特約機構申報案件數及金額 | 競品季健保營收 | CSV 下載 |
| 4 | 衛福部統計處：門急住診人次（分科） | 各科季就診率基準 | CSV 下載 |
| 5 | 桃園市民政局：戶政出生月統計 | 婦產科 TAM | CSV / 開放 API |
| 6 | 勞保局：勞保投保人數（行政區別） | 上班族口袋 | CSV 下載 |
| 7 | 主計處：家庭收支調查 | 平均所得、醫療支出 | CSV（年） |
| 8 | 工業局：華亞園區廠商員工數 | 健檢市場 | 網頁 scrape |
| 9 | 桃捷公司：A8/A9 月進出站人次 | 通勤動線 | CSV 下載 |
| 10 | 財政部：龜山區發票統計 | 區域商業動能 | CSV 下載 |
| 11 | 內政部不動產實價登錄 | 樂善里成交價/租金 | CSV 下載（季） |
| 12 | 教育部學校基本資料 | 周邊學校位置 | CSV 下載 |
| 13 | 衛福部長照機構名錄 | 65+ 需求 proxy | CSV 下載 |
| 14 | Google Geocoding API | 地址→經緯度（一次） | API |
| 15 | Google Places Nearby + Details | POI、競品評分/評論 | API |

**Google API 季成本估算**：~NT$130/季（年 NT$520）。

### 4.2 一次性人工匯入

| # | 資料源 | 格式 | 更新方式 |
|---|--------|------|----------|
| 16 | 中華電信／遠傳行動人流大數據 | CSV（基期一個月，50m 網格 × 小時 × 分齡 × 性別） | 手動上傳到 Google Drive 指定資料夾，n8n 偵測檔案後讀入 |

**電信資料用途**：
- 取得「真實經過 503 號方圓 500m / 1km / 3km / 10km 的獨立訪客數」
- 分齡、分時段、平日 vs 假日
- 之後每季用免費資料的成長因子（A8/A9 站量、戶籍人口變化）外推

**預估一次性成本**：NT$10,000–30,000。

## 5. 服務半徑（依科別）

| 科別 | 半徑 | 理由 |
|------|------|------|
| 家醫科 | 1 km | 步行 / 短程機車就診 |
| 婦產科 | 3 km | 願意跑遠看穩定醫師 |
| 精神科 | 3 km | 穩定回診距離 |
| 自費高端健檢 | 10 km | 願意跨區的高端市場 |

## 6. 評分與營收推估邏輯

### 6.1 各科 TAM（季尺度）

| 科別 | TAM 公式 |
|------|----------|
| 家醫科 | 範圍內人口 × 全民健保家醫科年就醫次數 ÷ 4 |
| 婦產科 | (範圍內 20-44 女性 × 婦科年就醫率) + (上一季出生數 × 產後追蹤倍數) |
| 自費高端健檢 | 範圍內 35-65 歲 × 高所得占比 × 年健檢滲透率 ÷ 4 |
| 精神科 | 範圍內 18+ × 精神科年就醫率 ÷ 4 |

### 6.2 競爭強度

對範圍內每家同科別診所：
```
競品強度 = (健保署季申報金額 × 0.6) + (Google評分 × 評論數 × 0.4)
```
- 前者代表健保市場實收
- 後者代表自費市場聲量

### 6.3 市占率推估

```
本診所市占率 = 預期本診所強度 / (Σ 所有競品強度 + 預期本診所強度)
預期本診所強度 = 該區同科別中位數 × 0.7
```
保守係數 0.7 反映新開診所第一年的弱勢。

### 6.4 季營收

```
季病人數 = TAM × 市占率
季健保營收 = 季病人數 × 該科平均健保單件申報金額
季自費營收 = 季病人數 × 自費就診比例 × 平均自費單價
季總營收 = 季健保營收 + 季自費營收
```

**自費預設值（HTML 上 slider 可調）**：

| 科別 | 自費比例 | 平均自費單價 |
|------|----------|--------------|
| 家醫科 | 20% | NT$1,500 |
| 婦產科 | 30% | NT$2,500 |
| 高端健檢 | 100% | NT$15,000 |
| 精神科 | 40% | NT$2,000 |

### 6.5 適配分（0–100，每科獨立）

```
適配分 = 0.35 × TAM_normalized
       + 0.25 × (1 - 競爭飽和度)
       + 0.20 × 購買力指數
       + 0.10 × 交通可及性
       + 0.10 × 趨勢動能
```

燈號：≥70 🟢、50–69 🟡、<50 🔴。

### 6.6 不確定性

每個推估值附信心區間，基於：
- 電信人流抽樣誤差
- 公開資料延遲（最新發布 vs 當前實況）
- 外推因子的滾動誤差

Dashboard 圖表用灰色帶呈現上下界。

## 7. Dashboard 頁面結構

### 7.1 站點結構

```
https://<user>.github.io/clinic-radar/
├── index.html          ← 主頁（最新季快照）
├── q/2026Q2.html       ← 每季歷史快照頁
├── q/2026Q3.html
├── assets/
│   ├── data.json       ← 當季完整資料
│   └── history.json    ← 累積歷史時序
└── about.html          ← 方法論說明
```

### 7.2 主頁區塊

1. **標題列**：地址、最後更新季、下次更新日期
2. **一眼總覽**：四科燈號 + 季營收推估卡片
3. **地圖視圖**：Leaflet，中心點、多圈半徑、診所 pins、雇主/學校標記
4. **人流組成**：分齡長條圖、平日假日 × 日夜熱力圖、信心區間
5. **各科詳情**（四個可摺疊 section）：TAM 算式、競爭密度、營收 slider、雷達圖
6. **季度趨勢**：四科適配分時序、人口/出生/捷運/競品數時序
7. **方法論與限制**：誤差、資料延遲、電信基期年月

### 7.3 互動

- 自費比例 / 自費單價 / 市占率假設 slider → 即時重算營收
- 半徑切換：1km / 3km / 10km / 自訂
- 歷史季 dropdown
- 圖表 PNG 匯出

### 7.4 技術選用

- 純靜態 HTML（n8n template 渲染後 push）
- Chart.js（圖表）
- Leaflet（地圖）
- Alpine.js（slider 互動）
- 無後端，所有資料嵌在 `data.json` 一次載入
- RWD 適配手機

## 8. 模組切分

```
clinic-radar/
├── n8n-workflows/
│   ├── 01_quarterly_main.json       ← 主工作流
│   ├── 02_telecom_import.json       ← 電信 CSV 手動匯入
│   └── 03_alert_on_failure.json     ← Email 失敗通知
│
├── scrapers/                         ← Code node 用，JS 純函數
│   ├── moi_population.js
│   ├── nhi_facilities.js
│   ├── nhi_claims.js
│   ├── moe_schools.js
│   ├── tycg_births.js
│   ├── airport_mrt.js
│   ├── google_places.js
│   └── ...
│
├── calculators/                      ← 純函數
│   ├── geo.js                       ← haversine、半徑篩選
│   ├── tam.js                       ← 四科 TAM
│   ├── competition.js               ← 市占率
│   ├── revenue.js                   ← 營收
│   └── score.js                     ← 適配分
│
├── renderer/
│   ├── template.html                ← Mustache template
│   ├── render.js                    ← data.json → HTML
│   └── assets/{chart,leaflet,alpine}.js
│
├── data/
│   ├── snapshots/2026Q2.json
│   └── history.json
│
├── tests/
│   ├── fixtures/
│   ├── calculators.test.js
│   └── e2e.test.js
│
└── docs/
    ├── superpowers/specs/2026-05-16-clinic-radar-design.md
    ├── methodology.md
    └── data-sources.md
```

每個 calculator 是純函數 → 容易單測，與 n8n 解耦。

## 9. 錯誤處理

| 失敗類型 | 處理方式 |
|----------|----------|
| 政府 CSV 404 / 格式變更 | 使用上一季快取 + dashboard 標「⚠ 此資料源使用上季資料」 |
| Google API 限額 / 失敗 | 重試 3 次（指數退避）；仍失敗則跳過 POI 更新、保留舊值 |
| 電信 CSV 未上傳 | 跳過電信派生指標，顯示「⚠ 電信基期已過 N 季，建議刷新」 |
| n8n workflow 整體失敗 | `03_alert_on_failure.json` 觸發 Email 通知 |
| HTML push 失敗 | n8n 重試；保留本季 data.json 在 Sheets，下次手動 trigger |

## 10. 測試策略

| 層級 | 範圍 | 工具 |
|------|------|------|
| 單元測試 | calculators/ 純函數 | Jest 或 node:test |
| 整合測試 | scrapers/ 對 fixture CSV 解析、欄位映射 | Jest |
| Dry-run | n8n workflow 用 fixture 全跑，不寫 Sheets、不 push | n8n Manual Execution |
| 視覺驗證 | renderer 用固定 sample 產 HTML | 人工 + screenshot diff（選用） |

## 11. 安全與隱私

- 所有 API key（Google、GitHub PAT）放 n8n credentials，**不寫進 workflow JSON**
- 電信原始 CSV 不上 GitHub，只把彙整後指標 push（隱私合規）
- GitHub repo 設 **private**（避免競爭者看到），用 GitHub Pages "Source: private repo"（需 Pro）
  - 若不付 Pro：repo 公開但 data 抽掉精準金額，顯示區間

## 12. 後續擴充預留

- **多候選地址**：data.json 改成 array of locations，dashboard 加 location 切換器
- **電信季訂閱升級**：scrapers 加新 module，不影響其他邏輯
- **新科別**：calculators/tam.js + score.js 加新權重檔即可
- **API 化**：data.json 已是 JSON，未來可改放 R2 / S3 給其他工具使用

## 13. 推估範例（家醫科示意）

```
範圍 1 km 內人口：12,000 人
全民健保家醫科年就醫次數：2.4 次/人
季 TAM = 12,000 × 2.4 ÷ 4 = 7,200 人次

範圍內同科診所 5 家，季申報金額中位數 NT$80 萬
本診所預期強度 = 80 萬 × 0.7 = 56 萬
五家強度合計 = 400 萬
本診所市占率 = 56 / (400 + 56) ≈ 12.3%

季病人數 = 7,200 × 12.3% ≈ 886 人次
季健保營收 = 886 × NT$420 ≈ NT$372,120
季自費營收 = 886 × 20% × NT$1,500 ≈ NT$265,800
季總營收推估 ≈ NT$637,920 (±25%)
```

## 14. 開放議題（待實作前確認）

- GitHub repo 要 public 還是付費 private + GitHub Pages
- 電信基期 vendor 選擇（中華電信 vs 遠傳 vs 台哥大）— 待實際詢價後決定
- n8n Email 通知收件人地址確認
- 自費單價預設值是否要再做產業調研校準
