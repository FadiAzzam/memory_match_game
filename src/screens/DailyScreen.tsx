import { useCallback, useEffect, useState } from "react";
import { Board } from "../components/Board";
import { GameLayout, TopBar } from "../components/GameLayout";
import { announcementFor } from "../game/announce";
import { useGameplaySession } from "../hooks/useGameplaySession";
import { Icon } from "../components/Icon";
import { Button, Stars, Stat } from "../components/ui";
import { GAME_NAME, SHARE_URL } from "../config";
import { dailyBoard, dailyDeckId, msUntilNextDaily, shareText, DAILY_PAIRS } from "../game/daily";
import { getDeck } from "../game/decks";
import { createGame, settleForResume } from "../game/engine";
import { formatTime, starsFor } from "../game/scoring";
import { useMemoryGame } from "../hooks/useMemoryGame";
import { useStopwatch } from "../hooks/useStopwatch";
import { bestDailyStreak, dailyStreak, withDailyProgress, withDailyResult, type DailyRecord } from "../state/save";
import { getSave, updateSave, useSave } from "../state/store";
import { platform } from "../platform/platform";

const RESULT_DELAY_MS = 700;

export function DailyScreen({ day, onExit }: { day: number; onExit: () => void }) {
  const save = useSave();
  const result = save.daily.results[day];
  // The result is saved the moment the board is solved; the board stays on
  // screen briefly afterwards so the last pair can be seen turning over.
  const [phase, setPhase] = useState<"playing" | "finished-now" | "finished-earlier">(() =>
    result ? "finished-earlier" : "playing",
  );
  const onFinished = useCallback(() => setPhase("finished-now"), []);

  if (phase === "playing" || !result) return <DailyGame day={day} onExit={onExit} onFinished={onFinished} />;
  return <DailyResult day={day} result={result} animate={phase === "finished-now"} onExit={onExit} />;
}

function DailyGame({ day, onExit, onFinished }: { day: number; onExit: () => void; onFinished: () => void }) {
  const deck = getDeck(dailyDeckId(day));
  // Resume an unfinished attempt: the board is the same for everyone, so a
  // restart would let players replay a layout they have already seen.
  const [initial] = useState(() => {
    const progress = getSave().daily.inProgress;
    return progress && progress.day === day
      ? { game: settleForResume(progress.game), elapsedMs: progress.elapsedMs }
      : { game: createGame(dailyBoard(day)), elapsedMs: 0 };
  });
  const { state, flip, won, started } = useMemoryGame(initial.game);
  const { elapsed, read } = useStopwatch(started && !won, initial.elapsedMs);
  useGameplaySession(!won);

  useEffect(() => {
    if (!started || won) return;
    const persist = () => updateSave((s) => withDailyProgress(s, { day, game: state, elapsedMs: Math.round(read()) }));
    persist();
    document.addEventListener("visibilitychange", persist);
    return () => document.removeEventListener("visibilitychange", persist);
  }, [state, started, won, day, read]);

  useEffect(() => {
    if (!won) return;
    // withDailyResult keeps only the first result, so re-running this is harmless.
    const record: DailyRecord = { stars: starsFor(state.moves, DAILY_PAIRS), moves: state.moves, timeMs: Math.round(read()) };
    updateSave((s) => withDailyResult(s, day, record));
    if (record.stars === 3) platform.happyMoment();
    const id = window.setTimeout(onFinished, RESULT_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [won, state.moves, read, day, onFinished]);

  return (
    <GameLayout
      top={<TopBar title={`Daily Challenge #${day}`} subtitle={`${deck.title} · same board for everyone`} onBack={onExit} />}
      stats={
        <>
          <Stat label="Pairs" value={`${state.matchedPairs}/${state.totalPairs}`} />
          <Stat label="Moves" value={state.moves} />
          <Stat label="Time" value={formatTime(elapsed)} />
        </>
      }
      hint={!started ? "One try per day. Your progress is saved if you leave." : undefined}
      announcement={announcementFor(state, deck)}
    >
      <Board game={state} deck={deck} onFlip={flip} disabled={won} />
    </GameLayout>
  );
}

function useCountdown(): number {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return msUntilNextDaily(now);
}

function formatCountdown(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function DailyResult({ day, result, animate, onExit }: { day: number; result: DailyRecord; animate: boolean; onExit: () => void }) {
  const save = useSave();
  const remaining = useCountdown();
  const [shareStatus, setShareStatus] = useState("");
  const text = shareText({ gameName: GAME_NAME, day, stars: result.stars, moves: result.moves, timeMs: result.timeMs, url: SHARE_URL && platform.allowExternalLinks ? SHARE_URL : undefined });

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Cancelled or unavailable: fall back to copying.
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareStatus("Result copied. Paste it anywhere to share.");
    } catch {
      setShareStatus("Copy this text to share it.");
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col short:max-w-3xl">
      <TopBar title={`Daily Challenge #${day}`} onBack={onExit} />
      <main className="flex flex-1 flex-col items-center px-5 pt-6 pb-8 text-center short:grid short:grid-cols-2 short:content-center short:gap-x-8 short:pt-0 short:pb-4">
        <div className="flex w-full flex-col items-center">
        <p className="text-sm font-semibold tracking-wide text-muted uppercase">Today's result</p>
        <div className="mt-3">
          <Stars count={result.stars} size="size-14" animate={animate} />
        </div>
        <p className="mt-3 text-2xl">
          <strong>{result.moves}</strong> moves · <strong>{formatTime(result.timeMs)}</strong>
        </p>

        <div className="mt-6 grid w-full grid-cols-3 gap-2">
          <Stat label="Played" value={Object.keys(save.daily.results).length} />
          <Stat label="Streak" value={dailyStreak(save, day)} />
          <Stat label="Best streak" value={bestDailyStreak(save)} />
        </div>
        </div>

        <div className="flex w-full flex-col items-center">
        <Button variant="primary" icon="share" className="mt-6 w-full short:mt-0" onClick={share}>
          Share result
        </Button>
        <p aria-live="polite" className="mt-2 min-h-5 text-sm text-muted">
          {shareStatus}
        </p>
        {shareStatus.startsWith("Copy this") && (
          <textarea readOnly value={text} className="mt-1 w-full rounded-xl bg-surface-2 p-3 text-sm" rows={3} />
        )}

        <div className="mt-6 flex items-center gap-2 text-muted short:mt-3">
          <Icon name="calendar" className="size-5" />
          <span>
            Next puzzle in <strong className="text-ink tabular-nums">{formatCountdown(remaining)}</strong>
          </span>
        </div>
        <Button className="mt-8 w-full short:mt-4" onClick={onExit}>
          Back to menu
        </Button>
        </div>
      </main>
    </div>
  );
}
