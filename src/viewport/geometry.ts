export interface ViewportTransform {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ViewportPadding {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface ZoomBounds {
  readonly minScale: number;
  readonly maxScale: number;
}

export interface ZoomAtPointInput {
  readonly viewport: ViewportTransform;
  readonly cursor: Point;
  readonly factor: number;
  readonly bounds?: ZoomBounds;
}

export interface FitToViewportOptions {
  readonly padding?: ViewportPadding;
  readonly bounds?: ZoomBounds;
}

export const DEFAULT_ZOOM_BOUNDS: ZoomBounds = {
  minScale: 0.1,
  maxScale: 8,
};

export const DEFAULT_VIEWPORT_PADDING: ViewportPadding = {
  top: 84,
  right: 48,
  bottom: 88,
  left: 48,
};

const AUTO_FIT_MAX_SCALE = 1.25;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Scales `viewport` by `factor` (clamped within `bounds`) while keeping the Diagram
 * point underneath `cursor` stationary in container coordinates.
 */
export function zoomAtPoint({
  viewport,
  cursor,
  factor,
  bounds = DEFAULT_ZOOM_BOUNDS,
}: ZoomAtPointInput): ViewportTransform {
  const nextScale = clamp(
    viewport.scale * factor,
    bounds.minScale,
    bounds.maxScale,
  );
  const ratio = nextScale / viewport.scale;

  return {
    x: cursor.x - (cursor.x - viewport.x) * ratio,
    y: cursor.y - (cursor.y - viewport.y) * ratio,
    scale: nextScale,
  };
}

/** Translates `viewport` by `(dx, dy)` screen pixels without changing scale. */
export function panBy(
  viewport: ViewportTransform,
  dx: number,
  dy: number,
): ViewportTransform {
  return {
    x: viewport.x + dx,
    y: viewport.y + dy,
    scale: viewport.scale,
  };
}

/**
 * Computes a centered `ViewportTransform` that fits `diagramSize` inside `containerSize`
 * minus `padding`, capping auto-magnification at `AUTO_FIT_MAX_SCALE` (125%).
 */
export function fitToViewport(
  diagramSize: Size,
  containerSize: Size,
  options: FitToViewportOptions = {},
): ViewportTransform {
  const padding = options.padding ?? DEFAULT_VIEWPORT_PADDING;
  const bounds = options.bounds ?? DEFAULT_ZOOM_BOUNDS;
  const availableWidth = Math.max(1, containerSize.width - padding.left - padding.right);
  const availableHeight = Math.max(1, containerSize.height - padding.top - padding.bottom);

  if (diagramSize.width <= 0 || diagramSize.height <= 0) {
    return { x: padding.left, y: padding.top, scale: 1 };
  }

  const rawScale = Math.min(
    availableWidth / diagramSize.width,
    availableHeight / diagramSize.height,
  );
  const maxFitScale = Math.min(AUTO_FIT_MAX_SCALE, bounds.maxScale);
  const scale = clamp(rawScale, bounds.minScale, maxFitScale);

  const scaledWidth = diagramSize.width * scale;
  const scaledHeight = diagramSize.height * scale;

  return {
    x: padding.left + (availableWidth - scaledWidth) / 2,
    y: padding.top + (availableHeight - scaledHeight) / 2,
    scale,
  };
}

/**
 * Resets zoom to 100% (`scale: 1`), centering horizontally and top-aligning vertically
 * when the Diagram is taller than the padded viewport area.
 */
export function resetOneToOne(
  diagramSize: Size,
  containerSize: Size,
  padding: ViewportPadding = DEFAULT_VIEWPORT_PADDING,
): ViewportTransform {
  const availableWidth = Math.max(1, containerSize.width - padding.left - padding.right);
  const availableHeight = Math.max(1, containerSize.height - padding.top - padding.bottom);

  const x = padding.left + (availableWidth - diagramSize.width) / 2;
  const y =
    diagramSize.height > availableHeight
      ? padding.top
      : padding.top + (availableHeight - diagramSize.height) / 2;

  return { x, y, scale: 1 };
}

/** Centers `targetRect` (in unscaled Diagram coordinates) inside `containerSize` at `currentScale`. */
export function centerOnDiagramRect(
  targetRect: Rect,
  containerSize: Size,
  currentScale: number,
): ViewportTransform {
  const targetCenterX = targetRect.x + targetRect.width / 2;
  const targetCenterY = targetRect.y + targetRect.height / 2;

  return {
    x: containerSize.width / 2 - targetCenterX * currentScale,
    y: containerSize.height / 2 - targetCenterY * currentScale,
    scale: currentScale,
  };
}

/** Formats a numeric scale factor as a rounded percentage label (e.g. `1.25` -> `"125%"`). */
export function formatZoomPercent(scale: number): string {
  return `${Math.round(scale * 100)}%`;
}
