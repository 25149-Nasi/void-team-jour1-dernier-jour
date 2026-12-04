"use client";

import { formaterDate } from "./api";
import Icone from "./Icone";
import { Zone } from "./Zone";

// Le cycle de vie complet du compte, du Jour 1 au Dernier jour.
const PARCOURS = [
  { statut: "ENVOYEE", libelle: "Envoyée" },
  { statut: "EN_COURS", libelle: "En cours" },
  { statut: "VALIDEE", libelle: "Validée" },
  { statut: "ACTIF", libelle: "Compte actif" },
  { statut: "DEPART_PROGRAMME", libelle: "Départ programmé" },
  { statut: "FERME", libelle: "Compte fermé" },
];

// Position de chaque statut dans le parcours (pause et refus restent sur « En cours »).
const POSITION = { ENVOYEE: 0, EN_COURS: 1, EN_PAUSE: 1, REFUSEE: 1, VALIDEE: 2, ACTIF: 3, DEPART_PROGRAMME: 4, FERME: 5 };

const LIBELLES_MOTIF = {
  MATERIEL_INDISPONIBLE: "Matériel indisponible",
};

function libelleMotif(motif) {
  return LIBELLES_MOTIF[motif] ?? motif;
}

function iconeEtape(actuel, fait, enPause, refusee) {
  if (actuel && enPause) return "pause";
  if (actuel && refusee) return "alert";
  return actuel || fait ? "check" : "dot";
}

export default function MesDemandes({ demande }) {
  const position = POSITION[demande.statut] ?? 0;
  const enPause = demande.statut === "EN_PAUSE";
  const refusee = demande.statut === "REFUSEE";
  const historique = demande.historique ?? null;

  return (
    <Zone
      id="zone-demandes"
      titre="Mes demandes"
      actions={
        <span className="onb-chip onb-chip--ok-light">
          <Icone nom={enPause ? "pause" : refusee ? "alert" : "check"} taille={14} />
          {demande.libelleStatut}
        </span>
      }
    >
      <p className="onb-muted">Demande d&apos;arrivée créée le {formaterDate(demande.creeLe)}.</p>
      {demande.annonce && <p className="onb-annonce">{demande.annonce}</p>}

      <h3 className="onb-sous-titre">Parcours de votre compte</h3>
      <ol className="onb-parcours">
        {PARCOURS.map((etape, i) => {
          const fait = i < position;
          const actuel = i === position;
          const etat = actuel ? "étape actuelle" : fait ? "terminée" : "à venir";
          let libelle = etape.libelle;
          if (actuel && enPause) libelle = "En pause";
          if (actuel && refusee) libelle = "Refusée";
          return (
            <li
              key={etape.statut}
              className={`${fait ? "is-done" : ""} ${actuel ? "is-current" : ""}`}
              aria-current={actuel ? "step" : undefined}
            >
              <span className="onb-parcours-marker" aria-hidden="true">
                <Icone nom={iconeEtape(actuel, fait, enPause, refusee)} taille={12} />
              </span>
              <span className="onb-parcours-libelle">{libelle}</span>
              <span className="onb-parcours-etat">{etat}</span>
            </li>
          );
        })}
      </ol>

      <h3 className="onb-sous-titre">Historique des changements</h3>
      {historique === null ? (
        <p className="onb-muted">L&apos;historique n&apos;a pas pu être chargé.</p>
      ) : (
        <ol className="onb-histo">
          {historique.map((h) => (
            <li key={h.id}>
              <time dateTime={h.date} className="onb-mono">{formaterDate(h.date, true)}</time>
              <span>
                {h.libelleAncienStatut ? (
                  <>
                    {h.libelleAncienStatut} <span aria-hidden="true">→</span>
                    <span className="sr-only">devient</span> <strong>{h.libelleNouveauStatut}</strong>
                  </>
                ) : (
                  <strong>{h.libelleNouveauStatut}</strong>
                )}
                {h.acteurId === "systeme" && <> (automatique)</>}
                {h.motif && <span className="onb-histo-motif">Motif : {libelleMotif(h.motif)}</span>}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Zone>
  );
}
