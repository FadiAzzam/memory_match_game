import { useEffect, useRef, useState } from "react";
import { Board } from "../components/Board";
import { GameLayout, TopBar } from "../components/GameLayout";
import { announcementFor } from "../game/announce";
import { useGameplaySession } from "../hooks/useGameplaySession";
import { Button, Dialog, IconButton, Stars, Stat } from "../components/ui";
import { createBoardSymbols } from "../game/board";
import { getDeck } from "../game/decks";
import { createGame } from "../game/engine";
import { LEVELS } from "../game/levels";
import { randomSeed, seededRng } from "../game/rng";
import { formatTime, starsFor } from "../game/scoring";
import { useMemoryGame } from "../hooks/useMemoryGame";
import { useStopwatch } from "../hooks/useStopwatch";
import { withLevelResult } from "../state/save";
import { getSave, updateSave } from "../state/store";

const RESULT_DELAY_MS = 650;

export function LevelScreen({
  levelIndex,
  onExit,
  onLevels,
  onReplay,
  onNext,
}: {
  levelIndex: number;
  onExit: () => void;
  onLevels: () => void;
  onReplay: () => void;
  onNext: () => void;
}) {
  const level = LEVELS[levelIndex]!;
  const deck = getDeck(level.deckId);
  const { state, flip, won, started } = useMemoryGame(() =>
    createGame(createBoardSymbols(level.pairs, deck.symbols.length, seededRng(randomSeed()))),
  );
  const { elapsed, read } = useStopwatch(started && !won);
  const [previous] = useState(() => getSave().levels[level.id]);
  const [showResult, setShowResult] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const saved = useRef(false);
  useGameplaySession(!won);

  const stars = starsFor(state.moves, level.pairs);

  useEffect(() => {
    if (!won || saved.current) return;
    saved.current = true;
    updateSave((save) => withLevelResult(save, level.id, { stars, bestMoves: state.moves, bestTimeMs: Math.round(read()) }));
  }, [won, level.id, stars, state.moves, read]);

  useEffect(() => {
    if (!won) return;
    const id = window.setTimeout(() => setShowResult(true), RESULT_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [won]);

  const isLast = levelIndex === LEVELS.length - 1;
  const resultNote = (() => {
    if (previous && state.moves < previous.bestMoves) return "New personal best!";
    if (state.moves === level.pairs) return "Perfect memory: not a single wrong guess!";
    if (previous) return `Your best: ${previous.bestMoves} moves`;
    return stars < 3 ? "Fewer moves earn more stars." : "Great memory!";
  })();
  const leave = () => (started && !won ? setConfirmLeave(true) : onExit());

  return (
    <GameLayout
      top={
        <TopBar
          title={`Level ${level.chapter + 1}-${level.number}`}
          subtitle={deck.title}
          onBack={leave}
          action={<IconButton icon="restart" label="Restart level" onClick={onReplay} />}
        />
      }
      stats={
        <>
          <Stat label="Pairs" value={`${state.matchedPairs}/${state.totalPairs}`} />
          <Stat label="Moves" value={state.moves} />
          <Stat label="Time" value={formatTime(elapsed)} />
        </>
      }
      hint={levelIndex === 0 && !started ? "Tap two cards to find a matching pair." : undefined}
      announcement={announcementFor(state, deck)}
    >
      <Board game={state} deck={deck} onFlip={flip} disabled={won} />

      <Dialog open={showResult} title={isLast ? "You finished every level!" : "Level complete!"}>
        <div className="mt-4 flex justify-center">
          <Stars count={stars} size="size-12" animate />
        </div>
        <p className="mt-3 text-lg">
          <strong>{state.moves}</strong> moves · <strong>{formatTime(elapsed)}</strong>
        </p>
        <p className="mt-1 min-h-6 text-sm text-muted">
          {resultNote}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          {!isLast && (
            <Button variant="primary" onClick={onNext} autoFocus>
              Next level
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button icon="restart" onClick={onReplay}>
              Replay
            </Button>
            <Button icon="grid" onClick={onLevels}>
              Levels
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog open={confirmLeave} title="Leave this level?" onClose={() => setConfirmLeave(false)}>
        <p className="mt-2 text-muted">Your progress on this board will be lost.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirmLeave(false)} autoFocus>
            Keep playing
          </Button>
          <Button variant="primary" onClick={onExit}>
            Leave
          </Button>
        </div>
      </Dialog>
    </GameLayout>
  );
}
