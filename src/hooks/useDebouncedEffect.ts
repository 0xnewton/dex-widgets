import { useEffect, type DependencyList } from "react";

/**
 * Debounce an async/sync effect and auto-cancel on deps change or unmount.
 * The effect receives an AbortSignal you can check or pass to fetch/axios.
 */
export const useDebouncedEffect = (
  effect: (signal: AbortSignal) => void | Promise<void>,
  deps: DependencyList,
  delay = 250
) => {
  useEffect(() => {
    const controller = new AbortController();
    const id = setTimeout(() => {
      // only run if not already aborted (e.g., quick dep change)
      if (!controller.signal.aborted) {
        void effect(controller.signal);
      }
    }, delay);

    return () => {
      controller.abort();
      clearTimeout(id);
    };
  }, deps);
};
