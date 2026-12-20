/// <reference types="vite/client" />

/** Distribution target, fixed at build time in vite.config.ts. */
declare const __PLATFORM__: "web" | "crazygames";
/** False in the CrazyGames Basic Launch build, where ads are disabled by the portal. */
declare const __REWARDED_ADS__: boolean;
