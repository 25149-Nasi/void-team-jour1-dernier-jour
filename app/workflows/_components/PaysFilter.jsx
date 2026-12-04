"use client";

import { paysInfo } from "../_lib/seed";
import { localTime, useNow, utcOffset } from "../_lib/time";
import { useLangue } from "../_lib/i18n";

/**
 * Répartition compacte par pays (remplace la carte des sites) :
 * chaque pays est un bouton bascule qui filtre la liste, avec l'heure locale
 * du site de référence pour les équipes internationales.
 */
// noun : conservé pour compatibilité, le libellé vient du dictionnaire.
export default function PaysFilter({ items, selected, onSelect }) {
  const L = useLangue();
  const { t } = L;
  const now = useNow();
  const pays = [...new Set(items.map((i) => i.pays).filter(Boolean))].sort((a, b) => L.pays(a).localeCompare(L.pays(b), L.lang));
  if (pays.length === 0) return null;
  const pluriel = (n) => t("sites.demandes", n);

  return (
    <div className="pays">
      <h2 className="side-title" id="flow-pays-title">
        {t("sites.parPays")}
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
                  {L.pays(p)}
                  {info && (
                    <small>
                      {L.ville(info.ville)} · {localTime(info.tz, now)} ({utcOffset(info.tz, now)})
                    </small>
                  )}
                </span>
                <span className="pays-count">
                  {pluriel(n)}
                  {bloque && <span className="pays-block">{t("sites.dontBloquee")}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {selected && (
        <button type="button" className="link-btn" onClick={() => onSelect(null)}>
          {t("sites.tousPays")}
        </button>
      )}
    </div>
  );
}
