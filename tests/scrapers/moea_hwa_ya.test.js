import { readFileSync } from 'fs';
import { parseMoeaHwaYa, totalEmployees } from '../../src/scrapers/moea_hwa_ya.js';

const sample = readFileSync('tests/fixtures/moea_hwa_ya_sample.csv', 'utf-8');

test('parseMoeaHwaYa normalizes rows', () => {
  const rows = parseMoeaHwaYa(sample);
  expect(rows.length).toBe(3);
  expect(rows[0].company).toBe('華亞科技');
  expect(rows[0].employees).toBe(4200);
});

test('totalEmployees sums', () => {
  const rows = parseMoeaHwaYa(sample);
  expect(totalEmployees(rows)).toBe(4200 + 1800 + 3500);
});
