import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

// Loads data from the API. Pass null as the path to wait.
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: '', path: null });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const id = ++latest.current;
    let next;
    try {
      next = { data: await api(path), error: '', path };
    } catch (error) {
      next = { data: null, error: error.message, path };
    }
    // Ignore an old answer that arrives after a newer request was sent.
    if (id === latest.current) setState(next);
  }, [path]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  const isCurrent = state.path === path;
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : '',
    reload,
  };
}
