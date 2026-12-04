"use client";

import { PAYS, paysInfo } from "../_lib/seed";
import { localTime, useNow, utcOffset } from "../_lib/time";
import StatusBadge from "./StatusBadge";

const HUB = PAYS.find((p) => p.hub);

/** Courbe d'air du site pivot vers un site (coordonnées 0–100). */
function flowPath(to) {
  const mx = (HUB.x + to.x) / 2;
  const my = (HUB.y + to.y) / 2 - Math.abs(to.x - HUB.x) * 0.18 - 4;
  return `M${HUB.x} ${HUB.y} Q ${mx} ${my} ${to.x} ${to.y}`;
}

/**
 * Schéma des sites internationaux (non à l'échelle), sans dépendance.
 * Chaque site est un bouton bascule (aria-pressed) qui filtre la liste par pays ;
 * son nom accessible donne le nombre de demandes, le blocage éventuel et l'heure locale.
 * items : [{ pays, bloque, nom?, statut?, motif? }]
 */
export default function SiteMap({ items, selected, onSelect, noun = "demande" }) {
  const now = useNow();
  const duPays = (p) => items.filter((i) => i.pays === p);
  const pluriel = (n) => `${n} ${noun}${n > 1 ? "s" : ""}`;
  const info = selected ? paysInfo(selected) : null;
  // Pays saisis hors liste (texte libre côté API) : boutons de repli sous le schéma.
  const autres = [...new Set(items.map((i) => i.pays).filter((p) => p && !paysInfo(p)))].sort((a, b) => a.localeCompare(b, "fr"));

  return (
    <figure className="sitemap">
      <h2 className="sr-only" id="flow-sites-title">
        Demandes par site
      </h2>
      <div className="map-canvas">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="map-svg">
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`v${i}`} x1={(i + 1) * 10} y1="0" x2={(i + 1) * 10} y2="100" className="map-grid" />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`h${i}`} x1="0" y1={(i + 1) * 10} x2="100" y2={(i + 1) * 10} className="map-grid" />
          ))}
          {PAYS.filter((p) => !p.hub).map((p) => (
            <path key={p.nom} d={flowPath(p)} className={`map-flow ${duPays(p.nom).length ? "is-active" : ""} ${selected === p.nom ? "is-selected" : ""}`} />
          ))}
        </svg>

        <ul className="map-nodes" aria-labelledby="flow-sites-title">
          {PAYS.map((p) => {
            const n = duPays(p.nom).length;
            const bloque = duPays(p.nom).some((i) => i.bloque);
            const actif = selected === p.nom;
            return (
              <li key={p.nom} style={{ left: `${p.x}%`, top: `${p.y}%` }} className={p.x > 70 ? "label-left" : ""}>
                <button
                  type="button"
                  className={`map-node ${n ? "has-items" : ""} ${bloque ? "is-block" : ""} ${actif ? "is-selected" : ""}`}
                  aria-pressed={actif}
                  aria-label={`${p.nom}, site de ${p.ville} : ${pluriel(n)}${bloque ? ", dont une bloquée" : ""}. ${localTime(p.tz, now)} heure locale, ${utcOffset(p.tz, now)}.`}
                  onClick={() => onSelect(actif ? null : p.nom)}
                >
                  <span className="node-pin" aria-hidden="true">
                    {n || ""}
                  </span>
                  <span className="node-city" aria-hidden="true">
                    {p.ville}
                    <small>{localTime(p.tz, now)}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {autres.length > 0 && (
        <ul className="map-others" aria-label="Autres pays">
          {autres.map((p) => (
            <li key={p}>
              <button type="button" className={`map-other ${selected === p ? "is-selected" : ""}`} aria-pressed={selected === p} onClick={() => onSelect(selected === p ? null : p)}>
                {p} · {pluriel(duPays(p).length)}
              </button>
            </li>
          ))}
        </ul>
      )}

      <figcaption className="map-caption">
        {selected ? (
          <div className="map-detail">
            <p className="map-detail-head">
              <b>
                {info ? info.ville : selected}
                {info && <span>, {selected}</span>}
              </b>
              {info && (
                <span className="mono">
                  {localTime(info.tz, now)} · {utcOffset(info.tz, now)}
                </span>
              )}
            </p>
            {info && <p className="map-tz mono">{info.tz}</p>}
            {duPays(selected).length === 0 ? (
              <p className="map-empty">Aucune {noun} dans ce pays.</p>
            ) : (
              <ul className="map-list">
                {duPays(selected)
                  .filter((i) => i.nom)
                  .map((i, k) => (
                    <li key={`${i.nom}-${k}`}>
                      <span>{i.nom}</span>
                      {i.statut && <StatusBadge status={i.statut} motif={i.motif} />}
                    </li>
                  ))}
              </ul>
            )}
            <button type="button" className="link-btn" onClick={() => onSelect(null)}>
              Voir tous les sites
            </button>
          </div>
        ) : (
          <p className="map-hint">Schéma non à l’échelle · sites de démonstration. Choisissez un site pour filtrer la liste et voir son heure locale.</p>
        )}
      </figcaption>
    </figure>
  );
}
