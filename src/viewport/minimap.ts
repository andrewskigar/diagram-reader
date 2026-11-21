import type { Point, Rect, Size, ViewportTransform } from './geometry';

export interface MinimapLayout {
  readonly previewScale: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly previewWidth: number;
  readonly previewHeight: number;
}

export function computeMinimapLayout(
  diagramSize: Size,
  minimapSize: Size,
  padding = 8,
): MinimapLayout {
  const availableWidth = Math.max(1, minimapSize.width - padding * 2);
  const availableHeight = Math.max(1, minimapSize.height - padding * 2);

  if (diagramSize.width <= 0 || diagramSize.height <= 0) {
    return {
      previewScale: 1,
      offsetX: padding,
      offsetY: padding,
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

export function viewportFromMinimapPoint(
  minimapPoint: Point,
  currentViewport: ViewportTransform,
  containerSize: Size,
  layout: MinimapLayout,
): ViewportTransform {
  const safePreviewScale = Math.max(0.0001, layout.previewScale);
  const diagramX = (minimapPoint.x - layout.offsetX) / safePreviewScale;
  const diagramY = (minimapPoint.y - layout.offsetY) / safePreviewScale;

  return {
    x: containerSize.width / 2 - diagramX * currentViewport.scale,
    y: containerSize.height / 2 - diagramY * currentViewport.scale,
    scale: currentViewport.scale,
  };
}

export function namespaceSvgIds(svg: string, prefix = 'mm-'): string {
  const rootIdMatch = /<svg\b[^>]*\bid="([^"]+)"/.exec(svg);
  const rootId = rootIdMatch?.[1];

  let out = svg
    .replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/\b(xlink:)?href="#([^"]+)"/g, `$1href="#${prefix}$2"`);

  if (rootId) {
    const escaped = rootId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`#${escaped}\\b`, 'g'), `#${prefix}${rootId}`);
  }

  return out;
}
