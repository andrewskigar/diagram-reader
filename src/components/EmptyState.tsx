import { ClipboardPaste, FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  onOpenClick: () => void;
  onPasteClick: () => void;
  notice?: string | null;
}

export function EmptyState({
  onOpenClick,
  onPasteClick,
  notice,
}: EmptyStateProps) {
  return (
    <section
      className="flex h-full w-full items-center justify-center p-6"
      aria-label="Empty Document viewer"
    >
      <div
        className="relative w-full max-w-md rounded-xl border px-8 py-10 text-center shadow-sm"
        style={{
          backgroundColor: 'var(--surface-card)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Drafting registration corner marks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -left-1.5 h-3 w-3 border-t-2 border-l-2"
          style={{ borderColor: 'var(--border-strong)' }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -right-1.5 h-3 w-3 border-t-2 border-r-2"
          style={{ borderColor: 'var(--border-strong)' }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 border-b-2 border-l-2"
          style={{ borderColor: 'var(--border-strong)' }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 -bottom-1.5 h-3 w-3 border-r-2 border-b-2"
          style={{ borderColor: 'var(--border-strong)' }}
        />

        <p
          className="mb-2 text-[11px] font-medium tracking-widest uppercase"
          style={{
            fontFamily: 'var(--font-mono)',
            color: 'var(--ink-muted)',
          }}
        >
          Local · Offline · Read-only
        </p>

        <h1 className="text-xl font-semibold tracking-tight">
          Open a Mermaid Document
        </h1>

        <p
          className="mt-2 text-sm leading-relaxed"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Open or drop a <code className="font-mono text-xs">.mmd</code> or{' '}
          <code className="font-mono text-xs">.md</code> Document, or press{' '}
          <kbd
            className="rounded border px-1.5 py-0.5 text-[11px]"
            style={{
              fontFamily: 'var(--font-mono)',
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--surface-subtle)',
            }}
          >
            Ctrl+V
          </kbd>{' '}
          to inspect pasted Mermaid text.
        </p>

        {notice && (
          <div
            role="status"
            className="mt-4 rounded-md border px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--danger-surface)',
              borderColor: 'var(--danger-border)',
              color: 'var(--danger-ink)',
            }}
          >
            {notice}
          </div>
        )}

        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenClick}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-ink)] shadow-xs transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <FolderOpen className="h-4 w-4" aria-hidden="true" />
            Open Document
          </button>

          <button
            type="button"
            onClick={onPasteClick}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
            Paste
          </button>
        </div>
      </div>
    </section>
  );
}
