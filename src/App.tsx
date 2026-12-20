import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { setFeedbackPreferences, setPlatformMuted } from "./audio/feedback";
import { dailyNumber } from "./game/daily";
import { LEVELS } from "./game/levels";
import { isAdBusy, naturalBreak, platform, subscribeAdBusy } from "./platform/platform";
import { ChallengeScreen } from "./screens/ChallengeScreen";
import { DailyScreen } from "./screens/DailyScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { LevelScreen } from "./screens/LevelScreen";
import { LevelSelectScreen } from "./screens/LevelSelectScreen";
import { SettingsDialog } from "./screens/SettingsDialog";
import { isNewPlayer, type ThemeSetting } from "./state/save";
import { getSave, useSave } from "./state/store";

type Screen =
  | { name: "home" }
  | { name: "levels" }
  | { name: "level"; index: number; attempt: number }
  | { name: "daily"; day: number }
  | { name: "challenge" };

function useTheme(theme: ThemeSetting): void {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#11141b" : "#f6f3ee");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);
}

/**
 * Blocks all input while an ad is requested or shown. It is a modal <dialog>,
 * so it also sits above other open dialogs (e.g. the level result).
 */
function AdOverlay() {
  const busy = useSyncExternalStore(subscribeAdBusy, isAdBusy, isAdBusy);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (busy && !dialog.open) dialog.showModal();
    if (!busy && dialog.open) dialog.close();
  }, [busy]);
  return (
    <dialog ref={ref} aria-label="Loading" onCancel={(event) => event.preventDefault()}>
      {busy && (
        <div className="flex items-center justify-center gap-3 rounded-2xl bg-surface px-6 py-4 text-ink shadow-xl" role="status">
          <span className="size-5 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden="true" />
          Loading…
        </div>
      )}
    </dialog>
  );
}

export function App() {
  const { settings } = useSave();
  // New players go straight into the first level; returning players see the menu.
  const [screen, setScreen] = useState<Screen>(() =>
    isNewPlayer(getSave()) ? { name: "level", index: 0, attempt: Date.now() } : { name: "home" },
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  useTheme(settings.theme);
  useEffect(() => setFeedbackPreferences(settings), [settings]);
  useEffect(() => {
    setPlatformMuted(platform.isMuted());
    return platform.onMutedChange(setPlatformMuted);
  }, []);

  const home = () => setScreen({ name: "home" });
  const playLevel = (index: number) => setScreen({ name: "level", index, attempt: Date.now() });

  let content;
  switch (screen.name) {
    case "home":
      content = (
        <HomeScreen
          dailyDay={dailyNumber(new Date())}
          onPlay={playLevel}
          onDaily={() => setScreen({ name: "daily", day: dailyNumber(new Date()) })}
          onChallenge={() => setScreen({ name: "challenge" })}
          onLevels={() => setScreen({ name: "levels" })}
          onSettings={() => setSettingsOpen(true)}
        />
      );
      break;
    case "levels":
      content = <LevelSelectScreen onBack={home} onPlay={playLevel} />;
      break;
    case "level":
      content = (
        <LevelScreen
          key={screen.attempt}
          levelIndex={screen.index}
          onExit={home}
          onLevels={() => setScreen({ name: "levels" })}
          onReplay={() => playLevel(screen.index)}
          onNext={async () => {
            await naturalBreak();
            playLevel(Math.min(screen.index + 1, LEVELS.length - 1));
          }}
        />
      );
      break;
    case "daily":
      content = <DailyScreen key={screen.day} day={screen.day} onExit={home} />;
      break;
    case "challenge":
      content = <ChallengeScreen onExit={home} />;
      break;
  }

  return (
    <>
      {content}
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AdOverlay />
    </>
  );
}
