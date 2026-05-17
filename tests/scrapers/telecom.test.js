import { readFileSync } from 'fs';
import { parseTelecom, aggregateByRadius } from '../../src/scrapers/telecom.js';

const sample = readFileSync('tests/fixtures/telecom_sample.csv', 'utf-8');

test('parseTelecom rows', () => {
  const rows = parseTelecom(sample);
  expect(rows.length).toBe(5);
  expect(rows[0].lat).toBeCloseTo(25.0586, 4);
  expect(rows[0].count).toBe(180);
  expect(rows[0].dayType).toBe('平日');
});

test('aggregateByRadius sums counts within radius', () => {
  const rows = parseTelecom(sample);
  const center = { lat: 25.0586, lng: 121.3636 };
  const agg = aggregateByRadius(rows, center, 1);
  // 全部 5 筆都在 1km 內：180+165+420+395+90 = 1250
  expect(agg.total).toBe(1250);
  expect(agg.weekday).toBe(180+165+90);
  expect(agg.weekend).toBe(420+395);
});
