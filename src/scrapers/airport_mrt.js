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
