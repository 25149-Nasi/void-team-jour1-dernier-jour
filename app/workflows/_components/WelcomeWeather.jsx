"use client";

import { useEffect, useId, useState } from "react";
import { addDays, diffDays, formatDate, todayISO } from "../_lib/dates";
import { utcOffset } from "../_lib/time";

const FORECAST_DAYS = 15; // Open-Meteo : prévision jusqu'à J+15
const cache = new Map();

function describe(code) {
  if (code === 0) return { label: "Ciel dégagé", kind: "clear" };
  if (code <= 3) return { label: "Nuageux", kind: "cloud" };
  if (code === 45 || code === 48) return { label: "Brouillard", kind: "fog" };
  if (code >= 71 && code <= 77) return { label: "Neige", kind: "snow" };
  if (code === 85 || code === 86) return { label: "Averses de neige", kind: "snow" };
  if (code >= 95) return { label: "Orages", kind: "rain" };
  if (code >= 80) return { label: "Averses", kind: "rain" };
  if (code >= 51) return { label: "Pluie", kind: "rain" };
  return { label: "Variable", kind: "cloud" };
}

/** Conseil concret pour préparer l'accueil. */
function tipFor({ kind }, max, min, rain) {
  if (kind === "snow") return "Neige prévue : anticipez des retards et décalez le café d’accueil de 30 minutes.";
  if (kind === "rain" || rain >= 60) return "Pluie probable : prévoyez la visite du site en intérieur et un accueil à l’abri.";
  if (kind === "fog") return "Brouillard : prévenez la nouvelle recrue des conditions de trajet la veille.";
  if (max >= 30) return "Forte chaleur : prévoyez de l’eau et une visite du site en début de matinée.";
  if (min <= 0) return "Gel possible : signalez l’accès au parking et les allées à éviter.";
  return "Météo clémente : la visite du site peut se faire en extérieur.";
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
        Météo du premier jour à {site.city}
      </h3>
      <p className="weather-meta mono">
        {formatDate(date)} · arrivée 9:00 heure locale ({utcOffset(site.tz)})
      </p>

      {state.status === "loading" && (
        <div className="weather-loading">
          <span className="skeleton" aria-hidden="true" />
          <span className="skeleton short" aria-hidden="true" />
          <p className="sr-only">Prévision météo en cours de chargement…</p>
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
                {desc.label} · {state.data.rain} % de risque de pluie
              </p>
              <p className="weather-tip">{tipFor(desc, state.data.max, state.data.min, state.data.rain)}</p>
              <p className="weather-src">Prévision Open-Meteo</p>
            </div>
          );
        })()}

      {state.status === "error" && (
        <p className="weather-fallback">
          Prévision indisponible pour le moment. Pensez à vérifier la météo la veille de l’arrivée pour adapter l’accueil.
        </p>
      )}

      {state.status === "out" && (
        <p className="weather-fallback">
          La prévision sera disponible à partir du {formatDate(addDays(date, -FORECAST_DAYS))}, quinze jours avant l’arrivée.
        </p>
      )}
    </section>
  );
}
