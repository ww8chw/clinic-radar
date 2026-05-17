import { readFileSync } from 'fs';
import { parseNhiFacilities, hasSpecialty } from '../../src/scrapers/nhi_facilities.js';

const sample = readFileSync('tests/fixtures/nhi_facilities_sample.csv', 'utf-8');

describe('parseNhiFacilities', () => {
  test('returns normalized rows', () => {
    const rows = parseNhiFacilities(sample);
    expect(rows.length).toBe(4);
    expect(rows[0].name).toBe('健安家醫科診所');
    expect(rows[0].specialties).toEqual(['家醫科']);
    expect(rows[1].specialties).toEqual(['婦產科','婦科']);
  });

  test('parses lat/lng as numbers', () => {
    const rows = parseNhiFacilities(sample);
    expect(typeof rows[0].lat).toBe('number');
    expect(rows[0].lat).toBeCloseTo(25.059, 3);
  });
});

describe('hasSpecialty', () => {
  test('matches 婦產科', () => {
    const rows = parseNhiFacilities(sample);
    expect(hasSpecialty(rows[1], 'obstetrics')).toBe(true);
    expect(hasSpecialty(rows[3], 'obstetrics')).toBe(true);
    expect(hasSpecialty(rows[0], 'obstetrics')).toBe(false);
  });
  test('matches 家醫科', () => {
    const rows = parseNhiFacilities(sample);
    expect(hasSpecialty(rows[0], 'family_medicine')).toBe(true);
  });
});
