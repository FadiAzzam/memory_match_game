/**
 * Pure game rules for a pairs-matching game. No React, no timers, no DOM:
 * everything here is deterministic and covered by unit tests.
 *
 * Rules
 * - At most two unmatched cards are ever face up.
 * - Flipping a second card counts one move. Equal symbols become "matched".
 * - A mismatched pair stays visible until `hideMismatch` (sent by the UI after
 *   a short delay) or until the player flips another card, which hides the
 *   pair immediately so fast players are never blocked.
 * - The game is won only when every card is matched.
 */

export type CardState = "hidden" | "revealed" | "matched";

export interface Card {
  readonly id: number;
  readonly symbol: number;
  readonly state: CardState;
}

export type GameEvent =
  | { readonly kind: "none" }
  | { readonly kind: "flip"; readonly index: number }
  | { readonly kind: "match"; readonly indices: readonly [number, number]; readonly symbol: number; readonly won: boolean }
  | { readonly kind: "mismatch"; readonly indices: readonly [number, number] }
  | { readonly kind: "hint"; readonly indices: readonly [number, number] };

export interface GameState {
  readonly cards: readonly Card[];
  /** Indices of face-up cards that are not matched yet (0, 1 or 2 entries). */
  readonly picks: readonly number[];
  /** True while two different cards are face up and waiting to be hidden. */
  readonly pendingMismatch: boolean;
  /** Increments for each mismatch, so a stale hide request can be ignored. */
  readonly mismatchId: number;
  readonly moves: number;
  readonly matchedPairs: number;
  readonly totalPairs: number;
  /** Consecutive successful moves; resets on a mismatch. */
  readonly combo: number;
  readonly bestCombo: number;
  readonly lastEvent: GameEvent;
  /** Increments on every event so effects (sound, announcements) can react. */
  readonly eventSeq: number;
}

export type GameAction =
  | { readonly type: "flip"; readonly index: number }
  | { readonly type: "hideMismatch"; readonly mismatchId: number }
  /** Shows a hidden pair to the player (the UI turns it over briefly) for a move penalty. */
  | { readonly type: "hint"; readonly indices: readonly [number, number]; readonly cost: number };

/** `symbols` is the full, already shuffled card layout (every symbol twice). */
export function createGame(symbols: readonly number[]): GameState {
  if (symbols.length === 0 || symbols.length % 2 !== 0) {
    throw new Error(`A board needs an even, non-zero number of cards (got ${symbols.length}).`);
  }
  const counts = new Map<number, number>();
  for (const symbol of symbols) counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
  for (const [symbol, count] of counts) {
    if (count !== 2) throw new Error(`Symbol ${symbol} appears ${count} times; every symbol must appear exactly twice.`);
  }
  return {
    cards: symbols.map((symbol, id) => ({ id, symbol, state: "hidden" })),
    picks: [],
    pendingMismatch: false,
    mismatchId: 0,
    moves: 0,
    matchedPairs: 0,
    totalPairs: symbols.length / 2,
    combo: 0,
    bestCombo: 0,
    lastEvent: { kind: "none" },
    eventSeq: 0,
  };
}

export function isWon(state: GameState): boolean {
  return state.matchedPairs === state.totalPairs;
}

function withCardStates(cards: readonly Card[], indices: readonly number[], next: CardState): Card[] {
  const set = new Set(indices);
  return cards.map((card, i) => (set.has(i) ? { ...card, state: next } : card));
}

function hidePicks(state: GameState): GameState {
  return {
    ...state,
    cards: withCardStates(state.cards, state.picks, "hidden"),
    picks: [],
    pendingMismatch: false,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "hint": {
      if (isWon(state)) return state;
      const [a, b] = action.indices;
      const first = state.cards[a];
      const second = state.cards[b];
      const valid = a !== b && first?.state === "hidden" && second?.state === "hidden" && first.symbol === second.symbol;
      if (!valid) return state;
      return {
        ...state,
        moves: state.moves + Math.max(0, action.cost),
        lastEvent: { kind: "hint", indices: [a, b] },
        eventSeq: state.eventSeq + 1,
      };
    }
    case "hideMismatch": {
      if (!state.pendingMismatch || action.mismatchId !== state.mismatchId) return state;
      return hidePicks(state);
    }
    case "flip": {
      if (isWon(state)) return state;
      const target = state.cards[action.index];
      if (!target || target.state !== "hidden") return state;

      // A pending mismatch is cleared before the new card is turned over.
      const base = state.pendingMismatch ? hidePicks(state) : state;
      const cards = withCardStates(base.cards, [action.index], "revealed");
      const picks = [...base.picks, action.index];
      const eventSeq = base.eventSeq + 1;

      if (picks.length < 2) {
        return { ...base, cards, picks, lastEvent: { kind: "flip", index: action.index }, eventSeq };
      }

      const [a, b] = picks as [number, number];
      const symbolA = (cards[a] as Card).symbol;
      const moves = base.moves + 1;

      if (symbolA === (cards[b] as Card).symbol) {
        const matchedPairs = base.matchedPairs + 1;
        const combo = base.combo + 1;
        return {
          ...base,
          cards: withCardStates(cards, [a, b], "matched"),
          picks: [],
          moves,
          matchedPairs,
          combo,
          bestCombo: Math.max(base.bestCombo, combo),
          lastEvent: { kind: "match", indices: [a, b], symbol: symbolA, won: matchedPairs === base.totalPairs },
          eventSeq,
        };
      }

      return {
        ...base,
        cards,
        picks,
        pendingMismatch: true,
        mismatchId: base.mismatchId + 1,
        moves,
        combo: 0,
        lastEvent: { kind: "mismatch", indices: [a, b] },
        eventSeq,
      };
    }
  }
}

/** Turns face-up, unmatched cards back down — used when resuming a saved game. */
export function settleForResume(state: GameState): GameState {
  const settled = state.picks.length > 0 ? hidePicks(state) : state;
  return { ...settled, lastEvent: { kind: "none" } };
}
