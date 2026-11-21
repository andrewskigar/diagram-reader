import { ClipboardPaste, FileCode2, FolderOpen, Search } from 'lucide-react';
import type { Diagram } from '../domain/document';
import type { ThemeId } from '../theme/themes';
import { DiagramSwitcher } from './DiagramSwitcher';
import { ExportMenu } from './ExportMenu';
import { ThemeMenu } from './ThemeMenu';

interface TopHudProps {
  documentTitle: string | null;
  diagrams: readonly Diagram[];
  activeDiagramIndex: number;
  canSearch: boolean;
  canExport: boolean;
  themeId: ThemeId;
  onSelectDiagram: (index: number) => void;
  onSearchClick: () => void;
  onThemeChange: (themeId: ThemeId) => void;
  onDownloadSvg: () => void;
  onDownloadPng: () => void;
  onCopyPng: () => void;
  onOpenClick: () => void;
  onPasteClick: () => void;
}

export function TopHud({
  documentTitle,
  diagrams,
  activeDiagramIndex,
  canSearch,
  canExport,
  themeId,
  onSelectDiagram,
  onSearchClick,
  onThemeChange,
  onDownloadSvg,
  onDownloadPng,
  onCopyPng,
  onOpenClick,
  onPasteClick,
}: TopHudProps) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 py-3">
      <div
        className="pointer-events-auto flex min-w-0 items-center gap-3 rounded-lg border px-3 py-1.5 shadow-sm backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-hud)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex shrink-0 items-center gap-2">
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
              className="h-4 w-px shrink-0"
              style={{ backgroundColor: 'var(--border-subtle)' }}
              aria-hidden="true"
            />
            <span
              className="max-w-[220px] truncate text-xs font-medium"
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

      <DiagramSwitcher
        diagrams={diagrams}
        activeIndex={activeDiagramIndex}
        onSelect={onSelectDiagram}
      />

      <div
        className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur-md"
        style={{
          backgroundColor: 'var(--surface-hud)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {canSearch && (
          <button
            type="button"
            aria-label="Search Diagram"
            title="Find in Diagram (Ctrl+F)"
            onClick={onSearchClick}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <ThemeMenu themeId={themeId} onThemeChange={onThemeChange} />

        {canExport && (
          <ExportMenu
            onDownloadSvg={onDownloadSvg}
            onDownloadPng={onDownloadPng}
            onCopyPng={onCopyPng}
          />
        )}

        <span
          className="mx-0.5 h-4 w-px"
          style={{ backgroundColor: 'var(--border-subtle)' }}
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onPasteClick}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
          Paste
        </button>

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
