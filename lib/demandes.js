// Modèle "Demande" : création, lecture, changement de statut (avec historique et notifications)
// et traitement automatique des échéances (rappel, fermeture, anonymisation).

import { lireDb, modifierDb, nouvelId } from "./db.js";
import { exigerRole } from "./auth.js";
import { ErreurMetier } from "./erreurs.js";
import { ajouterNotification } from "./notifications.js";
import { genererIdentifiant } from "./utilisateurs.js";
import {
  ACTEUR_SYSTEME,
  CONSERVATION,
  CONSERVATION_PAR_DEFAUT,
  JOURS_RAPPEL_AVANT_FERMETURE,
  MOTIF_MATERIEL_INDISPONIBLE,
  ROLES_PAR_STATUT_CIBLE,
  STATUTS,
  STATUTS_AVEC_MOTIF,
  TEXTE_ANONYMISE,
  TRANSITIONS,
} from "./constantes.js";

/* ---------- Outils de dates (jours au format "AAAA-MM-JJ", en UTC) ---------- */

// Renvoie le jour "AAAA-MM-JJ" d'une date
export function jourISO(date = new Date()) {
  return new Date(date).toISOString().slice(0, 10);
}

// Vérifie qu'une chaîne est un jour valide "AAAA-MM-JJ"
function estJourValide(texte) {
  return typeof texte === "string" && /^\d{4}-\d{2}-\d{2}$/.test(texte) && jourISO(`${texte}T00:00:00Z`) === texte;
}

// Ajoute (ou retire) un nombre de jours à un jour "AAAA-MM-JJ"
export function ajouterJours(jour, nombre) {
  const date = new Date(`${jour}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + nombre);
  return jourISO(date);
}

/* ---------- Visibilité ---------- */

// Un acteur peut-il voir cette demande ?
function peutVoir(acteur, demande) {
  switch (acteur.role) {
    case "ADMIN":
    case "RH":
    case "IT":
      return true;
    case "MANAGER":
      return demande.managerId === acteur.id; // seulement son équipe
    case "EMPLOYE":
      return demande.utilisateurId === acteur.id; // seulement sa propre demande
    default:
      return false;
  }
}

// Cherche une demande visible par l'acteur, sinon erreur 404
function trouverDemande(db, demandeId, acteur) {
  const demande = db.demandes.find((d) => d.id === demandeId);
  if (!demande || (acteur.role !== "SYSTEME" && !peutVoir(acteur, demande))) {
    throw new ErreurMetier("Demande introuvable", 404);
  }
  return demande;
}

/* ---------- Lecture ---------- */

// Liste les demandes visibles par l'acteur, les plus récentes d'abord.
// Filtre optionnel par statut.
export async function listerDemandes(acteur, { statut } = {}) {
  const db = await lireDb();
  return db.demandes
    .filter((d) => peutVoir(acteur, d))
    .filter((d) => !statut || d.statut === statut)
    .sort((a, b) => b.creeLe.localeCompare(a.creeLe));
}

// Renvoie une demande avec son historique (du plus ancien au plus récent).
export async function obtenirDemande(demandeId, acteur) {
  const db = await lireDb();
  const demande = trouverDemande(db, demandeId, acteur);
  const historique = db.historique
    .filter((h) => h.demandeId === demandeId)
    .sort((a, b) => a.date.localeCompare(b.date));
  return { ...demande, historique };
}

// Journal global de tous les changements de statut (ADMIN uniquement).
export async function listerHistorique(acteur) {
  exigerRole(acteur, []);
  const db = await lireDb();
  return [...db.historique].sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- Création ---------- */

// Crée une demande d'arrivée (RH ou ADMIN). Statut initial : ENVOYEE.
// donnees = { collaborateur: { nom, prenom, email, poste, service }, managerId, dateArrivee }
export async function creerDemande(donnees, acteur) {
  exigerRole(acteur, ["RH"]);
  const { collaborateur = {}, managerId, dateArrivee } = donnees ?? {};

  // Validation des champs
  for (const champ of ["nom", "prenom", "email", "poste"]) {
    if (!collaborateur[champ] || !String(collaborateur[champ]).trim()) {
      throw new ErreurMetier(`Champ obligatoire manquant : collaborateur.${champ}`);
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(collaborateur.email)) {
    throw new ErreurMetier("Email du collaborateur invalide");
  }
  if (!estJourValide(dateArrivee)) {
    throw new ErreurMetier("dateArrivee obligatoire au format AAAA-MM-JJ");
  }

  return modifierDb((db) => {
    const manager = db.utilisateurs.find((u) => u.id === managerId && u.role === "MANAGER" && u.actif);
    if (!manager) throw new ErreurMetier("managerId doit désigner un MANAGER actif");

    const maintenant = new Date().toISOString();
    const demande = {
      id: nouvelId(),
      collaborateur: {
        nom: collaborateur.nom.trim(),
        prenom: collaborateur.prenom.trim(),
        email: collaborateur.email.trim().toLowerCase(),
        poste: collaborateur.poste.trim(),
        service: collaborateur.service?.trim() ?? "",
      },
      utilisateurId: null, // rempli à l'activation du compte
      demandeurId: acteur.id,
      managerId,
      dateArrivee,
      statut: "ENVOYEE",
      pause: null,
      motifRefus: null,
      depart: null,
      anonymise: false,
      creeLe: maintenant,
      modifieLe: maintenant,
    };
    db.demandes.push(demande);

    // Première entrée d'historique : création (pas d'ancien statut)
    ajouterHistorique(db, { demandeId: demande.id, acteurId: acteur.id, ancienStatut: null, nouveauStatut: "ENVOYEE" });

    const nomComplet = `${demande.collaborateur.prenom} ${demande.collaborateur.nom}`;
    ajouterNotification(db, {
      destinataireRole: "IT",
      demandeId: demande.id,
      type: "NOUVELLE_DEMANDE",
      message: `Nouvelle demande d'arrivée : ${nomComplet} (${demande.collaborateur.poste}) le ${dateArrivee}`,
    });
    ajouterNotification(db, {
      destinataireId: managerId,
      demandeId: demande.id,
      type: "NOUVELLE_DEMANDE",
      message: `Arrivée prévue dans votre équipe : ${nomComplet} le ${dateArrivee}`,
    });

    return demande;
  });
}

