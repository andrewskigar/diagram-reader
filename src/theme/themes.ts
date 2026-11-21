export type ThemeId =
  | 'clean-light'
  | 'slate-dark'
  | 'warm-paper'
  | 'high-contrast';

export interface DiagramTheme {
  readonly id: ThemeId;
  readonly label: string;
  readonly darkMode: boolean;
  readonly exportBackground: string;
  readonly swatchBg: string;
  readonly swatchAccent: string;
  readonly mermaidVariables: Record<string, string | boolean>;
}

const STORAGE_KEY = 'diagram-reader:theme';

export const THEMES: readonly DiagramTheme[] = [
  {
    id: 'clean-light',
    label: 'Clean Light',
    darkMode: false,
    exportBackground: '#ffffff',
    swatchBg: '#f7f8fa',
    swatchAccent: '#1d4ed8',
    mermaidVariables: {
      darkMode: false,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fontSize: '14px',
      background: '#ffffff',
      primaryColor: '#eef4ff',
      primaryTextColor: '#111827',
      primaryBorderColor: '#2563eb',
      secondaryColor: '#f8fafc',
      secondaryTextColor: '#1e293b',
      secondaryBorderColor: '#94a3b8',
      tertiaryColor: '#f1f5f9',
      tertiaryTextColor: '#0f172a',
      tertiaryBorderColor: '#cbd5e1',
      lineColor: '#334155',
      textColor: '#111827',
      actorBkg: '#ffffff',
      actorBorder: '#2563eb',
      actorTextColor: '#0f172a',
      actorLineColor: '#94a3b8',
      signalColor: '#1e293b',
      signalTextColor: '#0f172a',
      labelBoxBkgColor: '#eff6ff',
      labelBoxBorderColor: '#93c5fd',
      labelTextColor: '#1e3a8a',
      loopTextColor: '#1e3a8a',
      noteBkgColor: '#fefce8',
      noteBorderColor: '#ca8a04',
      noteTextColor: '#713f12',
      activationBkgColor: '#dbeafe',
      activationBorderColor: '#2563eb',
      sequenceNumberColor: '#ffffff',
    },
  },
  {
    id: 'slate-dark',
    label: 'Slate Dark',
    darkMode: true,
    exportBackground: '#161d28',
    swatchBg: '#161d28',
    swatchAccent: '#38bdf8',
    mermaidVariables: {
      darkMode: true,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fontSize: '14px',
      background: '#161d28',
      primaryColor: '#1e293b',
      primaryTextColor: '#f8fafc',
      primaryBorderColor: '#38bdf8',
      secondaryColor: '#1f2a3c',
      secondaryTextColor: '#e2e8f0',
      secondaryBorderColor: '#64748b',
      tertiaryColor: '#0f172a',
      tertiaryTextColor: '#f1f5f9',
      tertiaryBorderColor: '#334155',
      lineColor: '#cbd5e1',
      textColor: '#f1f5f9',
      actorBkg: '#1e293b',
      actorBorder: '#38bdf8',
      actorTextColor: '#f8fafc',
      actorLineColor: '#475569',
      signalColor: '#cbd5e1',
      signalTextColor: '#f1f5f9',
      labelBoxBkgColor: '#172554',
      labelBoxBorderColor: '#38bdf8',
      labelTextColor: '#e0f2fe',
      loopTextColor: '#bae6fd',
      noteBkgColor: '#2d2612',
      noteBorderColor: '#eab308',
      noteTextColor: '#fef08a',
      activationBkgColor: '#1e3a5f',
      activationBorderColor: '#38bdf8',
      sequenceNumberColor: '#0f172a',
    },
  },
  {
    id: 'warm-paper',
    label: 'Warm Paper',
    darkMode: false,
    exportBackground: '#fbf8f1',
    swatchBg: '#f5f1e8',
    swatchAccent: '#1b6b58',
    mermaidVariables: {
      darkMode: false,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fontSize: '14px',
      background: '#fbf8f1',
      primaryColor: '#e9f3ef',
      primaryTextColor: '#26211b',
      primaryBorderColor: '#1b6b58',
      secondaryColor: '#f4eee2',
      secondaryTextColor: '#3a3229',
      secondaryBorderColor: '#a89b87',
      tertiaryColor: '#efe7d8',
      tertiaryTextColor: '#26211b',
      tertiaryBorderColor: '#c7baa4',
      lineColor: '#4a4035',
      textColor: '#26211b',
      actorBkg: '#fbf8f1',
      actorBorder: '#1b6b58',
      actorTextColor: '#26211b',
      actorLineColor: '#9c8f7e',
      signalColor: '#3a3229',
      signalTextColor: '#26211b',
      labelBoxBkgColor: '#e6f2ee',
      labelBoxBorderColor: '#5b9e8d',
      labelTextColor: '#134e40',
      loopTextColor: '#134e40',
      noteBkgColor: '#fef3c7',
      noteBorderColor: '#b45309',
      noteTextColor: '#78350f',
      activationBkgColor: '#d5ebe4',
      activationBorderColor: '#1b6b58',
      sequenceNumberColor: '#ffffff',
    },
  },
  {
    id: 'high-contrast',
    label: 'High Contrast',
    darkMode: false,
    exportBackground: '#ffffff',
    swatchBg: '#ffffff',
    swatchAccent: '#000000',
    mermaidVariables: {
      darkMode: false,
      fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
      fontSize: '14px',
      background: '#ffffff',
      primaryColor: '#e6efff',
      primaryTextColor: '#000000',
      primaryBorderColor: '#000000',
      secondaryColor: '#f3f4f6',
      secondaryTextColor: '#000000',
      secondaryBorderColor: '#000000',
      tertiaryColor: '#ffffff',
      tertiaryTextColor: '#000000',
      tertiaryBorderColor: '#000000',
      lineColor: '#000000',
      textColor: '#000000',
      actorBkg: '#ffffff',
      actorBorder: '#000000',
      actorTextColor: '#000000',
      actorLineColor: '#374151',
      signalColor: '#000000',
      signalTextColor: '#000000',
      labelBoxBkgColor: '#e0ecff',
      labelBoxBorderColor: '#0044cc',
      labelTextColor: '#000000',
      loopTextColor: '#000000',
      noteBkgColor: '#fffbeb',
      noteBorderColor: '#000000',
      noteTextColor: '#000000',
      activationBkgColor: '#bfdbfe',
      activationBorderColor: '#000000',
      sequenceNumberColor: '#ffffff',
    },
  },
];

const THEME_BY_ID = new Map<ThemeId, DiagramTheme>(
  THEMES.map((theme) => [theme.id, theme]),
);

export function isThemeId(value: string | null): value is ThemeId {
  return value !== null && THEME_BY_ID.has(value as ThemeId);
}

export function getThemeById(id: ThemeId): DiagramTheme {
  return THEME_BY_ID.get(id) ?? THEMES[0];
}

export function resolveInitialTheme(): ThemeId {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY) ?? null;
    if (isThemeId(stored)) {
      return stored;
    }
  } catch {
    // Ignore restricted storage environments
  }

  if (
    typeof globalThis.matchMedia === 'function' &&
    globalThis.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'slate-dark';
  }

  return 'clean-light';
}

export function persistTheme(id: ThemeId): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore restricted storage environments
  }
}
