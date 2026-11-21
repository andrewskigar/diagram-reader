import { FileCode2, FolderOpen } from 'lucide-react';

interface TopHudProps {
  documentTitle: string | null;
  onOpenClick: () => void;
}

export function TopHud({ documentTitle, onOpenClick }: TopHudProps) {
  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3"
    >
      <div
        className="pointer-events-auto flex items-center gap-3 rounded-lg border px-3 py-1.5 shadow-sm backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-hud)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center rounded-md"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-ink)',
            }}
            aria-hidden="true"
          >
            <FileCode2 className="h-3.5 w-3.5" />
          </span>
          <span className="text-sm font-semibold tracking-tight">
            Diagram Reader
          </span>
        </div>

        {documentTitle && (
          <>
            <span
              className="h-4 w-px"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              aria-hidden="true"
            />
            <span
              className="max-w-[320px] truncate text-xs font-medium"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--ink-secondary)',
              }}
              title={documentTitle}
            >
              {documentTitle}
            </span>
          </>
        )}
      </div>

      <div
        className="pointer-events-auto flex items-center gap-2 rounded-lg border p-1 shadow-sm backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-hud)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <button
          type="button"
          onClick={onOpenClick}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Open Document
        </button>
      </div>
    </header>
  );
}
