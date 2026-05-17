import { haversineKm, withinRadius } from '../../src/calculators/geo.js';

describe('haversineKm', () => {
  test('returns 0 for same point', () => {
    expect(haversineKm({lat:25, lng:121}, {lat:25, lng:121})).toBeCloseTo(0, 5);
  });

  test('Taipei101 to 樂善二路503號 約 25 km', () => {
    const taipei101 = { lat: 25.0330, lng: 121.5645 };
    const target    = { lat: 25.0586, lng: 121.3636 };
    const d = haversineKm(taipei101, target);
    expect(d).toBeGreaterThan(20);
    expect(d).toBeLessThan(25);
  });
});

describe('withinRadius', () => {
  test('filters points by radius', () => {
    const center = { lat: 25.0586, lng: 121.3636 };
    const points = [
      { name: 'A', lat: 25.059, lng: 121.364 },   // ~0.1 km
      { name: 'B', lat: 25.10,  lng: 121.40 },    // ~5 km
      { name: 'C', lat: 25.30,  lng: 121.60 },    // ~35 km
    ];
    expect(withinRadius(center, points, 1).map(p => p.name)).toEqual(['A']);
    expect(withinRadius(center, points, 10).map(p => p.name)).toEqual(['A','B']);
  });
});
