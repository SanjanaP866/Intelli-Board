import { useState, useCallback, useRef } from "react";

export function useHistory(initialState = []) {
  const [past, setPast] = useState([]);
  const [present, setPresent] = useState(initialState);
  const [future, setFuture] = useState([]);

  const committedRef = useRef(initialState);

  const set = useCallback((updater, mode = false) => {
    const compute = (base) =>
      typeof updater === "function" ? updater(base) : updater;

    // PREVIEW (local drag)
    if (mode === "preview") {
      setPresent((prev) => compute(prev));
      return;
    }

    // REMOTE (socket)
    if (mode === "remote") {
      setPresent((prev) => {
        const nextRaw = compute(prev);
        const next = Array.isArray(nextRaw) ? nextRaw.filter(Boolean) : nextRaw;
        committedRef.current = next;
        return next;
      });
      return;
    }

    // LOCAL COMMIT
    setPresent((prev) => {
      const nextRaw = compute(prev);
      const next = Array.isArray(nextRaw) ? nextRaw.filter(Boolean) : nextRaw;
      const snapshot = committedRef.current;
      committedRef.current = next;
      setPast((p) => [...p, snapshot]);
      setFuture([]);
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (!prevPast.length) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      const current = committedRef.current;
      committedRef.current = previous;
      setFuture((f) => [current, ...f]);
      setPresent(previous);
      return prevPast.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (!prevFuture.length) return prevFuture;
      const next = prevFuture[0];
      const current = committedRef.current;
      committedRef.current = next;
      setPast((p) => [...p, current]);
      setPresent(next);
      return prevFuture.slice(1);
    });
  }, []);

  return {
    shapes: present,
    setShapes: set,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    getCommitted: () => committedRef.current,
  };
}
