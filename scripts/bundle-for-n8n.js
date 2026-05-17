// scripts/bundle-for-n8n.js
// Bundles all scrapers + calculators + pipeline into one JS blob suitable for
// pasting into an n8n Code node (which does not support ESM import).
// Output: n8n-workflows/code-snippets/bundle.js

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function readAll(dir) {
  return readdirSync(resolve(ROOT, dir))
    .filter(f => f.endsWith('.js') && !f.startsWith('_') === false || !f.startsWith('_'))
    .map(f => ({
      name: f.replace('.js', ''),
      code: readFileSync(resolve(ROOT, dir, f), 'utf-8'),
    }));
}

function stripImportsExports(code) {
  return code
    .replace(/^\s*import .+ from .+;?\s*$/gm, '')
    .replace(/^\s*export\s+(const|function|let|var|class)\s+/gm, '$1 ')
    .replace(/^\s*export\s+\{[^}]+\};?\s*$/gm, '');
}

const calculators = readAll('src/calculators');
const scrapers   = readAll('src/scrapers');
const pipeline = [
  { name: 'derive', code: readFileSync(resolve(ROOT, 'src/pipeline/derive.js'), 'utf-8') },
  { name: 'run',    code: readFileSync(resolve(ROOT, 'src/pipeline/run.js'), 'utf-8') },
  { name: 'history',code: readFileSync(resolve(ROOT, 'src/pipeline/history.js'), 'utf-8') },
];

const sections = [
  '// AUTO-GENERATED, DO NOT EDIT — paste into n8n Code node',
  '// Source: scripts/bundle-for-n8n.js. Regenerate with: node scripts/bundle-for-n8n.js',
  '',
  ...calculators.map(c => `// === calculators/${c.name} ===\n${stripImportsExports(c.code)}`),
  ...scrapers.map(c => `// === scrapers/${c.name} ===\n${stripImportsExports(c.code)}`),
  ...pipeline.map(c => `// === pipeline/${c.name} ===\n${stripImportsExports(c.code)}`),
  '',
  '// Public API for the Code node:',
  `return {
  runPipeline, buildHistory, competitorsFor, aggregatePopulation, SPEC_RADII,
  quarterlyTam, quarterlyRevenue, expectedMarketShare, competitorStrength, fitScore, lightFromScore,
  haversineKm, withinRadius,
  parseMoiPopulation, aggregateByAgeBuckets,
  parseNhiFacilities, hasSpecialty,
  parseNhiClaims, aggregateQuarter,
  parseGooglePlaces, mergeWithNhi,
  parseTycgBirths, quarterBirths,
  parseAirportMrt, quarterStationFlow,
  parseTelecom, aggregateByRadius,
  parseMoeSchools, countByLevel,
  parseElderlyFacilities, totalBedsByDistrict,
  parseMoiRealestate, medianUnitPrice,
  parseTycgInvoice, quarterInvoiceTotals,
  parseMolLabor, latestInsured,
  parseDgbasIncome, latestForCity,
  parseMoeaHwaYa, totalEmployees,
  isInQuarter, Q_MONTHS,
};`
];

const outDir = resolve(ROOT, 'n8n-workflows/code-snippets');
mkdirSync(outDir, { recursive: true });
const outFile = resolve(outDir, 'bundle.js');
writeFileSync(outFile, sections.join('\n\n'));
const bytes = sections.join('\n\n').length;
console.log(`✓ Bundle written to ${outFile} (${bytes} bytes)`);
