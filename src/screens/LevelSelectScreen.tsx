import { TopBar } from "../components/GameLayout";
import { Icon } from "../components/Icon";
import { Stars } from "../components/ui";
import { DECKS } from "../game/decks";
import { CHAPTER_COUNT, LEVELS, levelsOfChapter } from "../game/levels";
import { isLevelUnlocked, totalStars } from "../state/save";
import { useSave } from "../state/store";

export function LevelSelectScreen({ onBack, onPlay }: { onBack: () => void; onPlay: (levelIndex: number) => void }) {
  const save = useSave();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col pb-8">
      <TopBar title="Levels" subtitle={`${totalStars(save)} of ${LEVELS.length * 3} stars`} onBack={onBack} />
      <main className="mt-3 flex flex-col gap-4 px-4">
        {Array.from({ length: CHAPTER_COUNT }, (_, chapter) => {
          const levels = levelsOfChapter(chapter);
          const deck = DECKS[chapter]!;
          const unlocked = isLevelUnlocked(save, levels[0]!.index);
          const done = levels.filter((level) => save.levels[level.id]).length;
          return (
            <section
              key={deck.id}
              aria-labelledby={`chapter-${chapter}`}
              className={`rounded-3xl bg-surface p-4 shadow-sm ring-1 ring-line ${unlocked ? "" : "opacity-60"}`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl" aria-hidden="true">
                  {deck.symbols.slice(0, 3).map((s) => s.glyph).join("")}
                </span>
                <h2 id={`chapter-${chapter}`} className="flex-1 text-lg font-bold">
                  {chapter + 1}. {deck.title}
                </h2>
                <span className="text-sm text-muted">
                  {done}/{levels.length}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
                {levels.map((level) => {
                  const record = save.levels[level.id];
                  const open = isLevelUnlocked(save, level.index);
                  return (
                    <button
                      key={level.id}
                      type="button"
                      disabled={!open}
                      onClick={() => onPlay(level.index)}
                      aria-label={
                        open
                          ? `Level ${chapter + 1}-${level.number}, ${level.pairs} pairs${record ? `, ${record.stars} stars` : ""}`
                          : `Level ${chapter + 1}-${level.number}, locked`
                      }
                      className="flex min-h-16 flex-col items-center justify-center rounded-2xl bg-surface-2 py-2 font-bold transition enabled:hover:ring-2 enabled:hover:ring-accent"
                    >
                      {open ? (
                        <>
                          <span className="text-lg">{level.number}</span>
                          {record ? <Stars count={record.stars} size="size-3.5" /> : <span className="text-xs font-medium text-muted">{level.pairs} pairs</span>}
                        </>
                      ) : (
                        <Icon name="lock" className="size-5 text-muted" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
