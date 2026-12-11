import type { IconName } from "./content";

type Props = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

const PATHS: Record<IconName | "dashboard" | "check" | "menu" | "close" | "arrow" | "quote", React.ReactNode> = {
  invoice: (
    <>
      <path d="M6 3h9l3 3v15l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21z" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  cart: (
    <>
      <path d="M3 4h2l2.2 10.5a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 8H6.2" />
      <circle cx="9" cy="19" r="1.4" />
      <circle cx="17" cy="19" r="1.4" />
    </>
  ),
  box: (
    <>
      <path d="M12 3 4 7v10l8 4 8-4V7z" />
      <path d="m4 7 8 4 8-4M12 11v10" />
    </>
  ),
  bank: (
    <>
      <path d="M3 10 12 4l9 6" />
      <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.5c1.8.8 3 2.6 3 5.5" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 14l2 2 4-4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  portal: (
    <>
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M8 21h8M12 18v3M7 9h6M7 13h10" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  check: <path d="m6 12.5 4 4 8-9" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  quote: (
    <path
      d="M7 17c-1.7 0-3-1.3-3-3.2C4 10 6.2 7.3 9 6.5l.6 1.3C8 8.6 7 9.8 7 11h1.2c1.3 0 2.3 1 2.3 2.4V15c0 1.1-.9 2-2 2zm9 0c-1.7 0-3-1.3-3-3.2 0-3.8 2.2-6.5 5-7.3l.6 1.3c-1.6.8-2.6 2-2.6 3.2h1.2c1.3 0 2.3 1 2.3 2.4V15c0 1.1-.9 2-2 2z"
      fill="currentColor"
      stroke="none"
    />
  ),
};

export type AnyIcon = keyof typeof PATHS;

export function Icon({ name, size = 20, className }: Props & { name: AnyIcon }) {
  return (
    <svg {...base(size)} className={className}>
      {PATHS[name]}
    </svg>
  );
}

// The BizBooks mark: an open book in a rounded green square, like the app's top bar.
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#187C19" />
      <path
        d="M18 12.5c-2-1.4-4.6-2-7.5-2v13c2.9 0 5.5.6 7.5 2 2-1.4 4.6-2 7.5-2v-13c-2.9 0-5.5.6-7.5 2z"
        fill="none"
        stroke="#C4ED53"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M18 12.5v13" stroke="#C4ED53" strokeWidth="1.8" />
    </svg>
  );
}
