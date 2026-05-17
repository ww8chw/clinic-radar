import { parse } from 'csv-parse/sync';
import { haversineKm } from '../calculators/geo.js';

export function parseTelecom(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    lng: Number(r['網格中心經度']),
    lat: Number(r['網格中心緯度']),
    dayType: r['日期類別'],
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
