import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Copy, Download, FileImage, FileType2 } from 'lucide-react';

interface ExportMenuProps {
  onDownloadSvg: () => void;
  onDownloadPng: () => void;
  onCopyPng: () => void;
}

export function ExportMenu({
  onDownloadSvg,
  onDownloadPng,
  onCopyPng,
}: ExportMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Export Diagram"
          title="Export Diagram"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-40 min-w-[12.5rem] rounded-xl border p-1.5 shadow-lg focus:outline-none"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink-primary)',
          }}
        >
          <DropdownMenu.Label
            className="px-2 py-1 text-[10px] font-semibold tracking-wider uppercase"
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--ink-muted)',
            }}
          >
            Export Diagram
          </DropdownMenu.Label>

          <DropdownMenu.Item
            onSelect={onDownloadSvg}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)]"
          >
            <FileType2
              className="h-3.5 w-3.5"
              style={{ color: 'var(--ink-secondary)' }}
              aria-hidden="true"
            />
            Download SVG
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={onDownloadPng}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)]"
          >
            <FileImage
              className="h-3.5 w-3.5"
              style={{ color: 'var(--ink-secondary)' }}
              aria-hidden="true"
            />
            Download PNG (High-DPI)
          </DropdownMenu.Item>

          <DropdownMenu.Separator
            className="my-1 h-px"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          />

          <DropdownMenu.Item
            onSelect={onCopyPng}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)]"
          >
            <Copy
              className="h-3.5 w-3.5"
              style={{ color: 'var(--ink-secondary)' }}
              aria-hidden="true"
            />
            Copy PNG to clipboard
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
