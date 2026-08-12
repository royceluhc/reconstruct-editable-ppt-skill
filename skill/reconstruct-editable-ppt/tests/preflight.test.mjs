import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const script = fileURLToPath(new URL('../scripts/release-preflight.mjs', import.meta.url));

async function withFixture(callback) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ppt-skill-preflight-'));
  try {
    await callback(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

function run(target, ...extraArgs) {
  return spawnSync(process.execPath, [script, '--target', target, ...extraArgs], { encoding: 'utf8' });
}

test('clean UTF-8 files, including no-extension files, pass', async () => {
  await withFixture(async root => {
    await fs.writeFile(path.join(root, 'SKILL.md'), '---\nname: synthetic\ndescription: synthetic fixture\n---\n');
    await fs.writeFile(path.join(root, 'NOTICE'), 'synthetic public fixture\n');
    const result = run(root);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.equal(JSON.parse(result.stdout).status, 'pass');
  });
});

test('secret findings fail without echoing matched content', async () => {
  await withFixture(async root => {
    const secret = ['ghp', 'A'.repeat(28)].join('_');
    await fs.writeFile(path.join(root, 'SECRETFILE'), `${secret}\n`);
    const result = run(root);
    assert.equal(result.status, 1);
    assert.equal(result.stdout.includes(secret), false);
    const report = JSON.parse(result.stdout);
    assert.equal(report.findings[0].evidence, '[redacted]');
    assert.equal(report.findings[0].rule, 'github-token');
  });
});

test('symbolic links are rejected without following their target', async () => {
  await withFixture(async root => {
    const outside = path.join(os.tmpdir(), `outside-${Date.now()}.txt`);
    await fs.writeFile(outside, 'synthetic public text');
    try {
      await fs.symlink(outside, path.join(root, 'linked-file'));
      const result = run(root);
      assert.equal(result.status, 1);
      assert.equal(JSON.parse(result.stdout).findings.some(item => item.rule === 'symbolic-link'), true);
    } finally {
      await fs.rm(outside, { force: true });
    }
  });
});

test('unclassified binary and restricted binary files are rejected', async () => {
  await withFixture(async root => {
    await fs.writeFile(path.join(root, 'opaque.bin'), Buffer.from([0, 1, 2, 3]));
    await fs.writeFile(path.join(root, 'image.png'), Buffer.from([137, 80, 78, 71]));
    const result = run(root);
    assert.equal(result.status, 1);
    const rules = new Set(JSON.parse(result.stdout).findings.map(item => item.rule));
    assert.equal(rules.has('unclassified-binary-artifact'), true);
    assert.equal(rules.has('restricted-binary-artifact'), true);
  });
});

test('oversized files fail closed and private deny-list arguments are refused', async () => {
  await withFixture(async root => {
    await fs.writeFile(path.join(root, 'large.txt'), 'x'.repeat(128));
    const oversized = run(root, '--max-file-bytes', '64');
    assert.equal(oversized.status, 1);
    assert.equal(JSON.parse(oversized.stdout).findings[0].rule, 'oversized-unscanned-file');
    const denied = run(root, '--deny-file', '/private/rules.txt');
    assert.equal(denied.status, 1);
    assert.match(denied.stderr, /Private deny lists must be scanned by trusted tooling/);
  });
});