/* ---------- Historique ---------- */

// Ajoute une entrée d'historique (jamais modifiée ensuite)
function ajouterHistorique(db, { demandeId, acteurId, ancienStatut, nouveauStatut, motif = null, demandeInvestissement = null }) {
  const entree = {
    id: nouvelId(),
    demandeId,
    acteurId,
    date: new Date().toISOString(),
    ancienStatut,
    nouveauStatut,
    motif,
    demandeInvestissement,
  };
  db.historique.push(entree);
  return entree;
}

/* ---------- Changement de statut ---------- */

// Change le statut d'une demande.
//   acteur  : { id, role } (renvoyé par lireActeur, ou ACTEUR_SYSTEME)
//   options : { motif, demandeInvestissement, dateFermeture, conservation }
// Vérifie le rôle, la transition et les champs obligatoires, puis met à jour la demande,
// écrit l'historique et crée les notifications, le tout en une seule écriture.
export async function changerStatut(demandeId, nouveauStatut, acteur, options = {}) {
  return modifierDb((db) => appliquerChangementStatut(db, demandeId, nouveauStatut, acteur, options));
}

// Version interne qui travaille sur une base déjà chargée (utilisée aussi par traiterEcheances).
function appliquerChangementStatut(db, demandeId, nouveauStatut, acteur, options = {}, maintenant = new Date()) {
  if (!STATUTS.includes(nouveauStatut)) {
    throw new ErreurMetier(`Statut inconnu : ${nouveauStatut}`);
  }
  const demande = trouverDemande(db, demandeId, acteur);
  const ancienStatut = demande.statut;

  // 1. Droits : le rôle peut-il faire passer une demande vers ce statut ?
  verifierDroit(acteur, demande, nouveauStatut);

  // 2. Transition autorisée ?
  if (!TRANSITIONS[ancienStatut].includes(nouveauStatut)) {
    throw new ErreurMetier(`Transition interdite : ${ancienStatut} → ${nouveauStatut}`, 409);
  }

  // 3. Motif obligatoire pour la pause et le refus
  const motif = typeof options.motif === "string" ? options.motif.trim() : "";
  if (STATUTS_AVEC_MOTIF.includes(nouveauStatut) && !motif) {
    throw new ErreurMetier(`Un motif est obligatoire pour passer en ${nouveauStatut}`);
  }

  // 4. Effets propres à chaque statut
  let demandeInvestissement = null;
  switch (nouveauStatut) {
    case "EN_PAUSE":
      if (motif === MOTIF_MATERIEL_INDISPONIBLE) {
        demandeInvestissement = validerDemandeInvestissement(options.demandeInvestissement);
      }
      demande.pause = { motif, depuis: maintenant.toISOString(), demandeInvestissement };
      break;

    case "EN_COURS":
      demande.pause = null; // reprise : on efface la pause (elle reste dans l'historique)
      break;

    case "REFUSEE":
      demande.motifRefus = motif;
      break;

    case "ACTIF":
      activerCompte(db, demande);
      break;

    case "DEPART_PROGRAMME":
      demande.depart = preparerDepart(options, acteur, maintenant);
      break;

    case "FERME":
      fermerCompte(db, demande, maintenant);
      break;
  }

  demande.statut = nouveauStatut;
  demande.modifieLe = maintenant.toISOString();

  // 5. Historique
  const entree = ajouterHistorique(db, {
    demandeId,
    acteurId: acteur.id,
    ancienStatut,
    nouveauStatut,
    motif: motif || null,
    demandeInvestissement,
  });

  // 6. Notifications
  notifierChangement(db, demande, ancienStatut, acteur, motif);

  return { demande, historique: entree };
}

