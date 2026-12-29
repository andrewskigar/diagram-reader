import mermaid from 'mermaid';
import {
  DIAGRAM_FONT_FAMILY,
  getThemeById,
  type ThemeId,
} from '../theme/themes';

export type DiagramRenderResult =
  | { readonly ok: true; readonly svg: string; readonly diagramType: string }
  | { readonly ok: false; readonly error: string };

let renderQueue: Promise<void> = Promise.resolve();

function createRenderId(): string {
  const bytes = new Uint32Array(2);
  globalThis.crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (part) => part.toString(16).padStart(8, '0')).join('');
  return `diagram-reader-svg-${suffix}`;
}

function formatErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim();
  }
  return 'Unknown Mermaid syntax error.';
}

function cleanupMermaidTempNode(renderId: string): void {
  const orphan = globalThis.document?.getElementById(`d${renderId}`);
  orphan?.remove();
}

async function executeMermaidRender(
  definition: string,
  themeId: ThemeId,
): Promise<DiagramRenderResult> {
  const renderId = createRenderId();
  const theme = getThemeById(themeId);

  try {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'base',
      darkMode: theme.darkMode,
      fontFamily: DIAGRAM_FONT_FAMILY,
      themeVariables: theme.mermaidVariables,
      sequence: {
        mirrorActors: true,
        actorMargin: 56,
        messageMargin: 40,
        boxMargin: 12,
        noteMargin: 14,
        diagramMarginX: 32,
        diagramMarginY: 24,
        useMaxWidth: false,
      },
      flowchart: {
        useMaxWidth: false,
        htmlLabels: true,
        padding: 16,
      },
    });

    const rendered = await mermaid.render(renderId, definition);
    return {
      ok: true,
      svg: rendered.svg,
      diagramType: rendered.diagramType ?? 'unknown',
    };
  } catch (err) {
    cleanupMermaidTempNode(renderId);
    return {
      ok: false,
      error: formatErrorMessage(err),
    };
  }
}

/**
 * Renders a Mermaid definition into sanitized SVG markup using the selected theme.
 *
 * Calls are serialized internally because Mermaid stores active configuration in a
 * global singleton (`mermaid.initialize`); errors are returned as `{ ok: false }`
 * rather than rejecting.
 */
export function renderMermaidDiagram(
  definition: string,
  themeId: ThemeId = 'clean-light',
): Promise<DiagramRenderResult> {
  const task = renderQueue.then(() => executeMermaidRender(definition, themeId));
  renderQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}
