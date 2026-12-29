import { useCallback, useEffect, useRef, useState } from "react";

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | S.A.G.E.` : "S.A.G.E.";
  }, [title]);
}

/* Runs an async loader when its key changes, ignoring answers that arrive
   after the page has moved on. */
export function useLoad(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: null });
  const [turn, setTurn] = useState(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  useEffect(() => {
    let current = true;
    loader.current().then(
      (data) => current && setState({ key, data, error: null }),
      (error) => current && setState({ key, data: null, error })
    );
    return () => {
      current = false;
    };
  }, [key, turn]);

  const fresh = state.key === key;
  const setData = useCallback(
    (change) =>
      setState((s) => ({
        ...s,
        data: typeof change === "function" ? change(s.data) : change,
      })),
    []
  );
  return {
    data: fresh ? state.data : null,
    error: fresh ? state.error : null,
    loading: !fresh,
    reload: useCallback(() => setTurn((n) => n + 1), []),
    setData,
  };
}

export function problemText(error, fallback) {
  const message = error?.response?.data?.msg;
  if (!message) {
    return error?.request && !error.response
      ? "Can't reach the server. Check your connection and try again."
      : fallback;
  }
  return message[0].toUpperCase() + message.slice(1) + (/[.!?]$/.test(message) ? "" : ".");
}