// Vérifie que l'acteur a le droit de faire passer la demande vers `statutCible`.
function verifierDroit(acteur, demande, statutCible) {
  if (acteur.role === "ADMIN") return;
  const rolesAutorises = ROLES_PAR_STATUT_CIBLE[statutCible] ?? [];
  if (!rolesAutorises.includes(acteur.role)) {
    throw new ErreurMetier(`Le rôle ${acteur.role} ne peut pas passer une demande en ${statutCible}`, 403);
  }
  // Le manager ne peut agir que sur les membres de son équipe
  if (acteur.role === "MANAGER" && demande.managerId !== acteur.id) {
    throw new ErreurMetier("Ce collaborateur ne fait pas partie de votre équipe", 403);
  }
}

// Vérifie la demande d'investissement liée à une pause MATERIEL_INDISPONIBLE.
function validerDemandeInvestissement(donnees) {
  if (!donnees || typeof donnees !== "object") {
    throw new ErreurMetier("demandeInvestissement obligatoire pour le motif MATERIEL_INDISPONIBLE");
  }
  const materiel = typeof donnees.materiel === "string" ? donnees.materiel.trim() : "";
  if (!materiel) throw new ErreurMetier("demandeInvestissement.materiel est obligatoire");

  const quantite = donnees.quantite === undefined ? 1 : Number(donnees.quantite);
  if (!Number.isInteger(quantite) || quantite < 1) {
    throw new ErreurMetier("demandeInvestissement.quantite doit être un entier ≥ 1");
  }
  const montantEstime = donnees.montantEstime === undefined || donnees.montantEstime === null ? null : Number(donnees.montantEstime);
  if (montantEstime !== null && (!Number.isFinite(montantEstime) || montantEstime < 0)) {
    throw new ErreurMetier("demandeInvestissement.montantEstime doit être un nombre ≥ 0");
  }
  return {
    materiel,
    quantite,
    montantEstime,
    justification: typeof donnees.justification === "string" ? donnees.justification.trim() : "",
  };
}

// Activation : crée le compte Utilisateur (rôle EMPLOYE) du collaborateur.
function activerCompte(db, demande) {
  const { nom, prenom, email } = demande.collaborateur;
  if (db.utilisateurs.some((u) => u.email === email && u.actif)) {
    throw new ErreurMetier(`Un compte actif utilise déjà l'email ${email}`, 409);
  }
  const utilisateur = {
    id: nouvelId(),
    nom,
    prenom,
    email,
    identifiant: genererIdentifiant(db, prenom, nom),
    role: "EMPLOYE",
    managerId: demande.managerId,
    actif: true,
  };
  db.utilisateurs.push(utilisateur);
  demande.utilisateurId = utilisateur.id;
}

