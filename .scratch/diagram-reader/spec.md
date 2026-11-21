# Diagram Reader — Personal Local Mermaid Viewer

Status: ready-for-agent

## Problem Statement

Inspecting Mermaid diagrams — especially large, complex sequence diagrams — currently requires sending them to external websites, which raises privacy concerns and depends on an internet connection. Existing local viewers often render cramped default Mermaid styling, lack smooth navigation on wide or tall diagrams, lose participant context when zoomed deep into a sequence diagram, and make it cumbersome to inspect multiple diagrams embedded inside a Markdown document without wading through surrounding prose.

## Solution

Build **Diagram Reader**, a strictly read-only, 100% offline personal web application started locally via Docker Compose on both Linux and Windows. Users open a single **Document** at a time — via file picker, drag-and-drop, or direct paste — and view its extracted **Diagrams** on an interactive, cleanly styled SVG canvas featuring curated modern themes, crisp bundled typography, smooth zoom-to-cursor and pan controls, an interactive minimap, in-diagram text search, sticky participant headers for tall sequence diagrams, and high-quality SVG/PNG export.

## User Stories

1. As a developer on Linux or Windows, I want to start Diagram Reader with a single Docker Compose command, so that I can run it identically on both operating systems without installing host runtimes.
2. As a privacy-conscious user, I want the application to bind strictly to localhost and make zero external network requests, so that none of my Documents or Diagrams ever leave my machine and the viewer works completely offline.
3. As a user arriving at Diagram Reader, I want to see a clean empty state inviting me to open a `.mmd` or `.md` Document, drag and drop onto the window, or paste text, so that I can load a Diagram immediately with minimal friction.
4. As a user, I want to open a `.mmd` or `.md` Document from anywhere on my computer using the browser file picker, so that I never have to copy files into a special Docker volume directory.
5. As a user, I want to drag and drop a `.mmd` or `.md` Document anywhere onto the application window — both from the empty state and while another Document is already open — so that switching Documents takes one motion.
6. As a user, I want clear visual drop-zone feedback whenever I drag a Document over the window, so that I know dropping will load it.
7. As a user, I want to press `Ctrl+V` anywhere in the application (when not typing inside the search input) to immediately load pasted text as a new Document, so that I can inspect copied Mermaid definitions without extra clicks.
8. As a user, I want an explicit Paste button that opens a paste dialog, so that I can paste text even when I prefer using the mouse or want to review what I am pasting before opening it.
9. As a user pasting text, I want Diagram Reader to automatically detect whether the pasted Document is a standalone Mermaid definition or Markdown containing one or more fenced Mermaid definitions, so that I do not have to choose an import mode manually.
10. As a user opening a `.md` Document containing multiple fenced Mermaid definitions mixed with prose, I want Diagram Reader to extract only the Diagrams and ignore all surrounding Markdown prose, so that I can focus purely on the visuals.
11. As a user viewing a multi-Diagram Document, I want each extracted Diagram to be named automatically using its nearest preceding Markdown heading (falling back to `Diagram 1`, `Diagram 2`, and so on when no heading precedes it), so that I can tell which Diagram is which at a glance.
12. As a user viewing a multi-Diagram Document, I want a compact Diagram switcher showing the active Document name and letting me switch between its Diagrams (including via keyboard shortcuts), so that I can move through a Markdown Document effortlessly.
13. As a user opening a `.mmd` Document or a single-Diagram `.md` Document, I want the multi-Diagram switcher to stay unobtrusive or hidden, so that the canvas maximizes screen space.
14. As a user who accidentally opens or drops a `.md` Document containing zero Mermaid definitions, I want to see a clear "No Mermaid diagrams found" notice while keeping my previously open Document intact, so that I do not lose what I was reading.
15. As a user opening a Document whose Diagram contains a Mermaid syntax error, I want to see Mermaid's parse error message presented cleanly on the canvas instead of a blank screen, so that I immediately know the Diagram is invalid.
16. As a user viewing a multi-Diagram Document where one Diagram has a syntax error, I want the other valid Diagrams in the same Document to still render normally, so that one broken Diagram does not block the rest of the Document.
17. As a user opening a second Document, I want it to cleanly replace the currently active Document, so that the viewer stays focused and uncluttered.
18. As a user refreshing the browser tab, I want the viewer to start on a clean empty state without retaining my previous Document, so that sensitive Diagrams are not left behind in browser storage.
19. As a user viewing a Diagram, I want clean modern typography, generous spacing, and crisp visual hierarchy overriding Mermaid's cramped defaults, so that every Diagram looks clear and readable.
20. As a user, I want to choose from four curated offline themes — Clean Light, Slate Dark, Warm Paper, and High Contrast — so that I can read comfortably in different lighting conditions.
21. As a user opening Diagram Reader for the first time, I want the initial theme to follow my operating system's light or dark preference (Clean Light or Slate Dark), and I want my chosen theme preference to persist across page reloads, so that I do not have to re-select my theme every session.
22. As a user inspecting a large Diagram, I want to zoom smoothly toward my mouse cursor using the scroll wheel or trackpad pinch, so that I can drill directly into a specific message or node without losing my place.
23. As a user inspecting a Diagram, I want to pan smoothly by clicking and dragging on the canvas, so that exploring wide or tall Diagrams feels effortless.
24. As a user, I want dedicated toolbar controls and keyboard shortcuts to zoom in, zoom out, fit the entire Diagram to the viewport, and reset to 1:1 scale, so that I can re-orient myself in one keystroke.
25. As a user, I want to see my current zoom percentage in the canvas HUD, so that I have clear feedback on my zoom level.
26. As a user navigating a large Diagram, I want a toggleable interactive minimap showing the full Diagram and my current viewport rectangle, so that I can see where I am and click or drag on the minimap to jump elsewhere.
27. As a user switching between Diagrams within a multi-Diagram Document, I want each newly opened Diagram to fit cleanly into the viewport by default (and remember its viewport position while switching back and forth within the same Document), so that comparing Diagrams is smooth.
28. As a user reading a tall sequence Diagram while zoomed in, I want participant headers to stay pinned cleanly to the top of the viewport — horizontally aligned with their lifelines and scaled with the canvas — whenever the real top participant boxes pan above the viewport edge, so that I never forget which lifeline belongs to which actor.
29. As a user viewing non-sequence Mermaid Diagrams (such as flowcharts, ER diagrams, or class diagrams), I want sticky participant headers to remain inactive, so that other Mermaid types render cleanly without artifacts.
30. As a user exploring a dense Diagram, I want to press `Ctrl+F` (or click a Search button) to search text inside the currently rendered Diagram, see the total match count and current match index, and have all matching labels visually highlighted, so that I can locate specific services, messages, or fields instantly.
31. As a user cycling through search matches with `Enter` and `Shift+Enter` (or next/previous buttons), I want the viewport to smoothly pan to center the active match and clearly distinguish it from other matches, so that I never have to hunt for a highlight off-screen.
32. As a user closing search with `Escape`, I want all search highlights removed and focus returned cleanly to the canvas, so that my Diagram returns to an unobstructed view.
33. As a user, I want to export the currently viewed Diagram as a standalone SVG file that preserves the active theme colors and readable styling, so that I can embed or archive crisp vector graphics.
34. As a user, I want to export the currently viewed Diagram as a high-DPI PNG image with the active theme background, so that I can drop sharp raster images into slides, docs, or chat.
35. As a user, I want to copy the currently viewed Diagram directly to my clipboard as a high-DPI PNG image with clear confirmation feedback, so that I can paste it into another app in one click.
36. As a user, I want a compact keyboard shortcuts help popover accessible from the HUD (or via `?`), so that I can discover zoom, fit, search, and Diagram-switching shortcuts without cluttering the interface.

