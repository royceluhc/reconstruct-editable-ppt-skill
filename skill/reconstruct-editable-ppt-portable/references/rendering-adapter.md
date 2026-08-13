# Rendering and Comparison Adapter

Rendering verifies the **saved** PPTX, not an in-memory canvas.

## Full mode sequence

1. save the `.pptx`;
2. render every slide using the selected backend;
3. compare each render to its reference;
4. inspect full-size reference, render, and differences;
5. inspect editable text, lines, shapes, chart/process parts, and isolated assets;
6. iterate until material fidelity or editability defects are resolved.

## Acceptable comparison evidence

- reference and rendered page counts match;
- page order and aspect ratio match;
- comparisons are labeled diagnostic rather than an automatic acceptance score;
- visual inspection records any deliberate approximations or font substitutions.

When reference visuals are sensitive, retain only approved hashes, renderer metadata, comparison parameters, a written checklist, and approval evidence outside public artifacts.
