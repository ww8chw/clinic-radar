# Clinic Radar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立桃園市龜山區樂善二路503號的診所選址季更新儀表板，自動抓取政府開放資料 + Google Places API，計算四科 TAM/市占/營收/適配分，產生靜態 HTML 站發佈到 GitHub Pages。

**Architecture:** Node.js 純函數模組（scrapers / calculators / renderer）+ n8n Cloud 季排程編排。所有計算邏輯與 n8n 解耦，本機可單測；n8n 只負責排程、抓取、寫 Sheets、push GitHub。

**Tech Stack:** Node.js 20 LTS、Jest（測試）、Mustache（HTML 模板）、Chart.js、Leaflet、Alpine.js（前端）、n8n Cloud、Google Sheets、GitHub Pages。

**Spec:** [docs/superpowers/specs/2026-05-16-clinic-radar-design.md](../specs/2026-05-16-clinic-radar-design.md)

**Target location:** 桃園市龜山區樂善二路503號（lat/lng 後續 geocode 取得）。

---

## Phase 0 — Foundation

### Task 0.1: 專案初始化

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `README.md`
- Create: `jest.config.js`

- [ ] **Step 1: 建立 package.json**

```bash
cd /Users/chenhungwen/Claude/人流預測
cat > package.json <<'EOF'
{
  "name": "clinic-radar",
  "version": "0.1.0",
  "description": "桃園市龜山區樂善二路503號 診所選址季更新儀表板",
  "type": "module",
  "scripts": {
    "test": "node --experimental-vm-modules node_modules/.bin/jest",
    "pipeline": "node src/pipeline.js",
    "render": "node src/renderer/render.js"
  },
  "engines": { "node": ">=20" },
  "dependencies": {
    "mustache": "^4.2.0",
    "csv-parse": "^5.5.6",
    "node-fetch": "^3.3.2"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
EOF
npm install
```

- [ ] **Step 2: 建立 .gitignore**

```bash
cat > .gitignore <<'EOF'
node_modules/
data/raw/
data/telecom/
.env
*.log
.DS_Store
EOF
```

- [ ] **Step 3: 建立 jest.config.js**

```bash
cat > jest.config.js <<'EOF'
export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['**/tests/**/*.test.js']
};
EOF
```

- [ ] **Step 4: 建立目錄骨架**

```bash
mkdir -p src/scrapers src/calculators src/renderer/assets src/pipeline \
         tests/fixtures tests/scrapers tests/calculators \
         data/snapshots data/raw data/telecom \
         n8n-workflows docs/methodology
```

- [ ] **Step 5: README 占位**

```bash
cat > README.md <<'EOF'
# Clinic Radar

桃園市龜山區樂善二路503號 多科別診所選址季更新儀表板。

詳見：[Design Spec](docs/superpowers/specs/2026-05-16-clinic-radar-design.md)
EOF
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold project (Phase 0.1)"
```

---

### Task 0.2: geo.js — haversine 與半徑篩選

**Files:**
- Create: `src/calculators/geo.js`
- Test: `tests/calculators/geo.test.js`

- [ ] **Step 1: 寫失敗測試**

```javascript
// tests/calculators/geo.test.js
import { haversineKm, withinRadius } from '../../src/calculators/geo.js';

describe('haversineKm', () => {
  test('returns 0 for same point', () => {
    expect(haversineKm({lat:25, lng:121}, {lat:25, lng:121})).toBeCloseTo(0, 5);
  });

  test('Taipei101 to 樂善二路503號 約 25 km', () => {
    const taipei101 = { lat: 25.0330, lng: 121.5645 };
    const target    = { lat: 25.0586, lng: 121.3636 };
    const d = haversineKm(taipei101, target);
    expect(d).toBeGreaterThan(20);
    expect(d).toBeLessThan(25);
  });
});

describe('withinRadius', () => {
  test('filters points by radius', () => {
    const center = { lat: 25.0586, lng: 121.3636 };
    const points = [
      { name: 'A', lat: 25.059, lng: 121.364 },   // ~0.1 km
      { name: 'B', lat: 25.10,  lng: 121.40 },    // ~5 km
      { name: 'C', lat: 25.30,  lng: 121.60 },    // ~35 km
    ];
    expect(withinRadius(center, points, 1).map(p => p.name)).toEqual(['A']);
    expect(withinRadius(center, points, 10).map(p => p.name)).toEqual(['A','B']);
  });
});
```

- [ ] **Step 2: 跑測試確認 fail**

Run: `npm test -- tests/calculators/geo.test.js`
Expected: FAIL — `Cannot find module '../../src/calculators/geo.js'`

- [ ] **Step 3: 實作 geo.js**

```javascript
// src/calculators/geo.js
const R = 6371; // 地球半徑 km

export function haversineKm(a, b) {
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function withinRadius(center, points, radiusKm) {
  return points
    .map(p => ({ ...p, distanceKm: haversineKm(center, p) }))
    .filter(p => p.distanceKm <= radiusKm);
}
```

- [ ] **Step 4: 跑測試確認通過**

Run: `npm test -- tests/calculators/geo.test.js`
Expected: PASS — 2 test suites, 3 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/geo.js tests/calculators/geo.test.js
git commit -m "feat(geo): haversine and withinRadius (Phase 0.2)"
```

---

## Phase 1 — Pure Calculators

### Task 1.1: tam.js — 四科 TAM 公式

**Files:**
- Create: `src/calculators/tam.js`
- Create: `src/calculators/constants.js`
- Test: `tests/calculators/tam.test.js`

- [ ] **Step 1: 建立常數檔（基準率）**

```javascript
// src/calculators/constants.js
// 資料來源：健保署統計年報、衛福部統計處（年度均值）
export const ANNUAL_VISIT_RATE = {
  family_medicine: 2.4,    // 家醫科 每人年就醫次數
  obstetrics: 0.8,         // 婦產科 每 20-44 歲女性年就醫次數
  psychiatry: 0.35,        // 精神科 每 18+ 年就醫次數
  health_screening: 0.12,  // 高端健檢 每 35-65 歲 + 高所得族群年滲透率
};

export const POSTPARTUM_FOLLOWUP = 6;  // 每名新生兒的產後追蹤次數
export const HIGH_INCOME_RATIO_DEFAULT = 0.25;  // 高所得占比（家庭收支調查校準後可覆蓋）

export const AVG_NHI_CLAIM_PER_VISIT = {
  family_medicine: 420,
  obstetrics: 680,
  psychiatry: 950,
  health_screening: 0,   // 自費，無健保
};

export const SELF_PAY_DEFAULTS = {
  family_medicine: { ratio: 0.20, price: 1500 },
  obstetrics:      { ratio: 0.30, price: 2500 },
  health_screening:{ ratio: 1.00, price: 15000 },
  psychiatry:      { ratio: 0.40, price: 2000 },
};
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/calculators/tam.test.js
import { quarterlyTam } from '../../src/calculators/tam.js';

const baseInput = {
  populationByAge: { '0-14': 1500, '15-19': 700, '20-44': 5000, '45-64': 3000, '65+': 1800 },
  femalePopulationByAge: { '20-44': 2400 },
  recentQuarterBirths: 30,
  highIncomeRatio: 0.25,
};

