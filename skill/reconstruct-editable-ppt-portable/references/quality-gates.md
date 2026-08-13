# Quality Gates

Complete the applicable gates before delivery.

## Input gate

- Reference images are readable at original resolution.
- Target aspect ratio is known.
- Confirmed copy, fonts, logos, and official imagery are available or their absence is disclosed.
- Installed fonts have been inventoried; missing fonts and intended substitutions are recorded before layout calibration.

## Reconstruction gate

- Primary text is native and editable.
- Data labels, axis labels, legends, and microcopy are editable.
- Simple bars, tracks, axes, borders, dashed lines, arrows, and connectors are separate native objects.
- Complex image assets are isolated, transparent where appropriate, and tightly cropped.
- No full-slide screenshot is being used as the reconstruction.
- No large raster block unnecessarily contains text or simple structure.

## Visual gate

- Composition, margins, hierarchy, density, and visual center match the reference.
- Typography, line breaks, weight, color, spacing, and alignment are stable.
- Colors, line widths, radii, shadows, and asset scale match closely.
- No ghost text, duplicate labels, clipping, overflow, or visible repair patch exists.
- Font substitutions preserve hierarchy and intended line breaks; no substitution silently changes a one-line title into multiple lines.
- System Emoji are absent from strict-fidelity iconography, or each intentional Emoji use is disclosed as a cross-platform rendering risk.

## Object gate

- Text boxes can be selected independently.
- Lines, bars, axes, cards, and icons can be selected and moved at the intended granularity.
- No opaque image or mask covers editable content.
- Image coverage warnings from `audit-pptx-editability.mjs` have been reviewed, not merely ignored.
- Emoji portability warnings from `audit-pptx-editability.mjs` have been reviewed and resolved or disclosed.

## Render gate

- Render the exported PPTX, not only an in-memory preview.
- Compare every rendered slide with its reference.
- Use automated difference metrics only as diagnostics; inspect the actual comparison images.
- Iterate when differences in typography, position, scale, z-order, or overall quality are material.

## Delivery gate

- PPTX opens successfully after export.
- Final slide count and order are correct.
- Rendered preview or montage is available.
- The final response distinguishes native objects, isolated image assets, approximations, and minor layout adjustments.
- Every slide records its reference visual and any copy, data, or external asset source in speaker notes or a delivery source ledger.
- Font substitutions and unresolved text uncertainties are disclosed.
- Limited mode includes a sanitized handoff record bound to the exact PPTX and editability-audit hashes.

## Public release gate

Apply this additional gate to GitHub, public repositories, reusable skill packages, or external recipients:

- Internal and public provenance records are separate.
- Examples and tests use synthetic or licensed fixtures only.
- Reports and logs use basename-only or sanitized relative paths.
- Rendered business visuals, comparison images, document binaries, speaker notes, and semantic asset names are absent unless explicitly reviewed and licensed.
- `scripts/release-preflight.mjs` exits successfully using a private deny-list appropriate to the organization and project.
- Intellectual-property and information-security approval is recorded outside the public package.
