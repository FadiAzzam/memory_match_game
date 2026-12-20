import { useEffect, useRef, useState } from "react";
import { feedback } from "../audio/feedback";
import { Board } from "../components/Board";
import { GameLayout, TopBar } from "../components/GameLayout";
import { announcementFor } from "../game/announce";
import { useGameplaySession } from "../hooks/useGameplaySession";
import { Icon } from "../components/Icon";
import { Button, Dialog, Stat } from "../components/ui";
import { createBoardSymbols } from "../game/board";
import { matchPoints, REWARDED_EXTRA_MS, roundDeckId, roundPairs, roundTimeMs, timeBonus } from "../game/challenge";
import { getDeck } from "../game/decks";
import { createGame } from "../game/engine";
import { randomSeed, seededRng } from "../game/rng";
import { useMemoryGame } from "../hooks/useMemoryGame";
import { useStopwatch } from "../hooks/useStopwatch";
import { naturalBreak, noteRewardedAd, platform, showRewardedAd } from "../platform/platform";
import { withChallengeRun } from "../state/save";
import { updateSave, useSave } from "../state/store";

type Phase = "intro" | "playing" | "cleared" | "continue-offer" | "over";

export function ChallengeScreen({ onExit }: { onExit: () => void }) {
  const save = useSave();
  const [phase, setPhase] = useState<Phase>("intro");
  const [run, setRun] = useState(0);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [lastBonus, setLastBonus] = useState(0);
  const [extraMs, setExtraMs] = useState(0);
  const [usedContinue, setUsedContinue] = useState(false);
  const [bestBefore, setBestBefore] = useState(save.challenge.bestScore);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const start = () => {
    setBestBefore(save.challenge.bestScore);
    setRun((r) => r + 1);
    setRound(1);
    setScore(0);
    setExtraMs(0);
    setUsedContinue(false);
    setPhase("playing");
  };

  const endRun = () => {
    if (score > bestBefore) platform.happyMoment();
    updateSave((s) => withChallengeRun(s, score, round));
    setPhase("over");
  };

  const onTimeUp = () => {
    feedback.timeUp();
    if (platform.canOfferRewarded() && !usedContinue) {
      noteRewardedAd(); // no full-screen ad in the same break as a rewarded offer
      setPhase("continue-offer");
    } else endRun();
  };

  const watchForMoreTime = async () => {
    setUsedContinue(true);
    const rewarded = await showRewardedAd();
    if (rewarded) {
      setExtraMs((ms) => ms + REWARDED_EXTRA_MS);
      setPhase("playing");
    } else {
      endRun();
    }
  };

  const nextRound = async () => {
    await naturalBreak();
    setRound((r) => r + 1);
    setExtraMs(0);
    setPhase("playing");
  };

  const playAgain = async () => {
    await naturalBreak();
    start();
  };

  if (phase === "intro") {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col short:max-w-3xl">
        <TopBar title="Timed Challenge" onBack={onExit} />
        <main className="flex flex-1 flex-col items-center px-6 pt-8 pb-8 text-center short:grid short:grid-cols-2 short:content-center short:gap-x-8 short:pt-0 short:pb-4">
          <div className="flex flex-col items-center">
          <div className="grid size-20 place-items-center rounded-3xl bg-accent-soft text-accent short:size-16">
            <Icon name="timer" className="size-10" />
          </div>
          <h2 className="mt-5 text-2xl font-extrabold short:mt-3">Beat the clock</h2>
          {save.challenge.bestScore > 0 && (
            <p className="mt-2 hidden text-lg short:block">
              Your best: <strong>{save.challenge.bestScore}</strong> points (round {save.challenge.bestRound})
            </p>
          )}
          </div>
          <div className="flex w-full flex-col items-center">
          <ul className="mt-4 space-y-2 text-left text-lg text-muted short:mt-0 short:space-y-1 short:text-base">
            <li>• Clear each board before the time runs out.</li>
            <li>• Matches in a row multiply your points (up to ×5).</li>
            <li>• Time left over becomes bonus points.</li>
            <li>• The clock starts with your first card.</li>
          </ul>
          {save.challenge.bestScore > 0 && (
            <p className="mt-6 text-lg short:hidden">
              Your best: <strong>{save.challenge.bestScore}</strong> points (round {save.challenge.bestRound})
            </p>
          )}
          <Button variant="primary" icon="play" className="mt-8 w-full short:mt-5" onClick={start} autoFocus>
            Start
          </Button>
          </div>
        </main>
      </div>
    );
  }

  const newBest = phase === "over" && score > bestBefore;

  return (
    <>
      <ChallengeRound
        key={`${run}-${round}`}
        round={round}
        score={score}
        extraMs={extraMs}
        frozen={phase !== "playing"}
        onBack={() => setConfirmLeave(true)}
        onPoints={(points) => setScore((s) => s + points)}
        onCleared={(remainingMs) => {
          const bonus = timeBonus(remainingMs);
          setLastBonus(bonus);
          setScore((s) => s + bonus);
          setPhase("cleared");
        }}
        onTimeUp={onTimeUp}
      />

      <Dialog open={phase === "cleared"} title={`Round ${round} cleared!`}>
        <p className="mt-3 text-lg">
          Time bonus <strong>+{lastBonus}</strong>
        </p>
        <p className="mt-1 text-muted">Score: {score}</p>
        <Button variant="primary" className="mt-5 w-full" onClick={nextRound} autoFocus>
          Next round ({roundPairs(round + 1)} pairs)
        </Button>
      </Dialog>

      <Dialog open={phase === "continue-offer"} title="Time's up!">
        <p className="mt-2 text-muted">Watch a short ad to get {REWARDED_EXTRA_MS / 1000} more seconds?</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button icon="video" onClick={watchForMoreTime}>
            +{REWARDED_EXTRA_MS / 1000} seconds
          </Button>
          <Button onClick={endRun} autoFocus>
            No thanks
          </Button>
        </div>
      </Dialog>

      <Dialog open={phase === "over"} title={newBest ? "New best score!" : "Time's up!"}>
        <p className="mt-4 text-4xl font-extrabold tabular-nums">{score}</p>
        <p className="mt-1 text-muted">
          points · reached round {round}
          {!newBest && bestBefore > 0 ? ` · best ${bestBefore}` : ""}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button onClick={onExit}>Menu</Button>
          <Button variant="primary" icon="restart" onClick={playAgain} autoFocus>
            Play again
          </Button>
        </div>
      </Dialog>

      <Dialog open={confirmLeave} title="End this run?" onClose={() => setConfirmLeave(false)}>
        <p className="mt-2 text-muted">Your current score will not be saved.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirmLeave(false)} autoFocus>
            Keep playing
          </Button>
          <Button variant="primary" onClick={onExit}>
            End run
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function ChallengeRound({
  round,
  score,
  extraMs,
  frozen,
  onBack,
  onPoints,
  onCleared,
  onTimeUp,
}: {
  round: number;
  score: number;
  extraMs: number;
  frozen: boolean;
  onBack: () => void;
  onPoints: (points: number) => void;
  onCleared: (remainingMs: number) => void;
  onTimeUp: () => void;
}) {
  const pairs = roundPairs(round);
  const deck = getDeck(roundDeckId(round));
  const { state, flip, won, started } = useMemoryGame(() => createGame(createBoardSymbols(pairs, deck.symbols.length, seededRng(randomSeed()))));
  const limitMs = roundTimeMs(round) + extraMs;
  const { elapsed, read } = useStopwatch(started && !won && !frozen);
  const remainingMs = Math.max(0, limitMs - elapsed);
  useGameplaySession(!frozen && !won);

  // Callbacks are kept in a ref so effects only re-run when the game changes.
  const handlers = useRef({ onPoints, onCleared, onTimeUp });
  useEffect(() => {
    handlers.current = { onPoints, onCleared, onTimeUp };
  });

  const event = state.lastEvent;
  const combo = state.combo;
  useEffect(() => {
    if (event.kind === "match") handlers.current.onPoints(matchPoints(combo));
  }, [event, combo]);

  useEffect(() => {
    if (won) handlers.current.onCleared(Math.max(0, limitMs - read()));
  }, [won, limitMs, read]);

  useEffect(() => {
    if (started && !won && !frozen && remainingMs <= 0) handlers.current.onTimeUp();
  }, [started, won, frozen, remainingMs]);

  const fraction = remainingMs / limitMs;
  const barColor = fraction > 0.4 ? "bg-accent" : fraction > 0.2 ? "bg-gold" : "bg-danger";
  const multiplier = Math.min(Math.max(combo, 1), 5);

  return (
    <GameLayout
      top={<TopBar title={`Round ${round}`} subtitle={`${deck.title} · ${pairs} pairs`} onBack={onBack} />}
      stats={
        <>
          <Stat label="Score" value={score} />
          <Stat label="Time" value={`${Math.ceil(remainingMs / 1000)}s`} />
          <Stat label="Combo" value={combo >= 2 ? `×${multiplier}` : "–"} />
          <div
            className="h-3 w-full max-w-md overflow-hidden rounded-full bg-surface-2 ring-1 ring-line"
            role="progressbar"
            aria-label="Time left"
            aria-valuemin={0}
            aria-valuemax={Math.round(limitMs / 1000)}
            aria-valuenow={Math.ceil(remainingMs / 1000)}
          >
            <div className={`h-full rounded-full transition-[width] duration-200 ease-linear ${barColor}`} style={{ width: `${fraction * 100}%` }} />
          </div>
        </>
      }
      hint={!started ? "The clock starts with your first card." : undefined}
      announcement={announcementFor(state, deck)}
    >
      <Board game={state} deck={deck} onFlip={flip} disabled={won || frozen || (started && remainingMs <= 0)} />
    </GameLayout>
  );
}
