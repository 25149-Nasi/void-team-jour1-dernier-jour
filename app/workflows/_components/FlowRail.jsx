"use client";

import Link from "next/link";
import { VIEWS } from "../_lib/views";

// Une ligne d'air continue qui passe par les quatre étapes (x = 125, 375, 625, 875 ; y = 30).
const WAVE = "M0 30 C 50 30, 85 30, 125 30 S 250 8, 375 30 S 500 52, 625 30 S 750 8, 875 30 S 960 30, 1000 30";
const STOPS = [12.5, 37.5, 62.5, 87.5];

/**
 * Navigation des workflows : le parcours du Jour 1 au Dernier jour.
 * La ligne de progression s'anime jusqu'à l'espace actif, indiqué par
 * aria-current et par un texte pour les lecteurs d'écran (pas la couleur seule).
 */
export default function FlowRail({ view, counts = {} }) {
  const idx = VIEWS.findIndex((v) => v.id === view);
  const progress = idx < 0 ? 0 : STOPS[idx];

  return (
    <nav className="flowrail" aria-label="Parcours collaborateur : changer de rôle de démonstration">
      <span className="rail-end rail-start" aria-hidden="true">
        Jour 1
      </span>
      <span className="rail-end rail-finish" aria-hidden="true">
        Dernier jour
      </span>
      <svg className="rail-svg" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="rail-base" d={WAVE} pathLength="100" />
        <path className="rail-progress" d={WAVE} pathLength="100" style={{ strokeDashoffset: 100 - progress }} />
        <path className="rail-air" d={WAVE} pathLength="100" />
      </svg>
      <ol>
        {VIEWS.map((v, i) => {
          const count = counts[v.id] ?? 0;
          const state = idx < 0 ? "is-next" : i < idx ? "is-past" : i === idx ? "is-current" : "is-next";
          return (
            <li key={v.id}>
              <Link href={v.href} className={`rail-node ${state}`} aria-current={i === idx ? "page" : undefined}>
                <span className="node-dot" aria-hidden="true" />
                <span className="node-label">
                  <span className="node-n">{v.n}</span>
                  <b>{v.stage}</b>
                  <small>{v.role}</small>
                  {i === idx && <span className="sr-only"> (rôle actif)</span>}
                </span>
                {count > 0 && (
                  <span className={`node-count ${v.id === "depart" ? "is-block" : ""}`}>
                    {count}
                    <span className="sr-only">{v.id === "depart" ? " fermeture(s) dans les 7 jours" : " à traiter"}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
