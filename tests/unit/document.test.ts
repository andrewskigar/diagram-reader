import { describe, expect, it } from 'vitest';
import {
  extractDocument,
  type Document,
  type DocumentExtractionResult,
} from '../../src/domain/document';

function expectDocument(result: DocumentExtractionResult): Document {
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected successful Document extraction, got reason: ${result.reason}`);
  }
  return result.document;
}

describe('extractDocument', () => {
  describe('standalone .mmd Documents', () => {
    it('creates a single-Diagram Document from a standalone .mmd Document', () => {
      const raw = `sequenceDiagram
  Alice->>Bob: Hello Bob
  Bob-->>Alice: Hi Alice`;

      const doc = expectDocument(extractDocument(raw, 'auth-flow.mmd'));

      expect(doc.title).toBe('auth-flow.mmd');
      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'auth-flow',
          definition: raw,
        },
      ]);
    });

    it('strips accidental outer Mermaid fences in a standalone .mmd Document', () => {
      const raw = [
        '```mermaid',
        'flowchart TD',
        '  A --> B',
        '```',
      ].join('\n');

      const doc = expectDocument(extractDocument(raw, 'wrapped.mmd'));

      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'wrapped',
          definition: 'flowchart TD\n  A --> B',
        },
      ]);
    });

    it('returns an empty result when a standalone .mmd Document has only whitespace or an empty fence', () => {
      expect(extractDocument('   \n\t  ', 'empty.mmd')).toEqual({
        ok: false,
        reason: 'empty',
      });

      expect(extractDocument('```mermaid\n   \n```', 'blank-fence.mmd')).toEqual({
        ok: false,
        reason: 'empty',
      });
    });

    it('preserves dotfile names when stripping extensions and normalizes CRLF line endings', () => {
      const raw = 'flowchart LR\r\n  A --> B\r  B --> C';
      const doc = expectDocument(extractDocument(raw, '.mmd'));

      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: '.mmd',
          definition: 'flowchart LR\n  A --> B\n  B --> C',
        },
      ]);
    });
  });

  describe('Markdown .md Documents', () => {
    it('extracts multiple Mermaid Diagrams ignoring prose and non-Mermaid fences', () => {
      const md = `# Architecture Overview

Some introductory prose that should be ignored.

\`\`\`typescript
# Not a markdown heading (inside a code fence)
const x = 1;
\`\`\`

## Login Sequence

\`\`\`mermaid
sequenceDiagram
  User->>API: Login
  API-->>User: Token
\`\`\`

More explanation here.

### Data Model

~~~MERMAID
erDiagram
  USER ||--o{ ORDER : places
~~~
`;

      const doc = expectDocument(extractDocument(md, 'architecture.md'));

      expect(doc.title).toBe('architecture.md');
      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'Login Sequence',
          definition: 'sequenceDiagram\n  User->>API: Login\n  API-->>User: Token',
        },
        {
          id: 'diagram-2',
          title: 'Data Model',
          definition: 'erDiagram\n  USER ||--o{ ORDER : places',
        },
      ]);
    });

    it('falls back to Diagram N when no heading precedes a Diagram and disambiguates duplicate headings', () => {
      const md = `\`\`\`mermaid
flowchart LR
  A --> B
\`\`\`

## Shared Section

\`\`\`mermaid
sequenceDiagram
  A->>B: First
\`\`\`

\`\`\`mermaid
sequenceDiagram
  B->>C: Second
\`\`\`
`;

      const doc = expectDocument(extractDocument(md, 'notes.md'));

      expect(doc.diagrams.map((d) => d.title)).toEqual([
        'Diagram 1',
        'Shared Section',
        'Shared Section (2)',
      ]);
    });

    it('ignores headings inside non-Mermaid code fences and handles 4-backtick fences', () => {
      const md = `# Real Heading

\`\`\`python
# Fake Heading Inside Python
print("hi")
\`\`\`

\`\`\`\`mermaid
flowchart TD
  Start --> End
\`\`\`\`
`;

      const doc = expectDocument(extractDocument(md, 'python-doc.md'));

      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'Real Heading',
          definition: 'flowchart TD\n  Start --> End',
        },
      ]);
    });

    it('returns no-diagrams when a Markdown Document has zero or only whitespace-filled Mermaid fences', () => {
      const md = `# Just Docs

\`\`\`json
{ "hello": "world" }
\`\`\`

\`\`\`mermaid
   
\`\`\`
`;

      expect(extractDocument(md, 'README.MD')).toEqual({
        ok: false,
        reason: 'no-diagrams',
      });
    });

    it('ignores CommonMark-invalid backtick fences whose info string contains a backtick', () => {
      const md = [
        '```mermaid`not-a-fence',
        'flowchart TD',
        '  A --> B',
        '```',
      ].join('\n');

      expect(extractDocument(md, 'invalid-info.md')).toEqual({
        ok: false,
        reason: 'no-diagrams',
      });
    });

    it('extracts an unclosed Mermaid fence extending to end of Markdown Document', () => {
      const md = `## Draft Flow

\`\`\`mermaid
sequenceDiagram
  Client->>Server: Ping`;

      const doc = expectDocument(extractDocument(md, 'draft.md'));

      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'Draft Flow',
          definition: 'sequenceDiagram\n  Client->>Server: Ping',
        },
      ]);
    });
  });

  describe('pasted Documents', () => {
    it('auto-detects raw pasted Mermaid text as a single-Diagram Document', () => {
      const raw = `sequenceDiagram
  Alice->>Bob: Hi`;

      const doc = expectDocument(extractDocument(raw));

      expect(doc.title).toBe('Pasted Document');
      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'Pasted Diagram',
          definition: raw,
        },
      ]);
    });

    it('auto-detects pasted Markdown containing fenced Mermaid definitions', () => {
      const pasted = `## Checkout

\`\`\`mermaid
sequenceDiagram
  Cart->>Payment: Charge
\`\`\`

## Fulfillment

\`\`\`mermaid
flowchart LR
  Paid --> Shipped
\`\`\`
`;

      const doc = expectDocument(extractDocument(pasted));

      expect(doc.title).toBe('Pasted Document');
      expect(doc.diagrams).toEqual([
        {
          id: 'diagram-1',
          title: 'Checkout',
          definition: 'sequenceDiagram\n  Cart->>Payment: Charge',
        },
        {
          id: 'diagram-2',
          title: 'Fulfillment',
          definition: 'flowchart LR\n  Paid --> Shipped',
        },
      ]);
    });
  });

  describe('extraction invariants', () => {
    it.each([
      ['', undefined],
      ['\r\n\t', 'blank.md'],
      ['# Only heading', 'headings.md'],
      ['```mermaid\nA-->B\n```\n```mermaid\nC-->D\n```', 'two.md'],
      ['flowchart TD\r\n  X --> Y', 'crlf.mmd'],
      ['~~~\nnot mermaid\n~~~', undefined],
    ])(
      'never throws and returns unique ids with non-empty definitions for input %#',
      (raw, filename) => {
        const result = extractDocument(raw, filename);
        if (!result.ok) {
          expect(['empty', 'no-diagrams']).toContain(result.reason);
          return;
        }

        const ids = new Set(result.document.diagrams.map((d) => d.id));
        expect(ids.size).toBe(result.document.diagrams.length);
        for (const diagram of result.document.diagrams) {
          expect(diagram.definition.length).toBeGreaterThan(0);
          expect(diagram.definition).toBe(diagram.definition.trim());
          expect(diagram.definition).not.toContain('\r');
        }
      },
    );
  });
});
