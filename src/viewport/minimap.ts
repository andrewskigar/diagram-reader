import type { Point, Rect, Size, ViewportTransform } from './geometry';

export interface MinimapLayout {
  readonly previewScale: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly previewWidth: number;
  readonly previewHeight: number;
}

export interface MinimapNavigationInput {
  readonly point: Point;
  readonly viewport: ViewportTransform;
  readonly containerSize: Size;
  readonly layout: MinimapLayout;
}

/**
 * Computes the uniform scale and centered offsets that fit `diagramSize` inside
 * `minimapSize` with `paddingPx` of inner margin.
 */
export function computeMinimapLayout(
  diagramSize: Size,
  minimapSize: Size,
  paddingPx = 8,
): MinimapLayout {
  const availableWidth = Math.max(1, minimapSize.width - paddingPx * 2);
  const availableHeight = Math.max(1, minimapSize.height - paddingPx * 2);

  if (diagramSize.width <= 0 || diagramSize.height <= 0) {
    return {
      previewScale: 1,
      offsetX: paddingPx,
      offsetY: paddingPx,
      previewWidth: availableWidth,
      previewHeight: availableHeight,
    };
  }

  const previewScale = Math.min(
    availableWidth / diagramSize.width,
    availableHeight / diagramSize.height,
  );
  const previewWidth = diagramSize.width * previewScale;
  const previewHeight = diagramSize.height * previewScale;

  return {
    previewScale,
    offsetX: (minimapSize.width - previewWidth) / 2,
    offsetY: (minimapSize.height - previewHeight) / 2,
    previewWidth,
    previewHeight,
  };
}

/**
 * Projects the currently visible canvas region into minimap pixel coordinates.
 */
export function computeMinimapViewportRect(
  viewport: ViewportTransform,
  containerSize: Size,
  layout: MinimapLayout,
): Rect {
  const safeScale = Math.max(0.0001, viewport.scale);
  const visibleLeft = -viewport.x / safeScale;
  const visibleTop = -viewport.y / safeScale;
  const visibleWidth = containerSize.width / safeScale;
  const visibleHeight = containerSize.height / safeScale;

  return {
    x: layout.offsetX + visibleLeft * layout.previewScale,
    y: layout.offsetY + visibleTop * layout.previewScale,
    width: visibleWidth * layout.previewScale,
    height: visibleHeight * layout.previewScale,
  };
}

/**
 * Converts a clicked or dragged point inside the minimap into a main-canvas
 * `ViewportTransform` centered on the corresponding Diagram coordinate.
 */
export function viewportFromMinimapPoint({
  point,
  viewport,
  containerSize,
  layout,
}: MinimapNavigationInput): ViewportTransform {
  const safePreviewScale = Math.max(0.0001, layout.previewScale);
  const diagramX = (point.x - layout.offsetX) / safePreviewScale;
  const diagramY = (point.y - layout.offsetY) / safePreviewScale;

  return {
    x: containerSize.width / 2 - diagramX * viewport.scale,
    y: containerSize.height / 2 - diagramY * viewport.scale,
    scale: viewport.scale,
  };
}
