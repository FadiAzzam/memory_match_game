import { useSyncExternalStore } from "react";

function subscribe(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

const getVisible = () => document.visibilityState !== "hidden";

/** False while the tab is in the background or the phone screen is off. */
export function usePageVisible(): boolean {
  return useSyncExternalStore(subscribe, getVisible, () => true);
}
