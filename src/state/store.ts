import { useSyncExternalStore } from "react";
import { platform } from "../platform/platform";
import { DEFAULT_SAVE, parseSave, SAVE_KEY, type SaveData } from "./save";

/**
 * Tiny external store around SaveData. It reads and writes through the
 * platform's storage: localStorage on the web, cloud saves on CrazyGames.
 * Loading is lazy so it happens after the platform has been initialised.
 */

let current: SaveData | null = null;
const listeners = new Set<() => void>();

function load(): SaveData {
  if (typeof window === "undefined") return DEFAULT_SAVE;
  try {
    return parseSave(platform.storage.getItem(SAVE_KEY));
  } catch {
    return DEFAULT_SAVE;
  }
}

export function getSave(): SaveData {
  current ??= load();
  return current;
}

export function updateSave(change: (save: SaveData) => SaveData): void {
  const previous = getSave();
  const next = change(previous);
  if (next === previous) return;
  current = next;
  try {
    platform.storage.setItem(SAVE_KEY, JSON.stringify(next));
  } catch {
    // Keep the in-memory copy for this session.
  }
  listeners.forEach((listener) => listener());
}

export function resetSave(): void {
  updateSave((save) => ({ ...DEFAULT_SAVE, settings: save.settings }));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSave(): SaveData {
  return useSyncExternalStore(subscribe, getSave, getSave);
}
