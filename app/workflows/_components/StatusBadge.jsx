"use client";

// Orange réservé aux blocages (pause, refus, fermeture imminente).
const STATUS = {
  pending_it: { label: "À vérifier par l’IT", tone: "flow", glyph: "○" },
  paused: { label: "Bloquée · en pause", tone: "block", glyph: "❚❚" },
  rejected: { label: "Bloquée · refusée", tone: "block", glyph: "✕" },
  pending_manager: { label: "Chez le manager", tone: "flow", glyph: "◐" },
  confirmed: { label: "Prête pour le jour J", tone: "done", glyph: "●" },
  planned: { label: "Planifié", tone: "flow", glyph: "○" },
  following: { label: "Délégation active", tone: "flow", glyph: "◐" },
  closing: { label: "Fermeture imminente", tone: "block", glyph: "!" },
  closed: { label: "Compte fermé", tone: "muted", glyph: "—" },
};

export default function StatusBadge({ status, onDark = false }) {
  const s = STATUS[status] ?? { label: status, tone: "muted", glyph: "•" };
  return (
    <span className={`badge badge-${s.tone} ${onDark ? "on-dark" : ""}`}>
      <span className="badge-glyph" aria-hidden="true">
        {s.glyph}
      </span>
      {s.label}
    </span>
  );
}
