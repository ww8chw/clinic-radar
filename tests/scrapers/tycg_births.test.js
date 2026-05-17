import { readFileSync } from 'fs';
import { parseTycgBirths, quarterBirths } from '../../src/scrapers/tycg_births.js';

const sample = readFileSync('tests/fixtures/tycg_births_sample.csv', 'utf-8');

describe('parseTycgBirths', () => {
  test('returns yearMonth + district + births', () => {
    const rows = parseTycgBirths(sample);
    expect(rows.length).toBe(6);
    expect(rows[0].district).toBe('龜山區');
    expect(rows[0].births).toBe(135);
  });
});

describe('quarterBirths', () => {
  test('sums Q2 births for 龜山區', () => {
    const rows = parseTycgBirths(sample);
    expect(quarterBirths(rows, '龜山區', '2025Q2')).toBe(135+128+142);
  });
});
