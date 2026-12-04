"use client";

import { SITES, siteById } from "../_lib/seed";
import { localTime, useNow, utcOffset } from "../_lib/time";
import StatusBadge from "./StatusBadge";

const HUB = SITES.find((s) => s.hub);

/** Courbe d'air du site pivot vers un site (coordonnées 0–100). */
function flowPath(to) {
  const mx = (HUB.x + to.x) / 2;
  const my = (HUB.y + to.y) / 2 - Math.abs(to.x - HUB.x) * 0.18 - 4;
  return `M${HUB.x} ${HUB.y} Q ${mx} ${my} ${to.x} ${to.y}`;
}

/**
 * Schéma des sites internationaux (non à l'échelle) sans dépendance.
 * Chaque site est un bouton : il filtre la liste associée.
 */
export default function SiteMap({ items, selected, onSelect, noun = "demande" }) {
  const now = useNow();
  const bySite = (id) => items.filter((r) => r.site === id);
  const current = selected ? siteById(selected) : null;
  const plural = (n) => `${n} ${noun}${n > 1 ? "s" : ""}`;

  return (
    <figure className="sitemap">
      <div className="map-canvas">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="map-svg">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={(i + 1) * 10} y1="0" x2={(i + 1) * 10} y2="100" className="map-grid" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={(i + 1) * 10} x2="100" y2={(i + 1) * 10} className="map-grid" />
          ))}
          {SITES.filter((s) => !s.hub).map((s) => (
            <path
              key={s.id}
              d={flowPath(s)}
              className={`map-flow ${bySite(s.id).length ? "is-active" : ""} ${selected === s.id ? "is-selected" : ""}`}
            />
          ))}
        </svg>

        <ul className="map-nodes" aria-label="Sites">
          {SITES.map((s) => {
            const n = bySite(s.id).length;
            const blocked = bySite(s.id).some((r) => r.status === "EN_PAUSE" || r.status === "REFUSEE");
            const isSel = selected === s.id;
            return (
              <li key={s.id} style={{ left: `${s.x}%`, top: `${s.y}%` }} className={s.x > 70 ? "label-left" : ""}>
                <button
                  type="button"
                  className={`map-node ${n ? "has-items" : ""} ${blocked ? "is-block" : ""} ${isSel ? "is-selected" : ""}`}
                  aria-pressed={isSel}
                  aria-label={`${s.city}, ${s.country} : ${plural(n)}${blocked ? ", dont une bloquée" : ""}. ${localTime(
                    s.tz,
                    now,
                  )} heure locale, ${utcOffset(s.tz, now)}.`}
                  onClick={() => onSelect(isSel ? null : s.id)}
                >
                  <span className="node-pin" aria-hidden="true">
                    {n || ""}
                  </span>
                  <span className="node-city" aria-hidden="true">
                    {s.city}
                    <small>{localTime(s.tz, now)}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <figcaption className="map-caption">
        {current ? (
          <div className="map-detail">
            <p className="map-detail-head">
              <b>
                {current.city}
                <span>, {current.country}</span>
              </b>
              <span className="mono">
                {localTime(current.tz, now)} · {utcOffset(current.tz, now)}
              </span>
            </p>
            <p className="map-tz mono">{current.tz}</p>
            {bySite(current.id).length === 0 ? (
              <p className="map-empty">Aucune {noun} sur ce site.</p>
            ) : (
              <ul className="map-list">
                {bySite(current.id).map((r) => (
                  <li key={r.id}>
                    <span>{r.name}</span>
                    {r.status && <StatusBadge status={r.status} onDark />}
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="link-btn" onClick={() => onSelect(null)}>
              Voir tous les sites
            </button>
          </div>
        ) : (
          <p className="map-hint">
            Schéma non à l’échelle · sites de démonstration. Choisissez un site pour filtrer la liste et voir son heure locale.
          </p>
        )}
      </figcaption>
    </figure>
  );
}
