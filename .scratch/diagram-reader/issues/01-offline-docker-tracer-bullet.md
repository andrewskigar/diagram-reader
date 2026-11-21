# 01: Offline Docker tracer bullet — open and render a standalone `.mmd` Document

**What to build:** Deliver the complete walking skeleton of Diagram Reader as a static, 100% offline client-side web application served via Docker Compose on localhost (`127.0.0.1`, configurable port defaulting to `8080`). On first load, users see a clean empty state inviting them to open a Document via the browser file picker. Selecting a `.mmd` Document renders the Mermaid Diagram using locally bundled Mermaid and locally bundled fonts (with zero external network requests). Opening another `.mmd` Document cleanly replaces the active Document, invalid Mermaid syntax renders a clear error state on the canvas instead of a blank screen, and refreshing the browser returns to the empty state. Establish both testing seams (Playwright E2E against the built static app and Vitest for pure-function unit tests).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Running Docker Compose builds the multi-stage static image (`nginx:alpine`) and serves the application locally on `127.0.0.1:${PORT:-8080}:80` on Linux and Windows.
- [ ] Opening the app displays a clean empty state with a prominent Open Document action (strictly read-only — no editor and no raw-source drawer).
- [ ] Selecting a valid `.mmd` Document via the browser file picker renders the Mermaid Diagram (sequence diagrams and other Mermaid types) cleanly on the canvas.
- [ ] Selecting a second `.mmd` Document replaces the currently active Document and displays its Document title in the top HUD.
- [ ] Opening a `.mmd` Document with invalid Mermaid syntax displays Mermaid's parse error cleanly on the canvas rather than crashing or rendering a blank view.
- [ ] Refreshing the browser tab returns to the clean empty state without retaining the previous Document.
- [ ] Playwright E2E tests verify empty state, `.mmd` rendering, replacement, syntax error display, refresh reset, and strictly assert zero outbound network requests leave localhost.
- [ ] Vitest harness is configured and green for pure-function unit tests.
