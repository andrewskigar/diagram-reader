import { useCallback, useRef, useState } from 'react';

function hasFilePayload(event: React.DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files');
}

export function useDocumentDrop(
  onDropDocument: (rawText: string, filename: string) => void,
) {
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const onDragEnter = useCallback((event: React.DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  }, []);

  const onDragOver = useCallback((event: React.DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDragLeave = useCallback((event: React.DragEvent) => {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }, []);

  const onDrop = useCallback(
    async (event: React.DragEvent) => {
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);

      const dropped = event.dataTransfer?.files?.[0];
      if (!dropped) return;

      const text = await dropped.text();
      onDropDocument(text, dropped.name);
    },
    [onDropDocument],
  );

  return {
    isDragging,
    dropHandlers: {
      onDragEnter,
      onDragOver,
      onDragLeave,
      onDrop,
    },
  };
}
