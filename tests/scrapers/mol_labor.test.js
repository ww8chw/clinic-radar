import { readFileSync } from 'fs';
import { parseMolLabor, latestInsured } from '../../src/scrapers/mol_labor.js';

const sample = readFileSync('tests/fixtures/mol_labor_sample.csv', 'utf-8');

test('parseMolLabor normalizes rows', () => {
  const rows = parseMolLabor(sample);
  expect(rows.length).toBe(4);
  expect(rows[0].district).toBe('龜山區');
  expect(rows[0].insured).toBe(68500);
});

test('latestInsured returns most recent month', () => {
  const rows = parseMolLabor(sample);
  expect(latestInsured(rows, '龜山區')).toBe(69100);
  expect(latestInsured(rows, '林口區')).toBe(42500);
});
