import { parse } from 'csv-parse/sync';
import { isInQuarter } from './_quarter.js';

export function parseTycgInvoice(csvText) {
  const records = parse(csvText, { columns: true, skip_empty_lines: true });
  return records.map(r => ({
    yearMonth: r['年月'],
    city: r['縣市'],
    district: r['鄉鎮市區'],
    businesses: Number(r['營業家數']),
    salesTwd: Number(r['銷售額']),
    invoiceCount: Number(r['電子發票開立張數']),
  }));
}

export function quarterInvoiceTotals(rows, district, quarterTag) {
  const filtered = rows.filter(r => r.district === district && isInQuarter(r.yearMonth, quarterTag));
  let salesTwd = 0, invoiceCount = 0;
  let businesses = 0, sampledMonths = 0;
  for (const r of filtered) {
    salesTwd += r.salesTwd;
    invoiceCount += r.invoiceCount;
    businesses += r.businesses;
    sampledMonths += 1;
  }
  return {
    salesTwd,
    invoiceCount,
    avgMonthlyBusinesses: sampledMonths ? businesses / sampledMonths : 0,
  };
}
