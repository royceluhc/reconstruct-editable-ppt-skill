# Generic Code Adapter

Use this adapter when the host has a supported code path for PPTX generation but no native presentation API.

1. Confirm the code library can save a real PPTX and supports text boxes, shapes, lines, images, and page geometry needed by the source.
2. Never replace missing capabilities with a full-slide screenshot.
3. Build an object map first; reconstruct simple elements with code and reserve image assets for genuinely complex visuals.
4. Use a renderer that can render the saved PPTX. Record its name/version and note any known interoperability limitation.
5. If the renderer or object inspection is unavailable, downgrade to Limited reconstruction or Guidance only as applicable.
6. In Limited mode, run the editability audit and `write-limited-handoff.mjs`; deliver both beside the PPTX for an independent saved-file render review.

The portable helper scripts have no implicit platform cache dependency. Install their locked Node dependencies locally, or intentionally provide a compatible module directory through `SKILL_NODE_MODULES`.
