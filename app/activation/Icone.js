// Icônes décoratives : toujours accompagnées d'un texte, donc masquées aux lecteurs d'écran.
const CHEMINS = {
  check: <path d="M4 10.5l4 4 8-9" />,
  lock: (
    <>
      <rect x="4" y="9" width="12" height="8" rx="2" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </>
  ),
  key: (
    <>
      <circle cx="7" cy="10" r="3" />
      <path d="M10 10h7M14.5 10v2.5M17 10v2" />
    </>
  ),
  shield: <path d="M10 2.5l6 2.5v4.5c0 4-2.6 6.9-6 8-3.4-1.1-6-4-6-8V5z" />,
  device: (
    <>
      <rect x="3" y="4" width="14" height="9" rx="1.5" />
      <path d="M1.5 16h17" />
    </>
  ),
  pause: <path d="M7.5 5v10M12.5 5v10" />,
  alert: (
    <>
      <path d="M10 3l7.5 13h-15z" />
      <path d="M10 8.5v3.5M10 14.2v.3" />
    </>
  ),
  retry: <path d="M15.5 8A6 6 0 1 0 16 12M16 4v4h-4" />,
  arrowLeft: <path d="M16 10H4M9 5l-5 5 5 5" />,
  arrowRight: <path d="M4 10h12M11 5l5 5-5 5" />,
  flag: <path d="M5 17V3.5M5 4h9l-2 3.5 2 3.5H5" />,
  bell: (
    <>
      <path d="M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 1.5h-13z" />
      <path d="M8.5 17.5a1.6 1.6 0 0 0 3 0" />
    </>
  ),
  user: (
    <>
      <circle cx="10" cy="7" r="3.2" />
      <path d="M3.5 17c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="6" height="6" rx="1.2" />
      <rect x="11" y="3" width="6" height="6" rx="1.2" />
      <rect x="3" y="11" width="6" height="6" rx="1.2" />
      <rect x="11" y="11" width="6" height="6" rx="1.2" />
    </>
  ),
  list: <path d="M7 5.5h10M7 10h10M7 14.5h10M3 5.5h.5M3 10h.5M3 14.5h.5" />,
  star: <path d="M10 2.8l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L2.8 8l5-.6z" />,
  dot: <circle cx="10" cy="10" r="3" />,
  arrowUp: <path d="M10 16V4M5 9l5-5 5 5" />,
};

export default function Icone({ nom, taille = 18 }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={taille}
      height={taille}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {CHEMINS[nom]}
    </svg>
  );
}
