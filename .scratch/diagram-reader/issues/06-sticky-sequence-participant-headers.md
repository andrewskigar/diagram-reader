# 06: Sticky participant headers for tall sequence Diagrams

**What to build:** Solve the classic readability problem of tall Mermaid sequence Diagrams when zoomed in: whenever the user pans vertically past the top participant boxes of a sequence Diagram, Diagram Reader pins the participant headers cleanly along the top edge of the canvas. Each pinned participant header stays aligned horizontally with its lifeline and tracks the active horizontal pan and zoom scale accurately, clipped cleanly to the canvas width. On non-sequence Mermaid Diagrams (such as flowcharts, class diagrams, or ER diagrams), sticky headers stay completely inactive.

**Blocked by:** 03: Interactive viewport — zoom-to-cursor, drag pan, Fit / 1:1 controls, and shortcuts HUD

**Status:** ready-for-agent

- [ ] When viewing a Mermaid sequence Diagram whose top participant boxes remain visible in the canvas, no duplicate sticky header strip is shown.
- [ ] When zooming in and panning vertically so the top participant boxes move above the top edge of the canvas, a pinned horizontal participant header strip appears at the top of the canvas.
- [ ] Each pinned participant header aligns accurately with its underlying lifeline's horizontal position and scales smoothly as the user zooms in/out or pans horizontally.
- [ ] Sticky participant headers match the active Diagram's visual styling and update cleanly when switching themes or Diagrams.
- [ ] On non-sequence Mermaid Diagrams (flowcharts, ER diagrams, class diagrams, etc.) and on syntax-error states, sticky headers never appear.
- [ ] Playwright E2E tests verify against a real tall sequence Diagram that sticky participant headers appear upon vertical pan, match the horizontal alignment of their underlying lifelines, disappear when panned back to the top, and do not appear on non-sequence Diagrams.
