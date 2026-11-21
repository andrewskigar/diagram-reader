# 07: In-diagram text search (`Ctrl+F`) with highlighting and match centering

**What to build:** Let users quickly find specific services, messages, labels, or fields inside dense Diagrams via an in-diagram search bar triggered by `Ctrl+F` (or a Search button in the top HUD). Typing a query highlights all case-insensitive text matches inside the rendered Diagram SVG, distinguishes the active match visually, displays `current / total` match counts, and cycles through matches with `Enter` / `Shift+Enter` (or next/previous buttons) while smoothly panning the viewport to center the active match. Closing search with `Escape` or the close button strips all highlights and restores canvas focus. While typing in the search bar, global shortcuts such as `Ctrl+V` and canvas keys do not hijack input.

**Blocked by:** 03: Interactive viewport — zoom-to-cursor, drag pan, Fit / 1:1 controls, and shortcuts HUD

**Status:** ready-for-agent

- [ ] Pressing `Ctrl+F` (or clicking the Search button in the top HUD) opens and focuses the in-diagram search bar when a Diagram is rendered.
- [ ] Typing a search query performs case-insensitive substring matching across rendered Diagram text labels, highlights all matches non-destructively, visually distinguishes the active match, and shows `current / total` match count (or `0 / 0` when nothing matches).
- [ ] Pressing `Enter` / `Shift+Enter` (or clicking Next / Previous) cycles through matches and smoothly centers the active match in the viewport without jarring zoom changes.
- [ ] While focus is inside the search input, pasting text (`Ctrl+V`) pastes into the search field rather than replacing the active Document, and canvas keyboard shortcuts (`+`, `-`, `0`, `1`, `?`) do not fire.
- [ ] Pressing `Escape` or clicking Close dismisses the search bar, removes all search highlights cleanly, and returns focus to the canvas.
- [ ] Switching Diagrams or opening a new Document resets/clears stale highlights cleanly.
- [ ] Playwright E2E tests verify `Ctrl+F` open, match highlighting and counts, `Enter`/`Shift+Enter` navigation with viewport centering, safe `Ctrl+V` inside search input, and `Escape` cleanup.
