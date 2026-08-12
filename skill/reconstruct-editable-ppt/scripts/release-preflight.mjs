#!/usr/bin/env node

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { displayPath, formatError, parseArgs } from './privacy-utils.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultTarget = path.resolve(scriptDir, '..');
const ignoredDirectories = new Set(['.git', 'node_modules', '__pycache__']);
const textExtensions = new Set([
  '.cjs', '.csv', '.html', '.js', '.json', '.md', '.mjs', '.py', '.svg', '.toml', '.ts', '.txt', '.xml', '.yaml', '.yml',
]);
const restrictedBinaryExtensions = new Set([
  '.docx', '.gif', '.jpeg', '.jpg', '.pdf', '.png', '.pptx', '.webp', '.xlsx', '.zip',
]);

const detectors = [
  { id: 'macos-home-path', regex: /\/Users\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._~%+\-\u4e00-\u9fff ]+)*/g },
  { id: 'linux-home-path', regex: /\/home\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._~%+\-\u4e00-\u9fff ]+)*/g },
  { id: 'windows-home-path', regex: /[A-Za-z]:\\Users\\[A-Za-z0-9._-]+(?:\\[^\s"']+)*/g },
  { id: 'email-address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { id: 'china-mobile-number', regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g },
  { id: 'private-key', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
  { id: 'github-token', regex: /\b(?:ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}\b/g },
  { id: 'openai-token', regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g },
  { id: 'generic-secret-assignment', regex: /\b(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\b\s*[:=]\s*["'][^"'\n]{8,}["']/gi },
];

async function collectFiles(root) {
  const files = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) files.push(full);
    }
  }
  await walk(root);
  return files.sort();
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function safeEvidence(value) {
  const compact = value.replace(/\s+/g, ' ').trim();
  if (compact.length <= 48) return compact;
  return `${compact.slice(0, 24)}…${compact.slice(-12)}`;
}

async function main() {
  const args = parseArgs(process.argv);
  const target = path.resolve(args.target ?? defaultTarget);
  if (args['deny-file']) {
    throw new Error('Private deny lists must be scanned by trusted tooling outside the release candidate. Do not pass private rule paths to candidate code.');
  }
  const files = await collectFiles(target);
  const findings = [];

  for (const file of files) {
    const relative = path.relative(target, file);
    const extension = path.extname(file).toLowerCase();
    if (restrictedBinaryExtensions.has(extension)) {
      if (!args['allow-binary']) {
        findings.push({
          severity: 'high',
          rule: 'restricted-binary-artifact',
          file: relative,
          message: 'Rendered or document binary requires explicit review before public release.',
        });
      }
      continue;
    }
    if (!textExtensions.has(extension) && path.basename(file) !== 'SKILL.md') continue;
    const text = await fs.readFile(file, 'utf8');

    for (const detector of detectors) {
      detector.regex.lastIndex = 0;
      for (const match of text.matchAll(detector.regex)) {
        findings.push({
          severity: detector.id.includes('token') || detector.id.includes('secret') || detector.id === 'private-key' ? 'critical' : 'high',
          rule: detector.id,
          file: relative,
          line: lineNumberAt(text, match.index ?? 0),
          evidence: safeEvidence(match[0]),
        });
      }
    }

  }

  const report = {
    target: displayPath(target, 'basename'),
    scannedFileCount: files.length,
    findingCount: findings.length,
    status: findings.length === 0 ? 'pass' : 'fail',
    findings,
    note: 'This candidate-side scan uses public generic rules only. Project-specific private terms must be scanned by trusted external tooling. A pass does not replace intellectual-property and information-security approval.',
  };
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (args.output) await fs.writeFile(path.resolve(args.output), json);
  process.stdout.write(json);
  if (findings.length) process.exitCode = 1;
}

main().catch(error => {
  const debug = process.argv.includes('--debug');
  process.stderr.write(`${formatError(error, debug)}\n`);
  process.exit(1);
});
