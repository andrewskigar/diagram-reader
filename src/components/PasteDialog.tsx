import * as Dialog from '@radix-ui/react-dialog';
import { ClipboardPaste, X } from 'lucide-react';
import { useState } from 'react';

interface PasteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (rawText: string) => void;
}

export function PasteDialog({
  open,
  onOpenChange,
  onSubmit,
}: PasteDialogProps) {
  const [text, setText] = useState('');

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setText('');
    }
    onOpenChange(nextOpen);
  }

  function handleSubmit() {
    if (!text.trim()) return;
    onSubmit(text);
    setText('');
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay
          className="fixed inset-0 z-40 backdrop-blur-xs"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.35)' }}
        />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,36rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border p-5 shadow-xl focus:outline-none"
          style={{
            backgroundColor: 'var(--surface-card)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--ink-primary)',
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <ClipboardPaste
                  className="h-4 w-4"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                Paste Mermaid Document
              </Dialog.Title>
              <Dialog.Description
                className="mt-1 text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Paste a raw Mermaid definition or Markdown containing fenced{' '}
                <code className="font-mono">mermaid</code> definitions.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close paste dialog"
                className="cursor-pointer rounded-md p-1 transition-colors hover:bg-[var(--surface-subtle)]"
                style={{ color: 'var(--ink-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={'sequenceDiagram\n  Alice->>Bob: Hello Bob'}
            rows={10}
            autoFocus
            aria-label="Mermaid or Markdown Document text"
            className="mt-4 w-full resize-y rounded-lg border p-3 text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-0"
            style={{
              backgroundColor: 'var(--surface-canvas)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
              fontFamily: 'var(--font-mono)',
              outlineColor: 'var(--accent-primary)',
            }}
          />

          <div className="mt-4 flex items-center justify-between gap-2">
            <span
              className="text-[11px]"
              style={{
                fontFamily: 'var(--font-mono)',
                color: 'var(--ink-muted)',
              }}
            >
              Ctrl+Enter to open
            </span>
            <div className="flex items-center gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!text.trim()}
                className="cursor-pointer rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Open Document
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
