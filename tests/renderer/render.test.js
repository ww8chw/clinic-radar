import { readFileSync } from 'fs';
import { renderHtml } from '../../src/renderer/render.js';
import { runPipeline } from '../../src/pipeline/run.js';

const inputs = JSON.parse(readFileSync('tests/fixtures/pipeline_inputs.json', 'utf-8'));
const data = runPipeline(inputs);

describe('renderHtml', () => {
  test('produces non-empty HTML containing target address', () => {
    const html = renderHtml(data);
    expect(html).toContain('樂善二路503號');
    expect(html).toContain('家醫科');
    expect(html).toContain('婦產科');
    expect(html.length).toBeGreaterThan(1000);
  });
  test('embeds JSON payload', () => {
    const html = renderHtml(data);
    expect(html).toMatch(/id="payload"/);
    expect(html).toContain('"asOf":"2025Q2"');
  });
});
