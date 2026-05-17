import { readFileSync } from 'fs';
import { parseGooglePlaces, mergeWithNhi } from '../../src/scrapers/google_places.js';

const sample = readFileSync('tests/fixtures/google_places_sample.json', 'utf-8');

describe('parseGooglePlaces', () => {
  test('extracts core fields', () => {
    const rows = parseGooglePlaces(sample);
    expect(rows.length).toBe(2);
    expect(rows[0].name).toBe('健安家醫科診所');
    expect(rows[0].rating).toBe(4.3);
    expect(rows[0].reviewCount).toBe(87);
    expect(rows[0].lat).toBeCloseTo(25.059, 3);
  });
});

describe('mergeWithNhi', () => {
  test('matches by name approximate', () => {
    const places = parseGooglePlaces(sample);
    const nhi = [
      { code: '3501012345', name: '健安家醫科診所', quarterlyNhiClaim: 8000000 },
      { code: '3501099999', name: '美貝兒婦產科',   quarterlyNhiClaim: 9500000 },
    ];
    const merged = mergeWithNhi(places, nhi);
    expect(merged[0].quarterlyNhiClaim).toBe(8000000);
    expect(merged[0].googleRating).toBe(4.3);
    expect(merged[0].googleReviewCount).toBe(87);
  });
});
