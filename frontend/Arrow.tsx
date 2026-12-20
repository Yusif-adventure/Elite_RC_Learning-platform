import "./arrow.css";

// The one arrow used across the site, drawn so it sits centred next to text
// (the "←" and "→" characters sit low and vary from font to font).
const PATHS = {
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  out: "M7 17 17 7M8.5 7H17v8.5",
  signOut: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10",
};

export function Arrow({ to = "right", size = 16 }: { to?: keyof typeof PATHS; size?: number }) {
  return (
    <svg
      className="arrow-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[to]} />
    </svg>
  );
}
