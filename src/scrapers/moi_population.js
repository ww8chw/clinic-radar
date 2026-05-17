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
