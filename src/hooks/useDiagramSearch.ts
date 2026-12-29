import { useCallback, useLayoutEffect, useState } from 'react';
import {
  findDiagramMatches,
  type DiagramSearchMatch,
} from '../mermaid/diagramSearch';
import type { Rect } from '../viewport/geometry';

interface UseDiagramSearchOptions {
  readonly stageRef: React.RefObject<HTMLDivElement | null>;
  readonly containerRef: React.RefObject<HTMLDivElement | null>;
  readonly scopeKey: string;
  readonly svgMarkup: string | null;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onCenterRect: (rect: Rect) => void;
}

export interface DiagramSearchController {
  readonly query: string;
  readonly matches: readonly DiagramSearchMatch[];
  readonly activeIndex: number;
  readonly setQuery: (next: string) => void;
  readonly nextMatch: () => void;
  readonly previousMatch: () => void;
  readonly close: () => void;
}

/**
 * Manages in-diagram text search query, non-destructive SVG match rectangles, and
 * match cycling, automatically clearing query state whenever `scopeKey` changes.
 */
export function useDiagramSearch({
  stageRef,
  containerRef,
  scopeKey,
  svgMarkup,
  open,
  onClose,
  onCenterRect,
}: UseDiagramSearchOptions): DiagramSearchController {
  const [scopedQuery, setScopedQuery] = useState<{
    readonly scopeKey: string;
    readonly value: string;
  }>({ scopeKey, value: '' });
  const [matches, setMatches] = useState<readonly DiagramSearchMatch[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const query = scopedQuery.scopeKey === scopeKey ? scopedQuery.value : '';

  const setQuery = useCallback(
    (value: string) => {
      setScopedQuery({ scopeKey, value });
    },
    [scopeKey],
  );

  // Compute non-destructive highlight rectangles in unscaled stage coordinates
  useLayoutEffect(() => {
    if (!open || !svgMarkup || !stageRef.current || !query.trim()) {
      setMatches([]);
      setActiveIndex(0);
      return;
    }

    const found = findDiagramMatches(stageRef.current, query);
    setMatches(found);
    setActiveIndex(0);

    if (found.length > 0) {
      onCenterRect(found[0].rect);
    }
  }, [open, query, svgMarkup, stageRef, onCenterRect]);

  const stepMatch = useCallback(
    (delta: 1 | -1) => {
      if (matches.length === 0) return;
      const next = (activeIndex + delta + matches.length) % matches.length;
      setActiveIndex(next);
      onCenterRect(matches[next].rect);
    },
    [matches, activeIndex, onCenterRect],
  );

  const nextMatch = useCallback(() => stepMatch(1), [stepMatch]);
  const previousMatch = useCallback(() => stepMatch(-1), [stepMatch]);

  const close = useCallback(() => {
    setScopedQuery({ scopeKey, value: '' });
    setMatches([]);
    setActiveIndex(0);
    onClose();
    containerRef.current?.focus();
  }, [scopeKey, onClose, containerRef]);

  return {
    query,
    matches: open ? matches : [],
    activeIndex,
    setQuery,
    nextMatch,
    previousMatch,
    close,
  };
}
