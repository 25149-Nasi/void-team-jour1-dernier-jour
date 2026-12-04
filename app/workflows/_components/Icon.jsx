"use client";

const PATHS = {
  rh: (
    <>
      <circle cx="9" cy="8" r="3.6" />
      <path d="M2.5 20.5c.4-3.6 3-5.6 6.5-5.6s6.1 2 6.5 5.6" />
      <path d="M19 7.5v6M16 10.5h6" />
    </>
  ),
  it: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11" rx="1.8" />
      <path d="M2 19.5h20M10 12l-2-2 2-2M14 8l2 2-2 2" />
    </>
  ),
  manager: (
    <>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2.8h6V4" />
      <path d="m9 13 2.2 2.2L15.5 11" />
    </>
  ),
  depart: (
    <>
      <path d="M13.5 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7.5" />
      <path d="m16.5 8 4 4-4 4M20.5 12H10" />
    </>
  ),
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  pause: <path d="M9 5.5v13M15 5.5v13" />,
  x: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  play: <path d="M7.5 5.5v13l10.5-6.5z" />,
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.8 1.8H4.2z" />
      <path d="M10 21h4" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </>
  ),
  archive: (
    <>
      <rect x="3" y="4" width="18" height="5" rx="1" />
      <path d="M5 9v10.5h14V9M10 13h4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3.5 2.5 20.5h19z" />
      <path d="M12 10v4.5M12 17.4v.2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.5M12 7.6v.2" />
    </>
  ),
  reset: (
    <>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3L3.5 8.3" />
      <path d="M3.5 3.5v4.8h4.8" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.5-4 3.6-6 8-6s7.5 2 8 6" />
    </>
  ),
  box: (
    <>
      <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="14" r="4" />
      <path d="m11 11 8.5-8.5M16 6l2.5 2.5M14 8l2 2" />
    </>
  ),
  home: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  flow: (
    <>
      <path d="M3 8c3-3 6 3 9 0s6-3 9 0" />
      <path d="M3 16c3-3 6 3 9 0s6-3 9 0" />
    </>
  ),
};

export default function Icon({ name, size = 20, className }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name]}
    </svg>
  );
}
