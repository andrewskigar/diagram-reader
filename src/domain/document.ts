export interface Diagram {
  readonly id: string;
  readonly title: string;
  readonly definition: string;
}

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

    const fenceMatch = FENCE_OPEN_RE.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const info = fenceMatch[2] ?? '';
      const char = marker[0] as '`' | '~';
      if (char === '`' && info.includes('`')) {
        continue;
      }
      openFence = {
        char,
        length: marker.length,
        isMermaid: isMermaidInfoString(info, char),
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
  const openMatch = FENCE_OPEN_RE.exec(firstLine);
  if (!openMatch) return text;

  const marker = openMatch[1];
  const info = openMatch[2] ?? '';
  const char = marker[0] as '`' | '~';
  if (!isMermaidInfoString(info, char)) return text;

  const lastLine = lines[lines.length - 1] ?? '';
  const bodyLines = isClosingFence(lastLine, char, marker.length)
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
