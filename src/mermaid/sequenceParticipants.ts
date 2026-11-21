import type { ViewportTransform } from '../viewport/geometry';

export interface SequenceParticipantHeader {
  readonly id: string;
  readonly label: string;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly textColor: string;
}

export const STICKY_HEADER_TOP_OFFSET = 64;

function extractLabelFromGroup(group: Element | null, fallbackName: string | null): string {
  if (group) {
    const textEl =
      group.querySelector('text.actor-box') ??
      group.querySelector('text.actor') ??
      group.querySelector('text');

    if (textEl) {
      const tspans = Array.from(textEl.querySelectorAll('tspan'))
        .map((span) => span.textContent?.trim() ?? '')
        .filter(Boolean);
      if (tspans.length > 0) {
        return tspans.join(' ');
      }
      const direct = textEl.textContent?.trim();
      if (direct) return direct;
    }
  }
  return fallbackName?.trim() ?? '';
}

function readColorOrFallback(
  value: string | null | undefined,
  fallback: string,
): string {
  if (!value || value === 'none' || value === 'transparent') return fallback;
  return value;
}

export function extractSequenceParticipants(
  stageEl: HTMLElement,
): SequenceParticipantHeader[] {
  const svg = stageEl.querySelector('svg');
  if (!svg) return [];

  const stageRect = stageEl.getBoundingClientRect();
  if (stageRect.width <= 0 || stageEl.offsetWidth <= 0) return [];
  const scale = stageRect.width / stageEl.offsetWidth;
  if (scale <= 0) return [];

  // Prefer Mermaid's explicit top-row actor boxes and actor stick-figures
  let candidates: Element[] = Array.from(
    svg.querySelectorAll('rect.actor-top, g.actor-man.actor-top'),
  );

  // Resilient fallback if a future Mermaid version omits .actor-top
  if (candidates.length === 0) {
    const allRects = Array.from(svg.querySelectorAll('rect.actor'));
    if (allRects.length > 0) {
      const minTop = Math.min(
        ...allRects.map((el) => el.getBoundingClientRect().top),
      );
      candidates = allRects.filter(
        (el) => Math.abs(el.getBoundingClientRect().top - minTop) < 12 * scale,
      );
    }
  }

  const participants: SequenceParticipantHeader[] = [];

  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;

    const left = (rect.left - stageRect.left) / scale;
    const top = (rect.top - stageRect.top) / scale;
    const width = rect.width / scale;
    const height = rect.height / scale;

    const centerX = left + width / 2;
    const alreadyPresent = participants.some(
      (existing) => Math.abs(existing.left + existing.width / 2 - centerX) < 4,
    );
    if (alreadyPresent) continue;

    const group = el.tagName.toLowerCase() === 'g' ? el : el.parentElement;
    const label = extractLabelFromGroup(group, el.getAttribute('name'));
    if (!label) continue;

    const shapeForStyle =
      el.tagName.toLowerCase() === 'rect'
        ? el
        : el.querySelector('circle, rect, line') ?? el;
    const shapeStyle = globalThis.getComputedStyle(shapeForStyle);
    const textNode = group?.querySelector('text') ?? null;
    const textStyle = textNode ? globalThis.getComputedStyle(textNode) : null;

    participants.push({
      id: `participant-${participants.length + 1}`,
      label,
      left,
      top,
      width,
      height,
      backgroundColor: readColorOrFallback(
        shapeStyle.fill,
        'var(--surface-card)',
      ),
      borderColor: readColorOrFallback(
        shapeStyle.stroke,
        'var(--accent-primary)',
      ),
      textColor: readColorOrFallback(
        textStyle?.fill,
        'var(--ink-primary)',
      ),
    });
  }

  return participants.sort((a, b) => a.left - b.left);
}

export function shouldShowStickyHeaders(
  participants: readonly SequenceParticipantHeader[],
  viewport: ViewportTransform,
  diagramHeight: number,
  pinTopY = STICKY_HEADER_TOP_OFFSET,
): boolean {
  if (participants.length === 0 || diagramHeight <= 0) return false;

  const topRowBottom = Math.max(...participants.map((p) => p.top + p.height));
  const topRowScreenBottom = viewport.y + topRowBottom * viewport.scale;
  const diagramScreenBottom = viewport.y + diagramHeight * viewport.scale;

  return (
    topRowScreenBottom < pinTopY + 8 && diagramScreenBottom > pinTopY + 48
  );
}
