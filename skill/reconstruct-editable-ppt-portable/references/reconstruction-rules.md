# Reconstruction Rules

## 1. Treat the reference as the visual authority

Do not reinterpret the story, substitute a template, or “improve” the page without authorization. Match composition, visual center, margins, density, hierarchy, typography, color, line weight, radii, shadows, and cropping.

## 2. Use an explicit object map

For each object, record:

- slide number and role;
- source bounds in pixels;
- target bounds in slide units;
- z-order;
- native text, native structure, or image asset classification;
- typography or visual style;
- source and confidence notes.

Use the bundled object-map template rather than inventing a new schema for each project.

Map coordinates proportionally:

```text
target_x = source_x / source_width × slide_width
target_y = source_y / source_height × slide_height
target_w = source_w / source_width × slide_width
target_h = source_h / source_height × slide_height
```

## 3. Build in stable z-order

Use this order unless the reference requires otherwise:

1. slide background;
2. large decorative geometry;
3. cards, panels, chart tracks, and structural lines;
4. isolated complex assets;
5. editable data labels and body copy;
6. editable titles, callouts, and foreground annotations.

## 4. Handle source text safely

- Prefer confirmed copy from the user or source document.
- Use OCR only as a recovery method.
- Mark uncertain characters or numbers instead of inventing them.
- If removing source text from a cropped asset, ensure the repair does not erase nearby linework or texture.
- Never leave source-image text behind editable text, which causes ghosting.

## 5. Control typography explicitly

- Inventory the reference font when identifiable and verify whether it is installed.
- Record every substitution as `reference font → installed font` before batch production.
- Compare glyph width, weight, line height, tracking, and Chinese/Latin numeral behavior—not only the font category.
- Re-render after every substitution and verify intentional line breaks at original scale.
- Do not use operating-system Emoji as presentation icons when cross-platform visual fidelity matters. Emoji glyphs vary across operating systems, Office versions, and cloud renderers. Prefer a supplied official asset, a licensed SVG or tightly cropped transparent PNG, or a verified symbol from an embedded/declared font. If Emoji is intentionally retained, disclose the portability risk.

## 6. Preserve fidelity without flattening

- Rebuild simple gradients and geometry natively when they remain visually faithful.
- Preserve complex effects as isolated images when native reconstruction looks generic or degraded.
- Avoid default PowerPoint styles, icons, shadows, or chart themes unless they match the reference.
- Keep official logos and product imagery from supplied original assets whenever possible.

## 7. Calibration for large decks

Choose a representative set based on visual types, not fixed slide numbers. Lock:

- canvas and coordinate mapping;
- typography substitutions;
- color palette;
- border and line conventions;
- asset granularity;
- rendering workflow.

Reuse the locked system across the remaining pages, while still rebuilding each page from its own reference.

## 8. Record provenance

For every slide, record:

- reference visual path;
- confirmed copy or document source;
- data source when figures are present;
- official asset source;
- any OCR uncertainty or visual approximation.

Prefer a `[Sources]` block in speaker notes when the presentation tool supports it. Otherwise maintain a slide-level source ledger delivered with the PPTX.

Keep internal and public provenance separate. Exact paths and business identifiers belong only in authorized internal records. For external or public delivery, follow [release-safety.md](release-safety.md) and use generic fixture identifiers, sanitized relative labels, and a separately generated public source ledger.

## 9. Maximum-native mode

Use only on explicit request. Explain that complex effects may become visual approximations. Do not silently switch from the default hybrid mode.
