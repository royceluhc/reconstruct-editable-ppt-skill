#!/usr/bin/env node

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { displayPath, formatError, parseArgs, pathMode } from './privacy-utils.mjs';
import { DEFAULT_LIMITS, positiveInteger, readRegularFile, validateZipLimits } from './resource-limits.mjs';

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

const JSZip = loadPackage('jszip');

function matches(xml, regex) {
  return [...xml.matchAll(regex)];
}

function decodeXml(value) {
  return value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&');
}

function naturalSlideNumber(name) {
  return Number(name.match(/slide(\d+)\.xml$/)?.[1] ?? Number.MAX_SAFE_INTEGER);
}

function unionCoverage(rectangles, slideSize) {
  if (!slideSize || rectangles.length === 0) return 0;
  const clipped = rectangles.map(rect => ({
    x1: Math.max(0, rect.x),
    y1: Math.max(0, rect.y),
    x2: Math.min(slideSize.width, rect.x + rect.width),
    y2: Math.min(slideSize.height, rect.y + rect.height),
  })).filter(rect => rect.x2 > rect.x1 && rect.y2 > rect.y1);
  const xs = [...new Set(clipped.flatMap(rect => [rect.x1, rect.x2]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i += 1) {
    const left = xs[i];
    const right = xs[i + 1];
    if (right <= left) continue;
    const intervals = clipped
      .filter(rect => rect.x1 < right && rect.x2 > left)
      .map(rect => [rect.y1, rect.y2])
      .sort((a, b) => a[0] - b[0]);
    if (!intervals.length) continue;
    let coveredY = 0;
    let [start, end] = intervals[0];
    for (const [nextStart, nextEnd] of intervals.slice(1)) {
      if (nextStart <= end) end = Math.max(end, nextEnd);
      else {
        coveredY += end - start;
        [start, end] = [nextStart, nextEnd];
      }
    }
    coveredY += end - start;
    area += (right - left) * coveredY;
  }
  return area / (slideSize.width * slideSize.height);
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.input) {
    throw new Error('Usage: audit-pptx-editability.mjs --input deck.pptx [--output report.json] [--coverage-warning 0.85] [--path-mode basename|relative|absolute] [--debug]');
  }
  const input = path.resolve(args.input);
  const coverageWarning = Number(args['coverage-warning'] ?? 0.85);
  if (!Number.isFinite(coverageWarning) || coverageWarning <= 0 || coverageWarning > 1) {
    throw new Error('--coverage-warning must be greater than 0 and no greater than 1.');
  }
  const maxInputBytes = positiveInteger(args['max-input-bytes'], '--max-input-bytes', DEFAULT_LIMITS.inputBytes);
  const maxEntries = positiveInteger(args['max-zip-entries'], '--max-zip-entries', DEFAULT_LIMITS.zipEntries);
  const maxEntryBytes = positiveInteger(args['max-zip-entry-bytes'], '--max-zip-entry-bytes', DEFAULT_LIMITS.zipEntryBytes);
  const maxUncompressedBytes = positiveInteger(args['max-uncompressed-bytes'], '--max-uncompressed-bytes', DEFAULT_LIMITS.zipUncompressedBytes);
  const maxCompressionRatio = positiveInteger(args['max-compression-ratio'], '--max-compression-ratio', DEFAULT_LIMITS.zipCompressionRatio);
  const zip = await JSZip.loadAsync(await readRegularFile(input, maxInputBytes, 'PPTX input'));
  validateZipLimits(zip, { maxEntries, maxEntryBytes, maxUncompressedBytes, maxCompressionRatio });
  const presentationXml = await zip.file('ppt/presentation.xml')?.async('string');
  if (!presentationXml) throw new Error('Invalid PPTX: ppt/presentation.xml not found.');
  const sizeMatch = presentationXml.match(/<p:sldSz\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/);
  const slideSize = sizeMatch ? { width: Number(sizeMatch[1]), height: Number(sizeMatch[2]) } : null;

  const slideFiles = Object.keys(zip.files)
    .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => naturalSlideNumber(a) - naturalSlideNumber(b));

  const slides = [];
  const globalWarnings = [];
  for (const slideFile of slideFiles) {
    const xml = await zip.file(slideFile).async('string');
    const textRuns = matches(xml, /<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g).map(m => decodeXml(m[1]));
    const pictureBlocks = matches(xml, /<p:pic\b[\s\S]*?<\/p:pic>/g).map(m => m[0]);
    const pictureCoverage = pictureBlocks.map(block => {
      const off = block.match(/<a:off\b[^>]*\bx="(-?\d+)"[^>]*\by="(-?\d+)"/);
      const ext = block.match(/<a:ext\b[^>]*\bcx="(\d+)"[^>]*\bcy="(\d+)"/);
      if (!slideSize || !off || !ext) return null;
      const width = Number(ext[1]);
      const height = Number(ext[2]);
      return {
        x: Number(off[1]),
        y: Number(off[2]),
        width,
        height,
        areaRatio: (width * height) / (slideSize.width * slideSize.height),
      };
    }).filter(Boolean);
    const maxImageCoverage = pictureCoverage.length ? Math.max(...pictureCoverage.map(item => item.areaRatio)) : 0;
    const combinedImageCoverage = unionCoverage(pictureCoverage, slideSize);
    const largePictureCount = pictureCoverage.filter(item => item.areaRatio >= 0.15).length;
    const warnings = [];
    if (textRuns.length === 0) warnings.push('No editable text runs detected.');
    if (maxImageCoverage >= coverageWarning) warnings.push(`A single raster image covers approximately ${(maxImageCoverage * 100).toFixed(1)}% of the slide.`);
    if (pictureBlocks.length === 1 && textRuns.length <= 1 && maxImageCoverage >= 0.5) warnings.push('Slide may be substantially flattened.');
    if (combinedImageCoverage >= coverageWarning && maxImageCoverage < coverageWarning) warnings.push(`Multiple raster images jointly cover approximately ${(combinedImageCoverage * 100).toFixed(1)}% of the slide.`);
    if (largePictureCount >= 3 && combinedImageCoverage >= 0.65 && textRuns.length <= 3) warnings.push('Slide may be flattened into multiple raster tiles.');

    const report = {
      slide: naturalSlideNumber(slideFile),
      textRunCount: textRuns.length,
      textCharacterCount: textRuns.join('').length,
      shapeCount: matches(xml, /<p:sp\b/g).length,
      groupShapeCount: matches(xml, /<p:grpSp\b/g).length,
      pictureCount: pictureBlocks.length,
      graphicFrameCount: matches(xml, /<p:graphicFrame\b/g).length,
      lineGeometryCount: matches(xml, /<a:prstGeom\b[^>]*\bprst="line"/g).length,
      maxImageCoverage,
      combinedImageCoverage,
      largePictureCount,
      pictures: pictureCoverage,
      warnings,
    };
    slides.push(report);
    for (const warning of warnings) globalWarnings.push(`Slide ${report.slide}: ${warning}`);
  }

  const result = {
    input: displayPath(input, pathMode(args)),
    slideSize,
    slideCount: slides.length,
    heuristicCoverageWarning: coverageWarning,
    resourceLimits: { maxInputBytes, maxEntries, maxEntryBytes, maxUncompressedBytes, maxCompressionRatio },
    warningCount: globalWarnings.length,
    warnings: globalWarnings,
    slides,
    note: 'Coverage warnings are heuristics. Review the rendered slide and intended visual granularity before deciding whether an image is acceptable.',
  };
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (args.output) await fs.writeFile(path.resolve(args.output), json);
  process.stdout.write(json);
}

main().catch(error => {
  const debug = process.argv.includes('--debug');
  process.stderr.write(`${formatError(error, debug)}\n`);
  process.exit(1);
});
