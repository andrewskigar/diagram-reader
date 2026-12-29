import * as Popover from '@radix-ui/react-popover';
import { HelpCircle, Map as MapIcon, Maximize2, Minus, Plus } from 'lucide-react';
import { formatZoomPercent } from '../viewport/geometry';

interface CanvasHudProps {
  scale: number;
  minimapVisible: boolean;
  shortcutsOpen: boolean;
  onToggleMinimap: () => void;
  onShortcutsOpenChange: (open: boolean) => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFit: () => void;
  onResetOneToOne: () => void;
}

const SHORTCUT_ITEMS: readonly { keys: string; label: string }[] = [
  { keys: 'Scroll / Pinch', label: 'Zoom toward cursor' },
  { keys: 'Drag', label: 'Pan canvas' },
  { keys: '+ / -', label: 'Zoom in / out' },
  { keys: '0', label: 'Fit Diagram to screen' },
  { keys: '1', label: 'Reset zoom to 1:1 (100%)' },
  { keys: 'M', label: 'Toggle minimap' },
  { keys: 'Ctrl+F', label: 'Find in Diagram' },
  { keys: '[ / ]', label: 'Previous / next Diagram' },
  { keys: 'Alt+← / →', label: 'Previous / next Diagram' },
  { keys: 'Ctrl+V', label: 'Open pasted Document' },
  { keys: '?', label: 'Toggle shortcuts help' },
  { keys: 'Esc', label: 'Close search, popover, or dialog' },
];

export function CanvasHud({
  scale,
  minimapVisible,
  shortcutsOpen,
  onToggleMinimap,
  onShortcutsOpenChange,
  onZoomOut,
  onZoomIn,
  onFit,
  onResetOneToOne,
}: CanvasHudProps) {
  return (
    <div
      className="pointer-events-auto fixed bottom-4 left-4 z-20 flex items-center gap-1 rounded-lg border p-1 shadow-sm backdrop-blur-md"
      style={{
        backgroundColor: 'var(--surface-hud)',
        borderColor: 'var(--border-subtle)',
      }}
      role="toolbar"
      aria-label="Viewport controls"
    >
      <button
        type="button"
        aria-label="Zoom out"
        title="Zoom out (-)"
        onClick={onZoomOut}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)]"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>

      <span
        data-testid="zoom-readout"
        className="min-w-[3.25rem] text-center text-xs font-medium tabular-nums select-none"
        style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-primary)',
        }}
      >
        {formatZoomPercent(scale)}
      </span>

      <button
        type="button"
        aria-label="Zoom in"
        title="Zoom in (+)"
        onClick={onZoomIn}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)]"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>

      <span
        className="mx-0.5 h-4 w-px"
        style={{ backgroundColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-label="Fit to screen"
        title="Fit Diagram to screen (0)"
        onClick={onFit}
        className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)]"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        Fit
      </button>

      <button
        type="button"
        aria-label="Reset zoom to 100%"
        title="Reset to 1:1 (1)"
        onClick={onResetOneToOne}
        className="h-7 cursor-pointer rounded-md px-2 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)]"
        style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--ink-secondary)',
        }}
      >
        1:1
      </button>

      <span
        className="mx-0.5 h-4 w-px"
        style={{ backgroundColor: 'var(--border-subtle)' }}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-label="Toggle minimap"
        aria-pressed={minimapVisible}
        title="Toggle minimap (M)"
        onClick={onToggleMinimap}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)]"
        style={
          minimapVisible
            ? {
                backgroundColor: 'var(--surface-subtle)',
                color: 'var(--accent-primary)',
              }
            : { color: 'var(--ink-secondary)' }
        }
      >
        <MapIcon className="h-3.5 w-3.5" />
      </button>

      <Popover.Root open={shortcutsOpen} onOpenChange={onShortcutsOpenChange}>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-[var(--surface-subtle)]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            side="top"
            align="start"
            sideOffset={10}
            aria-label="Keyboard shortcuts"
            className="z-40 w-72 rounded-xl border p-4 shadow-lg focus:outline-none"
            style={{
              backgroundColor: 'var(--surface-card)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--ink-primary)',
            }}
          >
            <h2 className="text-xs font-semibold tracking-tight">
              Keyboard shortcuts
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              {SHORTCUT_ITEMS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-3"
                >
                  <dt style={{ color: 'var(--ink-secondary)' }}>{item.label}</dt>
                  <dd>
                    <kbd
                      className="rounded border px-1.5 py-0.5 text-[11px]"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--surface-subtle)',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {item.keys}
                    </kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
