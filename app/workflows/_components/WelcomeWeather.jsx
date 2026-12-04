"use client";

import { useEffect, useId, useState } from "react";
import { addDays, diffDays, todayISO } from "../_lib/dates";
import { useLangue } from "../_lib/i18n";
import { utcOffset } from "../_lib/time";

const FORECAST_DAYS = 15; // Open-Meteo : prévision jusqu'à J+15
const cache = new Map();

/** label : clé du dictionnaire (meteo.*). */
function describe(code) {
  if (code === 0) return { label: "clear", kind: "clear" };
  if (code <= 3) return { label: "cloud", kind: "cloud" };
  if (code === 45 || code === 48) return { label: "fog", kind: "fog" };
  if (code >= 71 && code <= 77) return { label: "snow", kind: "snow" };
  if (code === 85 || code === 86) return { label: "snowShowers", kind: "snow" };
  if (code >= 95) return { label: "storm", kind: "rain" };
  if (code >= 80) return { label: "showers", kind: "rain" };
  if (code >= 51) return { label: "rain", kind: "rain" };
  return { label: "variable", kind: "cloud" };
}

/** Conseil concret pour préparer l'accueil (clé du dictionnaire meteo.*). */
function tipFor({ kind }, max, min, rain) {
  if (kind === "snow") return "tipSnow";
  if (kind === "rain" || rain >= 60) return "tipRain";
  if (kind === "fog") return "tipFog";
  if (max >= 30) return "tipHot";
  if (min <= 0) return "tipCold";
  return "tipOk";
}

async function fetchForecast(site, date, signal) {
  const key = `${site.id}:${date}`;
  if (cache.has(key)) return cache.get(key);
  const params = new URLSearchParams({
    latitude: site.lat,
    longitude: site.lon,
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: site.tz,
    start_date: date,
    end_date: date,
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const d = json.daily;
  const data = {
    code: d.weather_code[0],
    max: Math.round(d.temperature_2m_max[0]),
    min: Math.round(d.temperature_2m_min[0]),
    rain: d.precipitation_probability_max?.[0] ?? 0,
  };
  cache.set(key, data);
  return data;
}

/**
 * Prévision du premier jour sur le site d'arrivée.
 * Rendue avec key={site+date} par le parent : l'état repart de zéro à chaque changement.
 */
export default function WelcomeWeather({ site, date }) {
  const titreId = useId();
  const L = useLangue();
  const { t } = L;
  const daysAhead = diffDays(todayISO(), date);
  const inRange = daysAhead >= 0 && daysAhead <= FORECAST_DAYS;
  const [state, setState] = useState(() => {
    const cached = cache.get(`${site.id}:${date}`);
    return cached ? { status: "ok", data: cached } : { status: inRange ? "loading" : "out" };
  });

  useEffect(() => {
    if (!inRange || state.status === "ok") return;
    let cancelled = false;
    const ctrl = new AbortController();
    // Délai dépassé → abort → erreur affichée (repli). Démontage → abort silencieux.
    const timer = window.setTimeout(() => ctrl.abort(), 7000);
    fetchForecast(site, date, ctrl.signal)
      .then((data) => !cancelled && setState({ status: "ok", data }))
      .catch(() => !cancelled && setState({ status: "error" }))
      .finally(() => window.clearTimeout(timer));
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (daysAhead < 0) return null;

  return (
    <section className="weather" aria-labelledby={titreId} aria-busy={state.status === "loading"}>
      <h3 id={titreId} className="sub-title">
        {t("meteo.titre", L.ville(site.city))}
      </h3>
      <p className="weather-meta mono">
        {t("meteo.meta", L.formatDate(date), utcOffset(site.tz))}
      </p>

      {state.status === "loading" && (
        <div className="weather-loading">
          <span className="skeleton" aria-hidden="true" />
          <span className="skeleton short" aria-hidden="true" />
          <p className="sr-only">{t("meteo.chargement")}</p>
        </div>
      )}

      {state.status === "ok" &&
        (() => {
          const desc = describe(state.data.code);
          return (
            <div className="weather-body">
              <p className="weather-temp">
                {state.data.max}°<span>/ {state.data.min}°</span>
              </p>
              <p className="weather-desc">
                {t(`meteo.${desc.label}`)} · {t("meteo.pluie", state.data.rain)}
              </p>
              <p className="weather-tip">{t(`meteo.${tipFor(desc, state.data.max, state.data.min, state.data.rain)}`)}</p>
              <p className="weather-src">{t("meteo.source")}</p>
            </div>
          );
        })()}

      {state.status === "error" && (
        <p className="weather-fallback">
          {t("meteo.indispo")}
        </p>
      )}

      {state.status === "out" && (
        <p className="weather-fallback">
          {t("meteo.plusTard", L.formatDate(addDays(date, -FORECAST_DAYS)))}
        </p>
      )}
    </section>
  );
}
