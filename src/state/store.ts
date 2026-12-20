import { useSyncExternalStore } from "react";
import { DEFAULT_SAVE, parseSave, SAVE_KEY, type SaveData } from "./save";

/**
 * Tiny external store around SaveData. localStorage can be unavailable
 * (private browsing, sandboxed iframes on game portals); the game then keeps
 * working with in-memory progress for the session.
 */

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(value: string): void {
  try {
    window.localStorage.setItem(SAVE_KEY, value);
  } catch {
    // Storage full or blocked: progress stays in memory for this session.
  }
}

let current: SaveData = typeof window === "undefined" ? DEFAULT_SAVE : parseSave(readStorage());
const listeners = new Set<() => void>();

export function getSave(): SaveData {
  return current;
}

export function updateSave(change: (save: SaveData) => SaveData): void {
  const next = change(current);
  if (next === current) return;
  current = next;
  writeStorage(JSON.stringify(current));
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
