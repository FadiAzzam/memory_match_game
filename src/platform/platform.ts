import { createAdPacer } from "./adPacing";
import type { Platform } from "./types";
import { webPlatform } from "./web";

export type { Platform } from "./types";

/**
 * The platform the game runs on. `__PLATFORM__` is fixed at build time
 * (`npm run build` = web, `npm run build:crazygames` = CrazyGames), so the web
 * build contains no portal code. This is a live binding: modules that import
 * `platform` see the adapter chosen by `initPlatform()`.
 */
export let platform: Platform = webPlatform;

/** Must finish before the first render. Falls back to the web platform on any failure. */
export async function initPlatform(): Promise<void> {
  if (__PLATFORM__ === "crazygames") {
    const { createCrazyGamesPlatform } = await import("./crazygames");
    platform = (await createCrazyGamesPlatform()) ?? webPlatform;
  }
}

const pacer = createAdPacer(Date.now());
let rewardedSinceBreak = false;

// While an ad is requested or playing, the whole UI is blocked (portal rule:
// "block the UI until either an adFinished or adError event occurs").
let adBusy = false;
const busyListeners = new Set<() => void>();

function setAdBusy(busy: boolean): void {
  adBusy = busy;
  busyListeners.forEach((listener) => listener());
}

export function isAdBusy(): boolean {
  return adBusy;
}

export function subscribeAdBusy(listener: () => void): () => void {
  busyListeners.add(listener);
  return () => busyListeners.delete(listener);
}

async function blocking<T>(run: () => Promise<T>): Promise<T> {
  setAdBusy(true);
  try {
    return await run();
  } finally {
    setAdBusy(false);
  }
}

/** Shows an optional rewarded ad. Resolves to true only if the reward was earned. */
export function showRewardedAd(): Promise<boolean> {
  if (!platform.canOfferRewarded()) return Promise.resolve(false);
  return blocking(() => platform.rewardedBreak());
}

/**
 * Call when a rewarded ad was offered between boards or watched during one.
 * Portal rules allow a rewarded offer *or* a full-screen ad between two boards,
 * never both, so the next natural break is then skipped.
 */
export function noteRewardedAd(): void {
  rewardedSinceBreak = true;
}

/** Call when a board is finished; may show a full-screen ad if the pacing rules allow. */
export async function naturalBreak(): Promise<void> {
  pacer.recordBoardCompleted();
  if (rewardedSinceBreak) {
    rewardedSinceBreak = false;
    return;
  }
  const now = Date.now();
  if (!pacer.shouldBreak(now)) return;
  pacer.recordBreak(now);
  await blocking(() => platform.commercialBreak());
}
