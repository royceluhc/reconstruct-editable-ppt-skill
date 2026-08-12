---
name: reconstruct-editable-ppt
description: Reconstruct high-resolution slide visuals, generated slide images, or slide screenshots as high-fidelity editable PowerPoint files. Use when Codex is asked to convert a visual draft or reference image into PPTX, reproduce a slide image faithfully, follow the approved “visual-to-editable-PPT” workflow, preserve an existing slide design while making text and structural graphics editable, or audit fidelity and editability of a reconstructed presentation.
---

# Reconstruct Editable PPT

Rebuild slide visuals as editable PPTX without redesigning them. Preserve the reference image as the visual source of truth while separating editable information, editable structure, and complex visual assets.

## Required tool routing

1. Read and follow the available `Presentations` skill before creating or editing PPTX files.
2. Load bundled workspace dependencies before using slide or image libraries.
3. Use `ppt-master` only when master/layout analysis or deck-wide design governance materially helps; do not make it a mandatory production dependency.
4. Do not use Image Gen to replace supplied visual assets unless the user explicitly authorizes regeneration.

## Choose the reconstruction mode

- Use **high-fidelity hybrid reconstruction** by default: native text and simple structures plus isolated transparent image assets.
- Use **maximum native reconstruction** only when the user explicitly requests it and accepts possible visual approximation.
- Never flatten a slide into a full-page background image as the main reconstruction method.

## Workflow

### 1. Validate inputs

Confirm the presence of:

- high-resolution reference images;
- confirmed copy or content source when available;
- official logos, photographs, fonts, and brand assets when required;
- target aspect ratio and output location.

If exact copy is unavailable, use OCR as a draft and explicitly flag uncertain text. Do not invent missing wording, figures, labels, brands, or sources.

### 2. Build a slide object map

Inspect every reference at original resolution. Record each object’s role, bounds, z-order, style, source, and editability requirement.

Classify objects using [layer-classification.md](references/layer-classification.md). Read that file before reconstructing charts, tables, process diagrams, or dense infographics.

Use [object-map-template.md](references/object-map-template.md) for multi-slide work or any page with a chart, table, process, or dense infographic.

### 3. Calibrate before batch production

For multi-slide work, select the smallest representative set covering the distinct page types, such as a cover, data slide, and complex infographic. Reconstruct and render those pages first. Continue in bulk only after their fidelity, typography, and object granularity are stable.

Skip this gate for a single simple slide or when the user explicitly asks for immediate full production.

### 4. Reconstruct by layers

Follow [reconstruction-rules.md](references/reconstruction-rules.md).

Use native PowerPoint objects for:

- all primary text, figures, labels, notes, and page identifiers;
- cards, fills, borders, lines, dashed lines, arrows, connectors, axes, bars, simple rings, and table grids;
- chart and process components that users reasonably need to move or edit independently.

Use isolated transparent PNG assets only for complex icons, official brand assets, photographs, intricate illustration, texture, light, material, or visual effects that would lose quality when redrawn. Keep each asset tightly cropped and separate from neighboring text or structure.

### 5. Preserve coordinates and z-order

Map source coordinates proportionally to the target 16:9 canvas. Build background and structure first, place complex assets next, and add editable text last. Prevent images or masks from covering editable text, lines, or chart components.

### 6. Render and audit

Read [quality-gates.md](references/quality-gates.md) and complete every applicable gate.

Use the bundled scripts when helpful:

- `scripts/extract-transparent-assets.mjs` to crop and trim isolated visual assets;
- `scripts/audit-pptx-editability.mjs` to flag missing text objects and suspicious large raster coverage;
- `scripts/compare-rendered-slides.mjs` to compare already-rendered slide images with their references and create diagnostic difference images.

Read [script-usage.md](references/script-usage.md) before running a bundled script. The comparison script does **not** render PPTX files. First render the exported PPTX with the current `Presentations` skill's `container_tools/render_slides.py`, then compare those PNG files.

Render the actual PPTX, compare each slide with its reference, and iterate. Do not declare completion based only on source code or object counts.

### 6.1. Protect sensitive source material

For any artifact intended for GitHub, a public repository, an external recipient, or a reusable skill package, read [release-safety.md](references/release-safety.md) before packaging. Use basename-only paths, use the scripts' `--public-safe` mode where available, remove rendered business visuals, and run `scripts/release-preflight.mjs` as a blocking release gate.

### 7. Deliver

Provide:

- the editable PPTX;
- rendered slide previews or a montage;
- a concise disclosure of native text/shapes/charts, isolated image assets, font substitutions, visual approximations, and any minor layout adjustments;
- per-slide source notes for reference visuals, supplied assets, copy, and data.

## Non-negotiable rules

- Do not redesign, rewrite, reorder, or add content without authorization.
- Do not preserve primary text inside images.
- Do not flatten charts, tables, or process diagrams when their components can be rebuilt without material quality loss.
- Do not place a large screenshot behind duplicate editable text.
- Do not hide text under opaque images or masks.
- Do not sacrifice the approved visual quality merely to maximize native object count.
- Do not treat automated image-difference values as the sole acceptance criterion; combine visual inspection with object-level editability checks.
- Do not publish source visuals, rendered comparisons, business copy, speaker notes, absolute paths, test artifacts, or asset names until the release-safety gate passes.

## Reference model

Read [reference-reconstruction-pattern.md](references/reference-reconstruction-pattern.md) when deciding the intended object granularity. It describes the target reconstruction pattern without embedding project-specific source files or brand assets.
