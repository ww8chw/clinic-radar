import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import Mustache from 'mustache';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = readFileSync(resolve(__dirname, 'template.html'), 'utf-8');

const LABEL = {
  family_medicine: '家醫科',
  obstetrics: '婦產科',
  psychiatry: '精神科',
  health_screening: '高端健檢',
};

function moneyDisplay(twd) {
  if (twd >= 1_000_000) return (twd / 1_000_000).toFixed(2) + '百萬';
  if (twd >= 10_000) return Math.round(twd / 10_000) + '萬';
  return Math.round(twd).toLocaleString();
}

export function renderHtml(data) {
  const specialtyCards = Object.entries(data.specialties).map(([key, sp]) => ({
    key,
    label: LABEL[key],
    light: sp.light,
    fitScore: Math.round(sp.fitScore),
    revenueDisplay: moneyDisplay(sp.revenue.total),
  }));
  const specialtyDetails = specialtyCards.map(c => ({
    ...c,
    detailJson: JSON.stringify(data.specialties[c.key], null, 2),
  }));
  return Mustache.render(TEMPLATE, {
    ...data,
    specialtyCards,
    specialtyDetails,
    rawJson: JSON.stringify(data),
  });
}

// CLI: node src/renderer/render.js <pipelineOutput.json> <outDir>
if (process.argv[1] && process.argv[1].endsWith('render.js')) {
  const [, , inFile, outDir] = process.argv;
  if (inFile && outDir) {
    const data = JSON.parse(readFileSync(inFile, 'utf-8'));
    const html = renderHtml(data);
    const { writeFileSync, mkdirSync, cpSync } = await import('fs');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(`${outDir}/index.html`, html);
    cpSync(resolve(__dirname, 'assets'), `${outDir}/assets`, { recursive: true });
    console.log(`✓ Rendered to ${outDir}/index.html`);
  }
}
