# 08: Standalone SVG download, high-DPI PNG download, and Copy PNG to clipboard

**What to build:** Enable users to export the currently viewed Diagram directly from an Export menu in the top HUD as a standalone themed SVG file, a high-DPI PNG image, or a high-DPI PNG copied straight to the system clipboard with clear confirmation feedback. Exported SVGs and PNGs reflect the active theme's colors, solid background (for PNG), and readable typography outside the browser, exclude any transient search highlights, and derive clean filenames from the Diagram title.

**Blocked by:** 04: Four curated offline themes with system default and preference persistence

**Status:** ready-for-agent

- [ ] An Export menu in the top HUD offers Download SVG, Download PNG, and Copy PNG to clipboard whenever a valid Diagram is rendered (disabled or hidden on empty/error states).
- [ ] Download SVG saves a standalone `.svg` file named from the active Diagram title with embedded/resolved theme styles and clean dimensions so it renders accurately outside the app.
- [ ] Download PNG saves a crisp high-DPI (at least 2× pixel density, safely clamped for very large Diagrams) `.png` file over the active theme's solid background color, named from the active Diagram title.
- [ ] Copy PNG writes the high-DPI PNG image to the clipboard via the browser Clipboard API on `localhost` and displays brief confirmation feedback (or a clear error notice if clipboard permission fails).
- [ ] Exported SVGs and PNGs never include transient UI overlays or active in-diagram search highlights.
- [ ] Playwright E2E tests verify SVG download (valid SVG markup), PNG download (valid non-empty PNG dimensions), and Copy PNG confirmation feedback across themes.
