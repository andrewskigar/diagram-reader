import { Check, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DiagramCanvas,
  type RenderedDiagramState,
} from './components/DiagramCanvas';
import { DropOverlay } from './components/DropOverlay';
import { EmptyState } from './components/EmptyState';
import { PasteDialog } from './components/PasteDialog';
import { TopHud } from './components/TopHud';
import { extractDocument, type Document } from './domain/document';
import {
  copyDiagramPngToClipboard,
  downloadDiagramPng,
  downloadDiagramSvg,
} from './export/exportDiagram';
import { renderMermaidDiagram } from './mermaid/renderDiagram';
import {
  getThemeById,
  persistTheme,
  resolveInitialTheme,
  type ThemeId,
} from './theme/themes';

interface StatusToast {
  readonly tone: 'error' | 'info';
  readonly message: string;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);
  const dragDepthRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const [themeId, setThemeId] = useState<ThemeId>(() => resolveInitialTheme());
  const [documentKey, setDocumentKey] = useState(0);
  const [activeDocument, setActiveDocument] = useState<Document | null>(null);
  const [activeDiagramIndex, setActiveDiagramIndex] = useState(0);
  const [toast, setToast] = useState<StatusToast | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [pasteDialogOpen, setPasteDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [rendered, setRendered] = useState<RenderedDiagramState | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const diagrams = activeDocument?.diagrams ?? [];
  const activeDiagram = diagrams[activeDiagramIndex] ?? null;

  const showToast = useCallback(
    (message: string, tone: 'error' | 'info', autoDismissMs?: number) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToast({ message, tone });
      if (autoDismissMs) {
        toastTimerRef.current = window.setTimeout(() => {
          setToast(null);
          toastTimerRef.current = null;
        }, autoDismissMs);
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    globalThis.document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  const handleThemeChange = useCallback((nextTheme: ThemeId) => {
    setThemeId(nextTheme);
    persistTheme(nextTheme);
  }, []);

  const loadRawDocument = useCallback(
    (rawText: string, filename?: string) => {
      const extracted = extractDocument(rawText, filename);
      if (!extracted.ok) {
        if (extracted.reason === 'no-diagrams') {
          showToast(
            filename
              ? `No Mermaid diagrams found in ${filename}.`
              : 'No Mermaid diagrams found in pasted Document.',
            'error',
          );
        } else {
          showToast('Selected Document is empty.', 'error');
        }
        return;
      }

      setToast(null);
      setDocumentKey((key) => key + 1);
      setActiveDocument(extracted.document);
      setActiveDiagramIndex(0);
    },
    [showToast],
  );

  useEffect(() => {
    if (!activeDiagram) {
      setRendered(null);
      setIsRendering(false);
      return;
    }

    let cancelled = false;
    setIsRendering(true);

    void renderMermaidDiagram(activeDiagram.definition, themeId).then(
      (result) => {
        if (cancelled) return;
        setRendered({ diagramId: activeDiagram.id, result });
        setIsRendering(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [activeDiagram, themeId]);

  // Global Ctrl+V paste outside inputs/textareas
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      if (pasteDialogOpen) return;
      if (isEditableElement(globalThis.document.activeElement)) return;
      const text = event.clipboardData?.getData('text/plain');
      if (!text || !text.trim()) return;
      event.preventDefault();
      loadRawDocument(text);
    }

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadRawDocument, pasteDialogOpen]);

  // Multi-Diagram keyboard navigation ([ / ] and Alt+ArrowLeft / Alt+ArrowRight)
  useEffect(() => {
    if (diagrams.length <= 1) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (pasteDialogOpen) return;
      if (isEditableElement(event.target)) return;

      const isPrev =
        (!event.ctrlKey && !event.metaKey && !event.altKey && event.key === '[') ||
        (event.altKey && event.key === 'ArrowLeft');
      const isNext =
        (!event.ctrlKey && !event.metaKey && !event.altKey && event.key === ']') ||
        (event.altKey && event.key === 'ArrowRight');

      if (isPrev) {
        event.preventDefault();
        setActiveDiagramIndex((idx) => Math.max(0, idx - 1));
      } else if (isNext) {
        event.preventDefault();
        setActiveDiagramIndex((idx) => Math.min(diagrams.length - 1, idx + 1));
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [diagrams.length, pasteDialogOpen]);

  const getActiveSvgElement = useCallback((): SVGSVGElement | null => {
    return svgHostRef.current?.querySelector('svg') ?? null;
  }, []);

  const handleDownloadSvg = useCallback(() => {
    const svg = getActiveSvgElement();
    if (!svg || !activeDiagram) return;
    downloadDiagramSvg(svg, activeDiagram.title, getThemeById(themeId));
  }, [getActiveSvgElement, activeDiagram, themeId]);

  const handleDownloadPng = useCallback(() => {
    const svg = getActiveSvgElement();
    if (!svg || !activeDiagram) return;
    void downloadDiagramPng(svg, activeDiagram.title, getThemeById(themeId)).catch(
      (err) => {
        showToast(
          err instanceof Error ? err.message : 'Failed to export PNG.',
          'error',
        );
      },
    );
  }, [getActiveSvgElement, activeDiagram, themeId, showToast]);

  const handleCopyPng = useCallback(() => {
    const svg = getActiveSvgElement();
    if (!svg) return;
    void copyDiagramPngToClipboard(svg, getThemeById(themeId)).then((res) => {
      if (res.ok) {
        showToast('Copied PNG to clipboard.', 'info', 2500);
      } else {
        showToast(res.error, 'error');
      }
    });
  }, [getActiveSvgElement, themeId, showToast]);

  function openFilePicker() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const text = await file.text();
    loadRawDocument(text, file.name);
  }

  function hasFilePayload(event: React.DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }

  function handleDragEnter(event: React.DragEvent) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  }

  function handleDragOver(event: React.DragEvent) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }

  function handleDragLeave(event: React.DragEvent) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  }

  async function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);

    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    const text = await file.text();
    loadRawDocument(text, file.name);
  }

  const hasValidDiagram = Boolean(rendered?.result.ok);

  return (
    <main
      className="drafting-canvas relative h-full w-full"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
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
        diagrams={diagrams}
        activeDiagramIndex={activeDiagramIndex}
        canSearch={hasValidDiagram}
        canExport={hasValidDiagram}
        themeId={themeId}
        onSelectDiagram={setActiveDiagramIndex}
        onSearchClick={() => setSearchOpen(true)}
        onThemeChange={handleThemeChange}
        onDownloadSvg={handleDownloadSvg}
        onDownloadPng={handleDownloadPng}
        onCopyPng={handleCopyPng}
        onOpenClick={openFilePicker}
        onPasteClick={() => setPasteDialogOpen(true)}
      />

      {activeDocument && toast && (
        <div
          role="status"
          className="fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium shadow-sm backdrop-blur-md"
          style={
            toast.tone === 'error'
              ? {
                  backgroundColor: 'var(--danger-surface)',
                  borderColor: 'var(--danger-border)',
                  color: 'var(--danger-ink)',
                }
              : {
                  backgroundColor: 'var(--surface-hud)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--ink-primary)',
                }
          }
        >
          {toast.tone === 'info' && (
            <Check
              className="h-3.5 w-3.5"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setToast(null)}
            className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activeDocument ? (
        <DiagramCanvas
          documentKey={documentKey}
          rendered={rendered}
          isRendering={isRendering}
          shortcutsDisabled={pasteDialogOpen}
          searchOpen={searchOpen}
          onSearchOpenChange={setSearchOpen}
          svgHostRef={svgHostRef}
        />
      ) : (
        <EmptyState
          onOpenClick={openFilePicker}
          onPasteClick={() => setPasteDialogOpen(true)}
          notice={toast?.tone === 'error' ? toast.message : null}
        />
      )}

      <DropOverlay visible={isDraggingFile} />

      <PasteDialog
        open={pasteDialogOpen}
        onOpenChange={setPasteDialogOpen}
        onSubmit={(text) => loadRawDocument(text)}
      />
    </main>
  );
}
