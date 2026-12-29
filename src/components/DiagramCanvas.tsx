import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isEditableElement } from '../dom/keyboardTarget';
import { useDiagramSearch } from '../hooks/useDiagramSearch';
import type { ThemeId } from '../theme/themes';
import { useViewportController } from '../viewport/useViewportController';
import { CanvasHud } from './CanvasHud';
import { Minimap } from './Minimap';
import { SearchBar } from './SearchBar';

export interface ReadyDiagram {
  readonly documentKey: number;
  readonly diagramId: string;
  readonly themeId: ThemeId;
  readonly svg: string;
  readonly diagramType: string;
}

export type DiagramRenderState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'rendering'; readonly previous: ReadyDiagram | null }
  | ({ readonly kind: 'ready' } & ReadyDiagram)
  | {
      readonly kind: 'error';
      readonly documentKey: number;
      readonly diagramId: string;
      readonly themeId: ThemeId;
      readonly error: string;
    };

interface DiagramCanvasProps {
  documentKey: number;
  renderState: DiagramRenderState;
  shortcutsDisabled: boolean;
  searchOpen: boolean;
  searchFocusNonce: number;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  svgHostRef: React.RefObject<HTMLDivElement | null>;
}

export function DiagramCanvas({
  documentKey,
  renderState,
  shortcutsDisabled,
  searchOpen,
  searchFocusNonce,
  onOpenSearch,
  onCloseSearch,
  svgHostRef,
}: DiagramCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [minimapVisible, setMinimapVisible] = useState(true);

  const visibleDiagram =
    renderState.kind === 'ready'
      ? renderState
      : renderState.kind === 'rendering'
        ? renderState.previous
        : null;
  const svgMarkup = visibleDiagram?.svg ?? null;
  const diagramKey = visibleDiagram?.diagramId ?? null;

  const controller = useViewportController({
    containerRef,
    stageRef,
    documentKey,
    diagramKey,
    svgMarkup,
  });
  const { zoomIn, zoomOut, fit, resetToOneToOne, centerOnRect } = controller;

  const search = useDiagramSearch({
    stageRef,
    containerRef,
    scopeKey: `${documentKey}:${diagramKey ?? ''}`,
    svgMarkup,
    open: searchOpen,
    onClose: onCloseSearch,
    onCenterRect: centerOnRect,
  });
  const { close: closeSearch } = search;

  // Canvas keyboard shortcuts (+, -, 0, 1, M, ?, Ctrl+F, Escape)
  useEffect(() => {
    if (!svgMarkup) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (shortcutsDisabled) return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        onOpenSearch();
        return;
      }

      if (isEditableElement(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomIn();
      } else if (event.key === '-') {
        event.preventDefault();
        zoomOut();
      } else if (event.key === '0') {
        event.preventDefault();
        fit();
      } else if (event.key === '1') {
        event.preventDefault();
        resetToOneToOne();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        setMinimapVisible((visible) => !visible);
      } else if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((open) => !open);
      } else if (event.key === 'Escape') {
        if (searchOpen) {
          event.preventDefault();
          closeSearch();
        } else if (shortcutsOpen) {
          event.preventDefault();
          setShortcutsOpen(false);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    svgMarkup,
    shortcutsDisabled,
    shortcutsOpen,
    searchOpen,
    onOpenSearch,
    closeSearch,
    zoomIn,
    zoomOut,
    fit,
    resetToOneToOne,
  ]);

  if (renderState.kind === 'rendering' && !renderState.previous) {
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

  if (renderState.kind === 'idle') {
    return null;
  }

  if (renderState.kind === 'error') {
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
                {renderState.error}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!svgMarkup) {
    return null;
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        tabIndex={-1}
        data-testid="viewport-canvas"
        onPointerDown={controller.handlePointerDown}
        onPointerMove={controller.handlePointerMove}
        onPointerUp={controller.handlePointerUp}
        onPointerCancel={controller.handlePointerUp}
        className="relative h-full w-full touch-none overflow-hidden outline-none select-none"
        style={{
          cursor: controller.isDragging ? 'grabbing' : 'grab',
        }}
      >
        <div
          ref={stageRef}
          data-testid="diagram-stage"
          className="absolute top-0 left-0 rounded-xl border p-6 shadow-xs will-change-transform"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--border-subtle)',
            transformOrigin: '0 0',
            transform: `translate3d(${controller.viewport.x}px, ${controller.viewport.y}px, 0) scale(${controller.viewport.scale})`,
            visibility: controller.isReady ? 'visible' : 'hidden',
          }}
        >
          <div
            ref={svgHostRef}
            className="diagram-svg-host"
            // Safe: Mermaid renders with securityLevel: 'strict' (DOMPurify-sanitized SVG)
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />

          {searchOpen && search.matches.length > 0 && (
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              {search.matches.map((match, index) => {
                const isActive = index === search.activeIndex;
                return (
                  <div
                    key={match.id}
                    data-testid="search-highlight"
                    data-active={isActive ? 'true' : 'false'}
                    className="absolute rounded-xs"
                    style={{
                      left: match.rect.x,
                      top: match.rect.y,
                      width: match.rect.width,
                      height: match.rect.height,
                      backgroundColor: isActive
                        ? 'var(--match-active-bg)'
                        : 'var(--match-bg)',
                      outline: isActive
                        ? '2px solid var(--accent-primary)'
                        : '1px solid rgba(202, 138, 4, 0.5)',
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      <SearchBar
        open={searchOpen}
        focusNonce={searchFocusNonce}
        query={search.query}
        activeIndex={search.activeIndex}
        totalMatches={search.matches.length}
        onQueryChange={search.setQuery}
        onNext={search.nextMatch}
        onPrevious={search.previousMatch}
        onClose={search.close}
      />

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
          svg={svgMarkup}
          diagramSize={controller.diagramSize}
          containerSize={controller.containerSize}
          viewport={controller.viewport}
          onNavigate={controller.setViewport}
        />
      )}
    </div>
  );
}
