import { parse } from 'csv-parse/sync';

export function parseNhiClaims(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    code: r['醫事機構代碼'],
    name: r['醫事機構名稱'],
    cases: Number(r['申報案件數']),
    monthlyClaimTwd: Number(r['申報點數']),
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
