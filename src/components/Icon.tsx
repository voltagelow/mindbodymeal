// One line-icon set. Icons take the color of the text around them.
const PATHS = {
  today: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4" /></>,
  plan: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>,
  ask: <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 20l1.6-4.4A7.5 7.5 0 1 1 20 11.5Z" />,
  progress: <path d="M4 20h16M7 20v-6M12 20V9M17 20V4" />,
  nutrition: <path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14ZM5 19l7-7" />,
  supplement: <><rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)" /><path d="m9.2 9.2 5.6 5.6" /></>,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  meal: <path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3Z" />,
  workout: <path d="M8 12h8M6 7v10M18 7v10M3 10v4M21 10v4" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  sunrise: <path d="M3 19h18M7 15a5 5 0 0 1 10 0M12 3v4M9.500 5.500 12 3l2.500 2.500M4 11l1.500 1M20 11l-1.500 1" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400" /></>,
  sunset: <path d="M3 19h18M7 15a5 5 0 0 1 10 0M12 3v4M9.500 4.500 12 7l2.500-2.500M4 11l1.500 1M20 11l-1.500 1" />,
  moon: <path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500Z" />,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></>,
  leaf: <path d="M5 19C5 11 11 5 19 5c0 8-6 14-14 14ZM5 19l7-7" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  swap: <path d="M4 8h13l-3-3M20 16H7l3 3" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  checkCircle: <><circle cx="12" cy="12" r="9" /><path d="m8 12.500 2.800 2.800L16.500 9.500" /></>,
  heart: <path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.400 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10Z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  cloud: <><path d="M7 18a4.500 4.500 0 0 1-.500-8.970A6 6 0 0 1 18 10a4 4 0 0 1 0 8Z" /><path d="m9.500 13.500 2 2 3.500-3.500" /></>,
  shield: <><path d="M12 3 5 6v5c0 4.500 3 8.200 7 10 4-1.800 7-5.500 7-10V6Z" /><path d="m9 12 2 2 4-4" /></>,
  sparkle: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.500 2.500M15.500 15.500 18 18M6 18l2.500-2.500M15.500 8.500 18 6" />,
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className}`}>
      {PATHS[name]}
    </svg>
  );
}
