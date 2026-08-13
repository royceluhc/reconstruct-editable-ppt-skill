# Forward Test Case

This is the reproducible synthetic regression contract executed by `npm test`. It contains no production project, organization, brand, person, or machine-specific path.

## Inputs

- Reference source: `synthetic-source.svg`
- Asset map: `synthetic-assets.json`
- Candidate PNG and PPTX: generated in an operating-system temporary directory during the test

## Required checks

1. Render the SVG twice as deterministic synthetic PNG inputs.
2. Extract a transparent synthetic asset and validate its manifest.
3. Compare the synthetic PNG pair in public-safe mode and require zero pixel difference.
4. Generate a minimal synthetic PPTX package and audit its editable text and shapes.
5. Exercise negative resource-limit cases for image pixels, asset count, and ZIP entry count.
6. Run the generic release preflight regression suite, including secret redaction, no-extension text, symbolic links, unknown binary content, restricted binaries, and oversized files.
7. Detect editable system Emoji and emit a portability warning.
8. Generate a sanitized Limited-mode handoff and verify its artifact hashes and basename-only identifiers.

## Acceptance rule

Pass only when every assertion exits successfully. The temporary generated artifacts are removed after the test; the repository stores only the synthetic text/SVG inputs and this contract.
