import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveRuntimeRoot } from '../scripts/install-local-runtime.mjs';

test('local runtime installer always uses a fixed child directory', () => {
  const parent = path.join(os.tmpdir(), 'portable-runtime-fixture');
  assert.equal(resolveRuntimeRoot(parent), path.join(parent, 'reconstruct-editable-ppt-portable'));
});

test('local runtime installer refuses broad root and home targets', () => {
  assert.throws(() => resolveRuntimeRoot(path.parse(process.cwd()).root), /dedicated local cache/);
  assert.throws(() => resolveRuntimeRoot(os.homedir()), /dedicated local cache/);
});
