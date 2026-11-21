# 02: Drag-and-drop, clipboard paste, and multi-Diagram `.md` extraction

**What to build:** Allow users to open `.mmd` and `.md` Documents via window-wide drag-and-drop, instant `Ctrl+V` paste anywhere outside text fields, or an explicit Paste dialog, and cleanly inspect multi-Diagram Markdown Documents. When a `.md` Document (or pasted Markdown text) is opened, Diagram Reader extracts only the fenced Mermaid definitions (ignoring surrounding Markdown prose and non-Mermaid fences), names each Diagram from its nearest preceding Markdown heading (falling back to `Diagram 1`, `Diagram 2`, …), and provides a compact Diagram switcher with keyboard navigation. If a `.md` Document contains zero Mermaid definitions, the app displays a clear notice while keeping any previously active Document intact. Syntax errors in one Diagram do not prevent valid sibling Diagrams in the same Document from rendering.

**Blocked by:** 01: Offline Docker tracer bullet — open and render a standalone `.mmd` Document

**Status:** ready-for-agent

- [ ] Dragging a `.mmd` or `.md` Document over the application window shows a clear drop-zone overlay, and dropping replaces the active Document (from both the empty state and while viewing another Document).
- [ ] Pressing `Ctrl+V` anywhere when focus is not in an input/textarea immediately loads pasted text as a new Document, auto-detecting standalone Mermaid definitions vs. Markdown containing one or more fenced Mermaid definitions.
- [ ] Clicking the Paste button opens an accessible Paste dialog allowing the user to paste and open a Document.
- [ ] Opening a `.md` Document extracts all fenced Mermaid definitions (backtick and tilde fences, case-insensitive `mermaid` info string), ignoring surrounding prose and non-Mermaid fences, and strips accidental outer Mermaid fences on standalone `.mmd` Documents.
- [ ] Each extracted Diagram is titled from its nearest preceding Markdown heading (`#`–`######`), falling back to `Diagram N` (1-based) when no heading precedes it.
- [ ] When a Document contains multiple Diagrams, a compact Diagram switcher displays the active Diagram and lets users switch via click or keyboard shortcuts (`[` / `]` and `Alt+Left` / `Alt+Right`); for single-Diagram Documents, the switcher stays unobtrusive or hidden.
- [ ] Opening or dropping a `.md` Document with zero Mermaid definitions shows a "No Mermaid diagrams found" notice and leaves any previously loaded Document untouched.
- [ ] In a multi-Diagram Document where one Diagram has a Mermaid syntax error, that Diagram displays a clean parse error while all valid sibling Diagrams render normally.
- [ ] Pure-function Vitest tests cover all Document extraction and heading-naming edge cases, and Playwright E2E tests verify drag-and-drop, `Ctrl+V` / Paste dialog, multi-Diagram switching, isolated errors, and zero-Diagram notices.
