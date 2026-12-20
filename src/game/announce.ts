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
  if (event.kind === "hint") {
    const symbol = game.cards[event.indices[0]]?.symbol;
    const name = (symbol !== undefined ? deck.symbols[symbol]?.name : undefined) ?? "matching";
    return `Hint: the two ${name} cards are shown for a moment, cards ${event.indices[0] + 1} and ${event.indices[1] + 1}.`;
  }
  return "";
}
