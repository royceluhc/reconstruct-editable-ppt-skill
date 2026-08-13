import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadPackage, moduleDirectories } from '../scripts/package-loader.mjs';

const require = createRequire(import.meta.url);
const skillRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

test('portable loader prefers local dependencies and accepts an explicit generic override', () => {
  const previous = process.env.SKILL_NODE_MODULES;
  try {
    process.env.SKILL_NODE_MODULES = path.join(skillRoot, 'node_modules');
    const directories = moduleDirectories(skillRoot, skillRoot);
    assert.equal(directories[0], path.join(skillRoot, 'node_modules'));
    assert.equal(directories.includes(process.env.SKILL_NODE_MODULES), true);
    const jszip = loadPackage('jszip', { skillRoot, requireFn: require, cwd: skillRoot });
    assert.equal(typeof jszip, 'function');
  } finally {
    if (previous === undefined) delete process.env.SKILL_NODE_MODULES;
    else process.env.SKILL_NODE_MODULES = previous;
  }
});
