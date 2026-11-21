import type { Rect } from '../viewport/geometry';

export interface DiagramSearchMatch {
  readonly id: string;
  readonly rect: Rect;
}

const SKIP_TAGS = new Set(['style', 'script', 'title', 'desc', 'defs']);
const HIGHLIGHT_PAD_X = 3;
const HIGHLIGHT_PAD_Y = 2;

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

export function findDiagramMatches(
  stageEl: HTMLElement,
  rawQuery: string,
): DiagramSearchMatch[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const svg = stageEl.querySelector('svg');
  if (!svg) return [];

  const stageRect = stageEl.getBoundingClientRect();
  if (stageRect.width <= 0 || stageEl.offsetWidth <= 0) return [];
  const scale = stageRect.width / stageEl.offsetWidth;
  if (scale <= 0) return [];

  const walker = globalThis.document.createTreeWalker(svg, NodeFilter.SHOW_TEXT);
  const range = globalThis.document.createRange();
  const rawRects: Rect[] = [];

  let node = walker.nextNode();
  while (node) {
    if (node instanceof Text && !isInsideSkippedTag(node)) {
      const lower = node.data.toLowerCase();
      let startIndex = lower.indexOf(query);

      while (startIndex !== -1) {
        const endIndex = startIndex + query.length;
        range.setStart(node, startIndex);
        range.setEnd(node, endIndex);

        let box = range.getBoundingClientRect();
        if (box.width <= 0 || box.height <= 0) {
          const parentBox = node.parentElement?.getBoundingClientRect();
          if (parentBox && parentBox.width > 0 && parentBox.height > 0) {
            box = parentBox;
          }
        }

        if (box.width > 0 && box.height > 0) {
          rawRects.push({
            x: (box.left - stageRect.left) / scale - HIGHLIGHT_PAD_X,
            y: (box.top - stageRect.top) / scale - HIGHLIGHT_PAD_Y,
            width: box.width / scale + HIGHLIGHT_PAD_X * 2,
            height: box.height / scale + HIGHLIGHT_PAD_Y * 2,
          });
        }

        startIndex = lower.indexOf(query, endIndex);
      }
    }
    node = walker.nextNode();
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
