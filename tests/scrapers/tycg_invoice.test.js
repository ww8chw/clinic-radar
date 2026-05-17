import { readFileSync } from 'fs';
import { parseTycgInvoice, quarterInvoiceTotals } from '../../src/scrapers/tycg_invoice.js';

const sample = readFileSync('tests/fixtures/tycg_invoice_sample.csv', 'utf-8');

test('parseTycgInvoice normalizes rows', () => {
  const rows = parseTycgInvoice(sample);
  expect(rows.length).toBe(3);
  expect(rows[0].district).toBe('龜山區');
  expect(rows[0].salesTwd).toBe(12500000000);
});

test('quarterInvoiceTotals sums sales + invoices for Q2', () => {
  const rows = parseTycgInvoice(sample);
  const out = quarterInvoiceTotals(rows, '龜山區', '2025Q2');
  expect(out.salesTwd).toBe(12500000000 + 12800000000 + 13100000000);
  expect(out.invoiceCount).toBe(18500000 + 19200000 + 19600000);
  expect(out.avgMonthlyBusinesses).toBeCloseTo((8500 + 8520 + 8540) / 3, 0);
});
