import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface SearchBarProps {
  open: boolean;
  focusNonce: number;
  query: string;
  activeIndex: number;
  totalMatches: number;
  onQueryChange: (next: string) => void;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
}

export function SearchBar({
  open,
  focusNonce,
  query,
  activeIndex,
  totalMatches,
  onQueryChange,
  onNext,
  onPrevious,
  onClose,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [open, focusNonce]);

  if (!open) return null;

  const hasQuery = query.trim().length > 0;
  const displayCurrent = totalMatches > 0 ? activeIndex + 1 : 0;

  return (
    <div
      role="search"
      aria-label="In-diagram search"
      className="pointer-events-auto fixed top-16 right-4 z-30 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 shadow-md backdrop-blur-md"
      style={{
        backgroundColor: 'var(--surface-hud)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <Search
        className="h-3.5 w-3.5 shrink-0"
        style={{ color: 'var(--ink-muted)' }}
        aria-hidden="true"
      />

      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
          } else if (event.key === 'Enter') {
            event.preventDefault();
            if (event.shiftKey) {
              onPrevious();
            } else {
              onNext();
            }
          }
        }}
        placeholder="Find in Diagram…"
        aria-label="Search Diagram"
        className="w-44 bg-transparent text-xs outline-none placeholder:text-[var(--ink-muted)]"
        style={{ color: 'var(--ink-primary)' }}
      />

      {hasQuery && (
        <span
          data-testid="search-match-count"
          className="min-w-[3.25rem] text-right text-[11px] font-medium tabular-nums select-none"
          style={{
            fontFamily: 'var(--font-mono)',
            color:
              totalMatches > 0 ? 'var(--ink-secondary)' : 'var(--danger-ink)',
          }}
        >
          {displayCurrent} / {totalMatches}
        </span>
      )}

      <span
        className="mx-0.5 h-4 w-px"
        style={{ backgroundColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-label="Previous match"
        title="Previous match (Shift+Enter)"
        disabled={totalMatches === 0}
        onClick={onPrevious}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <ChevronUp className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        aria-label="Next match"
        title="Next match (Enter)"
        disabled={totalMatches === 0}
        onClick={onNext}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)] disabled:cursor-not-allowed disabled:opacity-35"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        aria-label="Close search"
        title="Close search (Esc)"
        onClick={onClose}
        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)]"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