## Implementation Decisions

### Architecture & Deployment (ADR-0001)
- **Static client-side web application served via Docker Compose:** A multi-stage container build compiles the frontend with Node and Vite, then serves the static output through an `nginx:alpine` runtime image with zero backend API and zero external network requests.
- **Localhost-only binding:** Docker Compose exposes the container exclusively on `127.0.0.1` using a configurable `PORT` variable defaulting to `8080`. This preserves privacy and ensures browsers treat the origin as a Secure Context so clipboard image writes work over local HTTP.
- **100% offline asset bundling:** Mermaid, UI icons, and UI/diagram fonts (via locally installed `@fontsource` packages) are bundled directly into the static build; no external CDNs, remote fonts, or telemetry calls are permitted.

### Technology Stack & UI Layer
- **Application framework:** React with TypeScript and Vite.
- **Styling & primitives:** Tailwind CSS for layout and custom theme tokens, Radix UI primitives only where accessible overlays are needed (menus, popovers, dialogs, tooltips), and Lucide icons. No heavyweight enterprise component library.
- **Strict read-only scope:** No code editor, no syntax-highlighted text drawer, and no raw Mermaid copy-text panel are included.

### Core Modules & Interfaces

1. **Document Extraction Module (pure, framework-agnostic)**
   - Accepts raw text along with an optional filename/format hint (e.g., `.mmd`, `.md`, or pasted text).
   - For `.md` Documents (or pasted text containing fenced ```` ```mermaid ```` / `~~~mermaid` definitions), parses Markdown headings and fenced Mermaid definitions while ignoring all prose and non-Mermaid fences.
   - Assigns each extracted Diagram a deterministic `id`, its raw Mermaid definition string, and a display `title` derived from the nearest preceding Markdown heading (`#` through `######`), falling back to `Diagram N` (1-based).
   - For standalone `.mmd` Documents (or pasted text without Mermaid fences), strips an accidental outer Mermaid fence if present and produces a single-Diagram Document titled from the filename or `Pasted Diagram`.
   - Returns a structured result distinguishing a valid Document (one or more Diagrams) from an empty-extraction result (zero Diagrams) so the UI can show a notice without discarding the previously active Document.

2. **Theme & Mermaid Rendering Module**
   - Defines four curated theme configurations: **Clean Light**, **Slate Dark**, **Warm Paper**, and **High Contrast**.
   - Each theme specifies both application chrome tokens (canvas background, subtle dot/surface styling, HUD surfaces, highlight colors) and cohesive Mermaid theme variables (font family using bundled fonts, crisp borders, generous actor/message padding, high-contrast actor fills, clean note and activation box styling, and `mirrorActors: true` for sequence diagrams).
   - Resolves the initial theme from persisted browser storage if present, otherwise from `prefers-color-scheme` (Clean Light or Slate Dark). Persists only the selected theme identifier; never persists Documents.
   - Wraps locally bundled `mermaid.render` to produce sanitized SVG markup for the active Diagram and active theme, isolating render errors per Diagram and returning either the rendered SVG (plus detected Mermaid diagram type) or a clean user-facing syntax error message.

3. **Viewport Transform Controller (pure math + React hook)**
   - Maintains explicit single-source-of-truth transform state `{ x, y, scale }` for the active Diagram (with an in-memory map preserving per-Diagram transforms while switching within the same Document, cleared whenever a new Document loads).
   - Exposes pure geometry helpers and controller actions:
     - `zoomAtPoint(viewport, cursorPoint, factor, bounds)` — zooms smoothly anchored to the cursor position within sensible min/max scale bounds.
     - `panBy(viewport, dx, dy)` — updates pan offsets during pointer drag.
     - `fitToViewport(diagramSize, containerSize, padding)` — computes centered scale and offset fitting the Diagram comfortably inside the canvas.
     - `resetOneToOne(diagramSize, containerSize)` — centers the Diagram at `scale = 1`.
     - `centerOnDiagramRect(targetRect, containerSize, currentScale)` — pans smoothly so a target SVG bounding box (such as a search match) is centered in view without jarring zoom jumps.
   - Because all canvas features read the exact same `{ x, y, scale }` transform, wheel/pinch zoom, drag pan, minimap viewport indicator, search centering, and sticky participant headers stay synchronized at 60fps.

4. **Sequence Diagram Sticky Header Overlay**
   - Activates only when the rendered Diagram is a Mermaid sequence diagram.
   - After SVG render, inspects the SVG DOM to extract the top participant/actor header elements (bounding boxes in SVG coordinates and their visual SVG representation or styled label/box geometry).
   - Computes whether the real top participant row has panned above the top edge of the visible canvas container using the current `{ x, y, scale }` transform.
   - When scrolled past the top row, renders a pinned horizontal header strip locked to the top of the canvas whose participant headers track the exact horizontal pan (`x`) and zoom (`scale`) of the underlying lifelines, clipped cleanly to the canvas width.

5. **In-Diagram Text Search Module**
   - Operates on the rendered SVG text nodes of the active Diagram (case-insensitive substring matching).
   - Highlights all matching elements non-destructively (visually distinguishing the active match from secondary matches), reports `currentIndex / totalMatches`, supports `Enter` / `Shift+Enter` navigation, and invokes the viewport controller to center the active match.
   - Cleans up all highlights on close (`Escape` or close button), Diagram switch, or Document replacement.

6. **Interactive Minimap Component**
   - Displays a scaled-down preview of the active Diagram SVG alongside a live viewport rectangle computed directly from the viewport controller state.
   - Supports clicking or dragging within the minimap to reposition the main canvas smoothly, and can be toggled on or off from the floating HUD.

7. **Export Module**
   - **Download SVG:** Clones the rendered SVG, strips transient search highlights, injects self-contained theme styles and explicit dimensions/viewBox + background styling so the exported SVG renders accurately outside the browser, and triggers a file download named from the Diagram title.
   - **Download PNG:** Rasterizes the prepared SVG onto an offscreen HTML canvas at high resolution (at least 2× pixel density, capped safely against extreme canvas limits) over the active theme's solid background color, and downloads a `.png` file.
   - **Copy PNG to Clipboard:** Uses the same high-DPI PNG blob pipeline and writes it via the browser Clipboard API (`ClipboardItem`), surfacing clear success or error feedback in the HUD.

8. **Application Shell & Interactions**
   - **Canvas-first layout:** The Diagram canvas occupies the full viewport with minimal, non-intrusive floating HUD chrome:
     - Top bar / floating header: Document title, multi-Diagram switcher (when the Document has >1 Diagram), Open File button, Paste button, Search trigger, Theme selector, Export menu.
     - Bottom floating controls: Zoom out, zoom percentage readout, zoom in, Fit-to-screen, 1:1 reset, Minimap toggle, Keyboard shortcuts popover.
   - **Global input handlers:**
     - Window-level drag-and-drop overlay accepting `.mmd`, `.md`, and plain text files at any time.
     - Global `paste` listener active whenever focus is not inside an input/textarea, auto-loading pasted text as a new Document.
     - Keyboard shortcuts (`Ctrl+F` search, `+`/`-` zoom, `0` fit, `1` reset 1:1, `[` / `]` or Alt+Left/Right to switch Diagrams in multi-Diagram Documents, `?` shortcuts help, `Escape` to close overlays/search).

## Testing Decisions

### What Makes a Good Test
- Tests verify **external, user-visible behavior** only — never React internal state, CSS class names, or mocked Mermaid internals.
- No jsdom/happy-dom DOM faking for Mermaid rendering, SVG geometry, or canvas export: Mermaid relies on real browser layout (`getBBox()`), so rendering, sticky headers, zoom/pan, search, and exports must be exercised in a real browser engine.

### Testing Seams
1. **Primary Seam — End-to-End Browser Tests (Playwright against the built static app):**
   - Drives real user workflows against the production static build (and verifies the Docker-served build):
     - Empty state rendering and opening `.mmd` and `.md` Documents via file input, drag-and-drop, and `Ctrl+V` paste.
     - Multi-Diagram `.md` extraction, heading-based naming, Diagram switching, and zero-Diagram `.md` notice preserving the prior Document.
     - Real Mermaid rendering across sequence diagrams and other Mermaid types, plus isolated syntax error display without breaking sibling Diagrams.
     - Zoom-to-cursor, drag pan, Fit-to-screen, 1:1 reset, keyboard shortcuts, and minimap click/drag navigation.
     - Tall sequence diagram vertical pan triggering sticky participant headers aligned horizontally with lifelines, and confirming they do not appear on non-sequence diagrams.
     - In-diagram `Ctrl+F` text search highlighting, match count, `Enter` / `Shift+Enter` navigation, and `Escape` cleanup.
     - Switching across all four themes, verifying theme persistence on page reload while confirming the active Document resets to empty.
     - SVG download, PNG download (valid non-empty PNG dimensions), and Copy PNG action.
     - Strict offline assertion: fail tests if any outbound request leaves localhost.
2. **Secondary Seam — Pure-Function Unit Tests (Vitest, zero DOM / zero mocks):**
   - **Document Extraction Module:** Exhaustive edge cases for `.mmd` vs `.md` detection, multiple fenced Mermaid definitions (backticks and tildes, info strings with whitespace/casing), nested headings, missing headings fallback, malformed/unclosed fences, accidental fences inside `.mmd`, pasted raw Mermaid vs pasted Markdown, and zero-Diagram Markdown Documents.
   - **Viewport Transform Math:** Pure geometric assertions for zoom-to-cursor point invariance, scale clamping, fit-to-screen centering across wide/tall aspect ratios, minimap coordinate mapping, and target-rect centering.

### Prior Art
- This is a greenfield repository with no pre-existing test suite. These two seams establish the project's canonical testing architecture going forward.

## Out of Scope

- Non-Mermaid diagram syntaxes (such as PlantUML, D2, Graphviz, or WebSequenceDiagrams).
- Editing Mermaid text inside the app, live code split-pane, or a read-only raw-source viewer/copy-text panel.
- Multi-Document tabs, Document history/recents, or persisting opened Documents across browser refreshes.
- Backend APIs, bind-mounted host directories, or automatic live-reload when files are edited on disk (per ADR-0001).
- Rendering surrounding Markdown prose alongside Diagrams.
- Multi-user features, LAN/remote hosting, authentication, or HTTPS termination.

## Further Notes

- **Clipboard PNG support on `localhost`:** Browsers restrict `navigator.clipboard.write` to Secure Contexts; binding Docker Compose to `127.0.0.1` and accessing via `http://localhost:<port>` satisfies this requirement without self-signed certificates.
- **Standalone SVG / PNG export fidelity:** Because Mermaid SVGs rely on computed CSS rules and locally bundled `@fontsource` web fonts, the export pipeline should inline relevant computed/theme styles (and handle font fallbacks or embedded font CSS cleanly) so exported SVGs and rasterized PNGs match the on-screen appearance rather than reverting to system serif fonts.
- **Sticky participant header resilience across Mermaid versions:** Mermaid's internal SVG DOM structure for sequence diagram actors (such as top actor rectangles/labels vs bottom mirrored actors) should be extracted via resilient structural selectors/checks and verified directly in Playwright tests against real rendered sequence diagrams so Mermaid upgrades cannot silently break alignment.
