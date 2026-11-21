# Static Docker-served web app with browser-only file access

We will run Diagram Reader as a static client-side web application built into a minimal Docker container (started via `docker compose`), opening `.mmd` and `.md` files exclusively through browser APIs (file picker, drag-and-drop, and clipboard paste) with no backend server and no external network requests. This gives identical Linux and Windows behavior with zero host runtime setup, keeps diagrams completely private and offline, and avoids configuring Docker volume mounts for files scattered across the filesystem.

## Considered Options

- **Native desktop app (Tauri / Electron / Wails):** Avoids Docker, but adds cross-platform build/packaging complexity across Linux and Windows.
- **Docker web app with bind-mounted host folder:** Enables automatic live-reload when files change on disk, but restricts opening files to pre-mounted paths.

## Consequences

- No automatic live-reload when a `.mmd` or `.md` file is edited on disk; updated files must be re-opened or re-dropped.
- All assets (Mermaid, icons, and fonts) must be bundled into the static build so the app works 100% offline.
