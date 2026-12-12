import {useCallback, useRef, useState} from "react";

const useFetch = (cb, options) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState(null);

  const cbRef = useRef(cb);
  const optionsRef = useRef(options);
  cbRef.current = cb;
  optionsRef.current = options;

  const fn = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const response =
        args.length > 0 && optionsRef.current === undefined
          ? await cbRef.current(...args)
          : await cbRef.current(optionsRef.current, ...args);
      setData(response);
      setError(null);
      return response;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {data, loading, error, fn};
};

export default useFetch;
