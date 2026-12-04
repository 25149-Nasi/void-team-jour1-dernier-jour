"use client";

import { useId, useState } from "react";
import { LIBELLES_CONSERVATION, MOTIF_MATERIEL_INDISPONIBLE, nomComplet } from "../_lib/contrat";
import { formatDate, formatDateTime } from "../_lib/dates";
import { useDetail, useUtilisateurs } from "../_lib/store";
import { libelleStatut } from "./StatusBadge";
import Icon from "./Icon";

const ETAT_TEXTE = { done: "terminée", current: "en cours", block: "bloquée", locked: "verrouillée" };

export function libelleMotif(motif) {
  return motif === MOTIF_MATERIEL_INDISPONIBLE ? "Matériel indisponible" : motif;
}

function Investissement({ inv }) {
  if (!inv) return null;
  return (
    <span className="invest">
      Demande d’investissement : {inv.quantite} × {inv.materiel}
      {inv.montantEstime !== null && inv.montantEstime !== undefined && ` · ≈ ${inv.montantEstime} €`}
      {inv.justification && ` · ${inv.justification}`}
    </span>
  );
}

/** Étapes du parcours, dérivées du statut de la demande (API). */
function etapes(d, utilisateur, manager) {
  const s = d.statut;
  const rang = { ENVOYEE: 0, EN_COURS: 1, EN_PAUSE: 1, REFUSEE: 1, VALIDEE: 2, ACTIF: 3, DEPART_PROGRAMME: 4, FERME: 5 }[s] ?? 0;
  const refusee = s === "REFUSEE";
  const etat = (i) => (refusee && i > 1 ? "locked" : rang > i ? "done" : rang === i ? "current" : "locked");

  return [
    {
      key: "envoi",
      label: "Demande RH envoyée",
      state: rang > 0 || refusee ? "done" : "current",
      summary: formatDateTime(d.creeLe),
      body: (
        <p>
          {d.collaborateur.poste}
          {d.collaborateur.service && ` · ${d.collaborateur.service}`} · arrivée le {formatDate(d.dateArrivee)} · manager {nomComplet(manager)}.
        </p>
      ),
    },
    {
      key: "it",
      label: "Prise en charge IT",
      state: s === "EN_PAUSE" || refusee ? "block" : rang > 1 ? "done" : rang === 1 ? "current" : "locked",
      lock: "S’ouvre quand l’IT prend la demande en charge.",
      summary: s === "EN_PAUSE" ? "En pause" : refusee ? "Refusée" : rang > 1 ? "Contrôles faits" : "En cours",
      body:
        s === "EN_PAUSE" ? (
          <p className="journey-block">
            <Icon name="pause" size={16} />
            <span>
              <b>Motif de la pause :</b> {libelleMotif(d.pause?.motif)} <Investissement inv={d.pause?.demandeInvestissement} />
            </span>
          </p>
        ) : refusee ? (
          <p className="journey-block">
            <Icon name="x" size={16} />
            <span>
              <b>Motif du refus :</b> {d.motifRefus}
            </span>
          </p>
        ) : (
          <p>Matériel et accès contrôlés par l’équipe IT.</p>
        ),
    },
    {
      key: "validee",
      label: "Validée par l’IT",
      state: etat(2),
      lock: refusee ? "Flux interrompu par le refus." : "S’ouvre quand l’IT valide la demande.",
      summary: rang >= 2 ? "Prête à activer" : "",
      body: <p>Les prérequis sont réunis : il reste à activer le compte.</p>,
    },
    {
      key: "actif",
      label: "Compte activé · récap manager",
      state: etat(3),
      lock: refusee ? "Flux interrompu par le refus." : "S’ouvre quand l’IT active le compte.",
      summary: utilisateur?.identifiant ?? "",
      body: (
        <p>
          Identifiant <span className="mono">{utilisateur?.identifiant ?? "—"}</span> · récapitulatif envoyé à {nomComplet(manager)}.
        </p>
      ),
    },
    {
      key: "depart",
      label: s === "FERME" ? "Compte fermé" : "Départ programmé",
      state: s === "FERME" ? "done" : s === "DEPART_PROGRAMME" ? (d.depart?.rappelEnvoye ? "block" : "current") : "locked",
      lock: refusee ? "Flux interrompu par le refus." : "S’ouvre quand un départ est programmé.",
      summary: d.depart ? `Fermeture ${formatDate(d.depart.dateFermeture)}` : "",
      body: d.depart && (
        <p>
          Conservation {LIBELLES_CONSERVATION[d.depart.conservation]?.label.toLowerCase()} ({d.depart.dureeConservationJours} j) · suppression
          prévue le {formatDate(d.depart.dateSuppressionPrevue)}
          {d.depart.rappelEnvoye && " · rappel J-7 envoyé à l’IT et au manager"}
          {d.anonymise && " · données anonymisées"}.
        </p>
      ),
    },
  ];
}

