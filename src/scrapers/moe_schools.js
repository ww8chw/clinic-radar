import { parse } from 'csv-parse/sync';

export function parseMoeSchools(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    name: r['學校名稱'],
    level: r['等級別'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    address: r['地址'],
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}

export function countByLevel(schools) {
  const out = {};
  for (const s of schools) out[s.level] = (out[s.level] ?? 0) + 1;
  return out;
}
