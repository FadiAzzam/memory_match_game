import { expect, test as base } from "@playwright/test";
import { readCards, SAVE_KEY, saveWithLevelsDone, solveBoard } from "./helpers";

/** Every test fails if the page throws an uncaught error. */
const test = base.extend<{ pageErrors: string[] }>({
  pageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(String(error)));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

test("plays the first level, earns stars and unlocks the next one", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /^Play/ }).click();
  await expect(page.getByText("Tap two cards to find a matching pair.")).toBeVisible();

  await solveBoard(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Level complete!" })).toBeVisible();
  await expect(dialog.getByRole("img", { name: /of 3 stars/ })).toBeVisible();

  await dialog.getByRole("button", { name: "Next level" }).click();
  await expect(page.getByRole("heading", { name: "Level 1-2" })).toBeVisible();

  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: /All levels/ })).toContainText(/[1-3] of 144 stars/);
});

test("rapid clicking never shows more than two unmatched cards and cannot finish a level", async ({ page }) => {
  // Regression for the 2023 prototype, where clicking every card in order won a level.
  await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [SAVE_KEY, saveWithLevelsDone(11)] as const);
  await page.goto("./");
  await page.getByRole("button", { name: /All levels/ }).click();
  await page.getByRole("button", { name: /^Level 2-6/ }).click();
  const cards = page.locator("button.card");
  await expect(cards).toHaveCount(16);

  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 16; i++) {
      await cards.nth(i).click({ force: true });
      const revealed = (await readCards(page)).filter((c) => c.state === "revealed").length;
      expect(revealed).toBeLessThanOrEqual(2);
    }
  }
  const matched = (await readCards(page)).filter((c) => c.state === "matched").length;
  if (matched < 16) await expect(page.getByRole("heading", { name: "Level complete!" })).toHaveCount(0);
});

test("daily challenge resumes after leaving and records a single result", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Daily Challenge/ }).click();
  const cards = page.locator("button.card");
  await expect(cards).toHaveCount(20);

  await cards.nth(0).click();
  await cards.nth(1).click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("button", { name: /Daily Challenge/ })).toContainText("In progress");

  await page.reload();
  await page.getByRole("button", { name: /Daily Challenge/ }).click();
  await expect(page.getByText("Moves", { exact: true }).locator("..")).toContainText("1");

  await solveBoard(page);
  await expect(page.getByRole("button", { name: "Share result" })).toBeVisible();
  await page.getByRole("button", { name: "Back to menu" }).click();
  await expect(page.getByRole("button", { name: /Daily Challenge/ })).toContainText("Done");
});

test("timed challenge scores a cleared round", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Timed Challenge/ }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await solveBoard(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Round 1 cleared!" })).toBeVisible();
  await expect(dialog).toContainText(/Score: \d{3}/);
  await dialog.getByRole("button", { name: /Next round/ }).click();
  await expect(page.getByRole("heading", { name: "Round 2" })).toBeVisible();
});

test("cards work with the keyboard", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /^Play/ }).click();
  const first = page.locator("button.card").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("data-state", "revealed");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("button.card").nth(1)).toBeFocused();
});

test("the largest board fits the screen without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); // iPhone SE (1st gen), the smallest common phone
  await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [SAVE_KEY, saveWithLevelsDone(47)] as const);
  await page.goto("./");
  await page.getByRole("button", { name: /All levels/ }).click();
  await page.getByRole("button", { name: /^Level 8-6/ }).click();
  await expect(page.locator("button.card")).toHaveCount(30);

  const fit = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll("button.card")].map((b) => b.getBoundingClientRect());
    return {
      scrolls: document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth,
      allVisible: boxes.every((b) => b.top >= 0 && b.left >= 0 && b.bottom <= innerHeight && b.right <= innerWidth),
      smallest: Math.min(...boxes.map((b) => b.width)),
    };
  });
  expect(fit.scrolls).toBe(false);
  expect(fit.allVisible).toBe(true);
  expect(fit.smallest).toBeGreaterThanOrEqual(48);
});
