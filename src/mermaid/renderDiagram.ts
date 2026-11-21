import mermaid from 'mermaid';
import { getThemeById, type ThemeId } from '../theme/themes';

export type DiagramRenderResult =
  | { readonly ok: true; readonly svg: string; readonly diagramType: string }
  | { readonly ok: false; readonly error: string };

let renderCounter = 0;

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

export async function renderMermaidDiagram(
  definition: string,
  themeId: ThemeId = 'clean-light',
): Promise<DiagramRenderResult> {
  const renderId = `diagram-reader-svg-${++renderCounter}`;
  const theme = getThemeById(themeId);

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    darkMode: theme.darkMode,
    fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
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

  try {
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
