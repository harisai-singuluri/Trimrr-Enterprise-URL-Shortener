"use client";

import {useCallback, useEffect, useRef, useState} from "react";

export function useCopyToClipboard(resetDelayMs = 2000) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    (text: string, key = "default") => {
      if (typeof navigator === "undefined" || !navigator.clipboard) {
        return;
      }
      void navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        setCopiedKey(null);
      }, resetDelayMs);
    },
    [resetDelayMs]
  );

  return {
    copied: copiedKey !== null,
    copiedKey,
    copy,
  };
}
