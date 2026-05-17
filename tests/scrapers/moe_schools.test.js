import { readFileSync } from 'fs';
import { parseMoeSchools, countByLevel } from '../../src/scrapers/moe_schools.js';

const sample = readFileSync('tests/fixtures/moe_schools_sample.csv', 'utf-8');

test('parseMoeSchools normalizes rows', () => {
  const rows = parseMoeSchools(sample);
  expect(rows.length).toBe(4);
  expect(rows[0].name).toBe('樂善國小');
  expect(rows[0].level).toBe('國小');
  expect(typeof rows[0].lat).toBe('number');
});

test('countByLevel groups counts', () => {
  const counts = countByLevel(parseMoeSchools(sample));
  expect(counts['國小']).toBe(2);
  expect(counts['高中']).toBe(1);
  expect(counts['大專']).toBe(1);
});
