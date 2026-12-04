"use client";

import { LIBELLES_DISPONIBILITE } from "../_lib/contrat";

const GLYPHE = { A_VERIFIER: "?", DISPONIBLE: "✓", INDISPONIBLE: "✕" };

/** Disponibilité d'un article : mot + symbole (jamais la couleur seule). */
export function Dispo({ valeur }) {
  return (
    <span className={`dispo dispo-${valeur.toLowerCase()}`}>
      <span aria-hidden="true">{GLYPHE[valeur]}</span> {LIBELLES_DISPONIBILITE[valeur]}
    </span>
  );
}

/** Besoin matériel d'une demande (lecture). */
export default function MaterielList({ articles }) {
  if (!articles?.length) return <p className="hint">Aucun matériel demandé.</p>;
  return (
    <ul className="materiel-list">
      {articles.map((a) => (
        <li key={a.id}>
          <span>
            {a.quantite} × {a.libelle}
          </span>
          <Dispo valeur={a.disponibilite} />
        </li>
      ))}
    </ul>
  );
}
