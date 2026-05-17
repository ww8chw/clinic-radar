import { parse } from 'csv-parse/sync';

export function parseElderlyFacilities(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    name: r['機構名稱'],
    facilityType: r['機構類型'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    address: r['地址'],
    beds: Number(r['核定床數'] || 0),
    lat: Number(r['緯度']),
    lng: Number(r['經度']),
  }));
}

export function totalBedsByDistrict(rows, district) {
  return rows
    .filter(r => r.district === district)
    .reduce((s, r) => s + r.beds, 0);
}
