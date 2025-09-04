import { useEffect, type DependencyList } from "react";

type DebouncedOpts = {
  /** Run immediately on every dep change (good for setLoading(true)) */
  leading?: () => void;
  /** Run the debounced effect after `delay` (default: true) */
  trailing?: boolean;
  /** Called when the previous effect is cancelled/aborted */
  onAbort?: () => void;
};

export const useDebouncedEffect = (
  effect: (signal: AbortSignal) => void | Promise<void>,
  deps: DependencyList,
  delay = 250,
  opts: DebouncedOpts = {}
) => {
  const { leading, trailing = true, onAbort } = opts;

  useEffect(() => {
    const controller = new AbortController();

    // Run immediate side-effects (e.g., setLoading(true))
    leading?.();

    // Schedule the real work
    let id: ReturnType<typeof setTimeout> | undefined;
    if (trailing) {
      id = setTimeout(() => {
        if (!controller.signal.aborted) void effect(controller.signal);
      }, delay);
    }

    return () => {
      controller.abort();
      if (id) clearTimeout(id);
      onAbort?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
};

// import { useEffect, type DependencyList } from "react";

// /**
//  * Debounce an async/sync effect and auto-cancel on deps change or unmount.
//  * The effect receives an AbortSignal you can check or pass to fetch/axios.
//  */
// export const useDebouncedEffect = (
//   effect: (signal: AbortSignal) => void | Promise<void>,
//   deps: DependencyList,
//   delay = 250
// ) => {
//   useEffect(() => {
//     const controller = new AbortController();
//     const id = setTimeout(() => {
//       // only run if not already aborted (e.g., quick dep change)
//       if (!controller.signal.aborted) {
//         void effect(controller.signal);
//       }
//     }, delay);

//     return () => {
//       controller.abort();
//       clearTimeout(id);
//     };
//   }, deps);
// };
