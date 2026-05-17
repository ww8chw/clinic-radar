import { readFileSync } from 'fs';
import { parseMoiPopulation, aggregateByAgeBuckets } from '../../src/scrapers/moi_population.js';

const sample = readFileSync('tests/fixtures/moi_population_sample.csv', 'utf-8');

describe('parseMoiPopulation', () => {
  test('returns village-level records', () => {
    const rows = parseMoiPopulation(sample);
    expect(rows.length).toBe(2);
    expect(rows[0].village).toBe('樂善里');
    expect(rows[0].households).toBe(3200);
    expect(rows[0].population).toBe(11800);
  });

  test('preserves age columns', () => {
    const rows = parseMoiPopulation(sample);
    expect(rows[0].ageColumns['0-4歲']).toBe(300);
    expect(rows[0].ageColumns['65-69歲']).toBe(310);
  });
});

describe('aggregateByAgeBuckets', () => {
  test('rolls up to spec buckets', () => {
    const rows = parseMoiPopulation(sample);
    const agg = aggregateByAgeBuckets(rows[0]);
    expect(agg['0-14']).toBe(300+450+520);
    expect(agg['15-19']).toBe(610);
    expect(agg['20-44']).toBe(580+720+900+950+810);
    expect(agg['45-64']).toBe(780+690+650+520);
    expect(agg['65+']).toBe(420+310+180+90+40+15+3+2);
  });
});
