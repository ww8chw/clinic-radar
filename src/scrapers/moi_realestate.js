import { parse } from 'csv-parse/sync';

export function parseMoiRealestate(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    quarterTag: r['交易年季'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    village: r['村里'],
    buildingType: r['建物型態'],
    totalPrice: Number(r['總價元']),
    unitPricePerSqm: Number(r['單價元平方公尺']),
    transferSqm: Number(r['建物移轉總面積平方公尺']),
    ageYears: Number(r['屋齡'] || 0),
  }));
}

function median(nums) {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function medianUnitPrice(rows, { village, quarterTag } = {}) {
  const filtered = rows.filter(r =>
    (village ? r.village === village : true) &&
    (quarterTag ? r.quarterTag === quarterTag : true));
  return median(filtered.map(r => r.unitPricePerSqm));
}
