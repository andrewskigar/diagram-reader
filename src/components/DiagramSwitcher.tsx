import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Diagram } from '../domain/document';

interface DiagramSwitcherProps {
  diagrams: readonly Diagram[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function DiagramSwitcher({
  diagrams,
  activeIndex,
  onSelect,
}: DiagramSwitcherProps) {
  if (diagrams.length <= 1) return null;

  const canPrev = activeIndex > 0;
  const canNext = activeIndex < diagrams.length - 1;

  return (
    <nav
      aria-label="Diagrams"
      className="pointer-events-auto flex max-w-[min(46vw,36rem)] items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur-md"
      style={{
        backgroundColor: 'var(--surface-hud)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <button
        type="button"
        aria-label="Previous Diagram"
        title="Previous Diagram ([)"
        disabled={!canPrev}
        onClick={() => onSelect(activeIndex - 1)}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-center gap-1 overflow-x-auto">
        {diagrams.map((diagram, index) => {
          const isActive = index === activeIndex;
          return (
            <button
              key={diagram.id}
              type="button"
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelect(index)}
              title={diagram.title}
              className="max-w-[160px] shrink-0 cursor-pointer truncate rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-ink)',
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              {diagram.title}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label="Next Diagram"
        title="Next Diagram (])"
        disabled={!canNext}
        onClick={() => onSelect(activeIndex + 1)}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </nav>
  );
}
