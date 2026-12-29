import { Check, Search, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DiagramCanvas,
  type DiagramRenderState,
} from './components/DiagramCanvas';
import { DiagramSwitcher } from './components/DiagramSwitcher';
import { DropOverlay } from './components/DropOverlay';
import { EmptyState } from './components/EmptyState';
import { ExportMenu } from './components/ExportMenu';
import { PasteDialog } from './components/PasteDialog';
import { ThemeMenu } from './components/ThemeMenu';
import { TopHud } from './components/TopHud';
import { isEditableElement } from './dom/keyboardTarget';
import { extractDocument, type Document } from './domain/document';
import {
  copyDiagramPngToClipboard,
  downloadDiagramPng,
  downloadDiagramSvg,
} from './export/exportDiagram';
import { useDocumentDrop } from './hooks/useDocumentDrop';
import { useStatusToast } from './hooks/useStatusToast';
import { renderMermaidDiagram } from './mermaid/renderDiagram';
import {
  getThemeById,
  persistTheme,
  resolveInitialTheme,
  type ThemeId,
} from './theme/themes';

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const svgHostRef = useRef<HTMLDivElement>(null);

  const [themeId, setThemeId] = useState<ThemeId>(() => resolveInitialTheme());
  const [documentKey, setDocumentKey] = useState(0);
  const [activeDocument, setActiveDocument] = useState<Document | null>(null);
  const [activeDiagramIndex, setActiveDiagramIndex] = useState(0);
  const [pasteDialogOpen, setPasteDialogOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocusNonce, setSearchFocusNonce] = useState(0);
  const [renderState, setRenderState] = useState<DiagramRenderState>({
    kind: 'idle',
  });

  const { toast, showToast, clearToast } = useStatusToast();

  const diagrams = activeDocument?.diagrams ?? [];
  const activeDiagram = diagrams[activeDiagramIndex] ?? null;

  useLayoutEffect(() => {
    globalThis.document.documentElement.dataset.theme = themeId;
  }, [themeId]);

  const handleThemeChange = useCallback((nextTheme: ThemeId) => {
    setThemeId(nextTheme);
    persistTheme(nextTheme);
  }, []);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setSearchFocusNonce((n) => n + 1);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  const selectDiagram = useCallback((index: number) => {
    setActiveDiagramIndex(index);
    setSearchOpen(false);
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

      clearToast();
      setSearchOpen(false);
      setDocumentKey((key) => key + 1);
      setActiveDocument(extracted.document);
      setActiveDiagramIndex(0);
    },
    [showToast, clearToast],
  );

  const handleDropError = useCallback(
    (message: string) => {
      showToast(message, 'error');
    },
    [showToast],
  );

  const { isDragging, dropHandlers } = useDocumentDrop(
    loadRawDocument,
    handleDropError,
  );

  useEffect(() => {
    if (!activeDiagram) {
      setRenderState({ kind: 'idle' });
      return;
    }

    let cancelled = false;
    const targetDocumentKey = documentKey;
    const targetDiagramId = activeDiagram.id;
    const targetThemeId = themeId;

    setRenderState((prev) => {
      // Keep the prior SVG on screen only during a theme re-render of the same Diagram
      const previous =
        prev.kind === 'ready' &&
        prev.documentKey === targetDocumentKey &&
        prev.diagramId === targetDiagramId
          ? prev
          : prev.kind === 'rendering' &&
              prev.previous?.documentKey === targetDocumentKey &&
              prev.previous?.diagramId === targetDiagramId
            ? prev.previous
            : null;
      return { kind: 'rendering', previous };
    });

    void renderMermaidDiagram(activeDiagram.definition, targetThemeId).then(
      (result) => {
        if (cancelled) return;
        if (result.ok) {
          setRenderState({
            kind: 'ready',
            documentKey: targetDocumentKey,
            diagramId: targetDiagramId,
            themeId: targetThemeId,
            svg: result.svg,
            diagramType: result.diagramType,
          });
        } else {
          setRenderState({
            kind: 'error',
            documentKey: targetDocumentKey,
            diagramId: targetDiagramId,
            themeId: targetThemeId,
            error: result.error,
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [activeDiagram, documentKey, themeId]);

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
        setSearchOpen(false);
      } else if (isNext) {
        event.preventDefault();
        setActiveDiagramIndex((idx) => Math.min(diagrams.length - 1, idx + 1));
        setSearchOpen(false);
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
    void downloadDiagramSvg(svg, activeDiagram.title, getThemeById(themeId)).then(
      (res) => {
        if (!res.ok) {
          showToast(res.error, 'error');
        }
      },
    );
  }, [getActiveSvgElement, activeDiagram, themeId, showToast]);

  const handleDownloadPng = useCallback(() => {
    const svg = getActiveSvgElement();
    if (!svg || !activeDiagram) return;
    void downloadDiagramPng(svg, activeDiagram.title, getThemeById(themeId)).then(
      (res) => {
        if (!res.ok) {
          showToast(res.error, 'error');
        }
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

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;

    void selected
      .text()
      .then((text) => {
        loadRawDocument(text, selected.name);
      })
      .catch(() => {
        showToast(`Could not read ${selected.name}.`, 'error');
      });
  }

  const hasValidDiagram =
    renderState.kind === 'ready' &&
    renderState.documentKey === documentKey &&
    renderState.diagramId === activeDiagram?.id;

  return (
    <main className="drafting-canvas relative h-full w-full" {...dropHandlers}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".mmd,.mermaid,.md,.markdown,.txt"
        className="sr-only"
        aria-label="Open Mermaid Document"
        onChange={handleFileChange}
      />

      <TopHud
        documentTitle={activeDocument?.title ?? null}
        center={
          <DiagramSwitcher
            diagrams={diagrams}
            activeIndex={activeDiagramIndex}
            onSelect={selectDiagram}
          />
        }
        actions={
          <>
            {hasValidDiagram && (
              <button
                type="button"
                aria-label="Search Diagram"
                title="Find in Diagram (Ctrl+F)"
                onClick={openSearch}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <ThemeMenu themeId={themeId} onThemeChange={handleThemeChange} />

            {hasValidDiagram && (
              <ExportMenu
                onDownloadSvg={handleDownloadSvg}
                onDownloadPng={handleDownloadPng}
                onCopyPng={handleCopyPng}
              />
            )}
          </>
        }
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
            onClick={clearToast}
            className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activeDocument ? (
        <DiagramCanvas
          documentKey={documentKey}
          renderState={renderState}
          shortcutsDisabled={pasteDialogOpen}
          searchOpen={searchOpen}
          searchFocusNonce={searchFocusNonce}
          onOpenSearch={openSearch}
          onCloseSearch={closeSearch}
          svgHostRef={svgHostRef}
        />
      ) : (
        <EmptyState
          onOpenClick={openFilePicker}
          onPasteClick={() => setPasteDialogOpen(true)}
          notice={toast?.tone === 'error' ? toast.message : null}
        />
      )}

      <DropOverlay visible={isDragging} />

      <PasteDialog
        open={pasteDialogOpen}
        onOpenChange={setPasteDialogOpen}
        onSubmit={(text) => loadRawDocument(text)}
      />
    </main>
  );
}
