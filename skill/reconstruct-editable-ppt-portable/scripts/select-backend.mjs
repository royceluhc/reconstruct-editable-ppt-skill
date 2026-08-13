#!/usr/bin/env node

import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const MODES = new Set(['full', 'limited', 'guidance-only']);

export function selectBackend(raw = {}) {
  const c = {
    codexPresentations: Boolean(raw.codexPresentations),
    nativePresentation: Boolean(raw.nativePresentation),
    codePptx: Boolean(raw.codePptx),
    canRenderPptx: Boolean(raw.canRenderPptx),
    canInspectPptx: Boolean(raw.canInspectPptx),
    canReadReferenceImages: Boolean(raw.canReadReferenceImages),
  };
  if (!c.canReadReferenceImages) return { mode: 'guidance-only', adapter: null, reason: 'Reference images cannot be inspected at source resolution.' };
  if (c.codexPresentations && c.canRenderPptx && c.canInspectPptx) return { mode: 'full', adapter: 'codex-presentations-adapter.md', reason: 'Codex Presentations can create, inspect, and render the saved PPTX.' };
  if (c.nativePresentation && c.canRenderPptx && c.canInspectPptx) return { mode: 'full', adapter: 'native-presentation-adapter.md', reason: 'Native presentation capability can create, inspect, and render the saved PPTX.' };
  if (c.codePptx && c.canRenderPptx) return { mode: 'full', adapter: 'generic-code-adapter.md', reason: 'A code PPTX backend and saved-file renderer are available.' };
  if (c.nativePresentation || c.codePptx) return { mode: 'limited', adapter: c.nativePresentation ? 'native-presentation-adapter.md' : 'generic-code-adapter.md', reason: 'PPTX can be created, but saved-file visual verification is unavailable.' };
  return { mode: 'guidance-only', adapter: null, reason: 'No trustworthy PPTX creation backend is available.' };
}

async function main() {
  const args = process.argv.slice(2);
  const index = args.indexOf('--capabilities');
  if (index === -1 || !args[index + 1]) {
    process.stdout.write(`${JSON.stringify({ mode: 'guidance-only', reason: 'Pass --capabilities <json-file>; proprietary agent capabilities are intentionally not auto-detected.' }, null, 2)}\n`);
    return;
  }
  const result = selectBackend(JSON.parse(await fs.readFile(args[index + 1], 'utf8')));
  if (!MODES.has(result.mode)) throw new Error('Invalid backend mode.');
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
});
