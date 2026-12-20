import { describe, expect, it } from "vitest";
import { createAdPacer } from "./adPacing";

const MIN = 60_000;

describe("ad pacing", () => {
  it("shows no ads in the first minutes of a session", () => {
    const pacer = createAdPacer(0);
    for (let i = 0; i < 10; i++) pacer.recordBoardCompleted();
    expect(pacer.shouldBreak(2 * MIN)).toBe(false);
    expect(pacer.shouldBreak(3 * MIN)).toBe(true);
  });

  it("needs several finished boards and enough time between breaks", () => {
    const pacer = createAdPacer(0);
    pacer.recordBoardCompleted();
    pacer.recordBoardCompleted();
    expect(pacer.shouldBreak(10 * MIN)).toBe(false);
    pacer.recordBoardCompleted();
    expect(pacer.shouldBreak(10 * MIN)).toBe(true);

    pacer.recordBreak(10 * MIN);
    for (let i = 0; i < 5; i++) pacer.recordBoardCompleted();
    expect(pacer.shouldBreak(11 * MIN)).toBe(false);
    expect(pacer.shouldBreak(13 * MIN)).toBe(true);
  });
});
