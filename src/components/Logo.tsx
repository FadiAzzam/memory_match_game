/** Placeholder mark: two overlapping cards. Replace with the final brand logo. */
export function Logo({ className = "size-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect x="10" y="12" width="28" height="38" rx="6" transform="rotate(-10 24 31)" fill="var(--color-accent)" opacity="0.35" />
      <rect x="24" y="12" width="28" height="38" rx="6" transform="rotate(8 38 31)" fill="var(--color-accent)" />
      <path d="M38 24.5l2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z" fill="var(--color-on-accent)" transform="rotate(8 38 31)" />
    </svg>
  );
}
