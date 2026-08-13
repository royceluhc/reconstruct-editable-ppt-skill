# Portable Script Usage

Install the locked script dependencies on a reliable local filesystem:

```bash
cd /abs/reconstruct-editable-ppt
npm ci --ignore-scripts
```

An Agent Skills host may provide compatible dependencies through an explicit environment variable:

```bash
SKILL_NODE_MODULES="/path/to/compatible/node_modules" \
node /abs/skill/scripts/extract-transparent-assets.mjs ...
```

An explicitly configured `SKILL_NODE_MODULES` takes precedence over dependencies beside the skill. This allows a skill stored on a cloud drive to use dependencies installed on a reliable local filesystem. `SKILL_NODE_MODULES` must not be persisted as a machine-specific path inside the skill. Codex hosts may additionally set `CODEX_NODE_MODULES` as an adapter-level compatibility fallback; no Codex cache path is hard-coded here.

Do not install `node_modules` on cloud drives, synchronized folders, network mounts, or FUSE filesystems. Prefer a persistent local cache; use `/tmp` only when no persistent local cache is available. After installation, run `npm run check` with `SKILL_NODE_MODULES` set. The skill does not require `NODE_PATH`.

For a one-command local runtime installation plus full verification:

```bash
node scripts/install-local-runtime.mjs --runtime-parent /path/to/local-cache
```

All scripts default to basename-only paths in reports. Use `--path-mode relative` only for a controlled workspace and `--path-mode absolute` only for local debugging. The `--debug` flag may expose local paths in stack traces and must not be used in shared release logs.

The helpers fail closed on excessive input size, decoded image pixels, asset count, ZIP entry count, uncompressed PPTX size, and suspicious ZIP compression ratios. Defaults are intentionally conservative. Raise a limit only for a trusted local artifact after confirming available memory and storage; never raise limits for an untrusted upload simply to make it pass.

## Extract transparent assets

```bash
node scripts/extract-transparent-assets.mjs \
  --input /abs/reference.png \
  --spec /abs/assets.json \
  --output /abs/assets-output \
  --public-safe
```

Example `assets.json`:

```json
{
  "assets": [
    {
      "name": "complex-icon",
      "x": 120,
      "y": 80,
      "width": 240,
      "height": 180,
      "background": "#FFFFFF",
      "tolerance": 18,
      "trim": true,
      "trimThreshold": 4
    }
  ]
}
```

- Coordinates use source-image pixels.
- `background` is optional. When present, only edge-connected pixels near that color are removed; matching internal highlights remain.
- `tolerance` is RGB Euclidean distance and defaults to `18`.
- `trim` defaults to true.
- Output includes individual PNG files and `asset-manifest.json` with source and placed bounds.
- `--public-safe` replaces semantic asset names with generic numbered names and keeps report paths sanitized.

## Audit PPTX editability

```bash
node scripts/audit-pptx-editability.mjs \
  --input /abs/deck.pptx \
  --output /abs/editability-report.json \
  --coverage-warning 0.85
```

The report checks editable text, object counts, single-image coverage, and suspicious combined raster coverage. It is heuristic and never replaces full-size visual inspection or object selection in PowerPoint.

It also flags text runs containing system Emoji because their appearance can vary across operating systems and renderers. The warning does not prohibit intentional Emoji; review or disclose each occurrence.

## Write a Limited-mode handoff

```bash
node scripts/write-limited-handoff.mjs \
  --pptx /abs/deck.pptx \
  --audit /abs/editability-report.json \
  --output /abs/limited-handoff.json
```

The handoff uses basename-only identifiers and binds the exact PPTX and audit report with SHA-256. Create it only after auditing the saved PPTX. The output path must not already exist.

## Render the exported PPTX

Choose the renderer using [backend-selection.md](backend-selection.md). A Codex host uses its current installed Presentations rendering helper; other hosts use their native presentation renderer or an approved code-backend renderer. Always render the saved PPTX, not only an in-memory preview, and record renderer name/version in delivery notes.

## Compare rendered slides

```bash
node scripts/compare-rendered-slides.mjs \
  --reference /abs/reference-images \
  --rendered /abs/rendered-slide-images \
  --output /abs/comparison-output \
  --threshold 0.1 \
  --public-safe
```

Inputs may be one image or a directory of numerically sortable images. The script does not render PPTX files. Without `--public-safe`, it creates side-by-side reference/render/difference images and `comparison-report.json`. Public-safe mode writes metrics only and omits image composites. Metrics are diagnostic only.

## Run the release preflight

Before any public or external package is delivered:

```bash
node scripts/release-preflight.mjs \
  --target /abs/release-candidate \
  --output /tmp/release-preflight-report.json
```

This candidate-side scan uses public generic rules and fails on personal paths, email addresses, phone numbers, common secret patterns, and document/rendered binaries. Project-specific private deny lists must be scanned by trusted tooling outside the release candidate. Never pass a private rule file, its path, or its contents to candidate code. Read [release-safety.md](release-safety.md) for the full policy.

The preflight scans UTF-8 content regardless of filename extension, rejects symbolic links and other special files, rejects unclassified binary content by default, and never prints matched secret text. Its size limit can be lowered for tests with `--max-file-bytes`; files above the configured limit fail closed.
