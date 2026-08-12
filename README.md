# Reconstruct Editable PPT Skill

An Agent Skill for reconstructing high-resolution slide visuals as high-fidelity, editable PowerPoint files.

The workflow preserves the supplied visual as the source of truth while rebuilding primary text, structural graphics, charts, tables, lines, and process elements as editable PowerPoint objects. Complex visual effects may remain isolated, tightly cropped transparent assets when native reconstruction would materially reduce fidelity.

## What it does

- classifies each reference slide into editable information, editable structure, and complex visual assets;
- requires a slide object map and representative-slide calibration before batch production;
- reconstructs primary text and simple structures as native PowerPoint objects;
- extracts isolated transparent assets without flattening a full slide;
- audits PPTX editability and suspicious raster coverage;
- compares rendered slide images with references using diagnostic metrics and full-size review;
- includes public-release safety guidance and a blocking generic preflight scan.
- includes reproducible synthetic functional tests and fail-closed resource limits for helper scripts.

## Requirements

- Codex with the `Presentations` skill available;
- Node.js 22 or newer for the bundled helper scripts;
- PowerPoint or another compatible application for final object-level inspection.

## Install as a Codex Skill

Clone the repository, install the locked helper dependencies, then copy or link the Skill directory:

```bash
git clone https://github.com/royceluhc/reconstruct-editable-ppt-skill.git
cd reconstruct-editable-ppt-skill/skill/reconstruct-editable-ppt
npm ci --ignore-scripts
mkdir -p ~/.codex/skills
ln -s "$(pwd)" ~/.codex/skills/reconstruct-editable-ppt
```

Restart Codex, then invoke it explicitly:

```text
Use $reconstruct-editable-ppt to reconstruct these slide reference images as a high-fidelity editable PPTX.
```

## Included helpers

- `extract-transparent-assets.mjs`: crop and trim isolated image assets;
- `audit-pptx-editability.mjs`: inspect editable text, native objects, and raster coverage;
- `compare-rendered-slides.mjs`: compare already-rendered slide images;
- `release-preflight.mjs`: scan a public candidate with generic safety rules.

See `references/script-usage.md` for command examples.

Run the same checks used by CI:

```bash
cd skill/reconstruct-editable-ppt
npm ci --ignore-scripts
npm run check
npm audit --audit-level=high --omit=dev
```

## Privacy and release safety

This repository contains no proprietary slide screenshots, business decks, official logos, customer data, or production PPTX files. The included tests and records are synthetic or sanitized text artifacts.

The candidate-side preflight intentionally does not accept private project deny lists. Project-specific private rules must be handled by trusted tooling outside candidate code so their contents and paths cannot leak into logs or artifacts.

## Limits

- Image-difference metrics are diagnostic, not a universal acceptance threshold.
- The Skill does not grant rights to third-party fonts, logos, photos, illustrations, or source presentations.
- Final fidelity and editability require full-size visual review and object selection in PowerPoint.

## License

MIT. See [LICENSE](LICENSE).

The standalone Skill archive also carries `LICENSE` and `THIRD_PARTY_NOTICES.md` inside the Skill folder.