// Départ : vérifie la date de fermeture et calcule la date de suppression des données.
function preparerDepart(options, acteur, maintenant) {
  const { dateFermeture } = options;
  const conservation = options.conservation ?? CONSERVATION_PAR_DEFAUT;

  if (!estJourValide(dateFermeture)) {
    throw new ErreurMetier("dateFermeture obligatoire au format AAAA-MM-JJ");
  }
  if (dateFermeture < jourISO(maintenant)) {
    throw new ErreurMetier("dateFermeture ne peut pas être dans le passé");
  }
  if (!(conservation in CONSERVATION)) {
    throw new ErreurMetier(`conservation doit valoir ${Object.keys(CONSERVATION).join(" ou ")}`);
  }

  const dateSuppressionPrevue = ajouterJours(dateFermeture, CONSERVATION[conservation]);
  return {
    dateFermeture,
    conservation,
    dureeConservationJours: CONSERVATION[conservation],
    dateSuppressionPrevue,
    programmePar: acteur.id,
    rappelEnvoye: false,
    compteDesactiveLe: null,
    boiteMailSuivieJusquau: dateSuppressionPrevue, // la boîte mail reste suivie pendant la conservation
  };
}

// Fermeture : désactive le compte. La boîte mail reste suivie jusqu'à dateSuppressionPrevue.
function fermerCompte(db, demande, maintenant) {
  const utilisateur = db.utilisateurs.find((u) => u.id === demande.utilisateurId);
  if (utilisateur) utilisateur.actif = false;
  if (demande.depart) demande.depart.compteDesactiveLe = maintenant.toISOString();
}

// Notifications envoyées après un changement de statut.
function notifierChangement(db, demande, ancienStatut, acteur, motif) {
  const { prenom, nom, poste, service, email } = demande.collaborateur;
  const nomComplet = `${prenom} ${nom}`;
  let message = `Demande de ${nomComplet} : ${ancienStatut} → ${demande.statut}`;
  if (motif) message += ` (motif : ${motif})`;

  // Personnes concernées : demandeur (RH), manager, collaborateur (s'il a un compte), sauf l'auteur du changement
  const destinataires = new Set([demande.demandeurId, demande.managerId, demande.utilisateurId]);
  destinataires.delete(acteur.id);
  destinataires.delete(null);
  for (const destinataireId of destinataires) {
    ajouterNotification(db, { destinataireId, demandeId: demande.id, type: "CHANGEMENT_STATUT", message });
  }

  // Demande d'investissement : prévenir les administrateurs
  if (demande.statut === "EN_PAUSE" && demande.pause?.demandeInvestissement) {
    const inv = demande.pause.demandeInvestissement;
    ajouterNotification(db, {
      destinataireRole: "ADMIN",
      demandeId: demande.id,
      type: "DEMANDE_INVESTISSEMENT",
      message: `Matériel indisponible pour ${nomComplet} : ${inv.quantite} × ${inv.materiel}` +
        (inv.montantEstime !== null ? ` (≈ ${inv.montantEstime} €)` : ""),
    });
  }

  // Activation : récapitulatif envoyé au manager
  if (demande.statut === "ACTIF") {
    const utilisateur = db.utilisateurs.find((u) => u.id === demande.utilisateurId);
    ajouterNotification(db, {
      destinataireId: demande.managerId,
      demandeId: demande.id,
      type: "RECAPITULATIF",
      message: `Compte activé pour ${nomComplet} — poste : ${poste}` + (service ? `, service : ${service}` : "") +
        `, arrivée : ${demande.dateArrivee}, identifiant : ${utilisateur?.identifiant}, email : ${email}`,
    });
  }
}

/* ---------- Échéances automatiques ---------- */

