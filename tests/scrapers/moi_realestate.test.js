import { readFileSync } from 'fs';
import { parseMoiRealestate, medianUnitPrice } from '../../src/scrapers/moi_realestate.js';

const sample = readFileSync('tests/fixtures/moi_realestate_sample.csv', 'utf-8');

test('parseMoiRealestate normalizes rows', () => {
  const rows = parseMoiRealestate(sample);
  expect(rows.length).toBe(4);
  expect(rows[0].village).toBe('樂善里');
  expect(rows[0].unitPricePerSqm).toBe(180000);
});

test('medianUnitPrice filters and returns median', () => {
  const rows = parseMoiRealestate(sample);
  // 樂善里 Q1: [180000, 175000] → median 177500
  expect(medianUnitPrice(rows, { village: '樂善里', quarterTag: '2025Q1' })).toBe(177500);
  // 全部 4 筆 → sorted [175000,180000,182000,195000] → median (180000+182000)/2 = 181000
  expect(medianUnitPrice(rows)).toBe(181000);
});
