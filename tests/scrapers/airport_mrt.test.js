import { readFileSync } from 'fs';
import { parseAirportMrt, quarterStationFlow } from '../../src/scrapers/airport_mrt.js';

const sample = readFileSync('tests/fixtures/airport_mrt_sample.csv', 'utf-8');

test('parseAirportMrt rows', () => {
  const rows = parseAirportMrt(sample);
  expect(rows.length).toBe(6);
  expect(rows[0].station).toBe('A8 長庚醫院');
});

test('quarterStationFlow sums in+out for A8 Q2', () => {
  const rows = parseAirportMrt(sample);
  const a8 = quarterStationFlow(rows, 'A8 長庚醫院', '2025Q2');
  expect(a8.total).toBe(2587000);
  expect(a8.entries).toBe(420000+435000+445000);
});