// Traite les échéances de toutes les demandes à la date `maintenant` :
//  - rappel à l'IT et au manager 7 jours avant la fermeture ;
//  - passage en FERME (compte désactivé) à la date de fermeture ;
//  - anonymisation à la date de suppression prévue.
// Peut être appelée autant de fois qu'on veut : chaque action n'est faite qu'une fois.
export async function traiterEcheances(maintenant = new Date()) {
  const aujourdHui = jourISO(maintenant);
  return modifierDb((db) => {
    const bilan = { rappels: 0, fermetures: 0, anonymisations: 0 };

    for (const demande of db.demandes) {
      const depart = demande.depart;
      if (!depart) continue;

      // Rappel 7 jours avant la fermeture
      if (
        demande.statut === "DEPART_PROGRAMME" &&
        !depart.rappelEnvoye &&
        aujourdHui >= ajouterJours(depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE) &&
        aujourdHui < depart.dateFermeture
      ) {
        envoyerRappelFermeture(db, demande);
        bilan.rappels++;
      }

      // Fermeture à la date prévue
      if (demande.statut === "DEPART_PROGRAMME" && aujourdHui >= depart.dateFermeture) {
        appliquerChangementStatut(db, demande.id, "FERME", ACTEUR_SYSTEME, { motif: "Fermeture automatique à la date prévue" }, maintenant);
        bilan.fermetures++;
      }

      // Anonymisation à la fin de la conservation
      if (demande.statut === "FERME" && !demande.anonymise && aujourdHui >= depart.dateSuppressionPrevue) {
        anonymiser(db, demande, maintenant);
        bilan.anonymisations++;
      }
    }
    return bilan;
  });
}

// Envoie le rappel de fermeture à l'IT (tout le rôle) et au manager de la demande.
function envoyerRappelFermeture(db, demande) {
  const { prenom, nom } = demande.collaborateur;
  const message = `Rappel : fermeture du compte de ${prenom} ${nom} le ${demande.depart.dateFermeture}`;
  const notifications = [
    ajouterNotification(db, { destinataireRole: "IT", demandeId: demande.id, type: "RAPPEL_FERMETURE", message }),
    ajouterNotification(db, { destinataireId: demande.managerId, demandeId: demande.id, type: "RAPPEL_FERMETURE", message }),
  ];
  demande.depart.rappelEnvoye = true;
  return notifications;
}

// DÉMO JURY : déclenche tout de suite le rappel J-7 pour une demande au statut DEPART_PROGRAMME,
// sans attendre la date (et même si le rappel a déjà été envoyé).
// Sans demandeId, on prend la demande en départ programmé dont la fermeture est la plus proche.
export async function simulerRappelJ7(demandeId) {
  return modifierDb((db) => {
    let demande;
    if (demandeId) {
      demande = db.demandes.find((d) => d.id === demandeId);
      if (!demande) throw new ErreurMetier("Demande introuvable", 404);
      if (demande.statut !== "DEPART_PROGRAMME") {
        throw new ErreurMetier(`La demande doit être au statut DEPART_PROGRAMME (statut actuel : ${demande.statut})`, 409);
      }
    } else {
      demande = db.demandes
        .filter((d) => d.statut === "DEPART_PROGRAMME")
        .sort((a, b) => a.depart.dateFermeture.localeCompare(b.depart.dateFermeture))[0];
      if (!demande) throw new ErreurMetier("Aucune demande au statut DEPART_PROGRAMME", 404);
    }
    const notifications = envoyerRappelFermeture(db, demande);
    return {
      demandeId: demande.id,
      dateFermeture: demande.depart.dateFermeture,
      dateRappelNormale: ajouterJours(demande.depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE),
      notifications: notifications.map(({ luePar, ...n }) => ({ ...n, lue: false })),
    };
  });
}

// Anonymise une demande et le compte associé. L'historique des statuts est conservé.
function anonymiser(db, demande, maintenant) {
  Object.assign(demande.collaborateur, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE });
  demande.anonymise = true;
  demande.depart.boiteMailSuivieJusquau = null; // la boîte mail n'est plus suivie
  demande.modifieLe = maintenant.toISOString();

  const utilisateur = db.utilisateurs.find((u) => u.id === demande.utilisateurId);
  if (utilisateur) {
    Object.assign(utilisateur, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE, identifiant: TEXTE_ANONYMISE, actif: false });
  }

  // Les messages des notifications contenaient le nom : on les efface
  for (const notification of db.notifications) {
    if (notification.demandeId === demande.id) notification.message = `Données anonymisées (${TEXTE_ANONYMISE})`;
  }
}
