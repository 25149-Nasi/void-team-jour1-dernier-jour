"use client";

// Statuts de l'API (contrat.js). Orange réservé aux blocages : pause, refus, fermeture imminente.
const STATUTS = {
  ENVOYEE: { label: "Envoyée à l’IT", tone: "flow", glyph: "○" },
  EN_COURS: { label: "Prise en charge IT", tone: "flow", glyph: "◐" },
  EN_PAUSE: { label: "Bloquée · en pause", tone: "block", glyph: "❚❚" },
  REFUSEE: { label: "Bloquée · refusée", tone: "block", glyph: "✕" },
  VALIDEE: { label: "Validée · à activer", tone: "flow", glyph: "◑" },
  ACTIF: { label: "Compte actif", tone: "done", glyph: "●" },
  DEPART_PROGRAMME: { label: "Départ programmé", tone: "flow", glyph: "↗" },
  FERME: { label: "Compte fermé", tone: "muted", glyph: "—" },
};

export const libelleStatut = (statut) => STATUTS[statut]?.label ?? statut;

/** imminent : départ programmé dont le rappel J-7 est parti. anonymise : données supprimées. */
export default function StatusBadge({ status, imminent = false, anonymise = false, onDark = false }) {
  let s = STATUTS[status] ?? { label: status, tone: "muted", glyph: "•" };
  if (status === "DEPART_PROGRAMME" && imminent) s = { label: "Fermeture imminente", tone: "block", glyph: "!" };
  if (anonymise) s = { label: "Anonymisée", tone: "muted", glyph: "—" };
  return (
    <span className={`badge badge-${s.tone} ${onDark ? "on-dark" : ""}`}>
      <span className="badge-glyph" aria-hidden="true">
        {s.glyph}
      </span>
      {s.label}
    </span>
  );
}