describe('quarterlyTam', () => {
  test('family_medicine = total_pop × rate ÷ 4', () => {
    const total = 1500+700+5000+3000+1800; // 12000
    expect(quarterlyTam('family_medicine', baseInput))
      .toBeCloseTo(total * 2.4 / 4, 0);
  });

  test('obstetrics = female 20-44 × rate ÷ 4 + births × 6', () => {
    const expected = 2400 * 0.8 / 4 + 30 * 6;
    expect(quarterlyTam('obstetrics', baseInput)).toBeCloseTo(expected, 0);
  });

  test('psychiatry uses 18+ population', () => {
    const adults = 5000 + 3000 + 1800; // 9800（15-19 不算成人）
    expect(quarterlyTam('psychiatry', baseInput))
      .toBeCloseTo(adults * 0.35 / 4, 0);
  });

  test('health_screening uses 35-65 × high income ratio', () => {
    // 簡化：以 45-64 + 部分 20-44 推估 35-65（用係數 0.6）
    const target = 3000 + 5000*0.4; // 5000
    const expected = target * 0.25 * 0.12 / 4;
    expect(quarterlyTam('health_screening', baseInput)).toBeCloseTo(expected, 0);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/calculators/tam.test.js`
Expected: FAIL — module not found.

- [ ] **Step 4: 實作 tam.js**

```javascript
// src/calculators/tam.js
import { ANNUAL_VISIT_RATE, POSTPARTUM_FOLLOWUP } from './constants.js';

function sumPop(pop) {
  return Object.values(pop).reduce((a,b) => a+b, 0);
}

export function quarterlyTam(specialty, input) {
  const {
    populationByAge,
    femalePopulationByAge,
    recentQuarterBirths,
    highIncomeRatio,
  } = input;

  switch (specialty) {
    case 'family_medicine':
      return sumPop(populationByAge) * ANNUAL_VISIT_RATE.family_medicine / 4;

    case 'obstetrics': {
      const women = femalePopulationByAge['20-44'] ?? 0;
      return women * ANNUAL_VISIT_RATE.obstetrics / 4
        + recentQuarterBirths * POSTPARTUM_FOLLOWUP;
    }

    case 'psychiatry': {
      const adults =
        (populationByAge['20-44'] ?? 0)
        + (populationByAge['45-64'] ?? 0)
        + (populationByAge['65+'] ?? 0);
      return adults * ANNUAL_VISIT_RATE.psychiatry / 4;
    }

    case 'health_screening': {
      // 35-65 用 45-64 全部 + 20-44 的 40%（近似 35-44）
      const target = (populationByAge['45-64'] ?? 0)
        + (populationByAge['20-44'] ?? 0) * 0.4;
      return target * highIncomeRatio * ANNUAL_VISIT_RATE.health_screening / 4;
    }

    default:
      throw new Error(`Unknown specialty: ${specialty}`);
  }
}
```

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/calculators/tam.test.js`
Expected: PASS — 4 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/calculators/tam.js src/calculators/constants.js tests/calculators/tam.test.js
git commit -m "feat(tam): 4 specialties quarterly TAM (Phase 1.1)"
```

---

### Task 1.2: competition.js — 競品強度與市占率

**Files:**
- Create: `src/calculators/competition.js`
- Test: `tests/calculators/competition.test.js`

- [ ] **Step 1: 寫失敗測試**

```javascript
// tests/calculators/competition.test.js
import { competitorStrength, expectedMarketShare } from '../../src/calculators/competition.js';

describe('competitorStrength', () => {
  test('weighted blend of NHI claim and Google signal', () => {
    const c = { quarterlyNhiClaim: 1_000_000, googleRating: 4.5, googleReviewCount: 100 };
    // 1_000_000 × 0.6 + (4.5 × 100) × 0.4 = 600000 + 180
    expect(competitorStrength(c)).toBeCloseTo(600180, 0);
  });

  test('missing google fields treated as 0', () => {
    const c = { quarterlyNhiClaim: 500_000 };
    expect(competitorStrength(c)).toBeCloseTo(300_000, 0);
  });
});

describe('expectedMarketShare', () => {
  test('new clinic with median × 0.7 share calc', () => {
    const competitors = [
      { quarterlyNhiClaim: 1_000_000, googleRating: 4, googleReviewCount: 50 },
      { quarterlyNhiClaim: 800_000,   googleRating: 5, googleReviewCount: 80 },
      { quarterlyNhiClaim: 600_000,   googleRating: 3, googleReviewCount: 20 },
    ];
    const result = expectedMarketShare(competitors);
    expect(result.share).toBeGreaterThan(0);
    expect(result.share).toBeLessThan(1);
    expect(result.medianStrength).toBeGreaterThan(0);
  });

  test('empty competitors → share = 1', () => {
    expect(expectedMarketShare([]).share).toBe(1);
  });
});
```

- [ ] **Step 2: 跑測試確認 fail**

Run: `npm test -- tests/calculators/competition.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: 實作 competition.js**

```javascript
// src/calculators/competition.js
const NEW_CLINIC_DISCOUNT = 0.7;  // spec §6.3

export function competitorStrength(c) {
  const nhi = (c.quarterlyNhiClaim ?? 0) * 0.6;
  const google = ((c.googleRating ?? 0) * (c.googleReviewCount ?? 0)) * 0.4;
  return nhi + google;
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a,b) => a-b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid-1] + s[mid]) / 2;
}

export function expectedMarketShare(competitors) {
  if (competitors.length === 0) {
    return { share: 1, medianStrength: 0, totalStrength: 0, ownStrength: 0 };
  }
  const strengths = competitors.map(competitorStrength);
  const med = median(strengths);
  const own = med * NEW_CLINIC_DISCOUNT;
  const total = strengths.reduce((a,b) => a+b, 0);
  const share = own / (total + own);
  return { share, medianStrength: med, totalStrength: total, ownStrength: own };
}
```

- [ ] **Step 4: 跑測試確認通過**

Run: `npm test -- tests/calculators/competition.test.js`
Expected: PASS — 4 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/competition.js tests/calculators/competition.test.js
git commit -m "feat(competition): market share estimator (Phase 1.2)"
```

---

### Task 1.3: revenue.js — 季營收推估

**Files:**
- Create: `src/calculators/revenue.js`
- Test: `tests/calculators/revenue.test.js`

- [ ] **Step 1: 寫失敗測試**

```javascript
// tests/calculators/revenue.test.js
import { quarterlyRevenue } from '../../src/calculators/revenue.js';

describe('quarterlyRevenue', () => {
  test('family_medicine with defaults', () => {
    // 1000 人次 × NT$420 健保 + 1000 × 0.20 × NT$1500 自費 = 420000 + 300000
    const r = quarterlyRevenue('family_medicine', { patients: 1000 });
    expect(r.nhi).toBeCloseTo(420000, 0);
    expect(r.selfPay).toBeCloseTo(300000, 0);
    expect(r.total).toBeCloseTo(720000, 0);
  });

  test('health_screening is pure self-pay', () => {
    const r = quarterlyRevenue('health_screening', { patients: 50 });
    expect(r.nhi).toBe(0);
    expect(r.selfPay).toBeCloseTo(50 * 1.0 * 15000, 0);
  });

  test('overrides allow custom self-pay ratio/price', () => {
    const r = quarterlyRevenue('family_medicine', {
      patients: 1000,
      selfPayRatio: 0.5,
      selfPayPrice: 2000,
    });
    expect(r.selfPay).toBeCloseTo(1000 * 0.5 * 2000, 0);
  });
});
```

- [ ] **Step 2: 跑測試確認 fail**

Run: `npm test -- tests/calculators/revenue.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: 實作 revenue.js**

```javascript
// src/calculators/revenue.js
import { AVG_NHI_CLAIM_PER_VISIT, SELF_PAY_DEFAULTS } from './constants.js';

export function quarterlyRevenue(specialty, { patients, selfPayRatio, selfPayPrice }) {
  const nhiPerVisit = AVG_NHI_CLAIM_PER_VISIT[specialty] ?? 0;
  const defaults = SELF_PAY_DEFAULTS[specialty] ?? { ratio: 0, price: 0 };
  const ratio = selfPayRatio ?? defaults.ratio;
  const price = selfPayPrice ?? defaults.price;

  const nhi = patients * nhiPerVisit;
  const selfPay = patients * ratio * price;
  return { nhi, selfPay, total: nhi + selfPay };
}
```

- [ ] **Step 4: 跑測試確認通過**

Run: `npm test -- tests/calculators/revenue.test.js`
Expected: PASS — 3 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/revenue.js tests/calculators/revenue.test.js
git commit -m "feat(revenue): quarterly revenue estimator (Phase 1.3)"
```

---

### Task 1.4: score.js — 適配分加權

**Files:**
- Create: `src/calculators/score.js`
- Test: `tests/calculators/score.test.js`

- [ ] **Step 1: 寫失敗測試**

```javascript
// tests/calculators/score.test.js
import { fitScore, lightFromScore } from '../../src/calculators/score.js';

describe('fitScore', () => {
  test('all 1.0 inputs → 100', () => {
    const s = fitScore({
      tamNormalized: 1,
      competitionSaturation: 0,   // (1 - 0) = 1
      purchasingPower: 1,
      transitAccess: 1,
      trendMomentum: 1,
    });
    expect(s).toBeCloseTo(100, 5);
  });

  test('weighted sum', () => {
    const s = fitScore({
      tamNormalized: 0.5,
      competitionSaturation: 0.5,
      purchasingPower: 0.5,
      transitAccess: 0.5,
      trendMomentum: 0.5,
    });
    // 0.35×0.5 + 0.25×0.5 + 0.20×0.5 + 0.10×0.5 + 0.10×0.5 = 0.5 → 50
    expect(s).toBeCloseTo(50, 5);
  });

  test('clamps to 0..100', () => {
    expect(fitScore({ tamNormalized: 2, competitionSaturation: -1, purchasingPower: 1.5, transitAccess: 1, trendMomentum: 1 })).toBeLessThanOrEqual(100);
  });
});

describe('lightFromScore', () => {
  test('green >= 70', () => expect(lightFromScore(70)).toBe('green'));
  test('yellow 50-69', () => expect(lightFromScore(65)).toBe('yellow'));
  test('red < 50', () => expect(lightFromScore(49)).toBe('red'));
});
```

- [ ] **Step 2: 跑測試確認 fail**

Run: `npm test -- tests/calculators/score.test.js`
Expected: FAIL — module not found.

- [ ] **Step 3: 實作 score.js**

```javascript
// src/calculators/score.js
const WEIGHTS = {
  tamNormalized: 0.35,
  competitionSaturation: 0.25,   // 注意：實際分數 = 1 - 飽和度
  purchasingPower: 0.20,
  transitAccess: 0.10,
  trendMomentum: 0.10,
};

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function fitScore(inputs) {
  const score =
    WEIGHTS.tamNormalized * clamp(inputs.tamNormalized, 0, 1)
    + WEIGHTS.competitionSaturation * clamp(1 - inputs.competitionSaturation, 0, 1)
    + WEIGHTS.purchasingPower * clamp(inputs.purchasingPower, 0, 1)
    + WEIGHTS.transitAccess * clamp(inputs.transitAccess, 0, 1)
    + WEIGHTS.trendMomentum * clamp(inputs.trendMomentum, 0, 1);
  return clamp(score * 100, 0, 100);
}

export function lightFromScore(score) {
  if (score >= 70) return 'green';
  if (score >= 50) return 'yellow';
  return 'red';
}
```

- [ ] **Step 4: 跑測試確認通過**

Run: `npm test -- tests/calculators/score.test.js`
Expected: PASS — 6 tests passed.

- [ ] **Step 5: Commit**

```bash
git add src/calculators/score.js tests/calculators/score.test.js
git commit -m "feat(score): fit score and light indicator (Phase 1.4)"
```

---

## Phase 2 — Scrapers (公開資料解析器)

每個 scraper 都是純函數，輸入字串 CSV / JSON，輸出 normalized object。不執行 HTTP — 抓取交給 n8n HTTP Request node。Pipeline 與測試都用 fixture 字串。

### Task 2.1: scrapers/moi_population.js — 內政部戶政司

**Files:**
- Create: `tests/fixtures/moi_population_sample.csv`
- Create: `src/scrapers/moi_population.js`
- Test: `tests/scrapers/moi_population.test.js`

- [ ] **Step 1: 建立 fixture**

```bash
cat > tests/fixtures/moi_population_sample.csv <<'EOF'
統計年月,縣市,鄉鎮市區,村里,戶數,人口數,0-4歲,5-9歲,10-14歲,15-19歲,20-24歲,25-29歲,30-34歲,35-39歲,40-44歲,45-49歲,50-54歲,55-59歲,60-64歲,65-69歲,70-74歲,75-79歲,80-84歲,85-89歲,90-94歲,95-99歲,100歲以上
202504,桃園市,龜山區,樂善里,3200,11800,300,450,520,610,580,720,900,950,810,780,690,650,520,420,310,180,90,40,15,3,2
202504,桃園市,龜山區,華亞里,2500,8800,250,380,400,500,520,650,720,700,580,560,500,440,380,300,220,130,60,20,8,2,0
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/moi_population.test.js
import { readFileSync } from 'fs';
import { parseMoiPopulation, aggregateByAgeBuckets } from '../../src/scrapers/moi_population.js';

const sample = readFileSync('tests/fixtures/moi_population_sample.csv', 'utf-8');

describe('parseMoiPopulation', () => {
  test('returns village-level records', () => {
    const rows = parseMoiPopulation(sample);
    expect(rows.length).toBe(2);
    expect(rows[0].village).toBe('樂善里');
    expect(rows[0].households).toBe(3200);
    expect(rows[0].population).toBe(11800);
  });

  test('preserves age columns', () => {
    const rows = parseMoiPopulation(sample);
    expect(rows[0].ageColumns['0-4歲']).toBe(300);
    expect(rows[0].ageColumns['65-69歲']).toBe(310);
  });
});

describe('aggregateByAgeBuckets', () => {
  test('rolls up to spec buckets', () => {
    const rows = parseMoiPopulation(sample);
    const agg = aggregateByAgeBuckets(rows[0]);
    expect(agg['0-14']).toBe(300+450+520);
    expect(agg['15-19']).toBe(610);
    expect(agg['20-44']).toBe(580+720+900+950+810);
    expect(agg['45-64']).toBe(780+690+650+520);
    expect(agg['65+']).toBe(420+310+180+90+40+15+3+2);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/moi_population.test.js`
Expected: FAIL — module not found.

- [ ] **Step 4: 實作 moi_population.js**

```javascript
// src/scrapers/moi_population.js
import { parse } from 'csv-parse/sync';

const AGE_COLS = ['0-4歲','5-9歲','10-14歲','15-19歲','20-24歲','25-29歲','30-34歲','35-39歲','40-44歲','45-49歲','50-54歲','55-59歲','60-64歲','65-69歲','70-74歲','75-79歲','80-84歲','85-89歲','90-94歲','95-99歲','100歲以上'];

export function parseMoiPopulation(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => {
    const ageColumns = {};
    for (const col of AGE_COLS) ageColumns[col] = Number(r[col] || 0);
    return {
      yearMonth: r['統計年月'],
      city: r['縣市'],
      district: r['鄉鎮市區'],
      village: r['村里'],
      households: Number(r['戶數']),
      population: Number(r['人口數']),
      ageColumns,
    };
  });
}

const BUCKETS = {
  '0-14':  ['0-4歲','5-9歲','10-14歲'],
  '15-19': ['15-19歲'],
  '20-44': ['20-24歲','25-29歲','30-34歲','35-39歲','40-44歲'],
  '45-64': ['45-49歲','50-54歲','55-59歲','60-64歲'],
  '65+':   ['65-69歲','70-74歲','75-79歲','80-84歲','85-89歲','90-94歲','95-99歲','100歲以上'],
};

export function aggregateByAgeBuckets(row) {
  const out = {};
  for (const [bucket, cols] of Object.entries(BUCKETS)) {
    out[bucket] = cols.reduce((sum, c) => sum + (row.ageColumns[c] ?? 0), 0);
  }
  return out;
}
```

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/scrapers/moi_population.test.js`
Expected: PASS — 3 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/scrapers/moi_population.js tests/scrapers/moi_population.test.js tests/fixtures/moi_population_sample.csv
git commit -m "feat(scrapers): MOI population parser (Phase 2.1)"
```

---

### Task 2.2: scrapers/nhi_facilities.js — 健保特約醫事機構名錄

**Files:**
- Create: `tests/fixtures/nhi_facilities_sample.csv`
- Create: `src/scrapers/nhi_facilities.js`
- Test: `tests/scrapers/nhi_facilities.test.js`

- [ ] **Step 1: 建立 fixture**

```bash
cat > tests/fixtures/nhi_facilities_sample.csv <<'EOF'
醫事機構代碼,醫事機構名稱,醫事機構種類,地址,電話,診療科別,經度,緯度
3501012345,健安家醫科診所,西醫一般科,桃園市龜山區樂善二路488號,03-3970000,家醫科,121.3638,25.0590
3501099999,美貝兒婦產科,西醫專科診所,桃園市龜山區文化二路100號,03-3970011,婦產科;婦科,121.3650,25.0610
3501088888,心晴身心診所,西醫專科診所,桃園市林口區文化三路50號,02-26000000,精神科,121.3750,25.0780
3501077777,長庚紀念醫院林口院區,醫學中心,桃園市龜山區復興街5號,03-3281200,內科;外科;婦產科;精神科;家醫科,121.3700,25.0700
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/nhi_facilities.test.js
import { readFileSync } from 'fs';
import { parseNhiFacilities, hasSpecialty } from '../../src/scrapers/nhi_facilities.js';

const sample = readFileSync('tests/fixtures/nhi_facilities_sample.csv', 'utf-8');

describe('parseNhiFacilities', () => {
  test('returns normalized rows', () => {
    const rows = parseNhiFacilities(sample);
    expect(rows.length).toBe(4);
    expect(rows[0].name).toBe('健安家醫科診所');
    expect(rows[0].specialties).toEqual(['家醫科']);
    expect(rows[1].specialties).toEqual(['婦產科','婦科']);
  });

  test('parses lat/lng as numbers', () => {
    const rows = parseNhiFacilities(sample);
    expect(typeof rows[0].lat).toBe('number');
    expect(rows[0].lat).toBeCloseTo(25.059, 3);
  });
});

describe('hasSpecialty', () => {
  test('matches 婦產科', () => {
    const rows = parseNhiFacilities(sample);
    expect(hasSpecialty(rows[1], 'obstetrics')).toBe(true);
    expect(hasSpecialty(rows[3], 'obstetrics')).toBe(true);
    expect(hasSpecialty(rows[0], 'obstetrics')).toBe(false);
  });
  test('matches 家醫科', () => {
    const rows = parseNhiFacilities(sample);
    expect(hasSpecialty(rows[0], 'family_medicine')).toBe(true);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/nhi_facilities.test.js`
Expected: FAIL — module not found.

- [ ] **Step 4: 實作 nhi_facilities.js**

```javascript
// src/scrapers/nhi_facilities.js
import { parse } from 'csv-parse/sync';

const SPECIALTY_KEYWORDS = {
  family_medicine: ['家醫科','一般科'],
  obstetrics:      ['婦產科','婦科','產科'],
  psychiatry:      ['精神科','身心科'],
  health_screening:['健康檢查','預防保健'],
};

export function parseNhiFacilities(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    facilityType: r['醫事機構種類'],
    address: r['地址'],
    phone: r['電話'],
    specialties: (r['診療科別'] || '').split(/[;,；、]/).map(s => s.trim()).filter(Boolean),
    lng: Number(r['經度']),
    lat: Number(r['緯度']),
  }));
}

export function hasSpecialty(facility, specialty) {
  const keywords = SPECIALTY_KEYWORDS[specialty] || [];
  return facility.specialties.some(s => keywords.some(k => s.includes(k)));
}
```

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/scrapers/nhi_facilities.test.js`
Expected: PASS — 4 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/scrapers/nhi_facilities.js tests/scrapers/nhi_facilities.test.js tests/fixtures/nhi_facilities_sample.csv
git commit -m "feat(scrapers): NHI facilities parser (Phase 2.2)"
```

---

### Task 2.3: scrapers/nhi_claims.js — 健保申報案件數及金額

**Files:**
- Create: `tests/fixtures/nhi_claims_sample.csv`
- Create: `src/scrapers/nhi_claims.js`
- Test: `tests/scrapers/nhi_claims.test.js`

- [ ] **Step 1: 建立 fixture**

```bash
cat > tests/fixtures/nhi_claims_sample.csv <<'EOF'
年月,醫事機構代碼,醫事機構名稱,申報案件數,申報點數,核定點數
202504,3501012345,健安家醫科診所,2800,2900000,2850000
202504,3501099999,美貝兒婦產科,1200,3100000,3050000
202504,3501088888,心晴身心診所,950,1900000,1880000
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/nhi_claims.test.js
import { readFileSync } from 'fs';
import { parseNhiClaims, aggregateQuarter } from '../../src/scrapers/nhi_claims.js';

const sample = readFileSync('tests/fixtures/nhi_claims_sample.csv', 'utf-8');

describe('parseNhiClaims', () => {
  test('returns rows with normalized claim TWD', () => {
    const rows = parseNhiClaims(sample);
    // 1 點 = NT$1（健保點值約 0.85–1.0；保守用 1）
    expect(rows[0].monthlyClaimTwd).toBe(2900000);
    expect(rows[0].code).toBe('3501012345');
  });
});

describe('aggregateQuarter', () => {
  test('sums 3 months of one facility', () => {
    const months = [
      { yearMonth: '202504', code: '3501012345', monthlyClaimTwd: 2900000 },
      { yearMonth: '202505', code: '3501012345', monthlyClaimTwd: 3000000 },
      { yearMonth: '202506', code: '3501012345', monthlyClaimTwd: 3100000 },
    ];
    const out = aggregateQuarter(months);
    expect(out['3501012345'].quarterlyNhiClaim).toBe(9000000);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/nhi_claims.test.js`
Expected: FAIL — module not found.

- [ ] **Step 4: 實作 nhi_claims.js**

```javascript
// src/scrapers/nhi_claims.js
import { parse } from 'csv-parse/sync';

export function parseNhiClaims(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    cases: Number(r['申報案件數']),
    monthlyClaimTwd: Number(r['申報點數']),  // 1 點近似 NT$1
    approvedTwd: Number(r['核定點數']),
  }));
}

export function aggregateQuarter(monthRows) {
  const map = {};
  for (const r of monthRows) {
    if (!map[r.code]) map[r.code] = { code: r.code, name: r.name, quarterlyNhiClaim: 0, cases: 0 };
    map[r.code].quarterlyNhiClaim += r.monthlyClaimTwd;
    map[r.code].cases += r.cases;
  }
  return map;
}
```

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/scrapers/nhi_claims.test.js`
Expected: PASS — 2 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/scrapers/nhi_claims.js tests/scrapers/nhi_claims.test.js tests/fixtures/nhi_claims_sample.csv
git commit -m "feat(scrapers): NHI claims parser & quarter aggregator (Phase 2.3)"
```

---

### Task 2.4: scrapers/google_places.js — Google Places 解析

**Files:**
- Create: `tests/fixtures/google_places_sample.json`
- Create: `src/scrapers/google_places.js`
- Test: `tests/scrapers/google_places.test.js`

- [ ] **Step 1: 建立 fixture**

```bash
cat > tests/fixtures/google_places_sample.json <<'EOF'
{
  "places": [
    {
      "id": "ChIJabc123",
      "displayName": { "text": "健安家醫科診所" },
      "formattedAddress": "桃園市龜山區樂善二路488號",
      "location": { "latitude": 25.0590, "longitude": 121.3638 },
      "rating": 4.3,
      "userRatingCount": 87,
      "types": ["doctor","health"],
      "primaryType": "doctor",
      "businessStatus": "OPERATIONAL"
    },
    {
      "id": "ChIJdef456",
      "displayName": { "text": "美貝兒婦產科" },
      "formattedAddress": "桃園市龜山區文化二路100號",
      "location": { "latitude": 25.0610, "longitude": 121.3650 },
      "rating": 4.7,
      "userRatingCount": 152,
      "types": ["doctor"],
      "businessStatus": "OPERATIONAL"
    }
  ]
}
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/google_places.test.js
import { readFileSync } from 'fs';
import { parseGooglePlaces, mergeWithNhi } from '../../src/scrapers/google_places.js';

const sample = readFileSync('tests/fixtures/google_places_sample.json', 'utf-8');

describe('parseGooglePlaces', () => {
  test('extracts core fields', () => {
    const rows = parseGooglePlaces(sample);
    expect(rows.length).toBe(2);
    expect(rows[0].name).toBe('健安家醫科診所');
    expect(rows[0].rating).toBe(4.3);
    expect(rows[0].reviewCount).toBe(87);
    expect(rows[0].lat).toBeCloseTo(25.059, 3);
  });
});

describe('mergeWithNhi', () => {
  test('matches by name approximate', () => {
    const places = parseGooglePlaces(sample);
    const nhi = [
      { code: '3501012345', name: '健安家醫科診所', quarterlyNhiClaim: 8000000 },
      { code: '3501099999', name: '美貝兒婦產科',   quarterlyNhiClaim: 9500000 },
    ];
    const merged = mergeWithNhi(places, nhi);
    expect(merged[0].quarterlyNhiClaim).toBe(8000000);
    expect(merged[0].googleRating).toBe(4.3);
    expect(merged[0].googleReviewCount).toBe(87);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/google_places.test.js`
Expected: FAIL — module not found.

- [ ] **Step 4: 實作 google_places.js**

```javascript
// src/scrapers/google_places.js
export function parseGooglePlaces(jsonText) {
  const data = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const places = data.places ?? data.results ?? [];
  return places.map(p => ({
    placeId: p.id ?? p.place_id,
    name: p.displayName?.text ?? p.name,
    address: p.formattedAddress ?? p.vicinity,
    lat: p.location?.latitude ?? p.geometry?.location?.lat,
    lng: p.location?.longitude ?? p.geometry?.location?.lng,
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? p.user_ratings_total ?? 0,
    types: p.types ?? [],
    primaryType: p.primaryType ?? null,
    businessStatus: p.businessStatus ?? 'OPERATIONAL',
  }));
}

function nameKey(s) {
  return (s || '').replace(/\s+/g,'').replace(/(診所|醫院|院區|院|診療所)$/,'');
}

export function mergeWithNhi(places, nhiRows) {
  const nhiByName = {};
  for (const n of nhiRows) nhiByName[nameKey(n.name)] = n;
  return places.map(p => {
    const match = nhiByName[nameKey(p.name)];
    return {
      ...p,
      quarterlyNhiClaim: match?.quarterlyNhiClaim ?? 0,
      googleRating: p.rating,
      googleReviewCount: p.reviewCount,
    };
  });
}
```

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/scrapers/google_places.test.js`
Expected: PASS — 2 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/scrapers/google_places.js tests/scrapers/google_places.test.js tests/fixtures/google_places_sample.json
git commit -m "feat(scrapers): Google Places parser & NHI merge (Phase 2.4)"
```

---

### Task 2.5: scrapers/tycg_births.js — 桃園市出生月統計

**Files:**
- Create: `tests/fixtures/tycg_births_sample.csv`
- Create: `src/scrapers/tycg_births.js`
- Test: `tests/scrapers/tycg_births.test.js`

- [ ] **Step 1: 建立 fixture**

```bash
cat > tests/fixtures/tycg_births_sample.csv <<'EOF'
年月,鄉鎮市區,出生人數
202502,龜山區,135
202503,龜山區,128
202504,龜山區,142
202502,林口區,108
202503,林口區,115
202504,林口區,120
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/tycg_births.test.js
import { readFileSync } from 'fs';
import { parseTycgBirths, quarterBirths } from '../../src/scrapers/tycg_births.js';

const sample = readFileSync('tests/fixtures/tycg_births_sample.csv', 'utf-8');

describe('parseTycgBirths', () => {
  test('returns yearMonth + district + births', () => {
    const rows = parseTycgBirths(sample);
    expect(rows.length).toBe(6);
    expect(rows[0].district).toBe('龜山區');
    expect(rows[0].births).toBe(135);
  });
});

describe('quarterBirths', () => {
  test('sums Q2 births for 龜山區', () => {
    const rows = parseTycgBirths(sample);
    expect(quarterBirths(rows, '龜山區', '2025Q2')).toBe(135+128+142);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/tycg_births.test.js`
Expected: FAIL.

- [ ] **Step 4: 實作 tycg_births.js**

```javascript
// src/scrapers/tycg_births.js
import { parse } from 'csv-parse/sync';

export function parseTycgBirths(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    district: r['鄉鎮市區'],
    births: Number(r['出生人數']),
  }));
}

const Q_MONTHS = {
  Q1: ['01','02','03'],
  Q2: ['04','05','06'],
  Q3: ['07','08','09'],
  Q4: ['10','11','12'],
};

export function quarterBirths(rows, district, quarterTag) {
  // quarterTag 形如 "2025Q2"
  const [year, q] = quarterTag.split('Q');
  const months = Q_MONTHS['Q'+q];
  return rows
    .filter(r => r.district === district
      && r.yearMonth.startsWith(year)
      && months.includes(r.yearMonth.slice(4)))
    .reduce((s, r) => s + r.births, 0);
}
```

Note: fixture 用 202502/03/04 涵蓋 Q1-Q2 邊界，這裡測試取 2025Q2 = 04+05+06 → 但 fixture 只有 04，會少。修正 fixture 與測試對齊：

- [ ] **Step 4b: 修正 fixture 與測試**

```bash
cat > tests/fixtures/tycg_births_sample.csv <<'EOF'
年月,鄉鎮市區,出生人數
202504,龜山區,135
202505,龜山區,128
202506,龜山區,142
202504,林口區,108
202505,林口區,115
202506,林口區,120
EOF
```

確認測試 expect 仍為 `135+128+142 = 405`，符合 fixture 修正後的 Q2。

- [ ] **Step 5: 跑測試確認通過**

Run: `npm test -- tests/scrapers/tycg_births.test.js`
Expected: PASS — 2 tests passed.

- [ ] **Step 6: Commit**

```bash
git add src/scrapers/tycg_births.js tests/scrapers/tycg_births.test.js tests/fixtures/tycg_births_sample.csv
git commit -m "feat(scrapers): Taoyuan births parser (Phase 2.5)"
```

---

### Task 2.6: scrapers/airport_mrt.js — 機場捷運 A8/A9 站量

**Files:**
- Create: `tests/fixtures/airport_mrt_sample.csv`
- Create: `src/scrapers/airport_mrt.js`
- Test: `tests/scrapers/airport_mrt.test.js`

- [ ] **Step 1: 建立 fixture + 測試 + 實作**

```bash
cat > tests/fixtures/airport_mrt_sample.csv <<'EOF'
年月,站名,進站人次,出站人次
202504,A8 長庚醫院,420000,415000
202505,A8 長庚醫院,435000,430000
202506,A8 長庚醫院,445000,442000
202504,A9 林口,380000,375000
202505,A9 林口,395000,390000
202506,A9 林口,410000,408000
EOF
```

```javascript
// tests/scrapers/airport_mrt.test.js
import { readFileSync } from 'fs';
import { parseAirportMrt, quarterStationFlow } from '../../src/scrapers/airport_mrt.js';

const sample = readFileSync('tests/fixtures/airport_mrt_sample.csv', 'utf-8');

test('parseAirportMrt rows', () => {
  const rows = parseAirportMrt(sample);
  expect(rows.length).toBe(6);
  expect(rows[0].station).toBe('A8 長庚醫院');
});

test('quarterStationFlow sums in+out for A8 Q2', () => {
  const rows = parseAirportMrt(sample);
  const a8 = quarterStationFlow(rows, 'A8 長庚醫院', '2025Q2');
  // (420000+415000) + (435000+430000) + (445000+442000)
  expect(a8.total).toBe(2587000);
  expect(a8.entries).toBe(420000+435000+445000);
});
```

- [ ] **Step 2: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/airport_mrt.test.js`
Expected: FAIL.

- [ ] **Step 3: 實作**

```javascript
// src/scrapers/airport_mrt.js
import { parse } from 'csv-parse/sync';

const Q_MONTHS = { Q1:['01','02','03'], Q2:['04','05','06'], Q3:['07','08','09'], Q4:['10','11','12'] };

export function parseAirportMrt(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    station: r['站名'],
    entries: Number(r['進站人次']),
    exits: Number(r['出站人次']),
  }));
}

export function quarterStationFlow(rows, station, quarterTag) {
  const [year, q] = quarterTag.split('Q');
  const months = Q_MONTHS['Q'+q];
  let entries = 0, exits = 0;
  for (const r of rows) {
    if (r.station === station && r.yearMonth.startsWith(year) && months.includes(r.yearMonth.slice(4))) {
      entries += r.entries; exits += r.exits;
    }
  }
  return { entries, exits, total: entries + exits };
}
```

- [ ] **Step 4: 跑測試確認通過 + commit**

```bash
npm test -- tests/scrapers/airport_mrt.test.js
git add src/scrapers/airport_mrt.js tests/scrapers/airport_mrt.test.js tests/fixtures/airport_mrt_sample.csv
git commit -m "feat(scrapers): Airport MRT A8/A9 flow parser (Phase 2.6)"
```

---

### Task 2.7: 次要 scrapers（合併實作）

每個都用同樣 pattern：CSV parser → normalize → 單測。實作簡略，但必須測試覆蓋。

**Files:**
- Create: `src/scrapers/moe_schools.js` + test + fixture
- Create: `src/scrapers/elderly_facilities.js` + test + fixture
- Create: `src/scrapers/moi_realestate.js` + test + fixture
- Create: `src/scrapers/tycg_invoice.js` + test + fixture
- Create: `src/scrapers/mol_labor.js` + test + fixture
- Create: `src/scrapers/dgbas_income.js` + test + fixture
- Create: `src/scrapers/moea_hwa_ya.js` + test + fixture

- [ ] **Step 1: 為每個 scraper 建立 fixture（極簡 2–3 行 CSV）、parser 函數、單測**

每個 scraper 至少測試：(a) 行數正確；(b) 主要欄位型別正確；(c) 一個聚合計算（如季加總或地理篩選後計數）。

範本（以 `moe_schools.js` 為例）：

```javascript
// src/scrapers/moe_schools.js
import { parse } from 'csv-parse/sync';
export function parseMoeSchools(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    name: r['學校名稱'],
    level: r['等級別'],       // 國小/國中/高中/大專
    city: r['縣市'],
    district: r['鄉鎮市區'],
    address: r['地址'],
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}
```

對其他 6 個 scraper 套用同 pattern，使用真實開放資料的欄位名（參考 [data.gov.tw](https://data.gov.tw)）。

- [ ] **Step 2: 每實作完一個 scraper 就 commit**

```bash
git add src/scrapers/moe_schools.js tests/scrapers/moe_schools.test.js tests/fixtures/moe_schools_sample.csv
git commit -m "feat(scrapers): MOE schools (Phase 2.7a)"
# 重複 6 次：elderly_facilities, moi_realestate, tycg_invoice, mol_labor, dgbas_income, moea_hwa_ya
```

完成所有 7 個次要 scraper 後再進入 Phase 3。

---

## Phase 3 — Pipeline & Renderer

### Task 3.1: pipeline.js — 整合 orchestrator

把所有 calculators + scrapers 拼成一個 `runPipeline(rawInputs) → data.json` 純函數。n8n 與本機都呼叫它。

**Files:**
- Create: `src/pipeline/run.js`
- Create: `src/pipeline/derive.js`
- Test: `tests/pipeline/run.test.js`
- Create: `tests/fixtures/pipeline_inputs.json`

- [ ] **Step 1: 建立 pipeline 輸入 fixture**

```bash
cat > tests/fixtures/pipeline_inputs.json <<'EOF'
{
  "asOf": "2025Q2",
  "target": { "address": "桃園市龜山區樂善二路503號", "lat": 25.0586, "lng": 121.3636 },
  "population": [
    { "village": "樂善里", "households": 3200, "population": 11800,
      "ageBuckets": { "0-14": 1270, "15-19": 610, "20-44": 3960, "45-64": 2640, "65+": 1060 },
      "femaleAge20_44": 1900 }
  ],
  "births2025Q2": 405,
  "highIncomeRatio": 0.28,
  "facilities": [
    { "code":"3501012345", "name":"健安家醫科診所",   "lat":25.0590, "lng":121.3638, "specialties":["家醫科"],         "quarterlyNhiClaim": 8000000, "googleRating":4.3, "googleReviewCount":87 },
    { "code":"3501099999", "name":"美貝兒婦產科",   "lat":25.0610, "lng":121.3650, "specialties":["婦產科","婦科"], "quarterlyNhiClaim": 9500000, "googleRating":4.7, "googleReviewCount":152 },
    { "code":"3501088888", "name":"心晴身心診所",   "lat":25.0780, "lng":121.3750, "specialties":["精神科"],         "quarterlyNhiClaim": 5500000, "googleRating":4.5, "googleReviewCount":68  }
  ],
  "transit": { "A8": 2587000, "A9": 2380000 },
  "previousQuarter": null
}
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/pipeline/run.test.js
import { readFileSync } from 'fs';
import { runPipeline } from '../../src/pipeline/run.js';

const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json', 'utf-8'));

describe('runPipeline', () => {
  const result = runPipeline(inputs);

  test('returns 4 specialty results', () => {
    expect(Object.keys(result.specialties).sort())
      .toEqual(['family_medicine','health_screening','obstetrics','psychiatry']);
  });

  test('each specialty has tam, share, revenue, score, light', () => {
    for (const s of Object.values(result.specialties)) {
      expect(s.tam).toBeGreaterThan(0);
      expect(s.marketShare).toBeGreaterThan(0);
      expect(s.marketShare).toBeLessThan(1);
      expect(s.revenue.total).toBeGreaterThan(0);
      expect(s.fitScore).toBeGreaterThanOrEqual(0);
      expect(s.fitScore).toBeLessThanOrEqual(100);
      expect(['green','yellow','red']).toContain(s.light);
    }
  });

  test('top-level metadata present', () => {
    expect(result.asOf).toBe('2025Q2');
    expect(result.target.lat).toBeCloseTo(25.0586, 4);
  });
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/pipeline/run.test.js`
Expected: FAIL.

- [ ] **Step 4: 實作 derive.js（推導常用值）**

```javascript
// src/pipeline/derive.js
import { withinRadius } from '../calculators/geo.js';
import { hasSpecialty } from '../scrapers/nhi_facilities.js';

const RADII = {
  family_medicine: 1,
  obstetrics: 3,
  psychiatry: 3,
  health_screening: 10,
};

export function competitorsFor(specialty, target, facilities) {
  const inRadius = withinRadius(target, facilities, RADII[specialty]);
  return inRadius.filter(f => hasSpecialty(f, specialty));
}

export function aggregatePopulation(populationRows, _specialty) {
  // MVP: sum all villages（之後可依半徑挑村里）
  const sum = { '0-14':0,'15-19':0,'20-44':0,'45-64':0,'65+':0 };
  let female2044 = 0;
  for (const row of populationRows) {
    for (const k of Object.keys(sum)) sum[k] += row.ageBuckets[k] ?? 0;
    female2044 += row.femaleAge20_44 ?? 0;
  }
  return { populationByAge: sum, femalePopulationByAge: { '20-44': female2044 } };
}

export const SPEC_RADII = RADII;
```

- [ ] **Step 5: 實作 run.js**

```javascript
// src/pipeline/run.js
import { quarterlyTam } from '../calculators/tam.js';
import { expectedMarketShare } from '../calculators/competition.js';
import { quarterlyRevenue } from '../calculators/revenue.js';
import { fitScore, lightFromScore } from '../calculators/score.js';
import { competitorsFor, aggregatePopulation, SPEC_RADII } from './derive.js';

const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];

function normalize01(val, min, max) {
  if (max <= min) return 0;
  return Math.max(0, Math.min(1, (val - min) / (max - min)));
}

export function runPipeline(inputs) {
  const { target, population, facilities, births2025Q2, highIncomeRatio, transit, previousQuarter } = inputs;
  const popAgg = aggregatePopulation(population);
  const specialties = {};

  for (const sp of SPECIALTIES) {
    const competitors = competitorsFor(sp, target, facilities);
    const tam = quarterlyTam(sp, {
      populationByAge: popAgg.populationByAge,
      femalePopulationByAge: popAgg.femalePopulationByAge,
      recentQuarterBirths: births2025Q2,
      highIncomeRatio,
    });
    const market = expectedMarketShare(competitors);
    const patients = tam * market.share;
    const revenue = quarterlyRevenue(sp, { patients });

    const competitionSaturation = Math.min(1, competitors.length / 10);
    const tamNormalized = normalize01(tam, 0, 5000);
    const purchasingPower = normalize01(highIncomeRatio, 0.10, 0.40);
    const transitAccess = normalize01((transit.A8 + transit.A9) / 1_000_000, 0, 10);
    const trendMomentum = previousQuarter
      ? normalize01((tam - previousQuarter.specialties[sp].tam) / previousQuarter.specialties[sp].tam, -0.1, 0.1)
      : 0.5;

    const score = fitScore({ tamNormalized, competitionSaturation, purchasingPower, transitAccess, trendMomentum });

    specialties[sp] = {
      radiusKm: SPEC_RADII[sp],
      competitors,
      tam,
      marketShare: market.share,
      ownStrength: market.ownStrength,
      patients,
      revenue,
      fitScore: score,
      light: lightFromScore(score),
      breakdown: { tamNormalized, competitionSaturation, purchasingPower, transitAccess, trendMomentum },
    };
  }

  return {
    asOf: inputs.asOf,
    generatedAt: new Date().toISOString(),
    target,
    populationAggregate: popAgg,
    transit,
    specialties,
  };
}
```

- [ ] **Step 6: 跑測試確認通過**

Run: `npm test -- tests/pipeline/run.test.js`
Expected: PASS — 3 tests passed.

- [ ] **Step 7: Commit**

```bash
git add src/pipeline tests/pipeline tests/fixtures/pipeline_inputs.json
git commit -m "feat(pipeline): orchestrator + derive helpers (Phase 3.1)"
```

---

### Task 3.2: renderer — template.html + render.js

**Files:**
- Create: `src/renderer/template.html`
- Create: `src/renderer/render.js`
- Create: `src/renderer/assets/style.css`
- Test: `tests/renderer/render.test.js`

- [ ] **Step 1: 建立最小 template.html**

```bash
cat > src/renderer/template.html <<'EOF'
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>診所選址 · {{target.address}}</title>
<link rel="stylesheet" href="assets/style.css">
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
</head>
<body>
<header>
  <h1>診所選址季度體檢報告</h1>
  <p class="meta">{{target.address}} · 最後更新 <strong>{{asOf}}</strong></p>
</header>

<section class="overview">
  <h2>四科適配燈號</h2>
  <div class="cards">
    {{#specialtyCards}}
    <div class="card light-{{light}}">
      <div class="name">{{label}}</div>
      <div class="score">{{fitScore}}</div>
      <div class="rev">NT$ {{revenueDisplay}}/季</div>
    </div>
    {{/specialtyCards}}
  </div>
</section>

<section>
  <h2>地圖視圖</h2>
  <div id="map" style="height:480px;"></div>
</section>

<section>
  <h2>各科詳情</h2>
  {{#specialtyDetails}}
  <details>
    <summary>{{label}} · 分數 {{fitScore}} · 季營收 NT$ {{revenueDisplay}}</summary>
    <pre>{{detailJson}}</pre>
  </details>
  {{/specialtyDetails}}
</section>

<footer>
  <p>產生時間 {{generatedAt}} · 方法論詳見 <a href="about.html">about.html</a></p>
</footer>

<script id="payload" type="application/json">{{{rawJson}}}</script>
<script src="assets/app.js"></script>
</body>
</html>
EOF
```

- [ ] **Step 2: 建立 style.css 與 app.js（最小集）**

```bash
cat > src/renderer/assets/style.css <<'EOF'
body { font-family: -apple-system, "PingFang TC", sans-serif; margin: 0; padding: 0; color: #1a1a1a; }
header { background: #0f172a; color: #fff; padding: 1.5rem 2rem; }
header h1 { margin: 0; font-size: 1.5rem; }
header .meta { margin: .25rem 0 0; opacity: .8; }
section { padding: 1.5rem 2rem; border-bottom: 1px solid #e5e7eb; }
section h2 { margin: 0 0 1rem; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px,1fr)); gap: 1rem; }
.card { padding: 1rem; border-radius: 8px; color: #fff; }
.card .name { font-size: .9rem; opacity: .9; }
.card .score { font-size: 2.5rem; font-weight: 700; }
.card .rev { font-size: .9rem; opacity: .9; }
.light-green  { background: #16a34a; }
.light-yellow { background: #ca8a04; }
.light-red    { background: #dc2626; }
details { margin: .5rem 0; }
pre { background: #f3f4f6; padding: 1rem; overflow: auto; font-size: .85rem; }
footer { padding: 1rem 2rem; font-size: .85rem; color: #6b7280; }
EOF

cat > src/renderer/assets/app.js <<'EOF'
const payload = JSON.parse(document.getElementById('payload').textContent);
const map = L.map('map').setView([payload.target.lat, payload.target.lng], 14);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
}).addTo(map);
L.marker([payload.target.lat, payload.target.lng])
  .addTo(map)
  .bindPopup('<b>目標地點</b><br>' + payload.target.address);
for (const sp of Object.values(payload.specialties)) {
  L.circle([payload.target.lat, payload.target.lng], { radius: sp.radiusKm * 1000, color: '#3b82f6', fill: false, weight: 1 }).addTo(map);
  for (const c of sp.competitors) {
    L.circleMarker([c.lat, c.lng], { radius: 4, color: '#ef4444' }).addTo(map).bindPopup(c.name);
  }
}
EOF
```

- [ ] **Step 3: 寫失敗測試**

```javascript
// tests/renderer/render.test.js
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { renderHtml } from '../../src/renderer/render.js';
import { runPipeline } from '../../src/pipeline/run.js';

const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json', 'utf-8'));
const data = runPipeline(inputs);

describe('renderHtml', () => {
  test('produces non-empty HTML containing target address', () => {
    const html = renderHtml(data);
    expect(html).toContain('樂善二路503號');
    expect(html).toContain('家醫科');
    expect(html).toContain('婦產科');
    expect(html.length).toBeGreaterThan(1000);
  });
  test('embeds JSON payload', () => {
    const html = renderHtml(data);
    expect(html).toMatch(/id="payload"/);
    expect(html).toContain('"asOf":"2025Q2"');
  });
});
```

- [ ] **Step 4: 跑測試確認 fail**

Run: `npm test -- tests/renderer/render.test.js`
Expected: FAIL — module not found.

- [ ] **Step 5: 實作 render.js**

```javascript
// src/renderer/render.js
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import Mustache from 'mustache';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = readFileSync(resolve(__dirname, 'template.html'), 'utf-8');

const LABEL = {
  family_medicine: '家醫科',
  obstetrics: '婦產科',
  psychiatry: '精神科',
  health_screening: '高端健檢',
};

function moneyDisplay(twd) {
  if (twd >= 1_000_000) return (twd / 1_000_000).toFixed(2) + '百萬';
  if (twd >= 10_000) return Math.round(twd / 10_000) + '萬';
  return Math.round(twd).toLocaleString();
}

export function renderHtml(data) {
  const specialtyCards = Object.entries(data.specialties).map(([key, sp]) => ({
    key,
    label: LABEL[key],
    light: sp.light,
    fitScore: Math.round(sp.fitScore),
    revenueDisplay: moneyDisplay(sp.revenue.total),
  }));
  const specialtyDetails = specialtyCards.map(c => ({
    ...c,
    detailJson: JSON.stringify(data.specialties[c.key], null, 2),
  }));
  return Mustache.render(TEMPLATE, {
    ...data,
    specialtyCards,
    specialtyDetails,
    rawJson: JSON.stringify(data),
  });
}

// CLI: node src/renderer/render.js <pipelineOutput.json> <outDir>
if (process.argv[1] && process.argv[1].endsWith('render.js')) {
  const [, , inFile, outDir] = process.argv;
  if (inFile && outDir) {
    const data = JSON.parse(readFileSync(inFile, 'utf-8'));
    const html = renderHtml(data);
    const { writeFileSync, mkdirSync, cpSync } = await import('fs');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(`${outDir}/index.html`, html);
    cpSync(resolve(__dirname, 'assets'), `${outDir}/assets`, { recursive: true });
    console.log(`✓ Rendered to ${outDir}/index.html`);
  }
}
```

- [ ] **Step 6: 跑測試確認通過**

Run: `npm test -- tests/renderer/render.test.js`
Expected: PASS — 2 tests passed.

- [ ] **Step 7: Smoke test 本機 render**

```bash
mkdir -p data/snapshots dist
node -e "
import('./src/pipeline/run.js').then(async ({runPipeline}) => {
  const { readFileSync, writeFileSync } = await import('fs');
  const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json','utf-8'));
  const result = runPipeline(inputs);
  writeFileSync('data/snapshots/2025Q2.json', JSON.stringify(result, null, 2));
});
"
node src/renderer/render.js data/snapshots/2025Q2.json dist
open dist/index.html   # macOS：在瀏覽器手動目視確認
```

預期：瀏覽器看到「桃園市龜山區樂善二路503號」標題、四張燈號卡、地圖、四個摺疊詳情。

- [ ] **Step 8: Commit**

```bash
git add src/renderer tests/renderer
git commit -m "feat(renderer): mustache template + render.js (Phase 3.2)"
```

---

### Task 3.3: history.json 累積與時序

讓每季快照寫入 `data/snapshots/{quarter}.json` + 重建 `data/history.json`。

**Files:**
- Create: `src/pipeline/history.js`
- Test: `tests/pipeline/history.test.js`

- [ ] **Step 1: 寫失敗測試**

```javascript
// tests/pipeline/history.test.js
import { buildHistory } from '../../src/pipeline/history.js';

describe('buildHistory', () => {
  test('extracts time series from snapshots', () => {
    const snapshots = [
      { asOf: '2025Q1', specialties: { family_medicine: { fitScore: 70, tam: 6000, revenue: { total: 500000 } } } },
      { asOf: '2025Q2', specialties: { family_medicine: { fitScore: 75, tam: 7200, revenue: { total: 620000 } } } },
    ];
    const h = buildHistory(snapshots);
    expect(h.quarters).toEqual(['2025Q1','2025Q2']);
    expect(h.family_medicine.fitScore).toEqual([70, 75]);
    expect(h.family_medicine.tam).toEqual([6000, 7200]);
  });
});
```

- [ ] **Step 2: 實作 + 通過**

```javascript
// src/pipeline/history.js
const SPECIALTIES = ['family_medicine','obstetrics','psychiatry','health_screening'];
const METRICS = ['fitScore','tam','revenueTotal'];

export function buildHistory(snapshots) {
  const sorted = [...snapshots].sort((a,b) => a.asOf.localeCompare(b.asOf));
  const out = { quarters: sorted.map(s => s.asOf) };
  for (const sp of SPECIALTIES) {
    out[sp] = { fitScore: [], tam: [], revenueTotal: [] };
    for (const snap of sorted) {
      const s = snap.specialties[sp] || {};
      out[sp].fitScore.push(s.fitScore ?? null);
      out[sp].tam.push(s.tam ?? null);
      out[sp].revenueTotal.push(s.revenue?.total ?? null);
    }
  }
  return out;
}
```

```bash
npm test -- tests/pipeline/history.test.js
# Expected: PASS
git add src/pipeline/history.js tests/pipeline/history.test.js
git commit -m "feat(history): build time series from snapshots (Phase 3.3)"
```

---

## Phase 4 — n8n Workflow + GitHub Pages

### Task 4.1: GitHub repo 與 Pages 設定

**Files:**
- Modify: GitHub repository settings (手動)
- Create: `.github/workflows/pages.yml`（簡單部署）

- [ ] **Step 1: 在 GitHub 建立 repo（手動）**

到 https://github.com/new 建立 repo：
- 名稱：`clinic-radar`
- Visibility：**Private**（如有 GitHub Pro）或 **Public**（無 Pro）
- 不要勾 README/.gitignore（已有）

```bash
cd /Users/chenhungwen/Claude/人流預測
git remote add origin git@github.com:<your-user>/clinic-radar.git
git branch -M main
git push -u origin main
```

- [ ] **Step 2: 建立 GitHub Actions 部署 workflow**

```bash
mkdir -p .github/workflows
cat > .github/workflows/pages.yml <<'EOF'
name: Deploy Pages
on:
  push:
    branches: [main]
    paths:
      - 'dist/**'
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist
      - id: deployment
        uses: actions/deploy-pages@v4
EOF
git add .github/workflows/pages.yml
git commit -m "ci: GitHub Pages deploy from dist/ (Phase 4.1)"
git push
```

- [ ] **Step 3: 在 GitHub repo Settings → Pages 啟用 Source = GitHub Actions（手動）**

確認首次 deploy 後可訪問 `https://<your-user>.github.io/clinic-radar/`。

---

### Task 4.2: n8n 主工作流 `01_quarterly_main`

設計重點：n8n 不執行計算，只負責 HTTP 抓取 + 呼叫 Code node（裡面 require 用 `eval` 嵌入 scrapers/calculators 的 JS）→ 寫 Sheets → 透過 GitHub API push HTML。

**Files:**
- Create: `n8n-workflows/01_quarterly_main.json`
- Create: `n8n-workflows/code-snippets/bundle.js`（可貼入 Code node 的捆綁版）

- [ ] **Step 1: 建立 ESM-to-CJS bundle（給 n8n Code node 使用）**

n8n Code node 不支援 import，所有 scrapers + calculators 要合成一個檔。

```bash
cat > scripts/bundle-for-n8n.js <<'EOF'
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { resolve } from 'path';

function readAll(dir) {
  return readdirSync(dir)
    .filter(f => f.endsWith('.js'))
    .map(f => ({ name: f.replace('.js',''), code: readFileSync(resolve(dir, f), 'utf-8') }));
}

function stripImportsExports(code) {
  return code
    .replace(/^import .+ from .+;$/gm, '')
    .replace(/^export\s+(const|function|let|var)\s+/gm, '$1 ')
    .replace(/^export\s+\{[^}]+\};?$/gm, '');
}

const calculators = readAll('src/calculators');
const scrapers = readAll('src/scrapers');
const pipeline = [
  { name: 'derive', code: readFileSync('src/pipeline/derive.js', 'utf-8') },
  { name: 'run',    code: readFileSync('src/pipeline/run.js', 'utf-8') },
];

const bundle = [
  '// AUTO-GENERATED, DO NOT EDIT — paste into n8n Code node',
  ...calculators.map(c => `// === calculators/${c.name} ===\n` + stripImportsExports(c.code)),
  ...scrapers.map(c => `// === scrapers/${c.name} ===\n` + stripImportsExports(c.code)),
  ...pipeline.map(c => `// === pipeline/${c.name} ===\n` + stripImportsExports(c.code)),
  'return { runPipeline, parseMoiPopulation, aggregateByAgeBuckets, parseNhiFacilities, parseNhiClaims, aggregateQuarter, parseGooglePlaces, mergeWithNhi, parseTycgBirths, quarterBirths, parseAirportMrt, quarterStationFlow };'
].join('\n\n');

writeFileSync('n8n-workflows/code-snippets/bundle.js', bundle);
console.log('✓ Bundle written:', bundle.length, 'bytes');
EOF
mkdir -p scripts n8n-workflows/code-snippets
node scripts/bundle-for-n8n.js
```

- [ ] **Step 2: 設計 n8n workflow JSON 骨架**

```bash
cat > n8n-workflows/01_quarterly_main.json <<'EOF'
{
  "name": "Clinic Radar — Quarterly Main",
  "nodes": [
    {
      "parameters": {
        "rule": {
          "interval": [
            { "field": "cronExpression", "expression": "0 2 1 1,4,7,10 *" }
          ]
        }
      },
      "name": "Quarterly Trigger",
      "type": "n8n-nodes-base.scheduleTrigger",
      "position": [200, 300]
    },
    {
      "parameters": {
        "url": "https://data.gov.tw/dataset/152/resource/.../moi_population_taoyuan_guishan.csv",
        "options": { "response": { "responseFormat": "text" } }
      },
      "name": "Fetch MOI Population",
      "type": "n8n-nodes-base.httpRequest",
      "position": [400, 200]
    },
    {
      "parameters": {
        "url": "https://data.gov.tw/dataset/8154/resource/.../nhi_facilities.csv",
        "options": { "response": { "responseFormat": "text" } }
      },
      "name": "Fetch NHI Facilities",
      "type": "n8n-nodes-base.httpRequest",
      "position": [400, 300]
    },
    {
      "parameters": {
        "url": "https://places.googleapis.com/v1/places:searchNearby",
        "method": "POST",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            { "name": "X-Goog-Api-Key", "value": "={{$credentials.googleApiKey}}" },
            { "name": "X-Goog-FieldMask", "value": "places.id,places.displayName,places.location,places.rating,places.userRatingCount,places.types,places.businessStatus,places.formattedAddress" }
          ]
        },
        "jsonBody": "{\n  \"includedTypes\": [\"doctor\"],\n  \"maxResultCount\": 20,\n  \"locationRestriction\": {\n    \"circle\": {\n      \"center\": {\"latitude\": 25.0586, \"longitude\": 121.3636},\n      \"radius\": 3000\n    }\n  }\n}"
      },
      "name": "Fetch Google Places",
      "type": "n8n-nodes-base.httpRequest",
      "position": [400, 400]
    },
    {
      "parameters": {
        "language": "javaScript",
        "jsCode": "// 貼上 n8n-workflows/code-snippets/bundle.js 內容 + 下列 orchestration\n// 從 $('Fetch MOI Population').first().json 取得 CSV 文字\nconst moiCsv = $('Fetch MOI Population').first().json.data;\nconst nhiCsv = $('Fetch NHI Facilities').first().json.data;\nconst placesJson = $('Fetch Google Places').first().json;\n\nconst pop = parseMoiPopulation(moiCsv);\nconst fac = parseNhiFacilities(nhiCsv);\nconst places = parseGooglePlaces(placesJson);\nconst merged = mergeWithNhi(places, fac);\n\nconst inputs = {\n  asOf: '2025Q2',\n  target: { address: '桃園市龜山區樂善二路503號', lat: 25.0586, lng: 121.3636 },\n  population: pop.map(r => ({\n    village: r.village,\n    households: r.households,\n    population: r.population,\n    ageBuckets: aggregateByAgeBuckets(r),\n    femaleAge20_44: 0\n  })),\n  births2025Q2: 0,\n  highIncomeRatio: 0.28,\n  facilities: merged,\n  transit: { A8: 0, A9: 0 },\n  previousQuarter: null\n};\nconst result = runPipeline(inputs);\nreturn [{ json: result }];"
      },
      "name": "Calculate Pipeline",
      "type": "n8n-nodes-base.code",
      "position": [700, 300]
    },
    {
      "parameters": {
        "operation": "append",
        "sheetId": "={{$credentials.snapshotSheetId}}",
        "options": {}
      },
      "name": "Append Snapshot to Sheets",
      "type": "n8n-nodes-base.googleSheets",
      "position": [900, 300]
    },
    {
      "parameters": {
        "language": "javaScript",
        "jsCode": "// 用 GitHub PAT 把 dist/index.html 與 assets push 上去（Contents API: PUT /repos/{owner}/{repo}/contents/{path}）\n// 簡化：把 result JSON 寫成 data/snapshots/{asOf}.json，CI workflow 跑 npm run render 後 commit dist/\nconst octokit = require('@octokit/rest').Octokit;\nconst gh = new octokit.Octokit({ auth: $credentials.githubPat });\nconst content = Buffer.from(JSON.stringify($json, null, 2)).toString('base64');\nawait gh.repos.createOrUpdateFileContents({\n  owner: 'YOUR_USER',\n  repo: 'clinic-radar',\n  path: `data/snapshots/${$json.asOf}.json`,\n  message: `chore: snapshot ${$json.asOf}`,\n  content,\n});\nreturn [{ json: { pushed: true } }];"
      },
      "name": "Push Snapshot to GitHub",
      "type": "n8n-nodes-base.code",
      "position": [1100, 300]
    }
  ],
  "connections": {
    "Quarterly Trigger": { "main": [[{ "node": "Fetch MOI Population", "type": "main", "index": 0 }, { "node": "Fetch NHI Facilities", "type": "main", "index": 0 }, { "node": "Fetch Google Places", "type": "main", "index": 0 }]] },
    "Fetch MOI Population": { "main": [[{ "node": "Calculate Pipeline", "type": "main", "index": 0 }]] },
    "Fetch NHI Facilities": { "main": [[{ "node": "Calculate Pipeline", "type": "main", "index": 0 }]] },
    "Fetch Google Places": { "main": [[{ "node": "Calculate Pipeline", "type": "main", "index": 0 }]] },
    "Calculate Pipeline": { "main": [[{ "node": "Append Snapshot to Sheets", "type": "main", "index": 0 }, { "node": "Push Snapshot to GitHub", "type": "main", "index": 0 }]] }
  }
}
EOF
```

- [ ] **Step 3: 透過 MCP 將 workflow 匯入 n8n Cloud**

按 CLAUDE.md，使用 `mcp__n8n__*` 工具：

```
mcp__n8n__create_workflow with body = (上面 JSON 內容)
```

或手動：n8n Cloud UI → Import from File → 選 `n8n-workflows/01_quarterly_main.json`。

- [ ] **Step 4: 在 n8n 設定 credentials（手動）**
- Google Sheets OAuth
- Google Places API key
- GitHub PAT（scope: `repo`）

- [ ] **Step 5: 手動觸發一次 workflow（dry-run）**

在 n8n UI 點 Execute Workflow，檢查每個節點輸出。預期：Snapshot 已寫入 Sheets + GitHub repo 有新檔 `data/snapshots/2025Q2.json`。

- [ ] **Step 6: 補上 dist build CI（讓 push snapshot 後自動重 render + deploy）**

```bash
cat > .github/workflows/build-dist.yml <<'EOF'
name: Build dist
on:
  push:
    branches: [main]
    paths:
      - 'data/snapshots/**'
      - 'src/**'
      - 'package*.json'
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: |
          # 取最新 snapshot
          LATEST=$(ls -t data/snapshots/*.json | head -1)
          mkdir -p dist
          node src/renderer/render.js "$LATEST" dist
      - uses: stefanzweifel/git-auto-commit-action@v5
        with:
          commit_message: "chore: rebuild dist for latest snapshot"
          file_pattern: "dist/**"
EOF
git add .github/workflows/build-dist.yml
git commit -m "ci: auto rebuild dist on snapshot push (Phase 4.2)"
git push
```

- [ ] **Step 7: Commit n8n workflow**

```bash
git add n8n-workflows/01_quarterly_main.json n8n-workflows/code-snippets/bundle.js scripts/bundle-for-n8n.js
git commit -m "feat(n8n): quarterly main workflow + bundler (Phase 4.2)"
git push
```

---

## Phase 5 — Operations: Alerts, Telecom Import, Docs

### Task 5.1: 失敗通知 workflow `03_alert_on_failure`

**Files:**
- Create: `n8n-workflows/03_alert_on_failure.json`

- [ ] **Step 1: 建立失敗監聽 workflow**

n8n 內建「Error Trigger」可以監聽其他 workflow 失敗事件。

```bash
cat > n8n-workflows/03_alert_on_failure.json <<'EOF'
{
  "name": "Clinic Radar — Alert on Failure",
  "nodes": [
    {
      "parameters": {},
      "name": "Error Trigger",
      "type": "n8n-nodes-base.errorTrigger",
      "position": [200, 300]
    },
    {
      "parameters": {
        "sendTo": "ww8chw@gmail.com",
        "subject": "Clinic Radar workflow failure",
        "text": "Workflow {{$json.execution.url}} failed at {{$json.execution.lastNodeExecuted}}\\n\\n{{$json.execution.error.message}}"
      },
      "name": "Send Email",
      "type": "n8n-nodes-base.gmail",
      "position": [500, 300]
    }
  ],
  "connections": {
    "Error Trigger": { "main": [[{ "node": "Send Email", "type": "main", "index": 0 }]] }
  }
}
EOF
```

- [ ] **Step 2: 在主 workflow `01_quarterly_main` 設定 Error workflow = `03_alert_on_failure`（n8n UI 手動）**

Workflow Settings → Error workflow → 選 `Clinic Radar — Alert on Failure`。

- [ ] **Step 3: 測試：在主 workflow 暫時改一個錯誤 URL，手動觸發，確認 Email 收到**

- [ ] **Step 4: Commit**

```bash
git add n8n-workflows/03_alert_on_failure.json
git commit -m "feat(n8n): error alert workflow (Phase 5.1)"
git push
```

---

### Task 5.2: 電信基期 CSV 手動匯入 workflow `02_telecom_import`

**Files:**
- Create: `n8n-workflows/02_telecom_import.json`
- Create: `src/scrapers/telecom.js`
- Test: `tests/scrapers/telecom.test.js`

- [ ] **Step 1: 建立 telecom CSV fixture**

```bash
cat > tests/fixtures/telecom_sample.csv <<'EOF'
網格中心經度,網格中心緯度,日期類別,小時,年齡層,性別,人次
121.3636,25.0586,平日,9,20-29,M,180
121.3636,25.0586,平日,9,20-29,F,165
121.3636,25.0586,假日,14,30-39,M,420
121.3636,25.0586,假日,14,30-39,F,395
121.3640,25.0590,平日,9,20-29,M,90
EOF
```

- [ ] **Step 2: 寫失敗測試**

```javascript
// tests/scrapers/telecom.test.js
import { readFileSync } from 'fs';
import { parseTelecom, aggregateByRadius } from '../../src/scrapers/telecom.js';

const sample = readFileSync('tests/fixtures/telecom_sample.csv', 'utf-8');

test('parseTelecom rows', () => {
  const rows = parseTelecom(sample);
  expect(rows.length).toBe(5);
  expect(rows[0].lat).toBeCloseTo(25.0586, 4);
  expect(rows[0].count).toBe(180);
});

test('aggregateByRadius sums counts within radius', () => {
  const rows = parseTelecom(sample);
  const center = { lat: 25.0586, lng: 121.3636 };
  const agg = aggregateByRadius(rows, center, 1);
  // 全部 5 筆都在 1km 內：180+165+420+395+90 = 1250
  expect(agg.total).toBe(1250);
  expect(agg.weekday).toBe(180+165+90);
  expect(agg.weekend).toBe(420+395);
});
```

- [ ] **Step 3: 跑測試確認 fail**

Run: `npm test -- tests/scrapers/telecom.test.js`
Expected: FAIL.

- [ ] **Step 4: 實作 telecom.js**

```javascript
// src/scrapers/telecom.js
import { parse } from 'csv-parse/sync';
import { haversineKm } from '../calculators/geo.js';

export function parseTelecom(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    lng: Number(r['網格中心經度']),
    lat: Number(r['網格中心緯度']),
    dayType: r['日期類別'],         // 平日 / 假日
    hour: Number(r['小時']),
    ageBand: r['年齡層'],
    gender: r['性別'],
    count: Number(r['人次']),
  }));
}

export function aggregateByRadius(rows, center, radiusKm) {
  const inside = rows.filter(r => haversineKm(center, { lat: r.lat, lng: r.lng }) <= radiusKm);
  let total = 0, weekday = 0, weekend = 0;
  for (const r of inside) {
    total += r.count;
    if (r.dayType === '平日') weekday += r.count;
    else if (r.dayType === '假日') weekend += r.count;
  }
  return { total, weekday, weekend };
}
```

- [ ] **Step 5: 跑測試 + commit**

```bash
npm test -- tests/scrapers/telecom.test.js
# Expected: PASS
git add src/scrapers/telecom.js tests/scrapers/telecom.test.js tests/fixtures/telecom_sample.csv
git commit -m "feat(scrapers): telecom CSV parser (Phase 5.2a)"
```

- [ ] **Step 6: n8n workflow `02_telecom_import`**

設計：監聽 Google Drive 指定資料夾，新檔出現 → 讀 CSV → 解析 → 寫入 Sheets `raw_telecom` 分頁。

```bash
cat > n8n-workflows/02_telecom_import.json <<'EOF'
{
  "name": "Clinic Radar — Telecom Import",
  "nodes": [
    {
      "parameters": {
        "event": "fileCreated",
        "folderToWatch": "={{$credentials.telecomFolderId}}"
      },
      "name": "Drive Trigger",
      "type": "n8n-nodes-base.googleDriveTrigger",
      "position": [200, 300]
    },
    {
      "parameters": {
        "operation": "download",
        "fileId": "={{$json.id}}"
      },
      "name": "Download CSV",
      "type": "n8n-nodes-base.googleDrive",
      "position": [400, 300]
    },
    {
      "parameters": {
        "language": "javaScript",
        "jsCode": "// 貼入 bundle.js 的 parseTelecom 部分\nconst csv = $binary.data.toString('utf-8');\nconst rows = parseTelecom(csv);\nreturn rows.map(r => ({ json: r }));"
      },
      "name": "Parse Telecom",
      "type": "n8n-nodes-base.code",
      "position": [600, 300]
    },
    {
      "parameters": {
        "operation": "append",
        "sheetId": "={{$credentials.telecomSheetId}}"
      },
      "name": "Write to Sheets",
      "type": "n8n-nodes-base.googleSheets",
      "position": [800, 300]
    }
  ],
  "connections": {
    "Drive Trigger": { "main": [[{ "node": "Download CSV", "type": "main", "index": 0 }]] },
    "Download CSV":  { "main": [[{ "node": "Parse Telecom", "type": "main", "index": 0 }]] },
    "Parse Telecom": { "main": [[{ "node": "Write to Sheets", "type": "main", "index": 0 }]] }
  }
}
EOF
git add n8n-workflows/02_telecom_import.json
git commit -m "feat(n8n): telecom import workflow (Phase 5.2b)"
git push
```

- [ ] **Step 7: 在 n8n UI 匯入 workflow 並建立 Drive credential（手動）**

---

### Task 5.3: 整合電信資料到 pipeline

**Files:**
- Modify: `src/pipeline/run.js`
- Modify: `tests/fixtures/pipeline_inputs.json`
- Modify: `tests/pipeline/run.test.js`

- [ ] **Step 1: 在 pipeline_inputs.json 加入 telecom 區塊**

```bash
# 編輯 tests/fixtures/pipeline_inputs.json，於 "previousQuarter": null 前加入：
#   "telecom": { "baselineMonth": "2025-04", "byRadius": {
#     "1km": { "total": 240000, "weekday": 160000, "weekend": 80000 },
#     "3km": { "total": 820000, "weekday": 540000, "weekend": 280000 },
#     "10km":{ "total": 3600000,"weekday": 2400000,"weekend": 1200000 }
#   }},
```

- [ ] **Step 2: 在 run.js 用電信資料改寫 trendMomentum 或新增 footTraffic 區塊**

```javascript
// src/pipeline/run.js 內，在 specialties[sp] 物件中加入：
specialties[sp].footTraffic = inputs.telecom
  ? inputs.telecom.byRadius[`${SPEC_RADII[sp]}km`] ?? null
  : null;
```

- [ ] **Step 3: 增加測試覆蓋 footTraffic 透過 pipeline**

```javascript
// tests/pipeline/run.test.js 新增：
test('footTraffic appears when telecom data provided', () => {
  expect(result.specialties.family_medicine.footTraffic).toBeDefined();
});
```

- [ ] **Step 4: 跑測試 + commit**

```bash
npm test
git add src/pipeline/run.js tests/pipeline/run.test.js tests/fixtures/pipeline_inputs.json
git commit -m "feat(pipeline): integrate telecom foot traffic (Phase 5.3)"
```

---

### Task 5.4: 文件 — methodology.md、data-sources.md、README

**Files:**
- Create: `docs/methodology.md`
- Create: `docs/data-sources.md`
- Modify: `README.md`

- [ ] **Step 1: 建立 methodology.md**

```bash
cat > docs/methodology.md <<'EOF'
# Methodology — Clinic Radar

## 1. 推估流程

1. 抓取人口、醫療機構、競品營收、出生、捷運站量、Google Places
2. 依各科服務半徑（家醫 1km、婦產/精神 3km、健檢 10km）篩選競品
3. 計算各科季 TAM（公式見 spec §6.1）
4. 競品強度 = 0.6 × 健保季申報 + 0.4 × (Google 評分 × 評論數)
5. 本診所預期強度 = 競品中位數 × 0.7
6. 市占率 = 預期強度 ÷ (Σ 競品 + 預期)
7. 季病人數 = TAM × 市占率
8. 季健保營收 = 病人數 × 該科平均健保單件金額
9. 季自費營收 = 病人數 × 自費比例（預設可調）× 平均自費單價
10. 適配分（0-100）= 0.35×TAM_norm + 0.25×(1-飽和度) + 0.20×購買力 + 0.10×交通 + 0.10×趨勢

## 2. 預設值依據

- 健保家醫科平均單件 NT$420：來源 健保署年報 2024
- 健保婦產科平均單件 NT$680：同上
- 自費高端健檢單價 NT$15,000：聯安/美兆 2025 公告中位
- ...（後續可校準）

## 3. 已知限制

- 電信基期僅一次，外推誤差隨季數增加
- 健保申報金額不含自費，可能低估高自費診所
- Google 評分/評論數對華語使用者偏差較大（評論意願較低）
EOF
```

- [ ] **Step 2: 建立 data-sources.md**

```bash
cat > docs/data-sources.md <<'EOF'
# Data Sources

| # | 資料 | URL | 欄位 | 更新 |
|---|------|-----|------|------|
| 1 | 內政部戶政司村里人口 | https://data.gov.tw/dataset/130349 | 統計年月,縣市,鄉鎮市區,村里,戶數,人口數,0-4歲... | 月 |
| 2 | 健保特約機構 | https://data.gov.tw/dataset/8154 | 代碼,名稱,種類,地址,科別,經緯度 | 月 |
| 3 | 健保申報金額 | https://data.gov.tw/dataset/... | 年月,代碼,案件數,申報點數 | 月 |
| 4 | 桃園出生統計 | https://data.tycg.gov.tw/... | 年月,鄉鎮市區,出生人數 | 月 |
| 5 | 機場捷運 A8/A9 | https://data.gov.tw/dataset/... | 年月,站名,進站,出站 | 月 |
| 6 | Google Places API | https://places.googleapis.com/v1/places:searchNearby | id,displayName,rating,userRatingCount | 即時 |
| ... | ... | ... | ... | ... |
EOF
```

填齊所有 15 個資料源 URL（spec §4.1 對應）。

- [ ] **Step 3: 更新 README.md**

```bash
cat > README.md <<'EOF'
# Clinic Radar

桃園市龜山區樂善二路503號 多科別診所選址季更新儀表板。

## 本機開發

```bash
npm install
npm test                  # 跑所有單元測試
npm run pipeline -- 2025Q2  # 用 fixture 跑一次 pipeline
npm run render -- data/snapshots/2025Q2.json dist
open dist/index.html
```

## 部署

- 計算：n8n Cloud 每年 1/1、4/1、7/1、10/1 凌晨 2 點觸發
- 儲存：Google Sheets（snapshot history）+ GitHub repo（data/snapshots/）
- 站台：GitHub Pages，網址 https://<your-user>.github.io/clinic-radar/

## 文件

- [Design Spec](docs/superpowers/specs/2026-05-16-clinic-radar-design.md)
- [Methodology](docs/methodology.md)
- [Data Sources](docs/data-sources.md)
- [Implementation Plan](docs/superpowers/plans/2026-05-17-clinic-radar-implementation.md)
EOF
```

- [ ] **Step 4: Commit 文件**

```bash
git add docs/methodology.md docs/data-sources.md README.md
git commit -m "docs: methodology, data sources, README (Phase 5.4)"
git push
```

---

### Task 5.5: 端到端 smoke test + final verification

- [ ] **Step 1: 跑全套單元測試**

Run: `npm test`
Expected: PASS — 所有 phase 累計約 30+ tests 全綠。

- [ ] **Step 2: 本機 render smoke test**

```bash
node -e "
import('./src/pipeline/run.js').then(async ({runPipeline}) => {
  const { readFileSync, writeFileSync, mkdirSync } = await import('fs');
  const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json','utf-8'));
  const result = runPipeline(inputs);
  mkdirSync('data/snapshots', { recursive: true });
  writeFileSync('data/snapshots/2025Q2.json', JSON.stringify(result, null, 2));
});
"
node src/renderer/render.js data/snapshots/2025Q2.json dist
open dist/index.html
```

肉眼確認：
- 標題、地址正確
- 四張燈號卡顯示
- 地圖中心點正確、有半徑圓、有競品標記
- 詳情可展開、JSON 完整

- [ ] **Step 3: n8n Dry-run 全鏈**

在 n8n UI 手動 Execute Workflow `01_quarterly_main`，逐節點檢查輸出。確認：
- Sheets `snapshots` 分頁新增一列
- GitHub repo 新增 `data/snapshots/<quarter>.json`
- GitHub Actions 觸發 → `dist/index.html` 更新 → Pages 部署成功

- [ ] **Step 4: 在公開網址實測**

開啟 `https://<your-user>.github.io/clinic-radar/`，行動裝置開一次、桌面開一次，確認 RWD 正常。

- [ ] **Step 5: 故障演習**

- 暫時把 `01_quarterly_main` 的 NHI URL 改錯 → 觸發 → 確認收到失敗 email
- 還原 URL

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: end-to-end verification complete (Phase 5.5)"
git push
```

---

## 完成判準

執行完所有 task 後應達成：

- ✅ `npm test` 全綠（≥ 25 個測試）
- ✅ `dist/index.html` 本機開啟正常顯示四科燈號 + 地圖 + 詳情
- ✅ n8n workflow 季排程已啟用，手動 dry-run 全綠
- ✅ GitHub Pages 公開網址可訪問且資料正確
- ✅ 故障演習收到失敗 Email
- ✅ README / methodology / data-sources 三份文件已 commit
- ✅ 開放議題（spec §14）已確認並記錄決策（GitHub repo 公私、電信廠商選擇、自費單價）

---

## 待後續迭代（不在本計劃）

- 多候選地址比較
- 電信季訂閱
- 信心區間更精確的數理建模
- HTML 站點互動 slider（即時重算營收）— 目前只有靜態顯示，可於下一輪實作
- Chart.js 時序圖（需 history.json 已累積 ≥ 2 季後加上）
