#!/usr/bin/env node

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { displayPath, formatError, parseArgs, pathMode } from './privacy-utils.mjs';
import { DEFAULT_LIMITS, assertImageDimensions, assertRegularFileWithinLimit, positiveInteger } from './resource-limits.mjs';

const require = createRequire(import.meta.url);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(scriptDir, '..');

function loadPackage(name) {
  const candidates = [
    path.join(skillRoot, 'node_modules'),
    process.env.CODEX_NODE_MODULES,
    path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),
    path.join(process.cwd(), 'node_modules'),
  ].filter(Boolean);
  for (const base of candidates) {
    try {
      return require(path.join(base, name));
    } catch {}
  }
  try {
    return require(name);
  } catch {
    throw new Error(`Cannot load ${name}. Run npm ci in the skill directory, or load Codex workspace dependencies and set CODEX_NODE_MODULES.`);
  }
}

const sharp = loadPackage('sharp');
const pixelmatchModule = loadPackage('pixelmatch');
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule;

const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);

async function collectImages(input, maxImageCount) {
  const absolute = path.resolve(input);
  const stat = await fs.stat(absolute);
  if (stat.isSymbolicLink()) throw new Error('Image input must not be a symbolic link.');
  if (stat.isFile()) return [absolute];
  if (!stat.isDirectory()) throw new Error('Image input must be a regular file or directory.');
  const entries = await fs.readdir(absolute, { withFileTypes: true });
  const images = entries
    .filter(entry => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
    .map(entry => path.join(absolute, entry.name))
    .sort((a, b) => path.basename(a).localeCompare(path.basename(b), undefined, { numeric: true }));
  if (images.length > maxImageCount) throw new Error(`Image input contains ${images.length} files; limit is ${maxImageCount}.`);
  return images;
}

async function normalizedRaw(file, width, height, maxPixels) {
  return sharp(file, { limitInputPixels: maxPixels })
    .resize(width, height, { fit: 'fill' })
    .flatten({ background: '#ffffff' })
    .ensureAlpha()
    .raw()
    .toBuffer();
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.reference || !args.rendered || !args.output) {
    throw new Error('Usage: compare-rendered-slides.mjs --reference ref-file-or-dir --rendered render-file-or-dir --output output-dir [--public-safe] [--path-mode basename|relative|absolute] [--debug]');
  }
  const maxInputBytes = positiveInteger(args['max-input-bytes'], '--max-input-bytes', DEFAULT_LIMITS.inputBytes);
  const maxImageCount = positiveInteger(args['max-images'], '--max-images', DEFAULT_LIMITS.imageCount);
  const maxPixels = positiveInteger(args['max-pixels'], '--max-pixels', DEFAULT_LIMITS.imagePixels);
  const references = await collectImages(args.reference, maxImageCount);
  const rendered = await collectImages(args.rendered, maxImageCount);
  if (references.length !== rendered.length) {
    throw new Error(`Image count mismatch: ${references.length} references vs ${rendered.length} rendered images.`);
  }
  const outputDir = path.resolve(args.output);
  const publicSafe = Boolean(args['public-safe']);
  const reportPathMode = pathMode(args);
  await fs.mkdir(outputDir, { recursive: true });
  const pairs = [];

  for (let index = 0; index < references.length; index += 1) {
    const ref = references[index];
    const actual = rendered[index];
    await assertRegularFileWithinLimit(ref, maxInputBytes, 'Reference image');
    await assertRegularFileWithinLimit(actual, maxInputBytes, 'Rendered image');
    const meta = await sharp(ref, { limitInputPixels: maxPixels }).metadata();
    const { width, height } = assertImageDimensions(meta, maxPixels, path.basename(ref));
    const actualMeta = await sharp(actual, { limitInputPixels: maxPixels }).metadata();
    assertImageDimensions(actualMeta, maxPixels, path.basename(actual));
    const refRaw = await normalizedRaw(ref, width, height, maxPixels);
    const actualRaw = await normalizedRaw(actual, width, height, maxPixels);
    const diffRaw = Buffer.alloc(width * height * 4);
    const mismatchPixels = pixelmatch(refRaw, actualRaw, diffRaw, width, height, {
      threshold: Number(args.threshold ?? 0.1),
      includeAA: true,
      alpha: 0.75,
      diffColor: [255, 0, 80],
    });
    let absoluteDifference = 0;
    for (let p = 0; p < width * height; p += 1) {
      const i = p * 4;
      absoluteDifference += Math.abs(refRaw[i] - actualRaw[i]);
      absoluteDifference += Math.abs(refRaw[i + 1] - actualRaw[i + 1]);
      absoluteDifference += Math.abs(refRaw[i + 2] - actualRaw[i + 2]);
    }
    const meanAbsoluteRgbDifference = absoluteDifference / (width * height * 3);
    let comparePath = null;
    if (!publicSafe) {
      const diffPng = await sharp(diffRaw, { raw: { width, height, channels: 4 } }).png().toBuffer();
      const refPng = await sharp(ref).resize(width, height, { fit: 'fill' }).png().toBuffer();
      const actualPng = await sharp(actual).resize(width, height, { fit: 'fill' }).png().toBuffer();
      comparePath = path.join(outputDir, `compare-${String(index + 1).padStart(3, '0')}.png`);
      await sharp({ create: { width: width * 3, height, channels: 4, background: '#ffffff' } })
        .composite([
          { input: refPng, left: 0, top: 0 },
          { input: actualPng, left: width, top: 0 },
          { input: diffPng, left: width * 2, top: 0 },
        ])
        .png()
        .toFile(comparePath);
    }
    pairs.push({
      index: index + 1,
      reference: displayPath(ref, reportPathMode),
      rendered: displayPath(actual, reportPathMode),
      comparison: comparePath ? displayPath(comparePath, reportPathMode) : null,
      width,
      height,
      mismatchPixels,
      mismatchRatio: mismatchPixels / (width * height),
      meanAbsoluteRgbDifference,
    });
  }

  const reportPath = path.join(outputDir, 'comparison-report.json');
  const report = {
    referenceInput: displayPath(args.reference, reportPathMode),
    renderedInput: displayPath(args.rendered, reportPathMode),
    publicSafe,
    count: pairs.length,
    resourceLimits: { maxInputBytes, maxImageCount, maxPixels },
    pairs,
    note: publicSafe
      ? 'Public-safe mode omits visual comparison images and retains diagnostic metrics only.'
      : 'Metrics are diagnostic only. Inspect the side-by-side and difference images for typography, layout, z-order, and visual quality.',
  };
  await fs.writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify({
    outputDir: displayPath(outputDir, reportPathMode),
    report: displayPath(reportPath, reportPathMode),
    count: pairs.length,
    publicSafe,
  }, null, 2)}\n`);
}

main().catch(error => {
  const debug = process.argv.includes('--debug');
  process.stderr.write(`${formatError(error, debug)}\n`);
  process.exit(1);
});
