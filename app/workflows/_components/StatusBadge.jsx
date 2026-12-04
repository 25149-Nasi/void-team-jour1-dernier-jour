"use client";

import { libelleStatut, motifLisible } from "../_lib/presentation";
import { useLangue } from "../_lib/i18n";

/*
 * Statut d'une demande : toujours un mot (libellé de l'API) + un symbole,
 * jamais la couleur seule (EX-05). Orange réservé aux blocages.
 */
const TONS = {
  ENVOYEE: { tone: "flow", glyph: "○" },
  EN_COURS: { tone: "flow", glyph: "◐" },
  EN_PAUSE: { tone: "block", glyph: "❚❚" },
  REFUSEE: { tone: "block", glyph: "✕" },
  VALIDEE: { tone: "done", glyph: "✓" },
  ACTIF: { tone: "done", glyph: "✓" },
  DEPART_PROGRAMME: { tone: "flow", glyph: "↗" },
  FERME: { tone: "muted", glyph: "—" },
};

export { libelleStatut };

/** Libellé affiché : « En pause — matériel indisponible » quand la pause porte un motif. */
export function libelleAffiche(status, libelle, motif) {
  const base = libelle ?? libelleStatut(status);
  return status === "EN_PAUSE" && motif ? `${base} — ${motifLisible(motif)}` : base;
}

/** status / libelle / motif : champs statut, libelleStatut et pause.motif de la Demande (API.md). */
// libelle (texte de l'API) est remplacé par le libellé traduit du code de statut.
export default function StatusBadge({ status, libelle, motif, anonymise = false, className = "" }) {
  const L = useLangue();
  const ton = TONS[status] ?? { tone: "muted", glyph: "•" };
  return (
    <span className={`badge badge-${ton.tone} ${className}`.trim()}>
      <span className="badge-glyph" aria-hidden="true">
        {ton.glyph}
      </span>
      <span className="sr-only">{L.t("commun.statutPrefixe")}</span>
      {L.libelleAffiche(status, motif)}
      {anonymise && L.t("statuts.anonymisees")}
    </span>
  );
}
