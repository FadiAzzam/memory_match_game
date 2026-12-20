import { createAdPacer } from "./adPacing";

/**
 * The only place the game talks to the outside world (ads, portal events).
 * Each distribution channel gets its own adapter: a web-game portal SDK, AdSense
 * H5 Games Ads, or AdMob on Android. Game code calls this interface only.
 */
export interface Platform {
  readonly name: string;
  /** Whether optional "watch an ad for a reward" offers should be shown. */
  readonly supportsRewarded: boolean;
  /** The player is actively playing a board (portals use this for analytics and ad timing). */
  gameplayStart(): void;
  gameplayStop(): void;
  /** Full-screen ad at a natural break. Resolves when the game may continue. */
  commercialBreak(): Promise<void>;
  /** Optional rewarded ad. Resolves to true only if the reward was earned. */
  rewardedBreak(): Promise<boolean>;
}

/** Default adapter for local development and the ad-free build: does nothing. */
const localPlatform: Platform = {
  name: "local",
  supportsRewarded: false,
  gameplayStart() {},
  gameplayStop() {},
  async commercialBreak() {},
  async rewardedBreak() {
    return false;
  },
};

export const platform: Platform = localPlatform;

const pacer = createAdPacer(Date.now());

/** Call when a board is finished; may show an ad if the pacing rules allow. */
export async function naturalBreak(): Promise<void> {
  pacer.recordBoardCompleted();
  const now = Date.now();
  if (!pacer.shouldBreak(now)) return;
  pacer.recordBreak(now);
  await platform.commercialBreak();
}
