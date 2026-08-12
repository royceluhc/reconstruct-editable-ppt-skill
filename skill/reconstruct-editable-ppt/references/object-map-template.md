# Object Map Template

Create one row per independently editable or independently placed object.

| Field | Required content |
|---|---|
| Slide | One-based slide number |
| Object name | Stable descriptive identifier |
| Role | Title, label, card, bar, axis, connector, icon, texture, photo, etc. |
| Source bounds | `x, y, width, height` in reference pixels |
| Target bounds | `left, top, width, height` in slide units |
| Z-order | Back-to-front integer or named layer |
| Classification | Native text, native structure, or isolated image asset |
| Style | Font, color, weight, line, radius, shadow, transparency, crop |
| Source | Reference visual, copy document, data file, or supplied asset |
| Confidence | Confirmed, inferred, OCR-uncertain, or visually approximated |
| QA status | Pending, rendered, compared, accepted, or revise |
| Disclosure class | Internal-only, sanitized external, public-safe, or licensed public asset |

For repeated objects, retain separate rows when the user may need to move or edit them independently. Do not merge chart rows, process nodes, or icon-label pairs merely to reduce object count.

For a public package, replace exact source paths and semantic asset names with generic identifiers. Do not reuse an internal object map as a public artifact without running the release-safety gate.
