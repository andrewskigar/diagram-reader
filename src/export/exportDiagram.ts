import ibmPlex400Url from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2?url';
import ibmPlex500Url from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2?url';
import ibmPlex600Url from '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2?url';
import { DIAGRAM_FONT_FAMILY, type DiagramTheme } from '../theme/themes';
import type { Rect, Size } from '../viewport/geometry';

const EXPORT_PADDING_PX = 24;
const MAX_CANVAS_DIMENSION_PX = 8192;
const MAX_CANVAS_PIXELS = 33_554_432;
const MIN_EXPORT_SCALE = 2;
const FONT_FETCH_TIMEOUT_MS = 5000;
const OBJECT_URL_REVOKE_DELAY_MS = 1000;

export type ExportResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

const BUNDLED_FONT_FACES: readonly { weight: number; url: string }[] = [
  { weight: 400, url: ibmPlex400Url },
  { weight: 500, url: ibmPlex500Url },
  { weight: 600, url: ibmPlex600Url },
];

let cachedEmbeddedFontCss: string | null = null;
let pendingEmbeddedFontCss: Promise<string> | null = null;

function formatExportError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim();
  }
  return fallback;
}

/**
 * Converts a Diagram title into a safe lowercase kebab-case filename with the given
 * extension, falling back to `diagram.<extension>` when no ASCII alphanumerics exist.
 */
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

/**
 * Computes integer PNG rasterization dimensions for `svgSize`.
 *
 * Enforces a minimum 2x pixel density (`MIN_EXPORT_SCALE`) for crisp exports while
 * clamping output within browser canvas dimension (`8192px`) and area (`33.5MP`) limits.
 */
export function computeExportCanvasSize(
  svgSize: Size,
  desiredScale = MIN_EXPORT_SCALE,
): { readonly width: number; readonly height: number; readonly scale: number } {
  const safeW = Math.max(1, svgSize.width);
  const safeH = Math.max(1, svgSize.height);
  let scale = Math.max(MIN_EXPORT_SCALE, desiredScale);

  const dimLimitScale = Math.min(
    MAX_CANVAS_DIMENSION_PX / safeW,
    MAX_CANVAS_DIMENSION_PX / safeH,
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

function parseViewBox(svgEl: SVGSVGElement): Rect {
  const raw = svgEl.getAttribute('viewBox');
  if (raw) {
    const parts = raw
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (
      parts.length === 4 &&
      parts.every(Number.isFinite) &&
      parts[2] > 0 &&
      parts[3] > 0
    ) {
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

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function buildEmbeddedFontCss(): Promise<string> {
  if (typeof globalThis.fetch !== 'function') return '';

  const rules: string[] = [];

  for (const font of BUNDLED_FONT_FACES) {
    try {
      const signal =
        typeof AbortSignal !== 'undefined' &&
        typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(FONT_FETCH_TIMEOUT_MS)
          : undefined;
      const response = await fetch(font.url, { signal });
      if (!response.ok) continue;
      const base64 = arrayBufferToBase64(await response.arrayBuffer());
      rules.push(
        `@font-face{font-family:"IBM Plex Sans";font-style:normal;font-weight:${font.weight};src:url("data:font/woff2;base64,${base64}") format("woff2");}`,
      );
    } catch {
      // Fall back cleanly to system sans-serif if font asset cannot be fetched
    }
  }

  return rules.join('\n');
}

async function getEmbeddedFontCss(): Promise<string> {
  if (cachedEmbeddedFontCss !== null) {
    return cachedEmbeddedFontCss;
  }

  if (!pendingEmbeddedFontCss) {
    pendingEmbeddedFontCss = buildEmbeddedFontCss().finally(() => {
      pendingEmbeddedFontCss = null;
    });
  }

  const css = await pendingEmbeddedFontCss;
  if (css) {
    cachedEmbeddedFontCss = css;
  }
  return css;
}

/**
 * Clones a rendered SVG element into self-contained XML markup with padded viewBox,
 * themed background fill, and embedded IBM Plex Sans WOFF2 `@font-face` rules.
 */
export async function prepareStandaloneSvg(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): Promise<PreparedSvg> {
  const embeddedFonts = await getEmbeddedFontCss();
  const clone = svgEl.cloneNode(true);
  if (!(clone instanceof SVGSVGElement)) {
    throw new Error('Could not clone SVG element for export.');
  }
  const vb = parseViewBox(svgEl);

  const paddedX = vb.x - EXPORT_PADDING_PX;
  const paddedY = vb.y - EXPORT_PADDING_PX;
  const totalWidth = Math.ceil(vb.width + EXPORT_PADDING_PX * 2);
  const totalHeight = Math.ceil(vb.height + EXPORT_PADDING_PX * 2);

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

  const styleEl = globalThis.document.createElementNS(
    'http://www.w3.org/2000/svg',
    'style',
  );
  styleEl.textContent = [
    embeddedFonts,
    `svg, svg text, svg tspan, svg foreignObject { font-family: ${DIAGRAM_FONT_FAMILY}; color: ${theme.textColor}; }`,
  ]
    .filter(Boolean)
    .join('\n');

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
  clone.insertBefore(styleEl, clone.firstChild);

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
  window.setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
}

/**
 * Rasterizes the rendered SVG element onto an offscreen canvas and encodes a PNG Blob.
 * Throws if image decoding, 2D context creation, or PNG encoding fails.
 */
export async function renderSvgToPngBlob(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): Promise<Blob> {
  const prepared = await prepareStandaloneSvg(svgEl, theme);
  const desiredScale = Math.min(
    3,
    Math.max(MIN_EXPORT_SCALE, window.devicePixelRatio || MIN_EXPORT_SCALE),
  );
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

/** Downloads a standalone `.svg` file for `svgEl`, returning a typed `ExportResult`. */
export async function downloadDiagramSvg(
  svgEl: SVGSVGElement,
  diagramTitle: string,
  theme: DiagramTheme,
): Promise<ExportResult> {
  try {
    const prepared = await prepareStandaloneSvg(svgEl, theme);
    const blob = new Blob([prepared.markup], {
      type: 'image/svg+xml;charset=utf-8',
    });
    triggerBlobDownload(blob, sanitizeExportFilename(diagramTitle, 'svg'));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatExportError(err, 'Failed to export SVG.'),
    };
  }
}

/** Downloads a high-DPI `.png` file for `svgEl`, returning a typed `ExportResult`. */
export async function downloadDiagramPng(
  svgEl: SVGSVGElement,
  diagramTitle: string,
  theme: DiagramTheme,
): Promise<ExportResult> {
  try {
    const blob = await renderSvgToPngBlob(svgEl, theme);
    triggerBlobDownload(blob, sanitizeExportFilename(diagramTitle, 'png'));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: formatExportError(err, 'Failed to export PNG.'),
    };
  }
}

/** Copies a high-DPI PNG rendering of `svgEl` to the system clipboard. */
export async function copyDiagramPngToClipboard(
  svgEl: SVGSVGElement,
  theme: DiagramTheme,
): Promise<ExportResult> {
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
    const detail = formatExportError(err, '');
    return {
      ok: false,
      error: detail
        ? `Could not copy PNG: ${detail}`
        : 'Could not copy PNG to clipboard.',
    };
  }
}
