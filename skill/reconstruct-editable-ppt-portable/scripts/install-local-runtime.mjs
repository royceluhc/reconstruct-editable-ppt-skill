#!/usr/bin/env node

import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const skillRoot = path.resolve(scriptDir, '..');
const runtimeDirectoryName = 'reconstruct-editable-ppt-portable';

function argument(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1];
}

export function resolveRuntimeRoot(runtimeParent) {
  const parent = path.resolve(runtimeParent);
  const filesystemRoot = path.parse(parent).root;
  if (parent === filesystemRoot || parent === os.homedir()) {
    throw new Error('--runtime-parent must be a dedicated local cache directory, not the filesystem root or home directory.');
  }
  return path.join(parent, runtimeDirectoryName);
}

function run(command, args, options) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}.`);
}

async function main() {
  const runtimeParent = argument('--runtime-parent');
  if (!runtimeParent) throw new Error('Usage: node scripts/install-local-runtime.mjs --runtime-parent /path/to/local-cache');
  const runtimeRoot = resolveRuntimeRoot(runtimeParent);
  await fs.mkdir(runtimeRoot, { recursive: true });
  const runtimeStat = await fs.lstat(runtimeRoot);
  if (!runtimeStat.isDirectory() || runtimeStat.isSymbolicLink()) throw new Error('Runtime target must be a real directory, not a symbolic link.');

  for (const file of ['package.json', 'package-lock.json']) {
    await fs.copyFile(path.join(skillRoot, file), path.join(runtimeRoot, file));
  }

  run('npm', ['ci', '--ignore-scripts'], { cwd: runtimeRoot });
  const moduleRoot = path.join(runtimeRoot, 'node_modules');
  run('npm', ['run', 'check'], {
    cwd: skillRoot,
    env: { ...process.env, SKILL_NODE_MODULES: moduleRoot },
  });

  process.stdout.write(`${JSON.stringify({
    status: 'pass',
    runtimeRoot,
    moduleRoot,
    nextStep: `Set SKILL_NODE_MODULES to ${moduleRoot} when invoking the skill helpers.`,
  }, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(error => {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
});
