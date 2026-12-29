import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, Palette } from 'lucide-react';
import {
  THEMES,
  getThemeById,
  isThemeId,
  type ThemeId,
} from '../theme/themes';

interface ThemeMenuProps {
  themeId: ThemeId;
  onThemeChange: (id: ThemeId) => void;
}

export function ThemeMenu({ themeId, onThemeChange }: ThemeMenuProps) {
  const current = getThemeById(themeId);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Theme: ${current.label}`}
          title={`Theme: ${current.label}`}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{current.label}</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-40 min-w-[11rem] rounded-xl border p-1.5 shadow-lg focus:outline-none"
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
            Theme
          </DropdownMenu.Label>

          <DropdownMenu.RadioGroup
            value={themeId}
            onValueChange={(value) => {
              if (isThemeId(value)) {
                onThemeChange(value);
              }
            }}
          >
            {THEMES.map((theme) => (
              <DropdownMenu.RadioItem
                key={theme.id}
                value={theme.id}
                className="flex cursor-pointer items-center justify-between gap-2.5 rounded-md px-2 py-1.5 text-xs font-medium outline-none transition-colors data-[highlighted]:bg-[var(--surface-subtle)]"
              >
                <span className="flex items-center gap-2">
                  <span
                    className="flex h-4 w-4 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: theme.swatchBg,
                      borderColor: theme.swatchAccent,
                    }}
                    aria-hidden="true"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: theme.swatchAccent }}
                    />
                  </span>
                  {theme.label}
                </span>

                <DropdownMenu.ItemIndicator>
                  <Check
                    className="h-3.5 w-3.5"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