/** Parcours d'une demande en flux continu + journal (historique de l'API). */
export default function RequestTimeline({ acteur, demande }) {
  const uid = useId();
  const utilisateurs = useUtilisateurs() ?? [];
  const detail = useDetail(acteur, demande.id);
  const parId = (id) => utilisateurs.find((u) => u.id === id);
  const steps = etapes(demande, parId(demande.utilisateurId), parId(demande.managerId));
  const actif = steps.findIndex((st) => st.state === "current" || st.state === "block");
  const atteint = actif === -1 ? steps.reduce((m, st, i) => (st.state === "done" ? i : m), 0) : actif;
  const [ouvertes, setOuvertes] = useState(() => new Set([steps[atteint].key]));

  const basculer = (k) =>
    setOuvertes((o) => {
      const n = new Set(o);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const historique = detail?.demande?.historique ?? [];
  const nomActeur = (id) => (id === "systeme" ? "Système (automatique)" : nomComplet(parId(id)));

  return (
    <>
      <ol
        className={`journey ${steps.some((s) => s.state === "block") ? "is-blocked" : ""}`}
        style={{ "--p": atteint / (steps.length - 1) }}
        aria-label={`Parcours de ${nomComplet(demande.collaborateur)}`}
      >
        <span className="journey-fill" aria-hidden="true" />
        {steps.map((st) => {
          const ouverte = st.state !== "locked" && ouvertes.has(st.key);
          const panneau = `${uid}-${st.key}`;
          return (
            <li key={st.key} className={`jstep jstep-${st.state}`} aria-current={st.state === "current" ? "step" : undefined}>
              <span className="jstep-dot" aria-hidden="true" />
              {st.state === "locked" ? (
                <div className="jstep-head is-locked">
                  <span className="jstep-title">
                    {st.label}
                    <span className="sr-only"> — étape {ETAT_TEXTE.locked}</span>
                  </span>
                  <span className="jstep-lock">{st.lock}</span>
                </div>
              ) : (
                <>
                  <button type="button" className="jstep-head" aria-expanded={ouverte} aria-controls={panneau} onClick={() => basculer(st.key)}>
                    <span className="jstep-title">
                      {st.label}
                      <span className="sr-only"> — étape {ETAT_TEXTE[st.state]}</span>
                    </span>
                    <span className="jstep-summary">{st.summary}</span>
                    <Icon name="chevronRight" size={14} className="jstep-chevron" />
                  </button>
                  <div id={panneau} className="jstep-body" hidden={!ouverte}>
                    {st.body}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <details className="history">
        <summary>Historique des statuts ({historique.length || "…"})</summary>
        {detail?.erreur ? (
          <p className="hint">{detail.erreur}</p>
        ) : (
          <ul>
            {[...historique].reverse().map((h) => (
              <li key={h.id}>
                <time dateTime={h.date}>{formatDateTime(h.date)}</time>
                <span>
                  <b>{h.ancienStatut ? `${libelleStatut(h.ancienStatut)} → ${libelleStatut(h.nouveauStatut)}` : "Demande créée"}</b> ·{" "}
                  {nomActeur(h.acteurId)}
                  {h.motif && <em>« {libelleMotif(h.motif)} »</em>}
                  {h.demandeInvestissement && (
                    <em>
                      Investissement : {h.demandeInvestissement.quantite} × {h.demandeInvestissement.materiel}
                    </em>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </details>
    </>
  );
}
