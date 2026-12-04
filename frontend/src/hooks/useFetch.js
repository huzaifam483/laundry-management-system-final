import { useCallback, useEffect, useState } from "react";
import api from "../api";
import { getError } from "../utils/helpers";

// Small GET hook with loading + error state. Call reload() to refetch.
export default function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const res = await api.get(url);
      setState({ data: res.data, loading: false, error: null });
    } catch (error) {
      setState({ data: null, loading: false, error: getError(error) });
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
