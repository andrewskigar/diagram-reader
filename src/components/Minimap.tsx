import { useMemo, useRef } from 'react';
import { namespaceSvgIds } from '../mermaid/svgNamespace';
import type { Size, ViewportTransform } from '../viewport/geometry';
import {
  computeMinimapLayout,
  computeMinimapViewportRect,
  viewportFromMinimapPoint,
} from '../viewport/minimap';

const MINIMAP_SIZE: Size = { width: 216, height: 136 };
const MINIMAP_PADDING_PX = 8;

interface MinimapProps {
  svg: string;
  diagramSize: Size;
  containerSize: Size;
  viewport: ViewportTransform;
  onNavigate: (next: ViewportTransform) => void;
}

export function Minimap({
  svg,
  diagramSize,
  containerSize,
  viewport,
  onNavigate,
}: MinimapProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const draggingPointerRef = useRef<number | null>(null);

  const safeSvg = useMemo(() => namespaceSvgIds(svg, 'mm-'), [svg]);

  const layout = useMemo(
    () => computeMinimapLayout(diagramSize, MINIMAP_SIZE, MINIMAP_PADDING_PX),
    [diagramSize],
  );

  const viewportRect = computeMinimapViewportRect(
    viewport,
    containerSize,
    layout,
  );

  function navigateFromClientPoint(clientX: number, clientY: number) {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const point = {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
    onNavigate(
      viewportFromMinimapPoint({ point, viewport, containerSize, layout }),
    );
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingPointerRef.current = event.pointerId;
    navigateFromClientPoint(event.clientX, event.clientY);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (draggingPointerRef.current !== event.pointerId) return;
    navigateFromClientPoint(event.clientX, event.clientY);
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (draggingPointerRef.current !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    draggingPointerRef.current = null;
  }

  if (diagramSize.width <= 0 || diagramSize.height <= 0) {
    return null;
  }

  return (
    <aside
      ref={boxRef}
      data-testid="minimap"
      aria-label="Diagram minimap"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="pointer-events-auto fixed right-4 bottom-4 z-20 cursor-crosshair overflow-hidden rounded-xl border shadow-sm backdrop-blur-md select-none"
      style={{
        width: MINIMAP_SIZE.width,
        height: MINIMAP_SIZE.height,
        backgroundColor: 'var(--surface-hud)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Scaled Diagram preview (safe: Mermaid renders with securityLevel: 'strict') */}
      <div
        className="diagram-svg-host pointer-events-none absolute top-0 left-0 rounded-xl border p-6"
        style={{
          width: diagramSize.width,
          height: diagramSize.height,
          backgroundColor: 'var(--surface-card)',
          borderColor: 'var(--border-subtle)',
          transformOrigin: '0 0',
          transform: `translate3d(${layout.offsetX}px, ${layout.offsetY}px, 0) scale(${layout.previewScale})`,
        }}
        dangerouslySetInnerHTML={{ __html: safeSvg }}
      />

      {/* Live viewport rectangle */}
      <div
        data-testid="minimap-viewport"
        className="pointer-events-none absolute rounded-xs border-[1.5px]"
        style={{
          left: viewportRect.x,
          top: viewportRect.y,
          width: Math.max(8, viewportRect.width),
          height: Math.max(8, viewportRect.height),
          borderColor: 'var(--accent-primary)',
          backgroundColor: 'color-mix(in srgb, var(--accent-primary) 16%, transparent)',
        }}
      />
    </aside>
  );
}
