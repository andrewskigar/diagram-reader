import type { Rect } from '../viewport/geometry';

/** A single in-diagram text match positioned in unscaled stage coordinates (px). */
export interface DiagramSearchMatch {
  readonly id: string;
  readonly rect: Rect;
}

interface StageMeasurementContext {
  readonly svg: SVGSVGElement;
  readonly stageRect: DOMRect;
  readonly scale: number;
}

const SKIP_TAGS = new Set(['style', 'script', 'title', 'desc', 'defs']);
const HIGHLIGHT_PAD_X_PX = 3;
const HIGHLIGHT_PAD_Y_PX = 2;
// Bucket vertical positions into approximate visual rows so matches cycle top-to-bottom, left-to-right
const ROW_SORT_BUCKET_PX = 14;

interface CharPos {
  readonly node: Text;
  readonly offset: number;
}

function measureStageContext(
  stageEl: HTMLElement,
): StageMeasurementContext | null {
  const svg = stageEl.querySelector('svg');
  if (!svg) return null;

  const stageRect = stageEl.getBoundingClientRect();
  if (stageRect.width <= 0 || stageEl.offsetWidth <= 0) return null;

  const scale = stageRect.width / stageEl.offsetWidth;
  if (scale <= 0) return null;

  return { svg, stageRect, scale };
}

function isInsideSkippedTag(node: Node): boolean {
  let current = node.parentElement;
  while (current) {
    if (SKIP_TAGS.has(current.tagName.toLowerCase())) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

function getLogicalTextContainer(node: Text, svg: SVGSVGElement): Element {
  const closest = node.parentElement?.closest('text, foreignObject');
  if (!closest) return node.parentElement ?? svg;

  // Mermaid sequence diagrams render `<br/>` wrapped messages as consecutive sibling
  // `<text class="messageText">` elements sharing the same `x` coordinate.
  if (
    closest.tagName.toLowerCase() === 'text' &&
    closest.classList.contains('messageText')
  ) {
    const xAttr = closest.getAttribute('x');
    let firstInRun: Element = closest;
    let prev = closest.previousElementSibling;
    while (
      prev &&
      prev.tagName.toLowerCase() === 'text' &&
      prev.classList.contains('messageText') &&
      prev.getAttribute('x') === xAttr
    ) {
      firstInRun = prev;
      prev = prev.previousElementSibling;
    }
    return firstInRun;
  }

  return closest;
}

function collectContainerMatches(
  textNodes: readonly Text[],
  query: string,
  stageContext: StageMeasurementContext,
): Rect[] {
  // Build normalized full string with exact char -> (Text, offset) map so queries
  // spanning multiple <tspan> or <br> wrapped nodes match seamlessly.
  const chars: string[] = [];
  const positions: (CharPos | null)[] = [];

  for (const node of textNodes) {
    const raw = node.data;
    if (!raw) continue;

    // Insert a virtual space separator between adjacent tspan/line nodes if needed
    if (
      chars.length > 0 &&
      !/\s/.test(chars[chars.length - 1]) &&
      !/^\s/.test(raw)
    ) {
      chars.push(' ');
      positions.push(null);
    }

    for (let i = 0; i < raw.length; i += 1) {
      const ch = raw[i];
      const isSpace = /\s/.test(ch);
      if (isSpace) {
        if (chars.length > 0 && chars[chars.length - 1] !== ' ') {
          chars.push(' ');
          positions.push({ node, offset: i });
        }
      } else {
        chars.push(ch.toLowerCase());
        positions.push({ node, offset: i });
      }
    }
  }

  const { stageRect, scale } = stageContext;
  const fullText = chars.join('');
  const range = globalThis.document.createRange();
  const rects: Rect[] = [];
  let startIndex = fullText.indexOf(query);

  while (startIndex !== -1) {
    const endIndex = startIndex + query.length - 1;

    // Resolve first and last real Text positions inside the matched span
    let firstPos: CharPos | null = null;
    let lastPos: CharPos | null = null;
    for (let i = startIndex; i <= endIndex; i += 1) {
      if (positions[i]) {
        if (!firstPos) firstPos = positions[i];
        lastPos = positions[i];
      }
    }

    if (firstPos && lastPos) {
      range.setStart(firstPos.node, firstPos.offset);
      range.setEnd(lastPos.node, lastPos.offset + 1);

      let box = range.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0) {
        const parentBox = firstPos.node.parentElement?.getBoundingClientRect();
        if (parentBox && parentBox.width > 0 && parentBox.height > 0) {
          box = parentBox;
        }
      }

      if (box.width > 0 && box.height > 0) {
        rects.push({
          x: (box.left - stageRect.left) / scale - HIGHLIGHT_PAD_X_PX,
          y: (box.top - stageRect.top) / scale - HIGHLIGHT_PAD_Y_PX,
          width: box.width / scale + HIGHLIGHT_PAD_X_PX * 2,
          height: box.height / scale + HIGHLIGHT_PAD_Y_PX * 2,
        });
      }
    }

    startIndex = fullText.indexOf(query, startIndex + query.length);
  }

  return rects;
}

/**
 * Finds case-insensitive, whitespace-normalized text matches inside the rendered SVG
 * within `stageEl`, returning highlight boxes in unscaled stage coordinates sorted in
 * visual reading order. Does not mutate the SVG DOM.
 */
export function findDiagramMatches(
  stageEl: HTMLElement,
  rawQuery: string,
): DiagramSearchMatch[] {
  const query = rawQuery.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!query) return [];

  const stageContext = measureStageContext(stageEl);
  if (!stageContext) return [];

  const { svg } = stageContext;
  const walker = globalThis.document.createTreeWalker(svg, NodeFilter.SHOW_TEXT);
  const byContainer = new Map<Element, Text[]>();

  let node = walker.nextNode();
  while (node) {
    if (node instanceof Text && !isInsideSkippedTag(node)) {
      const container = getLogicalTextContainer(node, svg);
      const list = byContainer.get(container);
      if (list) {
        list.push(node);
      } else {
        byContainer.set(container, [node]);
      }
    }
    node = walker.nextNode();
  }

  const rawRects: Rect[] = [];
  for (const textNodes of byContainer.values()) {
    rawRects.push(...collectContainerMatches(textNodes, query, stageContext));
  }

  rawRects.sort((a, b) => {
    const rowDiff =
      Math.round(a.y / ROW_SORT_BUCKET_PX) -
      Math.round(b.y / ROW_SORT_BUCKET_PX);
    if (rowDiff !== 0) return rowDiff;
    return a.x - b.x;
  });

  return rawRects.map((rect, index) => ({
    id: `match-${index + 1}`,
    rect,
  }));
}
