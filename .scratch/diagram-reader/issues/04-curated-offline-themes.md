# 04: Four curated offline themes with system default and preference persistence

**What to build:** Elevate visual clarity and polish by introducing four curated, 100% offline themes — **Clean Light**, **Slate Dark**, **Warm Paper**, and **High Contrast** — that style both the application chrome and Mermaid's SVG output (replacing Mermaid's cramped defaults with locally bundled typography, crisp borders, generous padding, clear contrast, and mirrored bottom actors on sequence diagrams). On a user's first visit, the viewer selects Clean Light or Slate Dark based on the operating system's color-scheme preference. Selecting a theme updates the canvas and active Diagram immediately and persists only the theme choice across browser reloads while Documents continue to reset to the empty state.

**Blocked by:** 01: Offline Docker tracer bullet — open and render a standalone `.mmd` Document

**Status:** done

- [x] A Theme selector in the top HUD lets users switch between Clean Light, Slate Dark, Warm Paper, and High Contrast at any time.
- [x] Each theme applies cohesive chrome styling (canvas surface, HUD surfaces, focus/highlight tokens) and custom Mermaid theme variables using locally bundled fonts, generous actor/message spacing, high contrast, and `mirrorActors` enabled for sequence diagrams.
- [x] First visit with no stored preference defaults to Clean Light or Slate Dark matching `prefers-color-scheme`.
- [x] Switching themes re-renders the active Diagram immediately without losing the active Document or requiring a reload.
- [x] Reloading the browser tab restores the user's chosen theme while still clearing the active Document back to the empty state.
- [x] Zero external font or style requests are triggered across all four themes.
- [x] Playwright E2E tests verify switching across all four themes, OS default resolution, theme persistence + Document reset on reload, and strict offline network isolation.
