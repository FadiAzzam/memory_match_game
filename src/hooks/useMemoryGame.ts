import { useCallback, useEffect, useReducer } from "react";
import { feedback } from "../audio/feedback";
import { MISMATCH_DELAY_MS } from "../config";
import { gameReducer, isWon, type GameState } from "../game/engine";

/** React wrapper around the pure engine: mismatch timing plus sound and haptics. */
export function useMemoryGame(initial: GameState | (() => GameState)) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => (typeof initial === "function" ? initial() : initial));

  useEffect(() => {
    if (!state.pendingMismatch) return;
    const id = window.setTimeout(() => dispatch({ type: "hideMismatch", mismatchId: state.mismatchId }), MISMATCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [state.pendingMismatch, state.mismatchId]);

  const event = state.lastEvent;
  useEffect(() => {
    if (event.kind === "flip" || event.kind === "hint") feedback.flip();
    else if (event.kind === "mismatch") feedback.mismatch();
    else if (event.kind === "match") (event.won ? feedback.win : feedback.match)();
  }, [event]);

  const flip = useCallback((index: number) => dispatch({ type: "flip", index }), []);
  const hint = useCallback(
    (indices: readonly [number, number], cost: number) => dispatch({ type: "hint", indices, cost }),
    [],
  );

  return { state, flip, hint, won: isWon(state), started: state.eventSeq > 0 };
}
