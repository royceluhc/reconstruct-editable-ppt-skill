# Backend Contract

Every selected backend must satisfy these invariants.

## Input contract

- preserve the approved 16:9 source visual and confirmed copy/data;
- work at original reference resolution for measurement and inspection;
- record unknown text or data instead of fabricating it;
- keep source assets and generated outputs within the authorized workspace.

## Output contract

- save a real `.pptx`, not a renamed image or PDF;
- keep primary text, labels, numbers, notes, page identifiers, simple lines, shapes, grids, and chart/process components as editable native objects whenever material quality permits;
- use individually cropped transparent assets only for permitted complex material;
- include enough object-level evidence to identify large raster coverage or missing text;
- never place a full-slide screenshot as the main reconstruction layer.

## Validation contract

- Full mode: render the saved PPTX, compare each page to its reference, review at full size, and iterate.
- Limited mode: perform object/editability checks, generate the sanitized handoff record, and mark visual equivalence as unverified. External rendering may append evidence but does not retroactively change the originating mode.
- Guidance mode: return an object map and backend requirements; do not create a purported finished deck.

## Failure contract

Stop or downgrade the mode if a required tool is absent, an output cannot be saved, a render fails, source copy is materially unknown, or the resulting structure is flattened. Explain the exact unavailable capability and the next viable backend.
