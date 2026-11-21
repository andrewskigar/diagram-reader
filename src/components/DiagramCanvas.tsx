import { AlertTriangle } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DiagramRenderResult } from '../mermaid/renderDiagram';
import {
  extractSequenceParticipants,
  type SequenceParticipantHeader,
} from '../mermaid/sequenceParticipants';
import { useViewportController } from '../viewport/useViewportController';
import { CanvasHud } from './CanvasHud';
import { Minimap } from './Minimap';
import { StickyParticipantHeaders } from './StickyParticipantHeaders';

export interface RenderedDiagramState {
  readonly diagramId: string;
  readonly result: DiagramRenderResult;
}

interface DiagramCanvasProps {
  documentKey: number;
  rendered: RenderedDiagramState | null;
  isRendering: boolean;
  shortcutsDisabled: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function DiagramCanvas({
  documentKey,
  rendered,
  isRendering,
  shortcutsDisabled,
}: DiagramCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [minimapVisible, setMinimapVisible] = useState(true);
  const [sequenceParticipants, setSequenceParticipants] = useState<
    readonly SequenceParticipantHeader[]
  >([]);

  const svgMarkup = rendered?.result.ok ? rendered.result.svg : null;
  const diagramType = rendered?.result.ok ? rendered.result.diagramType : null;
  const diagramKey = rendered?.result.ok ? rendered.diagramId : null;

  const controller = useViewportController({
    containerRef,
    stageRef,
    documentKey,
    diagramKey,
    svgSignature: svgMarkup,
  });

  useLayoutEffect(() => {
    if (!svgMarkup || diagramType !== 'sequence' || !stageRef.current) {
      setSequenceParticipants([]);
      return;
    }

    setSequenceParticipants(extractSequenceParticipants(stageRef.current));
  }, [svgMarkup, diagramType]);

  useEffect(() => {
    if (!svgMarkup) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (shortcutsDisabled) return;
      if (isEditableElement(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        controller.zoomIn();
      } else if (event.key === '-') {
        event.preventDefault();
        controller.zoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        controller.fit();
      } else if (event.key === '1') {
        event.preventDefault();
        controller.resetToOneToOne();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        setMinimapVisible((visible) => !visible);
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((open) => !open);
      } else if (event.key === 'Escape' && shortcutsOpen) {
        event.preventDefault();
        setShortcutsOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [svgMarkup, shortcutsDisabled, shortcutsOpen, controller]);

  if (isRendering && !rendered) {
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

  if (!rendered) {
    return null;
  }

  if (!rendered.result.ok) {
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
                {rendered.result.error}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        data-testid="viewport-canvas"
        onPointerDown={controller.handlePointerDown}
        onPointerMove={controller.handlePointerMove}
        onPointerUp={controller.handlePointerUp}
        onPointerCancel={controller.handlePointerUp}
        className="relative h-full w-full touch-none overflow-hidden select-none"
        style={{
          cursor: controller.isDragging ? 'grabbing' : 'grab',
        }}
      >
        <div
          ref={stageRef}
          data-testid="diagram-stage"
          className="diagram-svg-host absolute top-0 left-0 rounded-xl border p-6 shadow-xs will-change-transform"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--border-subtle)',
            transformOrigin: '0 0',
            transform: `translate3d(${controller.viewport.x}px, ${controller.viewport.y}px, 0) scale(${controller.viewport.scale})`,
            visibility: controller.isReady ? 'visible' : 'hidden',
          }}
          dangerouslySetInnerHTML={{ __html: rendered.result.svg }}
        />
      </div>

      {controller.isReady && sequenceParticipants.length > 0 && (
        <StickyParticipantHeaders
          participants={sequenceParticipants}
          viewport={controller.viewport}
          diagramHeight={controller.diagramSize.height}
        />
      )}

      <CanvasHud
        scale={controller.viewport.scale}
        minimapVisible={minimapVisible}
        shortcutsOpen={shortcutsOpen}
        onToggleMinimap={() => setMinimapVisible((visible) => !visible)}
        onShortcutsOpenChange={setShortcutsOpen}
        onZoomOut={controller.zoomOut}
        onZoomIn={controller.zoomIn}
        onFit={controller.fit}
        onResetOneToOne={controller.resetToOneToOne}
      />

      {minimapVisible && controller.isReady && (
        <Minimap
          svg={rendered.result.svg}
          diagramSize={controller.diagramSize}
          containerSize={controller.containerSize}
          viewport={controller.viewport}
          onNavigate={controller.setViewportDirect}
        />
      )}
    </div>
  );
}
