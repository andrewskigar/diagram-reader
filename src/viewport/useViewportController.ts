import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DEFAULT_VIEWPORT_PADDING,
  DEFAULT_ZOOM_BOUNDS,
  centerOnDiagramRect,
  fitToViewport,
  panBy,
  resetOneToOne,
  zoomAtPoint,
  type Point,
  type Rect,
  type Size,
  type ViewportTransform,
} from './geometry';

const STEP_ZOOM_FACTOR = 1.25;
const LINE_DELTA_PX = 24;
const INITIAL_VIEWPORT: ViewportTransform = { x: 0, y: 0, scale: 1 };

interface UseViewportControllerOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  stageRef: React.RefObject<HTMLDivElement | null>;
  documentKey: number;
  diagramKey: string | null;
  svgMarkup: string | null;
}

export interface ViewportController {
  readonly viewport: ViewportTransform;
  readonly containerSize: Size;
  readonly diagramSize: Size;
  readonly isDragging: boolean;
  readonly isReady: boolean;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly fit: () => void;
  readonly resetToOneToOne: () => void;
  readonly centerOnRect: (rect: Rect) => void;
  readonly setViewport: (next: ViewportTransform) => void;
  readonly handlePointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  readonly handlePointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
  readonly handlePointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
}

function normalizeWheelDeltaY(event: WheelEvent, pageHeight: number): number {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return event.deltaY * LINE_DELTA_PX;
  }
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return event.deltaY * (pageHeight || 600);
  }
  return event.deltaY;
}

export function useViewportController({
  containerRef,
  stageRef,
  documentKey,
  diagramKey,
  svgMarkup,
}: UseViewportControllerOptions): ViewportController {
  const [viewport, setViewportState] = useState<ViewportTransform>(INITIAL_VIEWPORT);
  const [containerSize, setContainerSize] = useState<Size>({ width: 0, height: 0 });
  const [diagramSize, setDiagramSize] = useState<Size>({ width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const savedByDiagramRef = useRef<Map<string, ViewportTransform>>(new Map());
  const lastDocumentKeyRef = useRef<number>(documentKey);
  const activeKeyRef = useRef<string | null>(null);
  const dragOriginRef = useRef<{ pointerId: number; x: number; y: number } | null>(
    null,
  );
  const containerSizeRef = useRef<Size>({ width: 0, height: 0 });
  const diagramSizeRef = useRef<Size>({ width: 0, height: 0 });

  const commitViewport = useCallback(
    (updater: ViewportTransform | ((prev: ViewportTransform) => ViewportTransform)) => {
      setViewportState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (activeKeyRef.current) {
          savedByDiagramRef.current.set(activeKeyRef.current, next);
        }
        return next;
      });
    },
    [],
  );

  // Observe container dimensions
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const next = { width: el.clientWidth, height: el.clientHeight };
      containerSizeRef.current = next;
      setContainerSize(next);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  // Measure rendered SVG stage and initialize/restore transform before paint
  useLayoutEffect(() => {
    if (lastDocumentKeyRef.current !== documentKey) {
      savedByDiagramRef.current.clear();
      lastDocumentKeyRef.current = documentKey;
    }

    if (!diagramKey || !svgMarkup) {
      activeKeyRef.current = null;
      setIsReady(false);
      return;
    }

    const container = containerRef.current;
    const stage = stageRef.current;
    if (!container || !stage) return;

    const cSize = { width: container.clientWidth, height: container.clientHeight };
    const dSize = { width: stage.offsetWidth, height: stage.offsetHeight };
    containerSizeRef.current = cSize;
    diagramSizeRef.current = dSize;
    setContainerSize(cSize);
    setDiagramSize(dSize);

    const cacheKey = `${documentKey}:${diagramKey}`;
    activeKeyRef.current = cacheKey;

    const saved = savedByDiagramRef.current.get(cacheKey);
    if (saved) {
      setViewportState(saved);
    } else {
      const fitted = fitToViewport(dSize, cSize, {
        padding: DEFAULT_VIEWPORT_PADDING,
        bounds: DEFAULT_ZOOM_BOUNDS,
      });
      savedByDiagramRef.current.set(cacheKey, fitted);
      setViewportState(fitted);
    }
    setIsReady(true);
  }, [containerRef, stageRef, documentKey, diagramKey, svgMarkup]);

  // Non-passive wheel listener for smooth cursor-anchored zoom / trackpad pinch
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !svgMarkup) return;

    const target = container;
    function handleWheel(event: WheelEvent) {
      event.preventDefault();
      const rect = target.getBoundingClientRect();
      const cursor: Point = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
      const deltaY = normalizeWheelDeltaY(event, rect.height);
      const intensity = event.ctrlKey ? 0.01 : 0.0018;
      const factor = Math.exp(-deltaY * intensity);

      commitViewport((prev) =>
        zoomAtPoint({
          viewport: prev,
          cursor,
          factor,
          bounds: DEFAULT_ZOOM_BOUNDS,
        }),
      );
    }

    target.addEventListener('wheel', handleWheel, { passive: false });
    return () => target.removeEventListener('wheel', handleWheel);
  }, [containerRef, svgMarkup, commitViewport]);

  const zoomAroundCenter = useCallback(
    (factor: number) => {
      const cSize = containerSizeRef.current;
      const center: Point = { x: cSize.width / 2, y: cSize.height / 2 };
      commitViewport((prev) =>
        zoomAtPoint({
          viewport: prev,
          cursor: center,
          factor,
          bounds: DEFAULT_ZOOM_BOUNDS,
        }),
      );
    },
    [commitViewport],
  );

  const zoomIn = useCallback(
    () => zoomAroundCenter(STEP_ZOOM_FACTOR),
    [zoomAroundCenter],
  );

  const zoomOut = useCallback(
    () => zoomAroundCenter(1 / STEP_ZOOM_FACTOR),
    [zoomAroundCenter],
  );

  const fit = useCallback(() => {
    const fitted = fitToViewport(diagramSizeRef.current, containerSizeRef.current, {
      padding: DEFAULT_VIEWPORT_PADDING,
      bounds: DEFAULT_ZOOM_BOUNDS,
    });
    commitViewport(fitted);
  }, [commitViewport]);

  const resetToOneToOne = useCallback(() => {
    const next = resetOneToOne(
      diagramSizeRef.current,
      containerSizeRef.current,
      DEFAULT_VIEWPORT_PADDING,
    );
    commitViewport(next);
  }, [commitViewport]);

  const centerOnRect = useCallback(
    (rect: Rect) => {
      commitViewport((prev) =>
        centerOnDiagramRect(rect, containerSizeRef.current, prev.scale),
      );
    },
    [commitViewport],
  );

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.button !== 1) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      dragOriginRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      setIsDragging(true);
    },
    [],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const origin = dragOriginRef.current;
      if (!origin || origin.pointerId !== event.pointerId) return;

      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      dragOriginRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
      commitViewport((prev) => panBy(prev, dx, dy));
    },
    [commitViewport],
  );

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const origin = dragOriginRef.current;
      if (!origin || origin.pointerId !== event.pointerId) return;

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      dragOriginRef.current = null;
      setIsDragging(false);
    },
    [],
  );

  return {
    viewport,
    containerSize,
    diagramSize,
    isDragging,
    isReady,
    zoomIn,
    zoomOut,
    fit,
    resetToOneToOne,
    centerOnRect,
    setViewport: commitViewport,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
