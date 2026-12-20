import type { HintOption } from "../game/hints";
import { HINT_MOVE_COST } from "../game/hints";
import { formatTime } from "../game/scoring";
import { Icon } from "./Icon";

/** Hint button for the stats row: free, "watch an ad", or a countdown to the next free hint. */
export function HintButton({ option, busy, onClick }: { option: HintOption; busy: boolean; onClick: () => void }) {
  const seconds = option.kind === "wait" ? Math.ceil(option.readyInMs / 1000) : 0;
  const detail =
    option.kind === "free"
      ? `+${HINT_MOVE_COST} moves`
      : option.kind === "rewarded"
        ? "Watch ad"
        : option.kind === "wait"
          ? formatTime(seconds * 1000)
          : "–";
  const label =
    option.kind === "free"
      ? `Hint: show one pair for a moment. Costs ${HINT_MOVE_COST} moves.`
      : option.kind === "rewarded"
        ? `Hint: watch a short ad to see one pair for a moment. Costs ${HINT_MOVE_COST} moves.`
        : option.kind === "wait"
          ? `Next hint in ${seconds} seconds`
          : "No hint available";
  const enabled = !busy && (option.kind === "free" || option.kind === "rewarded");

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      aria-label={label}
      title={label}
      className="flex min-w-14 flex-col items-center rounded-xl bg-accent-soft px-2 py-1 sm:min-w-16 sm:px-3 text-accent shadow-sm ring-1 ring-accent/30 transition enabled:hover:ring-accent disabled:text-muted disabled:opacity-70"
    >
      <span className="flex items-center gap-1 text-[0.7rem] font-semibold tracking-wide uppercase">
        <Icon name={option.kind === "rewarded" ? "video" : "bulb"} className="size-3.5" />
        Hint
      </span>
      <span className="text-sm leading-tight font-bold tabular-nums">{detail}</span>
    </button>
  );
}
