import { shuffle, type Rng } from "./rng";

/**
 * Picks `pairs` distinct symbols out of a deck of `deckSize` and returns a
 * shuffled layout in which each chosen symbol appears exactly twice.
 */
export function createBoardSymbols(pairs: number, deckSize: number, rng: Rng): number[] {
  if (!Number.isInteger(pairs) || pairs < 1) throw new Error(`Invalid pair count: ${pairs}`);
  if (pairs > deckSize) throw new Error(`Deck has ${deckSize} symbols but ${pairs} pairs were requested.`);
  const allSymbols = Array.from({ length: deckSize }, (_, i) => i);
  const chosen = shuffle(allSymbols, rng).slice(0, pairs);
  return shuffle([...chosen, ...chosen], rng);
}
