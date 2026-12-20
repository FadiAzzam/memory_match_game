import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Icon, StarIcon, type IconName } from "./Icon";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong shadow-sm",
  secondary: "bg-surface text-ink border border-line hover:bg-surface-2",
  ghost: "text-ink hover:bg-surface-2",
};

export function Button({
  variant = "secondary",
  icon,
  className = "",
  children,
  ...rest
}: { variant?: Variant; icon?: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-base font-semibold transition-colors disabled:opacity-50 ${variants[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="size-5" />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-surface-2"
    >
      <Icon name={icon} />
    </button>
  );
}

export function Stars({ count, size = "size-6", animate = false }: { count: number; size?: string; animate?: boolean }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={animate ? "star-in" : ""} style={animate ? { animationDelay: `${150 + n * 180}ms` } : undefined}>
          <StarIcon filled={n <= count} className={size} />
        </span>
      ))}
    </span>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-14 flex-col items-center rounded-xl bg-surface px-2 py-1 shadow-sm ring-1 ring-line sm:min-w-16 sm:px-3">
      <span className="text-[0.7rem] font-medium tracking-wide text-muted uppercase">{label}</span>
      <span className="text-lg leading-tight font-bold tabular-nums">{value}</span>
    </div>
  );
}

/**
 * Modal built on the native <dialog> element: focus trapping, Escape handling
 * and the backdrop come from the browser.
 */
export function Dialog({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  /** Called on Escape. Omit to make the dialog non-dismissable. */
  onClose?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      {open && (
        <div className="rise rounded-3xl bg-surface p-6 text-center text-ink shadow-2xl ring-1 ring-line">
          <h2 id={titleId} className="text-2xl font-extrabold">
            {title}
          </h2>
          {children}
        </div>
      )}
    </dialog>
  );
}
