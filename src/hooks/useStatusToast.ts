import { useCallback, useEffect, useRef, useState } from 'react';

export interface StatusToast {
  readonly tone: 'error' | 'info';
  readonly message: string;
}

/** Manages a transient or persistent status/error banner with automatic timer cleanup. */
export function useStatusToast() {
  const timerRef = useRef<number | null>(null);
  const [toast, setToast] = useState<StatusToast | null>(null);

  const clearToast = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'error' | 'info', autoDismissMs?: number) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setToast({ message, tone });
      if (autoDismissMs) {
        timerRef.current = window.setTimeout(() => {
          setToast(null);
          timerRef.current = null;
        }, autoDismissMs);
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { toast, showToast, clearToast };
}
