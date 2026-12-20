/** Where the save game is stored: localStorage on the web, cloud saves on portals. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Everything the game needs from the place it runs (own website, web-game
 * portal, app store). Game code only talks to this interface.
 */
export interface Platform {
  readonly name: "web" | "crazygames";
  /** Whether an optional "watch an ad for a reward" offer may be shown right now. */
  canOfferRewarded(): boolean;
  /** Whether the game may show links to other websites (e.g. in share texts). */
  readonly allowExternalLinks: boolean;
  /** Short sentence telling players where their progress is kept. */
  readonly saveNote: string;
  readonly storage: SaveStorage;

  /** The first screen is visible; the game has finished loading. */
  loadingDone(): void;
  /** The player is actively playing a board. */
  gameplayStart(): void;
  /** Play paused or ended (result screen, menu, ad). */
  gameplayStop(): void;
  /** A moment of delight, e.g. a 3-star finish. */
  happyMoment(): void;
  /** Share of the game completed so far, 0–100. */
  reportProgress(percent: number): void;
  /** Full-screen ad at a natural break. Resolves when the game may continue. */
  commercialBreak(): Promise<void>;
  /** Optional rewarded ad. Resolves to true only if the reward was earned. */
  rewardedBreak(): Promise<boolean>;
  /** True while the platform wants game audio off (ad playing or portal mute setting). */
  isMuted(): boolean;
  onMutedChange(listener: (muted: boolean) => void): () => void;
}
