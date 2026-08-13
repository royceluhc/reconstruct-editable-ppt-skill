import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadPackage } from '../scripts/package-loader.mjs';

const require = createRequire(import.meta.url);
const skillRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const JSZip = loadPackage('jszip', { skillRoot, requireFn: require });
const sharp = loadPackage('sharp', { skillRoot, requireFn: require });
const scripts = path.join(skillRoot, 'scripts');
const sourceSvg = path.join(skillRoot, 'tests', 'synthetic-source.svg');
const sourceSpec = path.join(skillRoot, 'tests', 'synthetic-assets.json');

function run(scriptName, args) {
  return spawnSync(process.execPath, [path.join(scripts, scriptName), ...args], { encoding: 'utf8' });
}

async function makeSyntheticPptx(output, text = 'Editable synthetic title') {
  const zip = new JSZip();
  zip.file('ppt/presentation.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:sldSz cx="12192000" cy="6858000"/></p:presentation>');
  zip.file('ppt/slides/slide1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody><p:spPr><a:prstGeom prst="rect"/></p:spPr></p:sp><p:sp><p:spPr><a:prstGeom prst="line"/></p:spPr></p:sp></p:spTree></p:cSld></p:sld>`);
  await fs.writeFile(output, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

test('synthetic extraction, visual comparison, and PPTX audit are reproducible', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ppt-skill-functional-'));
  try {
    const reference = path.join(root, 'reference.png');
    const rendered = path.join(root, 'rendered.png');
    const assets = path.join(root, 'assets');
    const comparisons = path.join(root, 'comparisons');
    const pptx = path.join(root, 'synthetic.pptx');
    const audit = path.join(root, 'audit.json');
    await sharp(sourceSvg).png().toFile(reference);
    await fs.copyFile(reference, rendered);
    await makeSyntheticPptx(pptx);

    const extraction = run('extract-transparent-assets.mjs', ['--input', reference, '--spec', sourceSpec, '--output', assets, '--public-safe']);
    assert.equal(extraction.status, 0, extraction.stderr || extraction.stdout);
    const manifest = JSON.parse(await fs.readFile(path.join(assets, 'asset-manifest.json'), 'utf8'));
    assert.equal(manifest.assets.length, 1);

    const comparison = run('compare-rendered-slides.mjs', ['--reference', reference, '--rendered', rendered, '--output', comparisons, '--public-safe']);
    assert.equal(comparison.status, 0, comparison.stderr || comparison.stdout);
    const comparisonReport = JSON.parse(await fs.readFile(path.join(comparisons, 'comparison-report.json'), 'utf8'));
    assert.equal(comparisonReport.pairs[0].mismatchPixels, 0);
    assert.equal(comparisonReport.pairs[0].meanAbsoluteRgbDifference, 0);

    const audited = run('audit-pptx-editability.mjs', ['--input', pptx, '--output', audit]);
    assert.equal(audited.status, 0, audited.stderr || audited.stdout);
    const auditReport = JSON.parse(await fs.readFile(audit, 'utf8'));
    assert.equal(auditReport.slideCount, 1);
    assert.equal(auditReport.slides[0].textRunCount, 1);
    assert.equal(auditReport.slides[0].shapeCount, 2);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('PPTX audit flags editable system Emoji as a portability risk', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ppt-skill-emoji-'));
  try {
    const pptx = path.join(root, 'emoji.pptx');
    const audit = path.join(root, 'audit.json');
    await makeSyntheticPptx(pptx, 'Editable warning ⚠️');
    const audited = run('audit-pptx-editability.mjs', ['--input', pptx, '--output', audit]);
    assert.equal(audited.status, 0, audited.stderr || audited.stdout);
    const report = JSON.parse(await fs.readFile(audit, 'utf8'));
    assert.equal(report.slides[0].emojiTextRunCount, 1);
    assert.match(report.warnings.join(' '), /System Emoji/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('resource limits fail closed across all three processing helpers', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ppt-skill-limits-'));
  try {
    const image = path.join(root, 'image.png');
    const pptx = path.join(root, 'synthetic.pptx');
    const spec = path.join(root, 'two-assets.json');
    await sharp(sourceSvg).png().toFile(image);
    await makeSyntheticPptx(pptx);
    await fs.writeFile(spec, JSON.stringify({ assets: [
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 10, y: 10, width: 10, height: 10 },
    ] }));

    const extraction = run('extract-transparent-assets.mjs', ['--input', image, '--spec', spec, '--output', path.join(root, 'assets'), '--max-assets', '1']);
    assert.notEqual(extraction.status, 0);
    assert.match(extraction.stderr, /asset/i);

    const comparison = run('compare-rendered-slides.mjs', ['--reference', image, '--rendered', image, '--output', path.join(root, 'compare'), '--max-pixels', '1000', '--public-safe']);
    assert.notEqual(comparison.status, 0);
    assert.match(comparison.stderr, /pixel/i);

    const audit = run('audit-pptx-editability.mjs', ['--input', pptx, '--max-zip-entries', '1']);
    assert.notEqual(audit.status, 0);
    assert.match(audit.stderr, /ZIP entries/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
