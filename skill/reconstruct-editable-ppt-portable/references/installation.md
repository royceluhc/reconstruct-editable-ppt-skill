# Portable Installation and Verification

This package targets development agents that support the Agent Skills convention. It does not prescribe a single agent product, CLI, or filesystem path.

## Install

1. Consult the target agent's documentation for its configured skills directory or supported repository-based skill installation method.
2. Copy the complete `reconstruct-editable-ppt-portable` directory without renaming files inside it. The skill folder name must remain `reconstruct-editable-ppt-portable`.
3. If the target will run the bundled Node.js helpers, run the following inside the skill directory:

```bash
npm ci --ignore-scripts
```

4. Do not add generated PPTX, rendered reference imagery, private rules, source business materials, or local paths to the skill directory.

## Verify after installation

```bash
npm run check
node scripts/select-backend.mjs --capabilities capabilities.json
```

`capabilities.json` is supplied by the agent/operator. Example for an environment that can use a generic PPTX code library and render the saved PPTX:

```json
{
  "codePptx": true,
  "canRenderPptx": true,
  "canInspectPptx": true,
  "canReadReferenceImages": true
}
```

The expected result is `mode: "full"` with `generic-code-adapter.md`. If the agent cannot render a saved PPTX, the expected safe result is `mode: "limited"`; it must not claim visual fidelity has been verified.

## Codex coexistence

Keep this package separate from the existing `reconstruct-editable-ppt` stable skill. In Codex, the existing stable skill remains the preferred production route. The portable experiment is a companion package until it has passed a representative non-Codex reconstruction and is explicitly approved for broader use.
