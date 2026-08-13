# Codex Presentations Adapter

Use this adapter only when the host exposes the `Presentations` skill.

1. Read the installed `Presentations` skill before editing slides.
2. Load the host’s workspace dependencies before importing slide or image libraries.
3. Build PPTX objects with the available presentation runtime; use `ppt-master` only when master/layout analysis materially helps.
4. Render the saved PPTX with the current Presentations skill helper `container_tools/render_slides.py`.
5. Compare those rendered PNG files to the supplied visual using the portable comparison helper, then inspect pages and editable object granularity.

This adapter is the preferred full-reconstruction route in Codex. Do not hard-code any local Codex cache path into a deliverable.
