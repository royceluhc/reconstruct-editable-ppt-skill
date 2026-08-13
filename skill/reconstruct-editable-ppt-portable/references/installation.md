# Portable Installation and Verification

This package targets development agents that support the Agent Skills convention. It does not prescribe a single agent product, CLI, or filesystem path.

## Install

1. Consult the target agent's documentation for its configured skills directory or supported repository-based skill installation method.
2. Copy the complete `reconstruct-editable-ppt-portable` directory without renaming files inside it. The skill folder name must remain `reconstruct-editable-ppt-portable`.
3. If the target will run the bundled Node.js helpers and the skill is stored on a normal local filesystem, run the following inside the skill directory:

```bash
npm ci --ignore-scripts
```

4. Do not add generated PPTX, rendered reference imagery, private rules, source business materials, or local paths to the skill directory.

## Cloud-drive and synchronized-filesystem installation

Do not install `node_modules` into a cloud drive, network-mounted directory, FUSE mount, or continuously synchronized folder. A successful `npm ci` exit code does not prove that every installed file was written intact; storage-layer failures can leave zero-byte or truncated dependency files.

Prefer a persistent, non-synchronized local cache. Keep the skill package in the Agent's skills directory, but install only its dependencies into a local runtime copy whose final directory name remains `reconstruct-editable-ppt-portable`:

```bash
node scripts/install-local-runtime.mjs --runtime-parent /path/to/persistent-local-cache
```

The installer copies only the locked dependency manifests into a fixed child directory, runs `npm ci`, then runs the complete skill check using the external dependencies. Its final JSON output gives the `SKILL_NODE_MODULES` path to use.

If the cloud computer has no persistent local cache, use a dedicated `/tmp` parent as a fallback:

```bash
node scripts/install-local-runtime.mjs --runtime-parent /tmp/ppt-skill-runtime
```

That directory may be cleared after restart, so repeat the same command whenever it is missing. Keep `SKILL_NODE_MODULES` pointed at the `moduleRoot` returned by the installer.

If a damaged `node_modules` directory already exists beside the skill on the cloud drive, remove or quarantine that directory before use. An explicitly configured `SKILL_NODE_MODULES` now takes precedence, but retaining corrupted dependencies creates avoidable ambiguity for other commands and tools.

## Verify after installation

```bash
SKILL_NODE_MODULES="/path/to/local/node_modules" npm run check
node scripts/select-backend.mjs --capabilities capabilities.json
```

`NODE_PATH` is not required by this skill. All production helpers and bundled tests use the same portable loader and respect `SKILL_NODE_MODULES`. After installation, run `npm run check`; do not treat `npm ci` alone as an integrity check.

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

Keep this package separate from the existing `reconstruct-editable-ppt` stable skill. In Codex, the existing stable skill remains the preferred production route. The portable package has passed a representative non-Codex generation and editability forward test; each reconstruction still requires the capability mode and quality gates defined by this package. Limited-mode results remain visually unverified until a trusted renderer compares the saved file with its references.
