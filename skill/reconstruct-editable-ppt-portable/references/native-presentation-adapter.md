# Native Presentation Adapter

Use this route only when the host exposes a native presentation API with all required capabilities: create/edit/save PPTX, place text and shapes as native objects, insert images, and render the saved PPTX.

1. Use native text, shapes, connectors, and charts for independently editable content.
2. Place complex source assets as separate tightly cropped transparent images with documented bounds.
3. Save to PPTX, reopen or inspect it if the API supports inspection, then render the saved file.
4. Record API and renderer names/versions in the delivery notes.

If the host can create PPTX but cannot render the saved file, follow Limited reconstruction mode instead and create the standardized handoff record.
