"use client";

import { paysInfo } from "../_lib/seed";
import { localTime, useNow, utcOffset } from "../_lib/time";

/**
 * Répartition compacte par pays (remplace la carte des sites) :
 * chaque pays est un bouton bascule qui filtre la liste, avec l'heure locale
 * du site de référence pour les équipes internationales.
 */
export default function PaysFilter({ items, selected, onSelect, noun = "demande" }) {
  const now = useNow();
  const pays = [...new Set(items.map((i) => i.pays).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  if (pays.length === 0) return null;
  const pluriel = (n) => `${n} ${noun}${n > 1 ? "s" : ""}`;

  return (
    <div className="pays">
      <h2 className="side-title" id="flow-pays-title">
        Par pays
      </h2>
      <ul className="pays-list" aria-labelledby="flow-pays-title">
        {pays.map((p) => {
          const n = items.filter((i) => i.pays === p).length;
          const bloque = items.some((i) => i.pays === p && i.bloque);
          const info = paysInfo(p);
          const actif = selected === p;
          return (
            <li key={p}>
              <button type="button" className={`pays-btn ${actif ? "is-selected" : ""}`} aria-pressed={actif} onClick={() => onSelect(actif ? null : p)}>
                <span className="pays-name">
                  {p}
                  {info && (
                    <small>
                      {info.ville} · {localTime(info.tz, now)} ({utcOffset(info.tz, now)})
                    </small>
                  )}
                </span>
                <span className="pays-count">
                  {pluriel(n)}
                  {bloque && <span className="pays-block"> · dont bloquée</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {selected && (
        <button type="button" className="link-btn" onClick={() => onSelect(null)}>
          Afficher tous les pays
        </button>
      )}
    </div>
  );
}
