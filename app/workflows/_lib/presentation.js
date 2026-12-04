/*
 * MIROIR de lib/presentation.js (membre 1) : libellés de statut et annonces
 * aria-live calculés à chaque réponse, jamais stockés. Utilisé par le backend
 * simulé pour renvoyer exactement les mêmes champs que l'API.
 */

import { MOTIF_MATERIEL_INDISPONIBLE } from "./contrat";

export const LIBELLES_STATUT = {
  ENVOYEE: "Envoyée",
  EN_COURS: "En cours",
  EN_PAUSE: "En pause",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
  ACTIF: "Compte actif",
  DEPART_PROGRAMME: "Départ programmé",
  FERME: "Compte fermé",
};

export const LIBELLES_ETAT_BOITE_MAIL = { ACTIVE: "Active", SUIVIE: "Suivie", FERMEE: "Fermée" };

export function libelleStatut(statut) {
  return statut ? LIBELLES_STATUT[statut] ?? statut : null;
}

/** "2026-12-08" → "8 décembre 2026" */
export function dateLisible(jour) {
  if (!jour) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${jour.slice(0, 10)}T00:00:00Z`),
  );
}

export function motifLisible(motif) {
  if (!motif) return "";
  return motif === MOTIF_MATERIEL_INDISPONIBLE ? "matériel indisponible" : motif;
}

const nomCollaborateur = (d) => [d.collaborateur.prenom, d.collaborateur.nom].filter(Boolean).join(" ");

export function annonceDemande(demande, acteur) {
  const nom = nomCollaborateur(demande);
  const estEmploye = acteur?.role === "EMPLOYE" && demande.utilisateurId === acteur.id;
  const estDemandeur = acteur?.id === demande.demandeurId;
  const laDemande = estEmploye || estDemandeur ? "Votre demande" : `La demande de ${nom}`;
  const leCompte = estEmploye ? "Votre compte" : `Le compte de ${nom}`;

  switch (demande.statut) {
    case "ENVOYEE":
      return `${laDemande} a été envoyée et attend sa prise en charge par l'IT.`;
    case "EN_COURS":
      return `${laDemande} est en cours de traitement par l'IT.`;
    case "EN_PAUSE": {
      let phrase = `${laDemande} est en pause : ${motifLisible(demande.pause?.motif) || "motif non précisé"}`;
      if (demande.pause?.demandeInvestissement) phrase += ", une demande d'achat est lancée";
      return `${phrase}.`;
    }
    case "VALIDEE":
      return `${laDemande} est validée : le compte va être activé.`;
    case "REFUSEE":
      return `${laDemande} est refusée : ${motifLisible(demande.motifRefus)}.`;
    case "ACTIF":
      return demande.recapitulatif ? `${leCompte} est actif. Identifiant : ${demande.recapitulatif.identifiant}.` : `${leCompte} est actif.`;
    case "DEPART_PROGRAMME":
      return `${leCompte} sera fermé le ${dateLisible(demande.depart?.dateFermeture)}.`;
    case "FERME":
      return demande.anonymise ? `${leCompte} est fermé. Les données personnelles ont été supprimées.` : `${leCompte} est fermé.`;
    default:
      return "";
  }
}

export function presenterDemande(demande, acteur) {
  return { ...demande, libelleStatut: libelleStatut(demande.statut), annonce: annonceDemande(demande, acteur) };
}

export function presenterHistorique(entree) {
  return { ...entree, libelleAncienStatut: libelleStatut(entree.ancienStatut), libelleNouveauStatut: libelleStatut(entree.nouveauStatut) };
}

export function annonceBoiteMail(demande) {
  const { suiviPar, suiviBoiteMailJusquau, etatBoiteMail, dateFermeture } = demande.depart;
  const nom = nomCollaborateur(demande);
  switch (etatBoiteMail) {
    case "ACTIVE":
      return `La boîte mail de ${nom} reste active jusqu'à la fermeture du ${dateLisible(dateFermeture)}, puis sera suivie par ${suiviPar.libelle}.`;
    case "SUIVIE":
      return `La boîte mail de ${nom} est suivie par ${suiviPar.libelle} jusqu'au ${dateLisible(suiviBoiteMailJusquau)}.`;
    case "FERMEE":
      return `La boîte mail de ${nom} est fermée.`;
    default:
      return "";
  }
}

export function texteProgression(terminees, total) {
  return terminees > 1 ? `${terminees} étapes terminées sur ${total}` : `${terminees} étape terminée sur ${total}`;
}
