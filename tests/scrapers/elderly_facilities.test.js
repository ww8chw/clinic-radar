import { readFileSync } from 'fs';
import { parseElderlyFacilities, totalBedsByDistrict } from '../../src/scrapers/elderly_facilities.js';

const sample = readFileSync('tests/fixtures/elderly_facilities_sample.csv', 'utf-8');

test('parseElderlyFacilities normalizes rows', () => {
  const rows = parseElderlyFacilities(sample);
  expect(rows.length).toBe(3);
  expect(rows[0].name).toBe('晴美安養中心');
  expect(rows[0].beds).toBe(80);
});

test('totalBedsByDistrict sums beds', () => {
  const rows = parseElderlyFacilities(sample);
  expect(totalBedsByDistrict(rows, '龜山區')).toBe(140);
  expect(totalBedsByDistrict(rows, '林口區')).toBe(120);
});
