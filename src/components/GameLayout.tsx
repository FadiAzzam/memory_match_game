import type { ReactNode } from "react";
import { IconButton } from "./ui";

export function TopBar({ title, subtitle, onBack, action }: { title: string; subtitle?: string; onBack: () => void; action?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <IconButton icon="back" label="Back" onClick={onBack} />
      <div className="min-w-0 flex-1 text-center">
        <h1 className="truncate text-lg leading-tight font-extrabold">{title}</h1>
        {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      </div>
      {action ?? <span className="size-11 shrink-0" aria-hidden="true" />}
    </header>
  );
}

export function GameLayout({
  top,
  stats,
  hint,
  announcement,
  children,
}: {
  top: ReactNode;
  stats: ReactNode;
  hint?: ReactNode;
  announcement: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-5xl flex-col">
      {top}
      <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 pt-2 pb-1 sm:gap-2">{stats}</div>
      {hint && <p className="px-4 pt-1 text-center text-base text-muted">{hint}</p>}
      <main className="flex min-h-0 flex-1 flex-col px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children}</main>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
