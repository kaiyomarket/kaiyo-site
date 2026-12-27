// Icônes du port, dessinées en trait pour garder un style cohérent sur toutes les pages.
type Props = { name: string; className?: string };

export default function PortIcon({ name, className = "h-10 w-10" }: Props) {
  const common = {
    className,
    viewBox: "0 0 48 48",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "anchor":
      return (
        <svg {...common}>
          <circle cx="24" cy="9" r="4" />
          <path d="M24 13v29" />
          <path d="M16 20h16" />
          <path d="M8 28c0 8 7 14 16 14s16-6 16-14" />
          <path d="M4 30l4-4 4 4M36 30l4-4 4 4" />
        </svg>
      );
    case "squid":
      return (
        <svg {...common}>
          <path d="M24 4c-6 5-9 11-9 17v5h18v-5c0-6-3-12-9-17z" />
          <circle cx="20" cy="20" r="1.2" fill="currentColor" />
          <circle cx="28" cy="20" r="1.2" fill="currentColor" />
          <path d="M16 26c-2 6-6 9-9 10M20 26c-1 6-3 11-6 15M24 26v17M28 26c1 6 3 11 6 15M32 26c2 6 6 9 9 10" />
        </svg>
      );
    case "lighthouse":
      return (
        <svg {...common}>
          <path d="M20 14h8l3 30H17z" />
          <path d="M19 26h10M18 36h12" />
          <path d="M19 14v-4h10v4" />
          <path d="M24 10V6" />
          <path d="M33 9l9-4M33 13l9 1M15 9L6 5M15 13l-9 1" />
        </svg>
      );
    default:
      return null;
  }
}
