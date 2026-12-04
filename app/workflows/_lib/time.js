import { useEffect, useState } from "react";

const timeFormatters = new Map();

export function localTime(tz, date = new Date()) {
  if (!timeFormatters.has(tz)) {
    timeFormatters.set(tz, new Intl.DateTimeFormat("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }));
  }
  return timeFormatters.get(tz).format(date);
}

/** « UTC+5:30 », « UTC+1 », « UTC » */
export function utcOffset(tz, date = new Date()) {
  try {
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "shortOffset" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName")?.value;
    return (part ?? "GMT").replace("GMT", "UTC");
  } catch {
    return "";
  }
}

/** Horloge partagée, rafraîchie toutes les 30 s. */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
