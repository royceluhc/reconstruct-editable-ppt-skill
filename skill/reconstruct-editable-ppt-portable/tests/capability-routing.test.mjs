import assert from 'node:assert/strict';
import test from 'node:test';
import { selectBackend } from '../scripts/select-backend.mjs';

test('routes a complete Codex capability declaration to the Codex full adapter', () => {
  assert.deepEqual(selectBackend({ codexPresentations: true, canRenderPptx: true, canInspectPptx: true, canReadReferenceImages: true }), {
    mode: 'full', adapter: 'codex-presentations-adapter.md', reason: 'Codex Presentations can create, inspect, and render the saved PPTX.',
  });
});

test('routes a generic code backend with saved-file rendering to full mode', () => {
  const result = selectBackend({ codePptx: true, canRenderPptx: true, canReadReferenceImages: true });
  assert.equal(result.mode, 'full');
  assert.equal(result.adapter, 'generic-code-adapter.md');
});

test('does not call an unrenderable PPTX visually verified', () => {
  const result = selectBackend({ nativePresentation: true, canReadReferenceImages: true });
  assert.equal(result.mode, 'limited');
});

test('fails safely to guidance-only without reference inspection or PPTX capability', () => {
  assert.equal(selectBackend({ codePptx: true }).mode, 'guidance-only');
  assert.equal(selectBackend({ canReadReferenceImages: true }).mode, 'guidance-only');
});
