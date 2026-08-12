# Forward Test Case

This is a synthetic regression record for validating the reconstruction workflow. It contains no production project, organization, brand, person, or machine-specific path.

## Inputs

- Reference visual: `fixtures/sample-reference.png`
- Candidate PPTX: `fixtures/sample-reconstruction.pptx`

## Required checks

1. Render the exported PPTX with the current Presentations helper.
2. Compare the rendered slide to the reference with `compare-rendered-slides.mjs`.
3. Run `audit-pptx-editability.mjs`.
4. Inspect the rendered slide at full size.
5. Record sanitized commands, relative fixture paths, editability warnings, visual metrics, and manual findings in `forward-test-result.json`.

## Acceptance rule

Pass only when the deck contains editable text and structural objects, has no unreviewed flattening warning, opens and renders successfully, and preserves the reference layout closely enough for controlled reuse. Automated difference values are diagnostic rather than a sole pass/fail threshold.
