import { parse } from 'csv-parse/sync';
import { isInQuarter } from './_quarter.js';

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
  let entries = 0, exits = 0;
  for (const r of rows) {
    if (r.station === station && isInQuarter(r.yearMonth, quarterTag)) {
      entries += r.entries; exits += r.exits;
    }
  }
  return { entries, exits, total: entries + exits };
}
