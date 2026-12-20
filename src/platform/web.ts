import type { Platform, SaveStorage } from "./types";

/**
 * localStorage can be unavailable (private browsing, sandboxed iframes); the
 * game then keeps progress in memory for the session.
 */
export const localStorageBackend: SaveStorage = {
  getItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage full or blocked: progress stays in memory for this session.
    }
  },
};

/** Own website and local development: no ads, progress on this device only. */
export const webPlatform: Platform = {
  name: "web",
  canOfferRewarded: () => false,
  allowExternalLinks: true,
  saveNote: "Your progress is saved on this device only.",
  storage: localStorageBackend,
  loadingDone() {},
  gameplayStart() {},
  gameplayStop() {},
  happyMoment() {},
  reportProgress() {},
  async commercialBreak() {},
  async rewardedBreak() {
    return false;
  },
  isMuted() {
    return false;
  },
  onMutedChange() {
    return () => {};
  },
};
