import { measureStageContext } from '../dom/domHelpers';
import type { Rect } from '../viewport/geometry';

export interface DiagramSearchMatch {
  readonly id: string;
  readonly rect: Rect;
}

const SKIP_TAGS = new Set(['style', 'script', 'title', 'desc', 'defs']);
const HIGHLIGHT_PAD_X = 3;
const HIGHLIGHT_PAD_Y = 2;

interface CharPos {
  readonly node: Text;
  readonly offset: number;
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
  stageRect: DOMRect,
  scale: number,
  outRects: Rect[],
): void {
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

  const fullText = chars.join('');
  const range = globalThis.document.createRange();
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
        outRects.push({
          x: (box.left - stageRect.left) / scale - HIGHLIGHT_PAD_X,
          y: (box.top - stageRect.top) / scale - HIGHLIGHT_PAD_Y,
          width: box.width / scale + HIGHLIGHT_PAD_X * 2,
          height: box.height / scale + HIGHLIGHT_PAD_Y * 2,
        });
      }
    }

    startIndex = fullText.indexOf(query, startIndex + query.length);
  }
}

export function findDiagramMatches(
  stageEl: HTMLElement,
  rawQuery: string,
): DiagramSearchMatch[] {
  const query = rawQuery.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!query) return [];

  const ctx = measureStageContext(stageEl);
  if (!ctx) return [];

  const { svg, stageRect, scale } = ctx;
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
    collectContainerMatches(textNodes, query, stageRect, scale, rawRects);
  }

  rawRects.sort((a, b) => {
    const rowDiff = Math.round(a.y / 14) - Math.round(b.y / 14);
    if (rowDiff !== 0) return rowDiff;
    return a.x - b.x;
  });

  return rawRects.map((rect, index) => ({
    id: `match-${index + 1}`,
    rect,
  }));
}
