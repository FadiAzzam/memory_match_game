import { memo, useCallback, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { CardState, GameState } from "../game/engine";
import type { CardSymbol, Deck } from "../game/decks";
import { bestGrid } from "../game/layout";
import { useElementSize } from "../hooks/useElementSize";

interface CardProps {
  index: number;
  symbol: CardSymbol;
  state: CardState;
  /** Face down, but shown for a moment by a hint. */
  peeking: boolean;
  mismatch: boolean;
  disabled: boolean;
  focusable: boolean;
  onFlip: (index: number) => void;
  onFocusCard: (index: number) => void;
  setRef: (index: number, element: HTMLButtonElement | null) => void;
}

const Card = memo(function Card({ index, symbol, state, peeking, mismatch, disabled, focusable, onFlip, onFocusCard, setRef }: CardProps) {
  const position = `Card ${index + 1}`;
  const label =
    state === "matched"
      ? `${position}, ${symbol.name}, matched`
      : state === "revealed"
        ? `${position}, ${symbol.name}`
        : peeking
          ? `${position}, ${symbol.name}, hint`
          : `${position}, face down`;
  return (
    <button
      ref={(element) => setRef(index, element)}
      type="button"
      className="card size-full"
      data-state={peeking && state === "hidden" ? "revealed" : state}
      data-peek={peeking && state === "hidden" ? "true" : undefined}
      data-mismatch={mismatch ? "true" : undefined}
      aria-label={label}
      aria-disabled={disabled || state !== "hidden"}
      tabIndex={focusable ? 0 : -1}
      onFocus={() => onFocusCard(index)}
      onClick={() => {
        if (!disabled) onFlip(index);
      }}
    >
      <span className="card-inner" aria-hidden="true">
        <span className="card-face card-back" />
        <span className="card-face card-front">
          <span className="glyph">{symbol.glyph}</span>
          {state === "matched" && (
            <span className="matched-badge">
              <svg viewBox="0 0 24 24" className="size-[70%]" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
          )}
        </span>
      </span>
    </button>
  );
});

/**
 * Lays the cards out as large as possible inside the available space (no
 * scrolling, even for 30 cards on a phone) and supports arrow-key navigation.
 */
export function Board({
  game,
  deck,
  disabled = false,
  peek = null,
  onFlip,
}: {
  game: GameState;
  deck: Deck;
  disabled?: boolean;
  /** Card indices shown briefly by a hint. */
  peek?: readonly number[] | null;
  onFlip: (index: number) => void;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(areaRef);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);

  const compact = (size?.width ?? 0) < 520;
  const gap = compact ? 8 : 12;
  const layout = size
    ? bestGrid(game.cards.length, size.width, size.height, { gap, aspect: 0.8, maxCardWidth: compact ? 120 : 136 })
    : null;
  const mismatched = game.pendingMismatch ? new Set(game.picks) : null;

  const setRef = useCallback((index: number, element: HTMLButtonElement | null) => {
    buttons.current[index] = element;
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!layout) return;
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -layout.columns, ArrowDown: layout.columns };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = Math.min(game.cards.length - 1, Math.max(0, focusIndex + step));
    setFocusIndex(next);
    buttons.current[next]?.focus();
  };

  return (
    <div ref={areaRef} className="grid min-h-0 w-full flex-1 place-items-center">
      {layout && (
        <div
          role="group"
          aria-label={`${game.cards.length} cards, ${game.matchedPairs} of ${game.totalPairs} pairs found`}
          onKeyDown={onKeyDown}
          className="flex flex-wrap content-center justify-center"
          style={{ width: layout.columns * layout.cardWidth + (layout.columns - 1) * gap, gap }}
        >
          {game.cards.map((card, index) => (
            <div
              key={card.id}
              style={
                {
                  width: layout.cardWidth,
                  height: layout.cardHeight,
                  "--hue": deck.hue,
                  "--card-radius": `${Math.round(layout.cardWidth * 0.14)}px`,
                  "--glyph-size": `${Math.round(Math.min(layout.cardWidth, layout.cardHeight) * 0.55)}px`,
                } as CSSProperties
              }
            >
              <Card
                index={index}
                symbol={deck.symbols[card.symbol] ?? { glyph: "?", name: "unknown" }}
                state={card.state}
                peeking={peek?.includes(index) ?? false}
                mismatch={mismatched?.has(index) ?? false}
                disabled={disabled}
                focusable={index === focusIndex}
                onFlip={onFlip}
                onFocusCard={setFocusIndex}
                setRef={setRef}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
