"use client";

import { useLangue } from "../_lib/i18n";

const GLYPHE = { A_VERIFIER: "?", DISPONIBLE: "✓", INDISPONIBLE: "✕" };

/** Disponibilité d'un article : mot + symbole (jamais la couleur seule). */
export function Dispo({ valeur }) {
  const L = useLangue();
  return (
    <span className={`dispo dispo-${valeur.toLowerCase()}`}>
      <span aria-hidden="true">{GLYPHE[valeur]}</span> {L.dispo(valeur)}
    </span>
  );
}

/** Besoin matériel d'une demande (lecture). */
export default function MaterielList({ articles }) {
  const L = useLangue();
  if (!articles?.length) return <p className="hint">{L.t("commun.aucunMateriel")}</p>;
  return (
    <ul className="materiel-list">
      {articles.map((a) => (
        <li key={a.id}>
          <span>
            {a.quantite} × {L.article(a)}
          </span>
          <Dispo valeur={a.disponibilite} />
        </li>
      ))}
    </ul>
  );
}
