import type { DiagramTheme } from '../theme/themes';
import type { Size } from '../viewport/geometry';

const EXPORT_PADDING = 24;
const MAX_CANVAS_DIMENSION = 8192;
const MAX_CANVAS_PIXELS = 33_554_432;

export function sanitizeExportFilename(
  title: string,
  extension: 'svg' | 'png',
): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'diagram'}.${extension}`;
}

export function computeExportCanvasSize(
  svgSize: Size,
  desiredScale = 2,
): { readonly width: number; readonly height: number; readonly scale: number } {
  const safeW = Math.max(1, svgSize.width);
  const safeH = Math.max(1, svgSize.height);
  let scale = Math.max(2, desiredScale);

  const dimLimitScale = Math.min(
    MAX_CANVAS_DIMENSION / safeW,
    MAX_CANVAS_DIMENSION / safeH,
  );
  if (scale > dimLimitScale) {
    scale = dimLimitScale;
  }

  const area = safeW * scale * (safeH * scale);
  if (area > MAX_CANVAS_PIXELS) {
    scale *= Math.sqrt(MAX_CANVAS_PIXELS / area);
  }

  return {
    width: Math.max(1, Math.floor(safeW * scale)),
    height: Math.max(1, Math.floor(safeH * scale)),
    scale,
  };
}

interface PreparedSvg {
  readonly markup: string;
  readonly width: number;
  readonly height: number;
}

function parseViewBox(svgEl: SVGSVGElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const raw = svgEl.getAttribute('viewBox');
  if (raw) {
    const parts = raw
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
      return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
    }
  }

  const bbox = svgEl.getBoundingClientRect();
  const width =
    Number.parseFloat(svgEl.getAttribute('width') ?? '') || bbox.width || 800;
  const height =
    Number.parseFloat(svgEl.getAttribute('height') ?? '') || bbox.height || 600;
  return { x: 0, y: 0, width, height };
}

export function prepareStandaloneSvg(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): PreparedSvg {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const vb = parseViewBox(svgEl);

  const paddedX = vb.x - EXPORT_PADDING;
  const paddedY = vb.y - EXPORT_PADDING;
  const totalWidth = Math.ceil(vb.width + EXPORT_PADDING * 2);
  const totalHeight = Math.ceil(vb.height + EXPORT_PADDING * 2);

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute(
    'viewBox',
    `${paddedX} ${paddedY} ${totalWidth} ${totalHeight}`,
  );
  clone.setAttribute('width', String(totalWidth));
  clone.setAttribute('height', String(totalHeight));
  clone.style.removeProperty('max-width');
  clone.style.backgroundColor = theme.exportBackground;

  const bgRect = globalThis.document.createElementNS(
    'http://www.w3.org/2000/svg',
    'rect',
  );
  bgRect.setAttribute('x', String(paddedX));
  bgRect.setAttribute('y', String(paddedY));
  bgRect.setAttribute('width', String(totalWidth));
  bgRect.setAttribute('height', String(totalHeight));
  bgRect.setAttribute('fill', theme.exportBackground);

  clone.insertBefore(bgRect, clone.firstChild);

  const serializer = new XMLSerializer();
  const rawSvg = serializer.serializeToString(clone);
  const markup = rawSvg.startsWith('<?xml')
    ? rawSvg
    : `<?xml version="1.0" encoding="UTF-8"?>\n${rawSvg}`;

  return {
    markup,
    width: totalWidth,
    height: totalHeight,
  };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = globalThis.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  globalThis.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDiagramSvg(
  svgEl: SVGSVGElement,
  diagramTitle: string,
  theme: DiagramTheme,
): void {
  const prepared = prepareStandaloneSvg(svgEl, theme);
  const blob = new Blob([prepared.markup], {
    type: 'image/svg+xml;charset=utf-8',
  });
  triggerBlobDownload(blob, sanitizeExportFilename(diagramTitle, 'svg'));
}

export async function renderSvgToPngBlob(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): Promise<Blob> {
  const prepared = prepareStandaloneSvg(svgEl, theme);
  const desiredScale = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
  const target = computeExportCanvasSize(
    { width: prepared.width, height: prepared.height },
    desiredScale,
  );

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(prepared.markup)}`;

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Failed to load SVG for PNG rasterization.'));
    img.src = dataUrl;
  });

  const canvas = globalThis.document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context for PNG export.');
  }

  ctx.fillStyle = theme.exportBackground;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) {
    throw new Error('Failed to encode PNG image.');
  }

  return blob;
}

export async function downloadDiagramPng(
  svgEl: SVGSVGElement,
  diagramTitle: string,
  theme: DiagramTheme,
): Promise<void> {
  const blob = await renderSvgToPngBlob(svgEl, theme);
  triggerBlobDownload(blob, sanitizeExportFilename(diagramTitle, 'png'));
}

export async function copyDiagramPngToClipboard(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): Promise<{ readonly ok: true } | { readonly ok: false; readonly error: string }> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return {
      ok: false,
      error: 'Clipboard image copy is unavailable in this browser context.',
    };
  }

  try {
    const blob = await renderSvgToPngBlob(svgEl, theme);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message
          ? `Could not copy PNG: ${err.message}`
          : 'Could not copy PNG to clipboard.',
    };
  }
}
