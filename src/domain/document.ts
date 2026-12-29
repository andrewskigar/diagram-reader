/** A single Mermaid definition extracted from a Document. */
export interface Diagram {
  readonly id: string;
  readonly title: string;
  readonly definition: string;
}

/** A loaded `.mmd` file, `.md` file, or pasted text containing one or more Diagrams. */
export interface Document {
  readonly title: string;
  readonly diagrams: readonly Diagram[];
}

export type DocumentExtractionResult =
  | { readonly ok: true; readonly document: Document }
  | { readonly ok: false; readonly reason: 'empty' | 'no-diagrams' };

interface RawExtractedDiagram {
  readonly definition: string;
  readonly heading: string | null;
}

interface ParsedFenceOpen {
  readonly char: '`' | '~';
  readonly length: number;
  readonly info: string;
}

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})([^\n]*)$/;
const ATX_HEADING_RE = /^ {0,3}#{1,6}[ \t]+(.+?)(?:[ \t]+#+[ \t]*)?$/;

function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0) return filename;
  return filename.slice(0, lastDot);
}

function isMarkdownFilename(filename: string): boolean {
  return /\.(md|markdown)$/i.test(filename);
}

function parseFenceOpen(line: string): ParsedFenceOpen | null {
  const match = FENCE_OPEN_RE.exec(line);
  if (!match) return null;

  const marker = match[1];
  const info = match[2] ?? '';
  const char: '`' | '~' = marker[0] === '~' ? '~' : '`';
  if (char === '`' && info.includes('`')) {
    return null;
  }

  return { char, length: marker.length, info };
}

function isClosingFence(
  line: string,
  fenceChar: '`' | '~',
  minLength: number,
): boolean {
  const match = /^ {0,3}(`+|~+)[ \t]*$/.exec(line);
  if (!match) return false;
  const marker = match[1];
  return marker[0] === fenceChar && marker.length >= minLength;
}

function isMermaidInfoString(info: string, fenceChar: '`' | '~'): boolean {
  const trimmed = info.trim();
  if (fenceChar === '`' && trimmed.includes('`')) return false;
  const firstToken = trimmed.split(/\s+/)[0] ?? '';
  return firstToken.toLowerCase() === 'mermaid';
}

function scanMarkdownMermaid(text: string): RawExtractedDiagram[] {
  const lines = text.split('\n');
  const extracted: RawExtractedDiagram[] = [];

  let lastHeading: string | null = null;
  let openFence: {
    char: '`' | '~';
    length: number;
    isMermaid: boolean;
    lines: string[];
    heading: string | null;
  } | null = null;

  const flushFence = () => {
    if (!openFence) return;
    if (openFence.isMermaid) {
      const definition = openFence.lines.join('\n').trim();
      if (definition) {
        extracted.push({
          definition,
          heading: openFence.heading,
        });
      }
    }
    openFence = null;
  };

  for (const line of lines) {
    if (openFence) {
      if (isClosingFence(line, openFence.char, openFence.length)) {
        flushFence();
      } else {
        openFence.lines.push(line);
      }
      continue;
    }

    const fenceOpen = parseFenceOpen(line);
    if (fenceOpen) {
      openFence = {
        char: fenceOpen.char,
        length: fenceOpen.length,
        isMermaid: isMermaidInfoString(fenceOpen.info, fenceOpen.char),
        lines: [],
        heading: lastHeading,
      };
      continue;
    }

    const headingMatch = ATX_HEADING_RE.exec(line);
    if (headingMatch) {
      lastHeading = headingMatch[1].trim();
    }
  }

  flushFence();
  return extracted;
}

function stripOuterMermaidFence(text: string): string {
  const lines = text.split('\n');
  const firstLine = lines[0] ?? '';
  const fenceOpen = parseFenceOpen(firstLine);
  if (!fenceOpen || !isMermaidInfoString(fenceOpen.info, fenceOpen.char)) {
    return text;
  }

  const lastLine = lines[lines.length - 1] ?? '';
  const bodyLines = isClosingFence(lastLine, fenceOpen.char, fenceOpen.length)
    ? lines.slice(1, -1)
    : lines.slice(1);

  return bodyLines.join('\n').trim();
}

function buildNamedDiagrams(rawDiagrams: readonly RawExtractedDiagram[]): Diagram[] {
  const headingCounts = new Map<string, number>();

  return rawDiagrams.map((item, index) => {
    const number = index + 1;
    let title: string;

    if (item.heading) {
      const count = (headingCounts.get(item.heading) ?? 0) + 1;
      headingCounts.set(item.heading, count);
      title = count === 1 ? item.heading : `${item.heading} (${count})`;
    } else {
      title = `Diagram ${number}`;
    }

    return {
      id: `diagram-${number}`,
      title,
      definition: item.definition,
    };
  });
}

/**
 * Extracts a `Document` and its Mermaid `Diagram` definitions from raw text.
 *
 * - `.md`/`.markdown` filenames extract fenced `mermaid` blocks only (returning `no-diagrams` if none exist).
 * - Other filenames treat the content as a single standalone Diagram (stripping an accidental outer fence).
 * - Omitting `filename` auto-detects pasted Markdown with fenced Mermaid blocks vs. raw Mermaid text.
 */
export function extractDocument(
  rawText: string,
  filename?: string,
): DocumentExtractionResult {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { ok: false, reason: 'empty' };
  }

  if (filename && isMarkdownFilename(filename)) {
    const extracted = scanMarkdownMermaid(normalized);
    if (extracted.length === 0) {
      return { ok: false, reason: 'no-diagrams' };
    }
    return {
      ok: true,
      document: {
        title: filename,
        diagrams: buildNamedDiagrams(extracted),
      },
    };
  }

  if (filename) {
    const definition = stripOuterMermaidFence(normalized);
    if (!definition) {
      return { ok: false, reason: 'empty' };
    }
    return {
      ok: true,
      document: {
        title: filename,
        diagrams: [
          {
            id: 'diagram-1',
            title: stripExtension(filename) || 'Diagram 1',
            definition,
          },
        ],
      },
    };
  }

  // Pasted Document: auto-detect Markdown with fenced Mermaid definitions vs standalone Mermaid
  const fenced = scanMarkdownMermaid(normalized);
  if (fenced.length > 0) {
    return {
      ok: true,
      document: {
        title: 'Pasted Document',
        diagrams: buildNamedDiagrams(fenced),
      },
    };
  }

  return {
    ok: true,
    document: {
      title: 'Pasted Document',
      diagrams: [
        {
          id: 'diagram-1',
          title: 'Pasted Diagram',
          definition: normalized,
        },
      ],
    },
  };
}
