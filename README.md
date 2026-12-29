# Diagram Reader

An offline-first viewer for inspecting Mermaid Diagrams extracted from standalone `.mmd` / `.mermaid` files, Markdown Documents (`.md` / `.markdown`), or pasted text. Everything renders locally in the browser with bundled fonts and zero external network requests.

## Features

- **Flexible Document loading** — Open via file picker, drag-and-drop onto the canvas, the Paste dialog, or global `Ctrl+V`. Extracts every fenced Mermaid Diagram from Markdown Documents (labeled by the nearest preceding heading) as well as standalone `.mmd`, `.mermaid`, and `.txt` Documents.
- **Multi-Diagram navigation** — Switch between Diagrams in a Markdown Document from the top switcher or with keyboard shortcuts (`[` / `]` or `Alt+←` / `Alt+→`).
- **Smooth viewport & minimap** — Zoom toward cursor with scroll or pinch, drag to pan, fit to screen (`0`), reset to 1:1 (`1`), and navigate large Diagrams with a synced interactive minimap (`M`).
- **In-Diagram text search** — Press `Ctrl+F` to search labels across the active Diagram with non-destructive highlights and automatic centering on matches.
- **Four curated offline themes** — **Clean Light**, **Slate Dark**, **Warm Paper**, and **High Contrast**, defaulting to your OS color scheme and persisted in `localStorage`. Self-hosts `IBM Plex Sans` and `JetBrains Mono`.
- **Export** — Download standalone `.svg`, download high-DPI `.png`, or copy a `.png` directly to the clipboard.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Scroll` / `Pinch` | Zoom toward cursor |
| `Drag` | Pan canvas |
| `+` / `-` | Zoom in / out |
| `0` | Fit Diagram to screen |
| `1` | Reset zoom to 1:1 (100%) |
| `M` | Toggle minimap |
| `Ctrl+F` | Find in Diagram |
| `[` / `]` or `Alt+←` / `Alt+→` | Previous / next Diagram |
| `Ctrl+V` | Open pasted Document |
| `?` | Toggle shortcuts help |
| `Esc` | Close search, popover, or dialog |

## Getting Started

Requires Node.js 22+ (24 recommended).

### Local development

```bash
npm ci
npm run dev
```

### Production build & Node.js server

```bash
npm run build
npm start
```

`server.mjs` is a zero-dependency Node.js static server for `dist/` that binds to `0.0.0.0:${PORT:-8080}`, enables gzip compression, sets immutable caching on `/assets/*`, and applies strict security headers (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`).

### Docker

```bash
docker compose up --build
```

Serves the built app via Nginx on `http://127.0.0.1:8080` (override with `PORT=<port>`).

## Deploying to Google Cloud Run

The repository is configured for **Google Cloud Run** (including [Antigravity Apps](https://antigravity.google/docs/apps/) Starter Tier `--no-build` deployments):

- `server.mjs` listens on `0.0.0.0:${PORT:-8080}` with zero runtime dependencies.
- `package.json` defines `"start": "node server.mjs"`.
- `.gcloudignore` keeps `dist/` included for direct prebuilt uploads while excluding `node_modules/`, `.git/`, and local test artifacts.

To deploy from Antigravity Remote Agents, attach this GitHub repository to a Remote Agents project, connect **Google Cloud: Antigravity Apps**, run `npm ci && npm run build`, deploy with `nodejs24` / `npm start`, and map a custom `<subdomain>.cloud.run` domain.

## Testing

```bash
npm run typecheck   # TypeScript type-checking
npm run test:unit   # Vitest unit tests
npm run test:e2e    # Playwright end-to-end tests
npm test            # Full pipeline (typecheck + unit + build + e2e)
```

## Tech Stack

- **UI & Rendering:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Mermaid 11, Radix UI, Lucide Icons
- **Fonts:** `@fontsource/ibm-plex-sans`, `@fontsource/jetbrains-mono`
- **Testing:** Vitest, Playwright
