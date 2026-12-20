import { DECKS } from "./decks";

export interface Level {
  /** 0-based position in the journey. */
  readonly index: number;
  /** Stable id used in save data, e.g. "fruits-3". Never change existing ids. */
  readonly id: string;
  readonly chapter: number;
  /** 1-based position inside the chapter. */
  readonly number: number;
  readonly deckId: string;
  readonly pairs: number;
}

/**
 * Pair counts per chapter. Only counts with tidy grids are used
 * (4, 6, 8, 12, 16, 18, 20, 24, 30 cards). The largest board (15 pairs)
 * still fits a phone screen without scrolling.
 */
const CHAPTER_PAIRS: readonly (readonly number[])[] = [
  [2, 3, 4, 4, 6, 6],
  [4, 6, 6, 8, 8, 8],
  [6, 8, 8, 9, 10, 10],
  [8, 9, 10, 10, 12, 12],
  [9, 10, 10, 12, 12, 12],
  [10, 12, 12, 12, 15, 15],
  [12, 12, 15, 15, 15, 15],
  [12, 15, 15, 15, 15, 15],
];

export const LEVELS_PER_CHAPTER = 6;

export const LEVELS: readonly Level[] = CHAPTER_PAIRS.flatMap((pairsList, chapter) => {
  const deck = DECKS[chapter];
  if (!deck) throw new Error(`No deck for chapter ${chapter + 1}`);
  return pairsList.map((pairs, i) => ({
    index: chapter * LEVELS_PER_CHAPTER + i,
    id: `${deck.id}-${i + 1}`,
    chapter,
    number: i + 1,
    deckId: deck.id,
    pairs,
  }));
});

export const CHAPTER_COUNT = CHAPTER_PAIRS.length;

export function levelsOfChapter(chapter: number): readonly Level[] {
  return LEVELS.filter((level) => level.chapter === chapter);
}
