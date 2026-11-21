import { Upload } from 'lucide-react';

interface DropOverlayProps {
  visible: boolean;
}

export function DropOverlay({ visible }: DropOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-xs"
      style={{ backgroundColor: 'rgba(29, 78, 216, 0.08)' }}
    >
      <div
        className="flex w-full max-w-md flex-col items-center rounded-xl border-2 border-dashed px-8 py-12 text-center shadow-lg"
        style={{
          backgroundColor: 'var(--surface-card)',
          borderColor: 'var(--accent-primary)',
        }}
      >
        <span
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            backgroundColor: 'rgba(29, 78, 216, 0.1)',
            color: 'var(--accent-primary)',
          }}
          aria-hidden="true"
        >
          <Upload className="h-5 w-5" />
        </span>
        <p className="text-base font-semibold tracking-tight">
          Drop Document to open
        </p>
        <p
          className="mt-1 text-xs"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Supports standalone <code className="font-mono">.mmd</code> and Markdown{' '}
          <code className="font-mono">.md</code> Documents
        </p>
      </div>
    </div>
  );
}
