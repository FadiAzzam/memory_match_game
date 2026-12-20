import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/** URL of the CrazyGames HTML5 SDK v3 (only loaded by the CrazyGames build). */
const CRAZYGAMES_SDK_URL = "https://sdk.crazygames.com/crazygames-sdk-v3.js";

/** CrazyGames asks for the SDK script in the <head> of index.html. */
function crazyGamesSdk(): Plugin {
  return {
    name: "crazygames-sdk",
    transformIndexHtml() {
      return [{ tag: "script", attrs: { src: CRAZYGAMES_SDK_URL }, injectTo: "head-prepend" }];
    },
  };
}

// Builds:
//   npm run build              -> dist/              own website, no ads
//   npm run build:crazygames   -> dist-crazygames/   CrazyGames SDK, ads, cloud saves (Full Launch)
//   npm run build:crazygames:basic                   same, without rewarded-ad offers (Basic Launch,
//                                                     where the portal disables ads)
//
// `base: "./"` keeps every asset path relative, so a build works in any folder,
// on GitHub Pages and inside a portal's iframe (portals reject absolute paths).
export default defineConfig(({ mode }) => {
  const crazygames = mode === "crazygames" || mode === "crazygames-basic";
  return {
    base: "./",
    plugins: [react(), tailwindcss(), ...(crazygames ? [crazyGamesSdk()] : [])],
    define: {
      __PLATFORM__: JSON.stringify(crazygames ? "crazygames" : "web"),
      __REWARDED_ADS__: JSON.stringify(mode !== "crazygames-basic"),
    },
    build: {
      target: "es2022",
      sourcemap: false,
      outDir: crazygames ? "dist-crazygames" : "dist",
    },
    test: {
      include: ["src/**/*.test.ts"],
      environment: "node",
    },
  };
});
