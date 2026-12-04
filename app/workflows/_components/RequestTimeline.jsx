"use client";

import { useEffect, useState } from "react";
import { NOMS_DEMO, nomComplet } from "../_lib/contrat";
import { motifLisible } from "../_lib/presentation";
import { articles, etapesParcours } from "../_lib/parcours";
import { SOURCE, rechargerDetail, useDetail, useUtilisateurs } from "../_lib/store";
import { useLangue } from "../_lib/i18n";
import Icon from "./Icon";

export const libelleMotif = (motif) => {
  const t = motifLisible(motif);
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
};

/** Rafraîchissement du suivi avec la vraie API (EX-02). */
export const INTERVALLE_SUIVI_MS = 5000;

/* Trois états seulement, chacun avec un texte (dictionnaire : suivi.etat_*) ET un symbole (jamais la couleur seule). */
const GLYPHES = { done: "✓", now: "◐", todo: "○" };

function prochaineEtape(d, { t, dateLisible }) {
  if (d.statut === "EN_PAUSE" && d.pause?.demandeInvestissement) return t("suivi.prochaine.EN_PAUSE_ACHAT");
  if (d.statut === "DEPART_PROGRAMME") return t("suivi.prochaine.DEPART_PROGRAMME", dateLisible(d.depart?.dateFermeture));
  return d.statut ? t(`suivi.prochaine.${d.statut}`) : "";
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
  const L = useLangue();
  const { t } = L;
  return (
    <li>
      <time dateTime={h.date}>{L.formatDateTime(h.date)}</time>
      <div>
        <p>
          <b>
            {h.ancienStatut
              ? `${L.statut(h.ancienStatut)} → ${L.statut(h.nouveauStatut)}`
              : t("suivi.creation", L.statut(h.nouveauStatut ?? "ENVOYEE"))}
          </b>
        </p>
        <p className="hist-by">{t("suivi.par", nomActeur(h.acteurId))}</p>
        {h.motif && <p className="hist-note">{t("suivi.motif", L.motifMaj(h.motif))}</p>}
        {h.articlesIndisponibles?.length > 0 && <p className="hist-note">{t("suivi.indispo", articles(h.articlesIndisponibles, L))}</p>}
        {h.demandeInvestissement && <p className="hist-note">{t("suivi.investEnvoyee")}</p>}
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
  const L = useLangue();
  const { t } = L;
  const utilisateurs = useUtilisateurs() ?? [];
  const detail = useDetail(acteur, demande.id);
  const derniere = useSuiviPeriodique(acteur, demande.id);
  // La réponse détaillée (GET /api/demandes/[id]) fait foi si elle est plus récente.
  const recu = detail?.valeur;
  const d = recu && recu.modifieLe >= demande.modifieLe ? recu : demande;
  const steps = etapesParcours(d, L);
  const historique = recu?.historique ?? [];
  const H = `h${titreNiveau}`;
  const H2 = `h${Math.min(titreNiveau + 1, 6)}`;
  const bloque = d.statut === "EN_PAUSE" || d.statut === "REFUSEE";

  const nomActeur = (id) => {
    if (id === "systeme") return t("suivi.systeme");
    const u = utilisateurs.find((x) => x.id === id);
    if (!u) return NOMS_DEMO[id] ?? id;
    return `${nomComplet(u)} (${L.role(u.role)})`;
  };

  return (
    <section className="suivi" aria-label={t("suivi.aria", nomComplet(d.collaborateur))}>
      <H className="sub-title">{t("suivi.titre")}</H>
      <p className={`suivi-now ${bloque ? "is-block" : ""}`}>
        <span className="suivi-now-label">{t("suivi.statutActuel")}</span> <strong>{L.libelleAffiche(d.statut, d.pause?.motif)}</strong>
      </p>
      <p className="annonce" aria-live="polite">
        {L.tr(d.annonce)}
      </p>

      <ol className="steps" aria-label={t("suivi.etapesAria")}>
        {steps.map((s) => (
          <li key={s.id} className={`step step-${s.etat} ${s.bloque ? "is-block" : ""}`} aria-current={s.etat === "now" ? "step" : undefined}>
            <span className="step-dot" aria-hidden="true">
              {s.bloque ? (s.etat === "now" ? "❚❚" : "✕") : GLYPHES[s.etat]}
            </span>
            <span className="step-body">
              <span className="step-label">{s.label}</span>
              <span className="step-state">{t(`suivi.etat_${s.etat}`)}</span>
              <span className="step-detail">{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={`next-step ${bloque ? "is-block" : ""}`}>
        <Icon name={bloque ? "alert" : "info"} size={16} />
        <span>{prochaineEtape(d, L)}</span>
      </p>
      <p className="hint suivi-source">
        {SOURCE === "api"
          ? t("suivi.autoApi", derniere ? L.heure(derniere) : null)
          : t("suivi.autoLocal")}
      </p>

      <H2 className="mini-title">{t("suivi.historique", historique.length || "…")}</H2>
      {detail?.erreur ? (
        <p className="hint">{detail.erreur}</p>
      ) : !detail ? (
        <p className="hint">{t("suivi.chargementHisto")}</p>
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
