import { describe, expect, it } from 'vitest';
import { extractDocument } from '../../src/domain/document';

describe('extractDocument (standalone .mmd)', () => {
  it('creates a single-Diagram Document from a standalone .mmd file', () => {
    const raw = `sequenceDiagram
  Alice->>Bob: Hello Bob
  Bob-->>Alice: Hi Alice`;

    const result = extractDocument(raw, 'auth-flow.mmd');

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.document.title).toBe('auth-flow.mmd');
    expect(result.document.diagrams).toHaveLength(1);
    expect(result.document.diagrams[0]).toEqual({
      id: 'diagram-1',
      title: 'auth-flow',
      definition: raw,
    });
  });

  it('returns an empty result when a standalone .mmd Document has only whitespace', () => {
    const result = extractDocument('   \n\t  ', 'empty.mmd');

    expect(result).toEqual({
      ok: false,
      reason: 'empty',
    });
  });
});
