"use client";

import { useEffect, useState } from "react";
import { LIBELLES_ROLE, NOMS_DEMO, nomComplet } from "../_lib/contrat";
import { dateLisible, libelleStatut, motifLisible } from "../_lib/presentation";
import { articles, etapesParcours } from "../_lib/parcours";
import { formatDateTime } from "../_lib/dates";
import { SOURCE, rechargerDetail, useDetail, useUtilisateurs } from "../_lib/store";
import { libelleAffiche } from "./StatusBadge";
import Icon from "./Icon";

export const libelleMotif = (motif) => {
  const t = motifLisible(motif);
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

/** Rafraîchissement du suivi avec la vraie API (EX-02). */
export const INTERVALLE_SUIVI_MS = 5000;

/* Trois états seulement, chacun avec un texte ET un symbole (jamais la couleur seule). */
const ETATS = {
  done: { texte: "Terminé", glyphe: "✓" },
  now: { texte: "En cours", glyphe: "◐" },
  todo: { texte: "À venir", glyphe: "○" },
};

function prochaineEtape(d) {
  switch (d.statut) {
    case "ENVOYEE":
      return "Prochaine étape : prise en charge par le support IT.";
    case "EN_COURS":
      return "Prochaine étape : l’IT vérifie chaque article, puis valide, met en pause ou refuse.";
    case "EN_PAUSE":
      return d.pause?.demandeInvestissement
        ? "Prochaine étape : réception du matériel acheté, puis reprise du traitement par l’IT."
        : "Prochaine étape : reprise par l’IT dès que le blocage est levé.";
    case "VALIDEE":
      return "Prochaine étape : activation du compte par l’IT (récapitulatif envoyé au manager, au RH et à l’employé).";
    case "REFUSEE":
      return "Demande close. Le RH peut créer une nouvelle demande si nécessaire.";
    case "ACTIF":
      return "Compte actif. Un départ pourra être programmé par le RH ou le manager.";
    case "DEPART_PROGRAMME":
      return `Prochaine étape : fermeture du compte le ${dateLisible(d.depart?.dateFermeture)}.`;
    case "FERME":
      return "Parcours terminé.";
    default:
      return "";
  }
}

/**
 * Avec la vraie API (NEXT_PUBLIC_FLOW_SOURCE=api) : GET /api/demandes/[id]
 * toutes les 5 secondes tant que le suivi est affiché. Une seule requête à la
 * fois ; l'intervalle est supprimé quand le composant est masqué ou démonté.
 * Avec la simulation locale, rien n'est appelé : la vue se met à jour après
 * chaque action.
 */
function useSuiviPeriodique({ id: acteurId, role }, demandeId) {
  const [derniere, setDerniere] = useState(null);
  useEffect(() => {
    if (SOURCE !== "api" || !demandeId) return undefined;
    const acteur = { id: acteurId, role };
    let enVol = false;
    const minuteur = window.setInterval(async () => {
      if (enVol || document.hidden) return;
      enVol = true;
      try {
        await rechargerDetail(acteur, demandeId);
        setDerniere(new Date());
      } finally {
        enVol = false;
      }
    }, INTERVALLE_SUIVI_MS);
    return () => window.clearInterval(minuteur);
  }, [acteurId, role, demandeId]);
  return derniere;
}

/** Ligne d'historique lisible. */
function Entree({ h, nomActeur }) {
  return (
    <li>
      <time dateTime={h.date}>{formatDateTime(h.date)}</time>
      <div>
        <p>
          <b>
            {h.ancienStatut
              ? `${h.libelleAncienStatut ?? libelleStatut(h.ancienStatut)} → ${h.libelleNouveauStatut ?? libelleStatut(h.nouveauStatut)}`
              : `Création : ${h.libelleNouveauStatut ?? "Envoyée"}`}
          </b>
        </p>
        <p className="hist-by">Par {nomActeur(h.acteurId)}</p>
        {h.motif && <p className="hist-note">Motif : {libelleMotif(h.motif)}</p>}
        {h.articlesIndisponibles?.length > 0 && <p className="hist-note">Matériel indisponible : {articles(h.articlesIndisponibles)}</p>}
        {h.demandeInvestissement && <p className="hist-note">Demande d’investissement envoyée à l’administration</p>}
      </div>
    </li>
  );
}

/**
 * Suivi d'une demande (EX-02), toujours déplié : état actuel en texte,
 * frise d'étapes (Terminé / En cours / À venir), prochaine étape,
 * annonce aria-live et historique complet.
 */
export default function RequestTimeline({ acteur, demande, titreNiveau = 3 }) {
  const utilisateurs = useUtilisateurs() ?? [];
  const detail = useDetail(acteur, demande.id);
  const derniere = useSuiviPeriodique(acteur, demande.id);
  // La réponse détaillée (GET /api/demandes/[id]) fait foi si elle est plus récente.
  const recu = detail?.valeur;
  const d = recu && recu.modifieLe >= demande.modifieLe ? recu : demande;
  const steps = etapesParcours(d);
  const historique = recu?.historique ?? [];
  const H = `h${titreNiveau}`;
  const H2 = `h${Math.min(titreNiveau + 1, 6)}`;
  const bloque = d.statut === "EN_PAUSE" || d.statut === "REFUSEE";

  const nomActeur = (id) => {
    if (id === "systeme") return "le système (automatique)";
    const u = utilisateurs.find((x) => x.id === id);
    if (!u) return NOMS_DEMO[id] ?? id;
    return `${nomComplet(u)} (${LIBELLES_ROLE[u.role] ?? u.role})`;
  };

  return (
    <section className="suivi" aria-label={`Suivi de la demande de ${nomComplet(d.collaborateur)}`}>
      <H className="sub-title">Suivi de la demande</H>
      <p className={`suivi-now ${bloque ? "is-block" : ""}`}>
        <span className="suivi-now-label">Statut actuel :</span> <strong>{libelleAffiche(d.statut, d.libelleStatut, d.pause?.motif)}</strong>
      </p>
      <p className="annonce" aria-live="polite">
        {d.annonce}
      </p>

      <ol className="steps" aria-label="Étapes du parcours">
        {steps.map((s) => (
          <li key={s.label} className={`step step-${s.etat} ${s.bloque ? "is-block" : ""}`} aria-current={s.etat === "now" ? "step" : undefined}>
            <span className="step-dot" aria-hidden="true">
              {s.bloque ? (s.etat === "now" ? "❚❚" : "✕") : ETATS[s.etat].glyphe}
            </span>
            <span className="step-body">
              <span className="step-label">{s.label}</span>
              <span className="step-state">{ETATS[s.etat].texte}</span>
              <span className="step-detail">{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={`next-step ${bloque ? "is-block" : ""}`}>
        <Icon name={bloque ? "alert" : "info"} size={16} />
        <span>{prochaineEtape(d)}</span>
      </p>
      <p className="hint suivi-source">
        {SOURCE === "api"
          ? `Actualisé automatiquement toutes les 5 secondes${derniere ? ` (dernière mise à jour à ${derniere.toLocaleTimeString("fr-FR")})` : ""}.`
          : "Mis à jour immédiatement après chaque action. Données de démonstration simulées dans le navigateur, en attendant le branchement de l’API."}
      </p>

      <H2 className="mini-title">Historique des changements ({historique.length || "…"})</H2>
      {detail?.erreur ? (
        <p className="hint">{detail.erreur}</p>
      ) : !detail ? (
        <p className="hint">Chargement de l’historique…</p>
      ) : (
        <ol className="history" reversed>
          {[...historique].reverse().map((h) => (
            <Entree key={h.id} h={h} nomActeur={nomActeur} />
          ))}
        </ol>
      )}
    </section>
  );
}
