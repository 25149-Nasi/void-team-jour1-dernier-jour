"use client";

import Link from "next/link";
import { VIEWS } from "../_lib/views";

// Une ligne d'air continue qui passe par les quatre étapes (x = 125, 375, 625, 875 ; y = 30).
const WAVE =
  "M0 30 C 50 30, 85 30, 125 30 S 250 8, 375 30 S 500 52, 625 30 S 750 8, 875 30 S 960 30, 1000 30";
const STOPS = [12.5, 37.5, 62.5, 87.5];

/**
 * Navigation des workflows : le parcours du jour 1 au dernier jour.
 * La ligne de progression s'anime jusqu'à l'étape active.
 */
export default function FlowRail({ view, counts }) {
  const idx = VIEWS.findIndex((v) => v.id === view);
  const progress = STOPS[Math.max(0, idx)];

  return (
    <nav className="flowrail" aria-label="Parcours collaborateur : choisir un espace">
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
          const state = i < idx ? "is-past" : i === idx ? "is-current" : "is-next";
          return (
            <li key={v.id}>
              <Link href={v.href} className={`rail-node ${state}`} aria-current={i === idx ? "page" : undefined}>
                <span className="node-dot" aria-hidden="true" />
                <span className="node-label">
                  <span className="node-n">{v.n}</span>
                  <b>{v.stage}</b>
                  <small>{v.role}</small>
                </span>
                {count > 0 && (
                  <span className={`node-count ${v.id === "depart" ? "is-block" : ""}`}>
                    {count}
                    <span className="sr-only">{v.id === "depart" ? " rappel(s) de fermeture" : " à traiter"}</span>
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
