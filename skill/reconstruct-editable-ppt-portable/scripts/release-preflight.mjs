#!/usr/bin/env node

import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { displayPath, formatError, parseArgs } from './privacy-utils.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultTarget = path.resolve(scriptDir, '..');
const ignoredDirectories = new Set(['.git', 'node_modules', '__pycache__']);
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

const defaultMaxFileBytes = 5 * 1024 * 1024;

async function collectFiles(root) {
  const files = [];
  const specialFiles = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) files.push(full);
      else specialFiles.push({
        file: full,
        type: entry.isSymbolicLink() ? 'symbolic-link' : 'special-file',
      });
    }
  }
  await walk(root);
  return {
    files: files.sort(),
    specialFiles: specialFiles.sort((a, b) => a.file.localeCompare(b.file)),
  };
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function positiveInteger(value, name, fallback) {
  const parsed = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new Error(`${name} must be a positive integer.`);
  return parsed;
}

function decodeText(buffer) {
  if (buffer.includes(0)) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    let controls = 0;
    for (const character of text) {
      const code = character.codePointAt(0);
      if (code < 32 && code !== 9 && code !== 10 && code !== 13) controls += 1;
    }
    if (text.length > 0 && controls / text.length > 0.02) return null;
    return text;
  } catch {
    return null;
  }
}

async function readRegularFileNoFollow(file, maxFileBytes) {
  const handle = await fs.open(file, fsConstants.O_RDONLY | (fsConstants.O_NOFOLLOW ?? 0));
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) throw new Error('Path changed to a non-regular file during scanning.');
    if (stat.size > maxFileBytes) return { oversized: true, size: stat.size };
    return { oversized: false, size: stat.size, buffer: await handle.readFile() };
  } finally {
    await handle.close();
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const target = path.resolve(args.target ?? defaultTarget);
  const targetStat = await fs.lstat(target);
  if (targetStat.isSymbolicLink() || !targetStat.isDirectory()) throw new Error('Release target must be a regular directory, not a symbolic link.');
  if (args['deny-file']) {
    throw new Error('Private deny lists must be scanned by trusted tooling outside the release candidate. Do not pass private rule paths to candidate code.');
  }
  const maxFileBytes = positiveInteger(args['max-file-bytes'], '--max-file-bytes', defaultMaxFileBytes);
  const { files, specialFiles } = await collectFiles(target);
  const findings = [];

  for (const item of specialFiles) {
    findings.push({
      severity: 'critical',
      rule: item.type,
      file: path.relative(target, item.file),
      message: 'Release candidates may contain regular files and directories only.',
    });
  }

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
    const candidate = await readRegularFileNoFollow(file, maxFileBytes);
    if (candidate.oversized) {
      findings.push({
        severity: 'high',
        rule: 'oversized-unscanned-file',
        file: relative,
        size: candidate.size,
        maxFileBytes,
        message: 'File exceeds the public scanner limit and cannot be released without trusted external review.',
      });
      continue;
    }
    const text = decodeText(candidate.buffer);
    if (text === null) {
      if (!args['allow-binary']) {
        findings.push({
          severity: 'high',
          rule: 'unclassified-binary-artifact',
          file: relative,
          message: 'Binary or non-UTF-8 content is rejected unless it is reviewed by trusted external tooling.',
        });
      }
      continue;
    }

    for (const detector of detectors) {
      detector.regex.lastIndex = 0;
      for (const match of text.matchAll(detector.regex)) {
        findings.push({
          severity: detector.id.includes('token') || detector.id.includes('secret') || detector.id === 'private-key' ? 'critical' : 'high',
          rule: detector.id,
          file: relative,
          line: lineNumberAt(text, match.index ?? 0),
          evidence: '[redacted]',
          matchedCharacterCount: match[0].length,
        });
      }
    }

  }

  const report = {
    target: displayPath(target, 'basename'),
    scannedFileCount: files.length + specialFiles.length,
    maxFileBytes,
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
