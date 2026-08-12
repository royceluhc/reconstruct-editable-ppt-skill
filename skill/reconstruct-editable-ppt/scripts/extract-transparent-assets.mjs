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

function parseHexColor(value) {
  const hex = String(value).replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`Invalid background color: ${value}`);
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function safeName(value) {
  return String(value).replace(/[\\/:*?"<>|]/g, '_').trim();
}

function removeEdgeConnectedBackground(data, info, background, tolerance) {
  const width = info.width;
  const height = info.height;
  const channels = info.channels;
  const count = width * height;
  const visited = new Uint8Array(count);
  const queue = new Int32Array(count);
  let head = 0;
  let tail = 0;

  const isBackground = pixel => {
    const i = pixel * channels;
    const dr = data[i] - background.r;
    const dg = data[i + 1] - background.g;
    const db = data[i + 2] - background.b;
    return Math.sqrt(dr * dr + dg * dg + db * db) <= tolerance;
  };
  const enqueue = pixel => {
    if (visited[pixel] || !isBackground(pixel)) return;
    visited[pixel] = 1;
    queue[tail++] = pixel;
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }

  while (head < tail) {
    const pixel = queue[head++];
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    data[pixel * channels + 3] = 0;
    if (x > 0) enqueue(pixel - 1);
    if (x + 1 < width) enqueue(pixel + 1);
    if (y > 0) enqueue(pixel - width);
    if (y + 1 < height) enqueue(pixel + width);
  }
  return tail;
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.input || !args.spec || !args.output) {
    throw new Error('Usage: extract-transparent-assets.mjs --input source.png --spec assets.json --output output-dir [--public-safe] [--path-mode basename|relative|absolute] [--debug]');
  }

  const input = path.resolve(args.input);
  const outputDir = path.resolve(args.output);
  const publicSafe = Boolean(args['public-safe']);
  const reportPathMode = pathMode(args);
  const maxInputBytes = positiveInteger(args['max-input-bytes'], '--max-input-bytes', DEFAULT_LIMITS.inputBytes);
  const maxPixels = positiveInteger(args['max-pixels'], '--max-pixels', DEFAULT_LIMITS.imagePixels);
  const maxAssets = positiveInteger(args['max-assets'], '--max-assets', DEFAULT_LIMITS.assetCount);
  await assertRegularFileWithinLimit(input, maxInputBytes, 'Source image');
  const specPath = path.resolve(args.spec);
  await assertRegularFileWithinLimit(specPath, Math.min(maxInputBytes, 5 * 1024 * 1024), 'Asset spec');
  const spec = JSON.parse(await fs.readFile(specPath, 'utf8'));
  if (!Array.isArray(spec.assets) || spec.assets.length === 0) {
    throw new Error('Spec must contain a non-empty assets array.');
  }
  if (spec.assets.length > maxAssets) throw new Error(`Spec contains ${spec.assets.length} assets; limit is ${maxAssets}.`);

  await fs.mkdir(outputDir, { recursive: true });
  const sourceMeta = await sharp(input, { limitInputPixels: maxPixels }).metadata();
  const sourceSize = assertImageDimensions(sourceMeta, maxPixels, path.basename(input));
  const manifest = [];

  for (const item of spec.assets) {
    const genericName = `asset-${String(manifest.length + 1).padStart(3, '0')}`;
    const name = publicSafe ? genericName : safeName(item.name || genericName);
    const box = {
      left: Math.round(item.x),
      top: Math.round(item.y),
      width: Math.round(item.width),
      height: Math.round(item.height),
    };
    if (Object.values(box).some(v => !Number.isFinite(v)) || box.width <= 0 || box.height <= 0) {
      throw new Error(`Invalid bounds for ${name}`);
    }
    if (box.width * box.height > maxPixels) throw new Error(`Asset crop exceeds the ${maxPixels}-pixel limit for ${name}.`);
    if (box.left < 0 || box.top < 0 || box.left + box.width > sourceSize.width || box.top + box.height > sourceSize.height) {
      throw new Error(`Bounds exceed source image for ${name}`);
    }

    let pipeline = sharp(input, { limitInputPixels: maxPixels }).extract(box).ensureAlpha();
    if (item.background) {
      const bg = parseHexColor(item.background);
      const tolerance = Number(item.tolerance ?? 18);
      const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
      removeEdgeConnectedBackground(data, info, bg, tolerance);
      pipeline = sharp(data, { raw: info });
    }

    const outputPath = path.join(outputDir, `${name}.png`);
    let trimOffsetLeft = 0;
    let trimOffsetTop = 0;
    let result;
    if (item.trim === false) {
      result = await pipeline.png().toFile(outputPath);
    } else {
      result = await pipeline
        .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: Number(item.trimThreshold ?? 4) })
        .png()
        .toFile(outputPath);
      trimOffsetLeft = Math.max(0, result.trimOffsetLeft ?? 0);
      trimOffsetTop = Math.max(0, result.trimOffsetTop ?? 0);
    }

    manifest.push({
      name,
      file: path.basename(outputPath),
      source: path.basename(input),
      sourceBounds: { x: box.left, y: box.top, width: box.width, height: box.height },
      placedBounds: {
        x: box.left + trimOffsetLeft,
        y: box.top + trimOffsetTop,
        width: result.width,
        height: result.height,
      },
      backgroundRemoved: Boolean(item.background),
    });
  }

  const manifestPath = path.join(outputDir, 'asset-manifest.json');
  await fs.writeFile(manifestPath, `${JSON.stringify({
    source: displayPath(input, reportPathMode),
    sourceSize,
    resourceLimits: { maxInputBytes, maxPixels, maxAssets },
    publicSafe,
    assets: manifest,
  }, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify({
    outputDir: displayPath(outputDir, reportPathMode),
    manifest: displayPath(manifestPath, reportPathMode),
    count: manifest.length,
    publicSafe,
  }, null, 2)}\n`);
}

main().catch(error => {
  const debug = process.argv.includes('--debug');
  process.stderr.write(`${formatError(error, debug)}\n`);
  process.exit(1);
});
