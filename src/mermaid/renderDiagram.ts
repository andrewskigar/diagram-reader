import mermaid from 'mermaid';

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
): Promise<DiagramRenderResult> {
  const renderId = `diagram-reader-svg-${++renderCounter}`;

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
    themeVariables: {
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fontSize: '14px',
      background: '#ffffff',
      primaryColor: '#eef4ff',
      primaryTextColor: '#111827',
      primaryBorderColor: '#3b82f6',
      secondaryColor: '#f8fafc',
      secondaryTextColor: '#1e293b',
      secondaryBorderColor: '#94a3b8',
      tertiaryColor: '#f1f5f9',
      tertiaryTextColor: '#0f172a',
      tertiaryBorderColor: '#cbd5e1',
      lineColor: '#334155',
      textColor: '#111827',
      actorBkg: '#ffffff',
      actorBorder: '#2563eb',
      actorTextColor: '#0f172a',
      actorLineColor: '#94a3b8',
      signalColor: '#1e293b',
      signalTextColor: '#0f172a',
      labelBoxBkgColor: '#eff6ff',
      labelBoxBorderColor: '#93c5fd',
      labelTextColor: '#1e3a8a',
      loopTextColor: '#1e3a8a',
      noteBkgColor: '#fefce8',
      noteBorderColor: '#eab308',
      noteTextColor: '#713f12',
      activationBkgColor: '#dbeafe',
      activationBorderColor: '#2563eb',
      sequenceNumberColor: '#ffffff',
    },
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
