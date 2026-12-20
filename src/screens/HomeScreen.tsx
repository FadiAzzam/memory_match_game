import type { ReactNode } from "react";
import { Icon, type IconName } from "../components/Icon";
import { Logo } from "../components/Logo";
import { IconButton, Stars } from "../components/ui";
import { GAME_NAME, GAME_TAGLINE } from "../config";
import { getDeck } from "../game/decks";
import { LEVELS } from "../game/levels";
import { dailyStreak, nextLevelIndex, totalStars } from "../state/save";
import { useSave } from "../state/store";
import { platform } from "../platform/platform";

function MenuCard({
  icon,
  title,
  detail,
  aside,
  onClick,
}: {
  icon: IconName;
  title: string;
  detail: ReactNode;
  aside?: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-3xl bg-surface p-4 text-left shadow-sm ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-md short:gap-3 short:rounded-2xl short:p-2.5"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent short:size-10 short:rounded-xl">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">{title}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
      {aside}
    </button>
  );
}

export function HomeScreen({
  dailyDay,
  onPlay,
  onDaily,
  onChallenge,
  onLevels,
  onSettings,
}: {
  dailyDay: number;
  onPlay: (levelIndex: number) => void;
  onDaily: () => void;
  onChallenge: () => void;
  onLevels: () => void;
  onSettings: () => void;
}) {
  const save = useSave();
  const nextIndex = nextLevelIndex(save);
  const next = LEVELS[nextIndex]!;
  const finishedAll = LEVELS.every((level) => save.levels[level.id]);
  const daily = save.daily.results[dailyDay];
  const dailyInProgress = save.daily.inProgress?.day === dailyDay;
  const streak = dailyStreak(save, dailyDay);

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-6 short:max-w-4xl short:flex-row short:flex-wrap short:content-center short:items-center short:gap-x-10 short:py-4">
      <div className="flex justify-end short:absolute short:top-2 short:right-3">
        <IconButton icon="settings" label="Settings" onClick={onSettings} />
      </div>

      <header className="mt-2 flex flex-col items-center text-center short:mt-0 short:flex-1">
        <Logo className="size-20 short:size-16" />
        <h1 className="mt-2 font-brand text-5xl font-bold tracking-tight text-accent-strong dark:text-ink">{GAME_NAME}</h1>
        <p className="mt-1 text-lg text-muted">{GAME_TAGLINE}</p>
      </header>

      <main className="mt-8 flex flex-col gap-3 short:mt-0 short:flex-[1.3] short:gap-2">
        <button
          type="button"
          onClick={() => onPlay(nextIndex)}
          className="flex min-h-20 w-full items-center justify-center gap-3 rounded-3xl bg-accent px-6 text-on-accent shadow-md transition hover:bg-accent-strong short:min-h-16 short:rounded-2xl"
        >
          <Icon name="play" className="size-7" />
          <span className="text-left">
            <span className="block text-2xl font-extrabold">{finishedAll ? "Play again" : "Play"}</span>
            <span className="block text-sm opacity-90">
              Level {next.chapter + 1}-{next.number} · {getDeck(next.deckId).title}
            </span>
          </span>
        </button>

        <MenuCard
          icon="calendar"
          title={`Daily Challenge #${dailyDay}`}
          detail={daily ? `Done · ${daily.moves} moves` : dailyInProgress ? "In progress · tap to continue" : "Same board for everyone today"}
          aside={
            <span className="flex flex-col items-end gap-1">
              {daily && <Stars count={daily.stars} size="size-4" />}
              {streak > 0 && (
                <span className="flex items-center gap-1 text-sm font-semibold text-gold" aria-label={`${streak}-day streak`}>
                  <Icon name="flame" className="size-4" />
                  {streak}
                </span>
              )}
            </span>
          }
          onClick={onDaily}
        />

        <MenuCard
          icon="timer"
          title="Timed Challenge"
          detail={save.challenge.bestScore > 0 ? `Best score: ${save.challenge.bestScore}` : "Race the clock, build combos"}
          onClick={onChallenge}
        />

        <MenuCard
          icon="grid"
          title="All levels"
          detail={`${totalStars(save)} of ${LEVELS.length * 3} stars collected`}
          onClick={onLevels}
        />
      </main>

      <footer className="mt-auto pt-8 text-center text-sm text-muted short:mt-3 short:basis-full short:pt-0">{platform.saveNote}</footer>
    </div>
  );
}
