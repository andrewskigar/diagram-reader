import { AlertTriangle } from 'lucide-react';
import type { DiagramRenderResult } from '../mermaid/renderDiagram';

interface DiagramCanvasProps {
  renderResult: DiagramRenderResult | null;
  isRendering: boolean;
}

export function DiagramCanvas({
  renderResult,
  isRendering,
}: DiagramCanvasProps) {
  if (isRendering && !renderResult) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <span
          className="text-xs font-medium"
          style={{
            fontFamily: 'var(--font-mono)',
            color: 'var(--ink-muted)',
          }}
        >
          Rendering Diagram…
        </span>
      </div>
    );
  }

  if (!renderResult) {
    return null;
  }

  if (!renderResult.ok) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6 pt-20">
        <div
          role="alert"
          className="w-full max-w-xl rounded-xl border p-6 shadow-sm"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--danger-border)',
          }}
        >
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'var(--danger-surface)',
                color: 'var(--danger-ink)',
              }}
              aria-hidden="true"
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                className="text-base font-semibold"
                style={{ color: 'var(--danger-ink)' }}
              >
                Could not render Diagram
              </h2>
              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Mermaid reported a syntax error in this Diagram:
              </p>
              <pre
                className="mt-3 max-h-60 overflow-auto rounded-lg border p-3 text-xs leading-relaxed whitespace-pre-wrap"
                style={{
                  backgroundColor: 'var(--danger-surface)',
                  borderColor: 'var(--danger-border)',
                  color: 'var(--danger-ink)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {renderResult.error}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center overflow-auto p-12 pt-20">
      <div
        data-testid="diagram-stage"
        className="diagram-svg-host rounded-xl border p-6 shadow-xs"
        style={{
          backgroundColor: 'var(--surface-card)',
          borderColor: 'var(--border-subtle)',
        }}
        dangerouslySetInnerHTML={{ __html: renderResult.svg }}
      />
    </div>
  );
}
