import { measureStageContext } from '../dom/domHelpers';
import type { Rect, ViewportTransform } from '../viewport/geometry';

export interface SequenceParticipantHeader {
  readonly id: string;
  readonly label: string;
  readonly rect: Rect;
  readonly backgroundColor: string;
  readonly borderColor: string;
  readonly textColor: string;
}

export const STICKY_HEADER_TOP_OFFSET = 64;

function readTextElement(textEl: Element): string {
  const tspans = Array.from(textEl.querySelectorAll('tspan'))
    .map((span) => span.textContent?.trim() ?? '')
    .filter(Boolean);
  if (tspans.length > 0) {
    return tspans.join(' ');
  }
  return textEl.textContent?.trim() ?? '';
}

function findTextNodeForActor(el: Element): Element | null {
  const containers: (Element | null)[] = [
    el.tagName.toLowerCase() === 'g' ? el : null,
    el.parentElement,
    el.closest('g[data-et="participant"]'),
    el.parentElement?.parentElement ?? null,
  ];

  for (const container of containers) {
    if (!container || container.tagName.toLowerCase() === 'svg') continue;
    const textEl =
      container.querySelector('text.actor-box') ??
      container.querySelector('text.actor') ??
      container.querySelector('text');
    if (textEl && readTextElement(textEl)) {
      return textEl;
    }
  }
  return null;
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
  const ctx = measureStageContext(stageEl);
  if (!ctx) return [];

  const { svg, stageRect, scale } = ctx;

  // Cover all Mermaid 11 top participant shapes: participant rects, actor stick-figures,
  // and database/entity/queue/boundary/control/collections groups
  let candidates: Element[] = Array.from(
    svg.querySelectorAll('rect.actor-top, g.actor-top'),
  );

  // Resilient fallback if a future Mermaid version omits .actor-top
  if (candidates.length === 0) {
    const allActors = Array.from(svg.querySelectorAll('rect.actor, g.actor'));
    if (allActors.length > 0) {
      const minTop = Math.min(
        ...allActors.map((el) => el.getBoundingClientRect().top),
      );
      candidates = allActors.filter(
        (el) => Math.abs(el.getBoundingClientRect().top - minTop) < 16 * scale,
      );
    }
  }

  const participants: SequenceParticipantHeader[] = [];

  for (const el of candidates) {
    // Skip nested .actor-top elements whose ancestor is already in candidates
    if (
      el.parentElement?.closest('g.actor-top') &&
      candidates.includes(el.parentElement.closest('g.actor-top')!)
    ) {
      continue;
    }

    const domRect = el.getBoundingClientRect();
    if (domRect.width <= 0 || domRect.height <= 0) continue;

    const rect: Rect = {
      x: (domRect.left - stageRect.left) / scale,
      y: (domRect.top - stageRect.top) / scale,
      width: domRect.width / scale,
      height: domRect.height / scale,
    };

    const centerX = rect.x + rect.width / 2;
    const alreadyPresent = participants.some(
      (existing) =>
        Math.abs(existing.rect.x + existing.rect.width / 2 - centerX) < 6,
    );
    if (alreadyPresent) continue;

    const textNode = findTextNodeForActor(el);
    const label =
      (textNode ? readTextElement(textNode) : '') ||
      el.getAttribute('name')?.trim() ||
      '';
    if (!label) continue;

    const shapeForStyle =
      el.tagName.toLowerCase() === 'rect'
        ? el
        : el.querySelector('rect, path, circle, ellipse, polygon') ?? el;
    const shapeStyle = globalThis.getComputedStyle(shapeForStyle);
    const textStyle = textNode ? globalThis.getComputedStyle(textNode) : null;

    participants.push({
      id: `participant-${participants.length + 1}`,
      label,
      rect,
      backgroundColor: readColorOrFallback(
        shapeStyle.fill,
        'var(--surface-card)',
      ),
      borderColor: readColorOrFallback(
        shapeStyle.stroke,
        'var(--accent-primary)',
      ),
      textColor: readColorOrFallback(textStyle?.fill, 'var(--ink-primary)'),
    });
  }

  return participants.sort((a, b) => a.rect.x - b.rect.x);
}

export function shouldShowStickyHeaders(
  participants: readonly SequenceParticipantHeader[],
  viewport: ViewportTransform,
  diagramHeight: number,
  pinTopY = STICKY_HEADER_TOP_OFFSET,
): boolean {
  if (participants.length === 0 || diagramHeight <= 0) return false;

  const topRowBottom = Math.max(
    ...participants.map((p) => p.rect.y + p.rect.height),
  );
  const topRowScreenBottom = viewport.y + topRowBottom * viewport.scale;
  const diagramScreenBottom = viewport.y + diagramHeight * viewport.scale;

  return (
    topRowScreenBottom < pinTopY + 8 && diagramScreenBottom > pinTopY + 48
  );
}
