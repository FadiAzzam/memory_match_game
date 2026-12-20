import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// Brand font for the title, bundled with the game (no requests to font services).
import "@fontsource/fredoka/latin-700.css";
import "./index.css";
import { initPlatform, platform } from "./platform/platform";
import { installAudioUnlock } from "./audio/feedback";

// The platform (e.g. the CrazyGames SDK, which also loads cloud saves) must be
// ready before the first render reads the save game.
await initPlatform();
installAudioUnlock();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

requestAnimationFrame(() => platform.loadingDone());
