# Layer Classification

Use this classification before building any slide.

## A. Editable information layer

Always rebuild as native text unless the user explicitly approves otherwise:

- titles, subtitles, section labels, body copy, conclusions, callouts, and notes;
- key figures, percentages, units, rankings, dates, and sources;
- chart labels, legends, axis labels, table text, and process-node text;
- page numbers and slide identifiers.

Preserve font family or the closest installed equivalent, size hierarchy, weight, color, alignment, line spacing, tracking, and intentional line breaks.

## B. Editable structural layer

Prefer native PowerPoint shapes and lines:

- cards, panels, fills, outlines, dividers, underlines, and tags;
- solid lines, dashed lines, arrows, connectors, and guides;
- bars, tracks, baselines, axes, ticks, nodes, simple rings, and progress indicators;
- table cells, borders, and straightforward diagrams.

### Chart decomposition example

Rebuild a horizontal comparison chart as separate objects:

1. light reference track;
2. colored value bar;
3. reference baseline or dashed target line;
4. row separators;
5. axis and tick labels;
6. editable value labels;
7. independent icon asset.

Do not use a screenshot of the entire chart.

## C. Complex visual asset layer

Use independent transparent PNG only when native reconstruction would materially reduce fidelity:

- official logos and trademarked assets;
- photographs and product imagery;
- intricate icons or illustration;
- complex texture, blur, glow, material, depth, and lighting;
- highly detailed decorative networks or visual motifs.

Requirements:

- one logical visual element per asset;
- transparent background where applicable;
- tightly trimmed transparent bounds;
- original aspect ratio preserved;
- no primary text, chart labels, card borders, or neighboring objects embedded in the crop.

## Decision rule

Ask two questions:

1. Does the user reasonably need to edit or move this object separately?
2. Can it be rebuilt natively without visible quality loss?

If both answers are yes, use a native object. If the second answer is no, keep a small isolated image asset while retaining all surrounding information and structure as native objects.
