#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { displayPath, formatError, parseArgs } from './privacy-utils.mjs';
import { DEFAULT_LIMITS, readRegularFile } from './resource-limits.mjs';

async function fileRecord(file, maxBytes) {
  const bytes = await readRegularFile(file, maxBytes, 'handoff input');
  return {
    file: displayPath(file, 'basename'),
    bytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
  };
}

export async function createLimitedHandoff({ pptx, audit, maxBytes = DEFAULT_LIMITS.inputBytes }) {
  const auditBytes = await readRegularFile(audit, maxBytes, 'editability audit');
  let auditJson;
  try {
    auditJson = JSON.parse(auditBytes.toString('utf8'));
  } catch {
    throw new Error('Editability audit must be valid JSON.');
  }
  if (!Number.isInteger(auditJson.slideCount) || !Number.isInteger(auditJson.warningCount)) {
    throw new Error('Editability audit is missing slideCount or warningCount.');
  }
  return {
    schemaVersion: 1,
    originatingMode: 'limited',
    visualFidelityStatus: 'unverified',
    pptx: await fileRecord(pptx, maxBytes),
    editabilityAudit: {
      ...(await fileRecord(audit, maxBytes)),
      slideCount: auditJson.slideCount,
      warningCount: auditJson.warningCount,
    },
    requiredNextStep: 'Verify hashes, render the exact saved PPTX in a trusted environment, and compare every slide with the approved references.',
    relabelPolicy: 'External evidence may be appended, but the originating run remains limited.',
  };
}

async function main() {
  const args = parseArgs(process.argv);
  if (!args.pptx || !args.audit || !args.output) {
    throw new Error('Usage: write-limited-handoff.mjs --pptx deck.pptx --audit editability-report.json --output limited-handoff.json');
  }
  const result = await createLimitedHandoff({ pptx: path.resolve(args.pptx), audit: path.resolve(args.audit) });
  const output = path.resolve(args.output);
  await fs.writeFile(output, `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write(`${formatError(error, process.argv.includes('--debug'))}\n`);
    process.exit(1);
  });
}
