# 05: Interactive minimap synced to the canvas viewport

**What to build:** Add a toggleable corner minimap that gives users spatial orientation when exploring large Diagrams. The minimap renders a crisp scaled-down preview of the active Diagram alongside a live viewport indicator rectangle driven directly by the shared `{ x, y, scale }` viewport state. Clicking anywhere in the minimap or dragging the viewport rectangle smoothly pans the main canvas to the corresponding area, and toggling the minimap off from the bottom HUD cleanly hides it to maximize canvas space.

**Blocked by:** 03: Interactive viewport — zoom-to-cursor, drag pan, Fit / 1:1 controls, and shortcuts HUD

**Status:** ready-for-agent

- [ ] A Minimap toggle button in the floating bottom HUD shows and hides the corner minimap cleanly.
- [ ] When visible on a rendered Diagram, the minimap displays a scaled preview of the entire Diagram and a live rectangle accurately representing the visible portion of the canvas.
- [ ] Zooming or panning the main canvas updates the minimap viewport rectangle synchronously without lag.
- [ ] Clicking or dragging inside the minimap smoothly pans the main canvas so the clicked/dragged region is centered in the viewport.
- [ ] Switching Diagrams, switching themes, or replacing the Document updates the minimap preview accurately (and hides it when no valid Diagram is rendered).
- [ ] Pure-function Vitest tests cover minimap-to-canvas coordinate mapping, and Playwright E2E tests verify minimap toggle, live rectangle updates on zoom/pan, and click/drag navigation.
