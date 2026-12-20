import { useEffect } from "react";
import { platform } from "../platform/platform";

/** Tells the platform (e.g. a game portal) when a board is actively played. */
export function useGameplaySession(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    platform.gameplayStart();
    return () => platform.gameplayStop();
  }, [active]);
}
