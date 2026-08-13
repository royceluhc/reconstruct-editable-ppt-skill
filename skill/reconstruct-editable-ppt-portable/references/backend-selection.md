# Backend Selection

Select the backend before producing a PPTX. Do not label a result “high fidelity” unless the host can render the saved PPTX and compare that render against the approved reference.

## Capability matrix

| Capability | Full reconstruction | Limited reconstruction | Guidance only |
|---|---:|---:|---:|
| Create and edit PPTX | required | required | not required |
| Render saved PPTX to images | required | unavailable or unreliable | unavailable |
| Inspect PPTX objects/OOXML | required or strongly preferred | required or strongly preferred | optional |
| Read reference images | required | required | required |
| Required declaration | verified | visual fidelity unverified | no PPTX claimed |

## Routing order

1. **Codex Presentations adapter** — choose when the host exposes the `Presentations` skill and its rendering helper. Read `codex-presentations-adapter.md`.
2. **Native presentation adapter** — choose when the host exposes a native presentation API that can create, edit, save, and render PPTX. Read `native-presentation-adapter.md`.
3. **Generic code adapter** — choose when the host can use a code library to create PPTX and has a renderer. Read `generic-code-adapter.md`.
4. **Limited reconstruction** — choose only when a PPTX can be created but the saved file cannot be rendered reliably. Do not call it visually verified.
5. **Guidance only** — choose when none of the above can create a trustworthy PPTX.

Never claim a fallback renderer is equivalent to PowerPoint. Record the renderer name and version in the delivery notes.

## Machine-checkable helper

When Node.js is available, `node scripts/select-backend.mjs --capabilities capabilities.json` evaluates a declared capability object. It does not discover proprietary agent tools; the agent must supply those facts truthfully.
