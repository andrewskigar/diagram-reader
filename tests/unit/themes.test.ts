import { describe, expect, it } from 'vitest';
import {
  THEMES,
  getThemeById,
  isThemeId,
  persistTheme,
  resolveInitialTheme,
  type ThemeId,
  type ThemeStorage,
} from '../../src/theme/themes';

function createMemoryStorage(initial: Record<string, string> = {}): ThemeStorage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key) {
      return store.get(key) ?? null;
    },
    setItem(key, value) {
      store.set(key, value);
    },
  };
}

function createThrowingStorage(): ThemeStorage {
  return {
    getItem() {
      throw new Error('SecurityError: storage denied');
    },
    setItem() {
      throw new Error('SecurityError: storage denied');
    },
  };
}

describe('themes', () => {
  it('validates all curated ThemeIds and rejects unknown or null values', () => {
    for (const theme of THEMES) {
      expect(isThemeId(theme.id)).toBe(true);
    }

    expect(isThemeId(null)).toBe(false);
    expect(isThemeId('')).toBe(false);
    expect(isThemeId('solarized-dark')).toBe(false);
  });

  it('returns the requested theme and falls back to clean-light for invalid runtime ids', () => {
    expect(getThemeById('warm-paper').label).toBe('Warm Paper');
    expect(getThemeById('slate-dark').darkMode).toBe(true);
    expect(getThemeById('unknown-id' as ThemeId).id).toBe('clean-light');
  });

  it('round-trips a persisted theme through storage regardless of OS color scheme', () => {
    const storage = createMemoryStorage();
    const darkOs = () => ({ matches: true });

    persistTheme('warm-paper', storage);

    expect(resolveInitialTheme({ storage, matchMedia: darkOs })).toBe('warm-paper');
  });

  it('falls back to OS prefers-color-scheme when storage is empty or contains an invalid value', () => {
    const corruptStorage = createMemoryStorage({
      'diagram-reader:theme': 'nonexistent-theme',
    });

    expect(
      resolveInitialTheme({
        storage: corruptStorage,
        matchMedia: (query) => ({ matches: query === '(prefers-color-scheme: dark)' }),
      }),
    ).toBe('slate-dark');

    expect(
      resolveInitialTheme({
        storage: createMemoryStorage(),
        matchMedia: () => ({ matches: false }),
      }),
    ).toBe('clean-light');
  });

  it('survives restricted storage environments that throw on read or write', () => {
    const restricted = createThrowingStorage();

    expect(() => persistTheme('high-contrast', restricted)).not.toThrow();
    expect(
      resolveInitialTheme({
        storage: restricted,
        matchMedia: () => ({ matches: true }),
      }),
    ).toBe('slate-dark');
  });
});
