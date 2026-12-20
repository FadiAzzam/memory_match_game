import { useCallback, useEffect, useRef, useState } from "react";
import { usePageVisible } from "./usePageVisible";

/**
 * Elapsed play time in ms. Runs only while `running` is true and the page is
 * visible, so switching apps pauses the clock automatically. Time is measured
 * from timestamps (not by counting intervals), so it never drifts.
 */
export function useStopwatch(running: boolean, initialMs = 0): { elapsed: number; read: () => number } {
  const visible = usePageVisible();
  const active = running && visible;
  const banked = useRef(initialMs);
  const since = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(initialMs);

  const read = useCallback(() => banked.current + (since.current === null ? 0 : performance.now() - since.current), []);

  useEffect(() => {
    if (!active) return;
    since.current = performance.now();
    const id = window.setInterval(() => setElapsed(read()), 200);
    return () => {
      window.clearInterval(id);
      banked.current = read();
      since.current = null;
      setElapsed(banked.current);
    };
  }, [active, read]);

  return { elapsed, read };
}
