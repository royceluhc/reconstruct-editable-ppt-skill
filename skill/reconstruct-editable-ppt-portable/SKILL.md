---
name: reconstruct-editable-ppt-portable
description: Reconstruct high-resolution slide visuals, generated slide images, or slide screenshots as high-fidelity editable PowerPoint files across Agent Skills-compatible development agents. Use when asked to convert a visual draft or reference image into PPTX, reproduce a slide faithfully, preserve an approved slide design while making text and structural graphics editable, or audit fidelity and editability of a reconstructed presentation.
---

# Portable High-Fidelity Editable PPT Reconstruction

Rebuild slide visuals as editable PPTX without redesigning them. The reference visual is the source of truth. Separate editable information, editable structure, and genuinely complex visual assets.

## 1. Establish capabilities before production

Do not assume a host has any particular slide tool. First determine whether it can:

- create and edit PPTX natively;
- render a saved PPTX to slide images;
- inspect PPTX objects or OOXML;
- run the bundled Node.js helpers; and
- read the supplied reference images at original resolution.

Use [backend-selection.md](references/backend-selection.md) to select exactly one mode:

| Mode | When allowed | Delivery standard |
|---|---|---|
| **Full reconstruction** | The host can create/edit PPTX and render the saved result | Produce PPTX, render, compare, iterate, and audit editability |
| **Limited reconstruction** | The host can create/edit PPTX but cannot reliably render it | Produce PPTX plus object/editability audit; clearly state that visual equivalence is unverified |
| **Guidance only** | No trustworthy PPTX production path is available | Do not claim a finished PPTX; provide an object map, reconstruction specification, and required next tool path |

If a Codex host has the `Presentations` skill, use [codex-presentations-adapter.md](references/codex-presentations-adapter.md). This is the preferred high-fidelity path, not a requirement for every host.

If another host has a native presentation API, use [native-presentation-adapter.md](references/native-presentation-adapter.md). If it has only a code library, use [generic-code-adapter.md](references/generic-code-adapter.md). Read the selected adapter before creating a PPTX.

For host-neutral installation and a post-install verification example, read [installation.md](references/installation.md).

## 2. Protect the approved visual source

- Do not redesign, rewrite, reorder, or add content without authorization.
- Do not use image generation to replace a supplied visual unless the user explicitly authorizes regeneration.
- Confirm the reference visual, confirmed copy/data when available, brand assets, target ratio, output path, and intended editability before work begins.
- If copy cannot be confirmed, use OCR only as a draft and label uncertain text. Never invent wording, figures, labels, brands, or sources.

For release, external delivery, or a reusable package, read [release-safety.md](references/release-safety.md) before packaging.

## 3. Build an object map and calibrate

Inspect the source at original resolution. Record each object's role, bounds, z-order, style, provenance, and editability requirement. Use [layer-classification.md](references/layer-classification.md) and [object-map-template.md](references/object-map-template.md) for charts, tables, process diagrams, dense infographics, or multi-slide work.

For multiple page types, reconstruct and render the smallest representative set first (for example, cover, data slide, dense infographic). Batch production starts only after typography, object granularity, and visual fidelity are stable.

## 4. Reconstruct by layers

Read [reconstruction-rules.md](references/reconstruction-rules.md).

Use native PPTX objects for primary text, figures, notes, page identifiers, cards, fills, borders, lines, dashed lines, arrows, connectors, axes, bars, simple rings, table grids, and independently movable chart/process elements.

Use tightly cropped transparent image assets only for official logos, photographs, complex icons, intricate illustration, texture, material, light, or effects that would materially lose quality if redrawn. Never place a large screenshot behind duplicate editable text or structures.

Map source coordinates proportionally to the target 16:9 canvas. Build background and simple structure first, then complex assets, then editable text. Do not allow raster assets or masks to cover text, lines, or chart components that users need to edit.

## 5. Validate the saved file

Read [quality-gates.md](references/quality-gates.md) and [rendering-adapter.md](references/rendering-adapter.md).

Where Node.js is available, read [script-usage.md](references/script-usage.md) before using the bundled helpers:

- `extract-transparent-assets.mjs` creates tightly cropped, separate transparent assets;
- `audit-pptx-editability.mjs` flags missing text and suspicious raster coverage;
- `compare-rendered-slides.mjs` compares reference and already-rendered slide images.

The comparison helper does **not** render PPTX. In Full reconstruction mode, render the saved PPTX using the selected backend, compare every slide to its reference, inspect the result at full size, then iterate. Automated pixel difference is diagnostic rather than the sole acceptance criterion.

In Limited reconstruction mode, read [limited-mode-handoff.md](references/limited-mode-handoff.md). Generate a sanitized handoff record with `write-limited-handoff.mjs` so another trusted environment can render and inspect the exact saved file without changing the original mode declaration.

## 6. Deliver honestly

For a verified Full reconstruction, provide the editable PPTX, rendered previews or montage, a concise disclosure of native and image-based elements, any font substitutions/approximations, and per-slide source notes.

For Limited reconstruction, provide the PPTX, editability audit, and Limited-mode handoff record, but explicitly state that rendering fidelity remains unverified. A later external render may append verification evidence; it must not rewrite the original run as Full mode. For Guidance only, deliver no purported PPTX result.

## Non-negotiable rules

- Primary text must not remain embedded in images.
- Do not flatten charts, tables, or process diagrams when their parts can be independently rebuilt without material quality loss.
- Do not hide text under opaque images or masks.
- Do not sacrifice approved visual quality merely to maximize native object count.
- Do not publish source visuals, rendered comparisons, business copy, speaker notes, absolute paths, or asset names until the release-safety gate passes.

Read [reference-reconstruction-pattern.md](references/reference-reconstruction-pattern.md) when deciding intended object granularity.
