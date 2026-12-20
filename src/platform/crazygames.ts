import type { Platform, SaveStorage } from "./types";
import { localStorageBackend } from "./web";

/**
 * Adapter for the CrazyGames HTML5 SDK (v3), loaded by a <script> tag that only
 * the CrazyGames build includes (see vite.config.ts). Rules followed here, from
 * the CrazyGames developer docs:
 * - ads only through the SDK; mute audio while an ad plays; a failed or blocked
 *   ad (adError, including "adCooldown") simply lets the game continue
 * - rewards only on adFinished, never on adError
 * - the portal's muteAudio setting overrides the in-game sound toggle
 * - progress is stored with the Data module (synced to the player's account)
 */

type AdType = "midgame" | "rewarded";

interface CrazyGamesSettings {
  muteAudio?: boolean;
}

interface CrazyGamesSdk {
  init(): Promise<void>;
  environment: "local" | "crazygames" | "disabled";
  game: {
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    reportGameCompletedPercentage?(percent: number): void;
    settings?: CrazyGamesSettings;
    addSettingsChangeListener?(listener: (settings: CrazyGamesSettings) => void): void;
  };
  ad: {
    requestAd(type: AdType, callbacks: { adStarted?: () => void; adFinished?: () => void; adError?: (error: { code?: string }) => void }): void;
  };
  data: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
  };
}

declare global {
  interface Window {
    CrazyGames?: { SDK: CrazyGamesSdk };
  }
}

/** An ad that never reports back must not freeze the game forever. */
const AD_SAFETY_TIMEOUT_MS = 180_000;
/** After an unfilled or failed rewarded ad, stop offering rewarded ads for a while. */
const REWARDED_RETRY_MS = 120_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = window.setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        window.clearTimeout(id);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(id);
        reject(error);
      },
    );
  });
}

function cloudStorage(sdk: CrazyGamesSdk): SaveStorage {
  return {
    getItem(key) {
      let cloud: string | null;
      try {
        cloud = sdk.data.getItem(key);
      } catch {
        return localStorageBackend.getItem(key); // Data module disabled for this game
      }
      if (cloud !== null && cloud !== undefined) return cloud;
      // First run with cloud saves: carry over progress stored by an earlier build.
      const local = localStorageBackend.getItem(key);
      if (local !== null) {
        try {
          sdk.data.setItem(key, local);
        } catch {
          // Keep using the local copy.
        }
      }
      return local;
    },
    setItem(key, value) {
      try {
        sdk.data.setItem(key, value);
      } catch {
        localStorageBackend.setItem(key, value);
      }
    },
  };
}

/** Returns null when the SDK is missing (e.g. blocked by an ad blocker) or unusable. */
export async function createCrazyGamesPlatform(initTimeoutMs = 8000): Promise<Platform | null> {
  const sdk = window.CrazyGames?.SDK;
  if (!sdk) return null;
  try {
    await withTimeout(sdk.init(), initTimeoutMs);
  } catch {
    return null;
  }
  if (sdk.environment === "disabled") return null;

  sdk.game.loadingStart();

  let inGameplay = false;
  // Rewarded offers are switched off entirely in the Basic Launch build (ads are
  // disabled there, and QA rejects ad buttons without effect), and paused when
  // ads fail: "adsDisabled" for the rest of the session, others for a while.
  let rewardedOn = __REWARDED_ADS__;
  let rewardedPausedUntil = 0;
  let settingsMuted = Boolean(sdk.game.settings?.muteAudio);
  let adMuted = false;
  const muteListeners = new Set<(muted: boolean) => void>();
  const emitMute = () => muteListeners.forEach((listener) => listener(settingsMuted || adMuted));

  sdk.game.addSettingsChangeListener?.((settings) => {
    settingsMuted = Boolean(settings.muteAudio);
    emitMute();
  });

  const gameplayStart = () => {
    if (inGameplay) return;
    inGameplay = true;
    sdk.game.gameplayStart();
  };
  const gameplayStop = () => {
    if (!inGameplay) return;
    inGameplay = false;
    sdk.game.gameplayStop();
  };

  const showAd = (type: AdType) =>
    new Promise<boolean>((resolve) => {
      const wasPlaying = inGameplay;
      gameplayStop();
      let settled = false;
      const finish = (rewarded: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(safety);
        adMuted = false;
        emitMute();
        if (wasPlaying) gameplayStart();
        resolve(rewarded);
      };
      const safety = window.setTimeout(() => finish(false), AD_SAFETY_TIMEOUT_MS);
      try {
        sdk.ad.requestAd(type, {
          adStarted: () => {
            adMuted = true;
            emitMute();
          },
          adFinished: () => finish(true),
          adError: (error) => {
            if (type === "rewarded") {
              if (error?.code === "adsDisabled") rewardedOn = false;
              else rewardedPausedUntil = Date.now() + REWARDED_RETRY_MS;
            }
            finish(false);
          },
        });
      } catch {
        finish(false);
      }
    });

  return {
    name: "crazygames",
    canOfferRewarded: () => rewardedOn && Date.now() >= rewardedPausedUntil,
    allowExternalLinks: false,
    saveNote: "Your progress is saved automatically.",
    storage: cloudStorage(sdk),
    loadingDone: () => sdk.game.loadingStop(),
    gameplayStart,
    gameplayStop,
    happyMoment: () => sdk.game.happytime(),
    reportProgress: (percent) => sdk.game.reportGameCompletedPercentage?.(Math.max(0, Math.min(100, Math.round(percent)))),
    commercialBreak: async () => {
      await showAd("midgame");
    },
    rewardedBreak: () => showAd("rewarded"),
    isMuted: () => settingsMuted || adMuted,
    onMutedChange(listener) {
      muteListeners.add(listener);
      return () => muteListeners.delete(listener);
    },
  };
}
