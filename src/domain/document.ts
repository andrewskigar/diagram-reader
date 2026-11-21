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
  | { readonly ok: false; readonly reason: 'empty' };

function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0) return filename;
  return filename.slice(0, lastDot);
}

export function extractDocument(
  rawText: string,
  filename = 'Untitled.mmd',
): DocumentExtractionResult {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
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
          definition: normalized,
        },
      ],
    },
  };
}
