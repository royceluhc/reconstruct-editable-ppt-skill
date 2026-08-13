import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadPackage, moduleDirectories } from '../scripts/package-loader.mjs';

const require = createRequire(import.meta.url);
const skillRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('portable loader prefers an explicit external dependency directory', () => {
  const previous = process.env.SKILL_NODE_MODULES;
  try {
    process.env.SKILL_NODE_MODULES = previous || path.join(skillRoot, 'node_modules');
    const directories = moduleDirectories(skillRoot, skillRoot);
    assert.equal(directories[0], process.env.SKILL_NODE_MODULES);
    const jszip = loadPackage('jszip', { skillRoot, requireFn: require, cwd: skillRoot });
    assert.equal(typeof jszip, 'function');
  } finally {
    if (previous === undefined) delete process.env.SKILL_NODE_MODULES;
    else process.env.SKILL_NODE_MODULES = previous;
  }
});

test('portable loader falls back to skill-local dependencies when no override is set', () => {
  const previous = process.env.SKILL_NODE_MODULES;
  try {
    delete process.env.SKILL_NODE_MODULES;
    assert.equal(moduleDirectories(skillRoot, skillRoot)[0], path.join(skillRoot, 'node_modules'));
  } finally {
    if (previous === undefined) delete process.env.SKILL_NODE_MODULES;
    else process.env.SKILL_NODE_MODULES = previous;
  }
});

test('external dependencies override a damaged skill-local package', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'portable-loader-damaged-local-'));
  const fakeSkillRoot = path.join(root, 'cloud-skill');
  const externalModules = path.join(root, 'local-runtime', 'node_modules');
  const damagedPackage = path.join(fakeSkillRoot, 'node_modules', 'synthetic-package');
  const healthyPackage = path.join(externalModules, 'synthetic-package');
  const previous = process.env.SKILL_NODE_MODULES;
  try {
    await fs.mkdir(damagedPackage, { recursive: true });
    await fs.mkdir(healthyPackage, { recursive: true });
    await fs.writeFile(path.join(damagedPackage, 'index.js'), '');
    await fs.writeFile(path.join(healthyPackage, 'index.js'), 'module.exports = { source: "external-local-runtime" };\n');
    process.env.SKILL_NODE_MODULES = externalModules;
    const loaded = loadPackage('synthetic-package', { skillRoot: fakeSkillRoot, requireFn: require, cwd: fakeSkillRoot });
    assert.equal(loaded.source, 'external-local-runtime');
  } finally {
    if (previous === undefined) delete process.env.SKILL_NODE_MODULES;
    else process.env.SKILL_NODE_MODULES = previous;
    await fs.rm(root, { recursive: true, force: true });
  }
});
