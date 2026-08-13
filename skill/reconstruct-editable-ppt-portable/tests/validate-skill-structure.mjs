import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const skill = await fs.readFile(path.join(root, 'SKILL.md'), 'utf8');
const frontmatter = skill.match(/^---\n([\s\S]*?)\n---\n/);
assert(frontmatter, 'SKILL.md must start with YAML frontmatter.');
const fields = [...frontmatter[1].matchAll(/^([a-z_]+):\s*(.+)$/gm)].map(match => match[1]);
assert.deepEqual(fields.sort(), ['description', 'name']);
assert.match(frontmatter[1], /^name:\s*reconstruct-editable-ppt-portable$/m);
assert.match(frontmatter[1], /^description:\s*\S.+$/m);
assert(skill.length < 30_000, 'SKILL.md should remain concise.');

const agent = await fs.readFile(path.join(root, 'agents', 'openai.yaml'), 'utf8');
for (const key of ['display_name:', 'short_description:', 'default_prompt:']) assert(agent.includes(key), `agents/openai.yaml is missing ${key}`);
assert(agent.includes('$reconstruct-editable-ppt-portable'), 'Default prompt must explicitly invoke the Skill.');
for (const file of [
  'backend-selection.md',
  'backend-contract.md',
  'codex-presentations-adapter.md',
  'native-presentation-adapter.md',
  'generic-code-adapter.md',
  'rendering-adapter.md',
  'limited-mode-handoff.md',
  'installation.md',
]) {
  await fs.access(path.join(root, 'references', file));
}
process.stdout.write('Skill structure validation passed.\n');
