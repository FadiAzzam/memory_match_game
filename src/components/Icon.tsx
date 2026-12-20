import type { SVGProps } from "react";

const paths = {
  back: "M15 5l-7 7 7 7",
  settings:
    "M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zm7.4-2.1l1.6 1.2-1.7 3-1.9-.7a7.6 7.6 0 01-1.7 1l-.3 2H11l-.3-2a7.6 7.6 0 01-1.7-1l-1.9.7-1.7-3 1.6-1.2a7.7 7.7 0 010-2l-1.6-1.2 1.7-3 1.9.7a7.6 7.6 0 011.7-1l.3-2h3.4l.3 2a7.6 7.6 0 011.7 1l1.9-.7 1.7 3-1.6 1.2a7.7 7.7 0 010 2z",
  restart: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  lock: "M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z",
  share: "M12 3v12M7 8l5-5 5 5M5 14v5h14v-5",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  timer: "M12 8v5l3 2M9 2h6M12 21a8 8 0 100-16 8 8 0 000 16z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  play: "M8 5l11 7-11 7z",
  close: "M6 6l12 12M18 6L6 18",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0012 3z",
  video: "M3 7h12v10H3zM15 10.5l6-3.5v10l-6-3.5",
  flame: "M12 21c4 0 6.5-2.6 6.5-6.2 0-3.4-2.4-5.6-3.6-8.8-1.6 1.8-2.2 3.4-2.3 4.7C11.2 9 10.5 6 11 3c-3.6 2.4-5.5 6.5-5.5 9.8C5.5 18.4 8 21 12 21z",
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-6", ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  const filled = name === "play" || name === "flame";
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export function StarIcon({ filled, className = "size-6" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"
        fill={filled ? "var(--color-gold)" : "none"}
        stroke={filled ? "var(--color-gold)" : "currentColor"}
        strokeOpacity={filled ? 1 : 0.35}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  );
}
