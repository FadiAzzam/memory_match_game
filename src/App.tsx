import { useEffect, useState } from "react";
import { setFeedbackPreferences } from "./audio/feedback";
import { dailyNumber } from "./game/daily";
import { LEVELS } from "./game/levels";
import { naturalBreak } from "./platform/platform";
import { ChallengeScreen } from "./screens/ChallengeScreen";
import { DailyScreen } from "./screens/DailyScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { LevelScreen } from "./screens/LevelScreen";
import { LevelSelectScreen } from "./screens/LevelSelectScreen";
import { SettingsDialog } from "./screens/SettingsDialog";
import type { ThemeSetting } from "./state/save";
import { useSave } from "./state/store";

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

export function App() {
  const { settings } = useSave();
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [settingsOpen, setSettingsOpen] = useState(false);

  useTheme(settings.theme);
  useEffect(() => setFeedbackPreferences(settings), [settings]);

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
    </>
  );
}
