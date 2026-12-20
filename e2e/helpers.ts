import type { Page } from "@playwright/test";

export const SAVE_KEY = "pairs-game.save";

export interface CardInfo {
  label: string;
  state: string;
}

export function readCards(page: Page): Promise<CardInfo[]> {
  return page.$$eval("button.card", (elements) =>
    elements.map((el) => ({ label: el.getAttribute("aria-label") ?? "", state: (el as HTMLElement).dataset.state ?? "" })),
  );
}

/** Symbol name from an aria-label such as "Card 3, apple". */
const nameOf = (label: string) => label.split(", ")[1] ?? "";

/**
 * Solves the current board like a player with perfect memory, using only what
 * a real player can see (the names of face-up cards).
 */
export async function solveBoard(page: Page): Promise<void> {
  const known = new Map<number, string>();
  const card = (i: number) => page.locator("button.card").nth(i);
  for (let guard = 0; guard < 2000; guard++) {
    const cards = await readCards(page);
    if (cards.length > 0 && cards.every((c) => c.state === "matched")) return;
    if (cards.some((c) => c.state === "revealed")) {
      await page.waitForTimeout(100); // let a mismatch turn back over
      continue;
    }
    const hidden = cards.map((c, i) => ({ ...c, i })).filter((c) => c.state === "hidden");
    const seen = new Map<string, number>();
    let pair: [number, number] | null = null;
    for (const c of hidden) {
      const name = known.get(c.i);
      if (!name) continue;
      const other = seen.get(name);
      if (other !== undefined) {
        pair = [other, c.i];
        break;
      }
      seen.set(name, c.i);
    }
    if (pair) {
      await card(pair[0]).click();
      await card(pair[1]).click();
      continue;
    }
    const unknown = hidden.filter((c) => !known.has(c.i));
    const first = (unknown[0] ?? hidden[0])!.i;
    await card(first).click();
    known.set(first, nameOf((await readCards(page))[first]!.label));
    const partner = hidden.find((c) => c.i !== first && known.get(c.i) === known.get(first));
    const second = partner?.i ?? (unknown.find((c) => c.i !== first) ?? hidden.find((c) => c.i !== first))!.i;
    await card(second).click();
    known.set(second, nameOf((await readCards(page))[second]!.label));
  }
  throw new Error("Board was not solved");
}

/** Opens the main menu. Brand-new players start inside level 1-1, so step back once. */
export async function openMenu(page: Page): Promise<void> {
  await page.goto("./");
  const heading = page.locator("h1").first();
  await heading.waitFor();
  if ((await heading.textContent()) === "Level 1-1") await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: /Daily Challenge/ }).waitFor();
}

/** Save data with the first `count` levels completed, so later levels are unlocked. */
export function saveWithLevelsDone(count: number): string {
  const decks = ["fruits", "animals", "ocean", "nature", "food", "travel", "games", "studio"];
  const ids = decks.flatMap((deck) => [1, 2, 3, 4, 5, 6].map((n) => `${deck}-${n}`));
  const levels = Object.fromEntries(ids.slice(0, count).map((id) => [id, { stars: 2, bestMoves: 20, bestTimeMs: 30_000 }]));
  return JSON.stringify({
    version: 1,
    levels,
    daily: { results: {}, inProgress: null },
    challenge: { bestScore: 0, bestRound: 0, runs: 0 },
    settings: { sound: false, haptics: false, theme: "system" },
  });
}
