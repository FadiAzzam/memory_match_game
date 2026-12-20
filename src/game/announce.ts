import type { Deck } from "./decks";
import type { GameState } from "./engine";

/** Screen-reader text for the latest game event. */
export function announcementFor(game: GameState, deck: Deck): string {
  const event = game.lastEvent;
  if (event.kind === "match") {
    const name = deck.symbols[event.symbol]?.name ?? "pair";
    return event.won ? `Match: ${name}. All pairs found!` : `Match: ${name}. ${game.matchedPairs} of ${game.totalPairs} pairs found.`;
  }
  if (event.kind === "mismatch") return "No match.";
  return "";
}
