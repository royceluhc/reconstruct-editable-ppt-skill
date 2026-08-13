# Limited Mode Handoff

Use this handoff when the originating Agent can create and inspect a PPTX but cannot reliably render the saved file.

## Originating Agent

1. Save the final PPTX.
2. Run `audit-pptx-editability.mjs` on that saved file.
3. Run `write-limited-handoff.mjs` with the PPTX and audit report.
4. Deliver the three files together: PPTX, editability report, and handoff JSON.
5. State `visual fidelity unverified`; do not describe the result as visually verified or Full mode.

The handoff contains basename-only file identifiers, SHA-256 digests, slide/audit counts, and the required next step. It must not contain source visuals, business copy, absolute paths, private rules, or credentials.

## External Verifier

1. Verify the PPTX and audit hashes against the handoff before opening or rendering.
2. Render the exact saved PPTX in a trusted environment.
3. Inspect every rendered slide at full size, then compare it with the approved reference images when authorized.
4. Record renderer name/version, output hashes, comparison evidence, unresolved differences, and reviewer decision outside the original handoff.
5. Preserve the originating run as `limited`. Describe the result as `externally rendered` or `externally compared`; do not retroactively relabel the Agent's original run as Full mode.

External rendering without the approved reference images verifies file health and visible layout only. It does not verify high-fidelity equivalence.
