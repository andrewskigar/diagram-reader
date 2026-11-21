import { useEffect, useRef, useState } from 'react';
import { DiagramCanvas } from './components/DiagramCanvas';
import { EmptyState } from './components/EmptyState';
import { TopHud } from './components/TopHud';
import { extractDocument, type Document } from './domain/document';
import {
  renderMermaidDiagram,
  type DiagramRenderResult,
} from './mermaid/renderDiagram';

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeDocument, setActiveDocument] = useState<Document | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [renderResult, setRenderResult] = useState<DiagramRenderResult | null>(
    null,
  );
  const [isRendering, setIsRendering] = useState(false);

  const activeDiagram = activeDocument?.diagrams[0] ?? null;

  useEffect(() => {
    if (!activeDiagram) {
      setRenderResult(null);
      setIsRendering(false);
      return;
    }

    let cancelled = false;
    setIsRendering(true);

    void renderMermaidDiagram(activeDiagram.definition).then((result) => {
      if (cancelled) return;
      setRenderResult(result);
      setIsRendering(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeDiagram]);

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const text = await file.text();
    const extracted = extractDocument(text, file.name);
    if (!extracted.ok) {
      setNotice('Selected Document is empty.');
      return;
    }

    setNotice(null);
    setActiveDocument(extracted.document);
  }

  return (
    <main className="drafting-canvas relative h-full w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept=".mmd,.mermaid,.md,.markdown,.txt"
        className="sr-only"
        aria-label="Open Mermaid Document file"
        onChange={handleFileChange}
      />

      <TopHud
        documentTitle={activeDocument?.title ?? null}
        onOpenClick={openFilePicker}
      />

      {activeDocument && notice && (
        <div
          role="status"
          className="fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-lg border px-3.5 py-2 text-xs font-medium shadow-sm"
          style={{
            backgroundColor: 'var(--danger-surface)',
            borderColor: 'var(--danger-border)',
            color: 'var(--danger-ink)',
          }}
        >
          {notice}
        </div>
      )}

      {activeDocument ? (
        <DiagramCanvas renderResult={renderResult} isRendering={isRendering} />
      ) : (
        <EmptyState onOpenClick={openFilePicker} notice={notice} />
      )}
    </main>
  );
}
