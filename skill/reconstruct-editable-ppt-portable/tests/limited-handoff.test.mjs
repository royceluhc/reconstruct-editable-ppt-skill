import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createLimitedHandoff } from '../scripts/write-limited-handoff.mjs';

test('limited handoff binds exact artifacts without exposing absolute paths', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'limited-handoff-'));
  try {
    const pptx = path.join(root, 'synthetic.pptx');
    const audit = path.join(root, 'editability.json');
    const pptxBytes = Buffer.from('synthetic-pptx');
    const auditBytes = Buffer.from(`${JSON.stringify({ slideCount: 2, warningCount: 1 })}\n`);
    await fs.writeFile(pptx, pptxBytes);
    await fs.writeFile(audit, auditBytes);

    const result = await createLimitedHandoff({ pptx, audit });
    assert.equal(result.schemaVersion, 1);
    assert.equal(result.originatingMode, 'limited');
    assert.equal(result.visualFidelityStatus, 'unverified');
    assert.equal(result.pptx.file, 'synthetic.pptx');
    assert.equal(result.editabilityAudit.file, 'editability.json');
    assert.equal(result.editabilityAudit.slideCount, 2);
    assert.equal(result.editabilityAudit.warningCount, 1);
    assert.equal(result.pptx.sha256, crypto.createHash('sha256').update(pptxBytes).digest('hex'));
    assert(!JSON.stringify(result).includes(root));
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('limited handoff rejects malformed audit JSON', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'limited-handoff-invalid-'));
  try {
    const pptx = path.join(root, 'synthetic.pptx');
    const audit = path.join(root, 'editability.json');
    await fs.writeFile(pptx, 'pptx');
    await fs.writeFile(audit, '{}');
    await assert.rejects(createLimitedHandoff({ pptx, audit }), /missing slideCount or warningCount/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
