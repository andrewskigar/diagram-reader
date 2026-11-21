# 03: Interactive viewport — zoom-to-cursor, drag pan, Fit / 1:1 controls, and shortcuts HUD

**What to build:** Give users smooth, responsive navigation across Diagrams of any size powered by a single-source-of-truth `{ x, y, scale }` viewport controller. Users can zoom smoothly anchored to the mouse cursor via scroll wheel or trackpad pinch, pan smoothly by clicking and dragging the canvas, and control the view through a floating bottom HUD and keyboard shortcuts (zoom in/out, live zoom percentage readout, Fit-to-screen, 1:1 reset, and a `?` keyboard shortcuts help popover). Newly opened Diagrams fit comfortably into the viewport automatically, and viewport transforms are remembered per Diagram ID while switching within the same Document (resetting whenever a new Document loads).

**Blocked by:** 01: Offline Docker tracer bullet — open and render a standalone `.mmd` Document

**Status:** ready-for-agent

- [ ] Scrolling with the mouse wheel or trackpad pinch zooms smoothly anchored to the cursor position within sensible minimum and maximum scale limits.
- [ ] Clicking and dragging anywhere on the canvas pans the Diagram smoothly at 60fps.
- [ ] Newly loaded Diagrams automatically fit comfortably inside the canvas viewport with clean padding.
- [ ] Per-Diagram viewport position and scale are retained in memory when switching between Diagrams within the same Document and cleared when a new Document replaces it.
- [ ] A minimal floating bottom HUD displays Zoom Out, live zoom percentage, Zoom In, Fit-to-screen, 1:1 reset, and a Keyboard Shortcuts help trigger.
- [ ] Keyboard shortcuts (`+` / `-` zoom, `0` Fit-to-screen, `1` reset to 1:1, `?` toggle shortcuts popover, `Escape` close popover) work reliably whenever focus is not in a text field.
- [ ] Pure-function Vitest tests verify cursor-anchored zoom invariance, scale clamping, Fit-to-screen across wide and tall aspect ratios, 1:1 centering, and target-rect centering math.
- [ ] Playwright E2E tests verify wheel zoom, drag pan, Fit/1:1 controls, zoom percentage updates, and keyboard shortcuts against rendered Mermaid Diagrams.
