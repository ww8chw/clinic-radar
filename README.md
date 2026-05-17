# Clinic Radar

桃園市龜山區樂善二路503號 — 家醫科／婦產科／自費高端健檢／精神科 四科**季度更新**選址評估儀表板。

## 本機開發

```bash
npm install
npm test                                       # 跑所有單元測試（目前 44+ tests）

# 用 fixture 跑一次完整 pipeline → 產生 snapshot JSON
node -e "
import('./src/pipeline/run.js').then(async ({runPipeline}) => {
  const { readFileSync, writeFileSync, mkdirSync } = await import('fs');
  const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json','utf-8'));
  const result = runPipeline(inputs);
  mkdirSync('data/snapshots', { recursive: true });
  writeFileSync('data/snapshots/2025Q2.json', JSON.stringify(result, null, 2));
});
"

# Render snapshot → dist/index.html
node src/renderer/render.js data/snapshots/2025Q2.json dist
open dist/index.html   # macOS：瀏覽器開儀表板
```

## 架構

```
n8n Cloud（季排程 1/1 4/1 7/1 10/1 凌晨）
  └─ Fetch（政府開放資料 + Google Places）
  └─ Calculate（n8n Code node 跑 bundle.js）
  └─ Push → Google Sheets（歷史） + GitHub repo（data/snapshots/）
GitHub Actions
  └─ build-dist.yml: 偵測 snapshot push → render → commit dist/
  └─ pages.yml: dist/ 變動 → 部署 GitHub Pages
```

最終 URL：`https://<your-github-user>.github.io/clinic-radar/`

## 模組

```
src/
├── calculators/         # 純函數，可單測，n8n 與本機共用
│   ├── geo.js           # haversine、withinRadius
│   ├── constants.js     # 健保／自費／就醫率預設值
│   ├── tam.js           # 四科季 TAM
│   ├── competition.js   # 競品強度 + 市占率
│   ├── revenue.js       # 季營收 = 健保 + 自費
│   └── score.js         # 適配分 0–100 + light 紅黃綠
├── scrapers/            # CSV/JSON → 標準化物件
│   ├── _quarter.js      # 共用季度判斷
│   ├── moi_population.js
│   ├── nhi_facilities.js
│   ├── nhi_claims.js
│   ├── google_places.js
│   ├── tycg_births.js
│   ├── airport_mrt.js
│   ├── telecom.js
│   ├── moe_schools.js
│   ├── elderly_facilities.js
│   ├── moi_realestate.js
│   ├── tycg_invoice.js
│   ├── mol_labor.js
│   ├── dgbas_income.js
│   └── moea_hwa_ya.js
├── pipeline/
│   ├── derive.js        # 半徑篩選、人口聚合
│   ├── run.js           # runPipeline orchestrator
│   └── history.js       # 跨季時序聚合
└── renderer/
    ├── template.html    # Mustache 模板
    ├── render.js        # 渲染 + CLI
    └── assets/          # style.css, app.js（Leaflet 地圖）

n8n-workflows/
├── 01_quarterly_main.json     # 季抓 + 計算 + push
├── 02_telecom_import.json     # Drive trigger → 電信 CSV → Sheets
├── 03_alert_on_failure.json   # Error trigger → Email
└── code-snippets/bundle.js    # 給 n8n Code node 用（自動產生）

scripts/
└── bundle-for-n8n.js          # 把 src/ 打包成 bundle.js

.github/workflows/
├── build-dist.yml             # snapshot push → render → commit dist/
└── pages.yml                  # dist/ → GitHub Pages
```

## 部署設定（USER ACTION）

詳見：[docs/superpowers/specs/2026-05-16-clinic-radar-design.md](docs/superpowers/specs/2026-05-16-clinic-radar-design.md) §11 + [docs/superpowers/plans/2026-05-17-clinic-radar-implementation.md](docs/superpowers/plans/2026-05-17-clinic-radar-implementation.md) Phase 4。

簡述：

1. 建 GitHub repo（建議 private + GitHub Pro 才能用 private Pages）
2. `git remote add origin ...` + `git push -u origin main`
3. GitHub Settings → Pages → Source = GitHub Actions
4. n8n Cloud 匯入 `n8n-workflows/01_quarterly_main.json`：
   - 替換 `REPLACE_WITH_*` URL 為實際 data.gov.tw resource URL（見 [docs/data-sources.md](docs/data-sources.md)）
   - 執行 `node scripts/bundle-for-n8n.js`，把產出貼入 `Calculate Pipeline` Code node 頂部
   - 設定 credentials：Google Sheets OAuth、Google Places API key、GitHub PAT
   - 設定 env vars：`GOOGLE_PLACES_API_KEY` / `GITHUB_PAT` / `GITHUB_OWNER` / `GITHUB_REPO`
5. 匯入 `03_alert_on_failure.json`，並在主 workflow Settings 設為 Error workflow
6. 匯入 `02_telecom_import.json` 並設定 Drive folder（電信資料才用得到）
7. 取得電信基期 CSV（Vendor 詢價）→ 上傳 Drive

## 文件

- [Design Spec](docs/superpowers/specs/2026-05-16-clinic-radar-design.md)
- [Implementation Plan](docs/superpowers/plans/2026-05-17-clinic-radar-implementation.md)
- [Methodology](docs/methodology.md)
- [Data Sources](docs/data-sources.md)

## 開發狀態

| Phase | 狀態 |
|-------|------|
| 0 Foundation | ✅ |
| 1 Calculators (4) | ✅ |
| 2 Scrapers — core 6 | ✅ |
| 2.7 Scrapers — secondary 7 | ✅ (parsers + tests done; not yet wired into pipeline) |
| 3 Pipeline + Renderer + History | ✅ |
| 4 n8n + GitHub Pages | ⏳ user action (workflow JSON ready) |
| 5 Alert / Telecom / Docs / E2E | ✅ workflows + scrapers + docs done; live E2E needs Phase 4 |
