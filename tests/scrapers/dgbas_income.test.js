import { readFileSync } from 'fs';
import { parseDgbasIncome, latestForCity } from '../../src/scrapers/dgbas_income.js';

const sample = readFileSync('tests/fixtures/dgbas_income_sample.csv', 'utf-8');

test('parseDgbasIncome normalizes rows', () => {
  const rows = parseDgbasIncome(sample);
  expect(rows.length).toBe(3);
  expect(rows[0].city).toBe('桃園市');
  expect(rows[0].avgPerCapitaDisposable).toBe(378000);
});

test('latestForCity returns latest year for city', () => {
  const rows = parseDgbasIncome(sample);
  expect(latestForCity(rows, '桃園市').year).toBe(2024);
  expect(latestForCity(rows, '桃園市').avgHouseholdDisposable).toBe(1180000);
  expect(latestForCity(rows, '高雄市')).toBeNull();
});
