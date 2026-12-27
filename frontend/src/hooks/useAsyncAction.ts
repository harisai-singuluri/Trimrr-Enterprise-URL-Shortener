"use client";

import {useCallback, useRef, useState} from "react";

export function useAsyncAction<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>
) {
  const [data, setData] = useState<TResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const actionRef = useRef(action);
  actionRef.current = action;

  const execute = useCallback(async (...args: TArgs): Promise<TResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await actionRef.current(...args);
      setData(result);
      return result;
    } catch (err) {
      const normalized =
        err instanceof Error ? err : new Error("Unexpected request failure");
      setError(normalized);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {data, loading, error, execute, setError};
}
