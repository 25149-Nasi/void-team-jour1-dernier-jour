// Textes lisibles pour l'accessibilité (EX-05), calculés au moment de la réponse et JAMAIS stockés :
//  - libelleStatut : le statut en français ("En pause", "Validée"…) ;
//  - annonce : une phrase courte à placer dans une zone aria-live pour les lecteurs d'écran.
// Les phrases s'adaptent à la personne qui lit : "Votre demande…" pour l'employé et le RH qui l'a créée,
// "La demande de Léa Fontaine…" pour les autres.

import { MOTIF_MATERIEL_INDISPONIBLE } from "./constantes.js";

// Statut -> libellé lisible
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

// État de la boîte mail -> libellé lisible
export const LIBELLES_ETAT_BOITE_MAIL = {
  ACTIVE: "Active",
  SUIVIE: "Suivie",
  FERMEE: "Fermée",
};

// Libellé d'un statut (null si pas de statut, ex. ancien statut de la création)
export function libelleStatut(statut) {
  return statut ? LIBELLES_STATUT[statut] ?? statut : null;
}

// "2026-12-08" -> "8 décembre 2026" (plus agréable à entendre avec un lecteur d'écran)
export function dateLisible(jour) {
  if (!jour) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${jour.slice(0, 10)}T00:00:00Z`));
}

// Motif lisible ("MATERIEL_INDISPONIBLE" -> "matériel indisponible", sinon le texte saisi)
function motifLisible(motif) {
  if (!motif) return "";
  return motif === MOTIF_MATERIEL_INDISPONIBLE ? "matériel indisponible" : motif;
}

// Nom affiché du collaborateur (gère l'anonymisation)
function nomCollaborateur(demande) {
  return [demande.collaborateur.prenom, demande.collaborateur.nom].filter(Boolean).join(" ");
}

// Phrase aria-live décrivant l'état de la demande pour l'acteur qui lit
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
      return demande.recapitulatif
        ? `${leCompte} est actif. Identifiant : ${demande.recapitulatif.identifiant}.`
        : `${leCompte} est actif.`;
    case "DEPART_PROGRAMME":
      return `${leCompte} sera fermé le ${dateLisible(demande.depart?.dateFermeture)}.`;
    case "FERME":
      return demande.anonymise
        ? `${leCompte} est fermé. Les données personnelles ont été supprimées.`
        : `${leCompte} est fermé.`;
    default:
      return "";
  }
}

// Demande + libelleStatut + annonce (copie : l'objet stocké n'est pas modifié)
export function presenterDemande(demande, acteur) {
  return { ...demande, libelleStatut: libelleStatut(demande.statut), annonce: annonceDemande(demande, acteur) };
}

// Entrée d'historique + libellés des statuts (pour la frise de suivi)
export function presenterHistorique(entree) {
  return {
    ...entree,
    libelleAncienStatut: libelleStatut(entree.ancienStatut),
    libelleNouveauStatut: libelleStatut(entree.nouveauStatut),
  };
}

// Phrase aria-live sur la boîte mail d'un départ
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

// "1 étape terminée sur 5", "3 étapes terminées sur 5" (singulier pour 0 et 1, comme en français)
export function texteProgression(terminees, total) {
  return terminees > 1 ? `${terminees} étapes terminées sur ${total}` : `${terminees} étape terminée sur ${total}`;
}
