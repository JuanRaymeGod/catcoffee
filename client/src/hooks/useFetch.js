import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
export function useFetch(path) {
  const [st, set] = useState({ data: null, error: '', loading: true });
  const load = useCallback(async () => {
    try { set({ data: await api.get(path), error: '', loading: false }); }
    catch (e) { set({ data: null, error: e.message, loading: false }); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...st, reload: load };
}
