/*
 * Backend simulé dans le navigateur (localStorage).
 *
 * Reproduit la sémantique de lib/demandes.js, lib/notifications.js et
 * lib/utilisateurs.js du membre 1 (mêmes validations, mêmes messages,
 * mêmes codes d'erreur, mêmes effets), pour que les workflows se
 * comportent à l'identique avec la vraie API (voir client-api.js).
 * Les dates « jour » sont en UTC, comme côté serveur.
 */

import {
  ACTEUR_SYSTEME,
  CONSERVATION,
  CONSERVATION_PAR_DEFAUT,
  JOURS_RAPPEL_AVANT_FERMETURE,
  MOTIF_MATERIEL_INDISPONIBLE,
  ROLES,
  ROLES_PAR_STATUT_CIBLE,
  STATUTS,
  STATUTS_AVEC_MOTIF,
  TEXTE_ANONYMISE,
  TRANSITIONS,
} from "./contrat";

export const CLE_STOCKAGE = "flow-backend-local-v1";

export class ErreurApi extends Error {
  constructor(message, statut = 400) {
    super(message);
    this.statut = statut;
  }
}

/* ---------- Dates (UTC, « AAAA-MM-JJ ») ---------- */

export const jourISO = (date = new Date()) => new Date(date).toISOString().slice(0, 10);
const estJourValide = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && jourISO(`${t}T00:00:00Z`) === t;
export function ajouterJours(jour, nombre) {
  const d = new Date(`${jour}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + nombre);
  return jourISO(d);
}

const nouvelId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/* ---------- Base locale ---------- */

let cacheDb = null;

function lireDb() {
  if (cacheDb) return cacheDb;
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (brut) return (cacheDb = JSON.parse(brut));
  } catch {
    /* base illisible : on repart des données de démo */
  }
  cacheDb = genererDemo();
  ecrireDb(cacheDb);
  return cacheDb;
}

function ecrireDb(db) {
  cacheDb = db;
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(db));
  } catch {
    /* ignore */
  }
}

/** Modification atomique : on travaille sur une copie, écrite seulement si tout réussit. */
function modifierDb(fn) {
  const copie = structuredClone(lireDb());
  const resultat = fn(copie);
  ecrireDb(copie);
  return structuredClone(resultat);
}

/** Un autre onglet a modifié la base. */
export function invaliderCache() {
  cacheDb = null;
}

export function reinitialiser() {
  ecrireDb(genererDemo());
}

/* ---------- Acteur (équivalent de lib/auth.js) ---------- */

function verifierActeur(db, acteur) {
  if (!acteur?.role || !acteur?.id) throw new ErreurApi("Headers x-role et x-user-id obligatoires", 401);
  if (!ROLES.includes(acteur.role)) throw new ErreurApi(`Rôle inconnu : ${acteur.role}`, 401);
  const utilisateur = db.utilisateurs.find((u) => u.id === acteur.id);
  if (!utilisateur) throw new ErreurApi("Utilisateur inconnu", 401);
  if (utilisateur.role !== acteur.role) throw new ErreurApi("Le rôle ne correspond pas à cet utilisateur", 403);
  if (!utilisateur.actif) throw new ErreurApi("Compte désactivé", 403);
  return { id: acteur.id, role: acteur.role, utilisateur };
}

function exigerRole(acteur, roles) {
  if (acteur.role === "ADMIN") return;
  if (!roles.includes(acteur.role)) {
    throw new ErreurApi(roles.length ? `Action réservée aux rôles : ${roles.join(", ")}, ADMIN` : "Action réservée au rôle ADMIN", 403);
  }
}

function peutVoir(acteur, demande) {
  switch (acteur.role) {
    case "ADMIN":
    case "RH":
    case "IT":
      return true;
    case "MANAGER":
      return demande.managerId === acteur.id;
    case "EMPLOYE":
      return demande.utilisateurId === acteur.id;
    default:
      return false;
  }
}

function trouverDemande(db, id, acteur) {
  const demande = db.demandes.find((d) => d.id === id);
  if (!demande || (acteur.role !== "SYSTEME" && !peutVoir(acteur, demande))) throw new ErreurApi("Demande introuvable", 404);
  return demande;
}

/* ---------- Notifications & historique ---------- */

function ajouterNotification(db, { destinataireId = null, destinataireRole = null, demandeId, type, message }) {
  const n = { id: nouvelId(), destinataireId, destinataireRole, demandeId, type, message, luePar: [], creeLe: new Date().toISOString() };
  db.notifications.push(n);
  return n;
}

const estDestinataire = (n, acteur) => n.destinataireId === acteur.id || n.destinataireRole === acteur.role;
const pourActeur = ({ luePar, ...reste }, acteur) => ({ ...reste, lue: luePar.includes(acteur.id) });

function ajouterHistorique(db, { demandeId, acteurId, ancienStatut, nouveauStatut, motif = null, demandeInvestissement = null }) {
  const e = { id: nouvelId(), demandeId, acteurId, date: new Date().toISOString(), ancienStatut, nouveauStatut, motif, demandeInvestissement };
  db.historique.push(e);
  return e;
}

function genererIdentifiant(db, prenom, nom) {
  const nettoyer = (t) =>
    t
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const base = `${nettoyer(prenom)}.${nettoyer(nom)}`;
  let identifiant = base;
  let numero = 2;
  while (db.utilisateurs.some((u) => u.identifiant === identifiant)) identifiant = `${base}${numero++}`;
  return identifiant;
}

/* ---------- Création ---------- */

function creerDemandeDb(db, donnees, acteur) {
  exigerRole(acteur, ["RH"]);
  const { collaborateur = {}, managerId, dateArrivee } = donnees ?? {};
  for (const champ of ["nom", "prenom", "email", "poste"]) {
    if (!collaborateur[champ] || !String(collaborateur[champ]).trim()) throw new ErreurApi(`Champ obligatoire manquant : collaborateur.${champ}`);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(collaborateur.email)) throw new ErreurApi("Email du collaborateur invalide");
  if (!estJourValide(dateArrivee)) throw new ErreurApi("dateArrivee obligatoire au format AAAA-MM-JJ");
  const manager = db.utilisateurs.find((u) => u.id === managerId && u.role === "MANAGER" && u.actif);
  if (!manager) throw new ErreurApi("managerId doit désigner un MANAGER actif");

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
    utilisateurId: null,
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
  ajouterHistorique(db, { demandeId: demande.id, acteurId: acteur.id, ancienStatut: null, nouveauStatut: "ENVOYEE" });
  const nom = `${demande.collaborateur.prenom} ${demande.collaborateur.nom}`;
  ajouterNotification(db, {
    destinataireRole: "IT",
    demandeId: demande.id,
    type: "NOUVELLE_DEMANDE",
    message: `Nouvelle demande d'arrivée : ${nom} (${demande.collaborateur.poste}) le ${dateArrivee}`,
  });
  ajouterNotification(db, { destinataireId: managerId, demandeId: demande.id, type: "NOUVELLE_DEMANDE", message: `Arrivée prévue dans votre équipe : ${nom} le ${dateArrivee}` });
  return demande;
}

/* ---------- Changement de statut ---------- */

function verifierDroit(acteur, demande, cible) {
  if (acteur.role === "ADMIN") return;
  if (!(ROLES_PAR_STATUT_CIBLE[cible] ?? []).includes(acteur.role)) {
    throw new ErreurApi(`Le rôle ${acteur.role} ne peut pas passer une demande en ${cible}`, 403);
  }
  if (acteur.role === "MANAGER" && demande.managerId !== acteur.id) throw new ErreurApi("Ce collaborateur ne fait pas partie de votre équipe", 403);
}

function validerDemandeInvestissement(d) {
  if (!d || typeof d !== "object") throw new ErreurApi("demandeInvestissement obligatoire pour le motif MATERIEL_INDISPONIBLE");
  const materiel = typeof d.materiel === "string" ? d.materiel.trim() : "";
  if (!materiel) throw new ErreurApi("demandeInvestissement.materiel est obligatoire");
  const quantite = d.quantite === undefined ? 1 : Number(d.quantite);
  if (!Number.isInteger(quantite) || quantite < 1) throw new ErreurApi("demandeInvestissement.quantite doit être un entier ≥ 1");
  const montantEstime = d.montantEstime === undefined || d.montantEstime === null ? null : Number(d.montantEstime);
  if (montantEstime !== null && (!Number.isFinite(montantEstime) || montantEstime < 0)) {
    throw new ErreurApi("demandeInvestissement.montantEstime doit être un nombre ≥ 0");
  }
  return { materiel, quantite, montantEstime, justification: typeof d.justification === "string" ? d.justification.trim() : "" };
}

function appliquerChangement(db, demandeId, nouveauStatut, acteur, options = {}, maintenant = new Date()) {
  if (!STATUTS.includes(nouveauStatut)) throw new ErreurApi(`Statut inconnu : ${nouveauStatut}`);
  const demande = trouverDemande(db, demandeId, acteur);
  const ancienStatut = demande.statut;
  verifierDroit(acteur, demande, nouveauStatut);
  if (!TRANSITIONS[ancienStatut].includes(nouveauStatut)) throw new ErreurApi(`Transition interdite : ${ancienStatut} → ${nouveauStatut}`, 409);
  const motif = typeof options.motif === "string" ? options.motif.trim() : "";
  if (STATUTS_AVEC_MOTIF.includes(nouveauStatut) && !motif) throw new ErreurApi(`Un motif est obligatoire pour passer en ${nouveauStatut}`);

  let demandeInvestissement = null;
  switch (nouveauStatut) {
    case "EN_PAUSE":
      if (motif === MOTIF_MATERIEL_INDISPONIBLE) demandeInvestissement = validerDemandeInvestissement(options.demandeInvestissement);
      demande.pause = { motif, depuis: maintenant.toISOString(), demandeInvestissement };
      break;
    case "EN_COURS":
      demande.pause = null;
      break;
    case "REFUSEE":
      demande.motifRefus = motif;
      break;
    case "ACTIF": {
      const { nom, prenom, email } = demande.collaborateur;
      if (db.utilisateurs.some((u) => u.email === email && u.actif)) throw new ErreurApi(`Un compte actif utilise déjà l'email ${email}`, 409);
      const u = { id: nouvelId(), nom, prenom, email, identifiant: genererIdentifiant(db, prenom, nom), role: "EMPLOYE", managerId: demande.managerId, actif: true };
      db.utilisateurs.push(u);
      demande.utilisateurId = u.id;
      break;
    }
    case "DEPART_PROGRAMME": {
      const { dateFermeture } = options;
      const conservation = options.conservation ?? CONSERVATION_PAR_DEFAUT;
      if (!estJourValide(dateFermeture)) throw new ErreurApi("dateFermeture obligatoire au format AAAA-MM-JJ");
      if (dateFermeture < jourISO(maintenant)) throw new ErreurApi("dateFermeture ne peut pas être dans le passé");
      if (!(conservation in CONSERVATION)) throw new ErreurApi(`conservation doit valoir ${Object.keys(CONSERVATION).join(" ou ")}`);
      const dateSuppressionPrevue = ajouterJours(dateFermeture, CONSERVATION[conservation]);
      demande.depart = {
        dateFermeture,
        conservation,
        dureeConservationJours: CONSERVATION[conservation],
        dateSuppressionPrevue,
        programmePar: acteur.id,
        rappelEnvoye: false,
        compteDesactiveLe: null,
        boiteMailSuivieJusquau: dateSuppressionPrevue,
      };
      break;
    }
    case "FERME": {
      const u = db.utilisateurs.find((x) => x.id === demande.utilisateurId);
      if (u) u.actif = false;
      if (demande.depart) demande.depart.compteDesactiveLe = maintenant.toISOString();
      break;
    }
  }

  demande.statut = nouveauStatut;
  demande.modifieLe = maintenant.toISOString();
  const entree = ajouterHistorique(db, { demandeId, acteurId: acteur.id, ancienStatut, nouveauStatut, motif: motif || null, demandeInvestissement });
  notifierChangement(db, demande, ancienStatut, acteur, motif);
  return { demande, historique: entree };
}

function notifierChangement(db, demande, ancienStatut, acteur, motif) {
  const { prenom, nom, poste, service, email } = demande.collaborateur;
  const nomC = `${prenom} ${nom}`;
  let message = `Demande de ${nomC} : ${ancienStatut} → ${demande.statut}`;
  if (motif) message += ` (motif : ${motif})`;
  const dest = new Set([demande.demandeurId, demande.managerId, demande.utilisateurId]);
  dest.delete(acteur.id);
  dest.delete(null);
  for (const destinataireId of dest) ajouterNotification(db, { destinataireId, demandeId: demande.id, type: "CHANGEMENT_STATUT", message });

  if (demande.statut === "EN_PAUSE" && demande.pause?.demandeInvestissement) {
    const inv = demande.pause.demandeInvestissement;
    ajouterNotification(db, {
      destinataireRole: "ADMIN",
      demandeId: demande.id,
      type: "DEMANDE_INVESTISSEMENT",
      message: `Matériel indisponible pour ${nomC} : ${inv.quantite} × ${inv.materiel}` + (inv.montantEstime !== null ? ` (≈ ${inv.montantEstime} €)` : ""),
    });
  }
  if (demande.statut === "ACTIF") {
    const u = db.utilisateurs.find((x) => x.id === demande.utilisateurId);
    ajouterNotification(db, {
      destinataireId: demande.managerId,
      demandeId: demande.id,
      type: "RECAPITULATIF",
      message:
        `Compte activé pour ${nomC} — poste : ${poste}` +
        (service ? `, service : ${service}` : "") +
        `, arrivée : ${demande.dateArrivee}, identifiant : ${u?.identifiant}, email : ${email}`,
    });
  }
}

/* ---------- Échéances ---------- */

function envoyerRappel(db, demande) {
  const { prenom, nom } = demande.collaborateur;
  const message = `Rappel : fermeture du compte de ${prenom} ${nom} le ${demande.depart.dateFermeture}`;
  const notifs = [
    ajouterNotification(db, { destinataireRole: "IT", demandeId: demande.id, type: "RAPPEL_FERMETURE", message }),
    ajouterNotification(db, { destinataireId: demande.managerId, demandeId: demande.id, type: "RAPPEL_FERMETURE", message }),
  ];
  demande.depart.rappelEnvoye = true;
  return notifs;
}

function anonymiser(db, demande, maintenant) {
  Object.assign(demande.collaborateur, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE });
  demande.anonymise = true;
  demande.depart.boiteMailSuivieJusquau = null;
  demande.modifieLe = maintenant.toISOString();
  const u = db.utilisateurs.find((x) => x.id === demande.utilisateurId);
  if (u) Object.assign(u, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE, identifiant: TEXTE_ANONYMISE, actif: false });
  for (const n of db.notifications) if (n.demandeId === demande.id) n.message = `Données anonymisées (${TEXTE_ANONYMISE})`;
}

function traiterEcheancesDb(db, maintenant = new Date()) {
  const aujourdHui = jourISO(maintenant);
  const bilan = { rappels: 0, fermetures: 0, anonymisations: 0 };
  for (const demande of db.demandes) {
    const depart = demande.depart;
    if (!depart) continue;
    if (
      demande.statut === "DEPART_PROGRAMME" &&
      !depart.rappelEnvoye &&
      aujourdHui >= ajouterJours(depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE) &&
      aujourdHui < depart.dateFermeture
    ) {
      envoyerRappel(db, demande);
      bilan.rappels++;
    }
    if (demande.statut === "DEPART_PROGRAMME" && aujourdHui >= depart.dateFermeture) {
      appliquerChangement(db, demande.id, "FERME", ACTEUR_SYSTEME, { motif: "Fermeture automatique à la date prévue" }, maintenant);
      bilan.fermetures++;
    }
    if (demande.statut === "FERME" && !demande.anonymise && aujourdHui >= depart.dateSuppressionPrevue) {
      anonymiser(db, demande, maintenant);
      bilan.anonymisations++;
    }
  }
  return bilan;
}

/* ---------- Données de démo (équivalent de scripts/seed.mjs) ---------- */

function genererDemo() {
  const db = {
    utilisateurs: [
      { id: "u-rh", nom: "Martin", prenom: "Sophie", email: "sophie.martin@flakt.example", identifiant: "sophie.martin", role: "RH", managerId: null, actif: true },
      { id: "u-it", nom: "Benali", prenom: "Karim", email: "karim.benali@flakt.example", identifiant: "karim.benali", role: "IT", managerId: null, actif: true },
      { id: "u-manager", nom: "Durand", prenom: "Julie", email: "julie.durand@flakt.example", identifiant: "julie.durand", role: "MANAGER", managerId: null, actif: true },
      { id: "u-manager2", nom: "Leroy", prenom: "Thomas", email: "thomas.leroy@flakt.example", identifiant: "thomas.leroy", role: "MANAGER", managerId: null, actif: true },
      { id: "u-admin", nom: "Admin", prenom: "Alex", email: "admin@flakt.example", identifiant: "admin", role: "ADMIN", managerId: null, actif: true },
    ],
    demandes: [],
    historique: [],
    notifications: [],
  };
  const RH = { id: "u-rh", role: "RH" };
  const IT = { id: "u-it", role: "IT" };
  const MANAGER = { id: "u-manager", role: "MANAGER" };
  const j = jourISO();
  const creer = (c, managerId, dateArrivee) => creerDemandeDb(db, { collaborateur: c, managerId, dateArrivee }, RH);
  const passer = (d, statut, acteur, options) => appliquerChangement(db, d.id, statut, acteur, options);

  creer({ nom: "Moreau", prenom: "Emma", email: "emma.moreau@flakt.example", poste: "Ingénieure R&D", service: "Recherche" }, "u-manager", ajouterJours(j, 14));

  const d2 = creer({ nom: "Garcia", prenom: "Nicolas", email: "nicolas.garcia@flakt.example", poste: "Technicien CVC", service: "Maintenance" }, "u-manager", ajouterJours(j, 7));
  passer(d2, "EN_COURS", IT);
  passer(d2, "EN_PAUSE", IT, {
    motif: MOTIF_MATERIEL_INDISPONIBLE,
    demandeInvestissement: { materiel: "Ordinateur portable", quantite: 1, montantEstime: 1200, justification: "Plus de portable en stock" },
  });

  const d3 = creer({ nom: "Roux", prenom: "Chloé", email: "chloe.roux@flakt.example", poste: "Commerciale", service: "Ventes" }, "u-manager2", ajouterJours(j, 30));
  passer(d3, "EN_COURS", IT);
  passer(d3, "REFUSEE", IT, { motif: "Poste non budgété" });

  const d4 = creer({ nom: "Fontaine", prenom: "Léa", email: "lea.fontaine@flakt.example", poste: "Assistante", service: "Administration" }, "u-manager", j);
  passer(d4, "EN_COURS", IT);
  passer(d4, "VALIDEE", IT);
  passer(d4, "ACTIF", IT);
  passer(d4, "DEPART_PROGRAMME", MANAGER, { dateFermeture: ajouterJours(j, 5), conservation: "LONGUE" });

  const d5 = creer({ nom: "Petit", prenom: "Lucas", email: "lucas.petit@flakt.example", poste: "Développeur", service: "Informatique" }, "u-manager", j);
  passer(d5, "EN_COURS", IT);
  passer(d5, "VALIDEE", IT);
  const { demande } = passer(d5, "ACTIF", IT);
  const ancienId = demande.utilisateurId;
  db.utilisateurs.find((u) => u.id === ancienId).id = "u-employe";
  db.demandes.find((d) => d.id === d5.id).utilisateurId = "u-employe";
  for (const n of db.notifications) if (n.destinataireId === ancienId) n.destinataireId = "u-employe";

  return db;
}

/* ---------- Interface identique à client-api.js ---------- */

export async function moi(acteur) {
  return structuredClone(verifierActeur(lireDb(), acteur).utilisateur);
}

export async function listerUtilisateurs(acteur, { role } = {}) {
  const db = lireDb();
  exigerRole(verifierActeur(db, acteur), ["RH", "IT"]);
  return structuredClone(db.utilisateurs.filter((u) => !role || u.role === role));
}

export async function listerDemandes(acteur, { statut } = {}) {
  modifierDb((db) => traiterEcheancesDb(db));
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  return structuredClone(
    db.demandes
      .filter((d) => peutVoir(a, d))
      .filter((d) => !statut || d.statut === statut)
      .sort((x, y) => y.creeLe.localeCompare(x.creeLe)),
  );
}

export async function obtenirDemande(acteur, id) {
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  const demande = trouverDemande(db, id, a);
  const historique = db.historique.filter((h) => h.demandeId === id).sort((x, y) => x.date.localeCompare(y.date));
  return structuredClone({ ...demande, historique });
}

export async function creerDemande(acteur, corps) {
  return modifierDb((db) => creerDemandeDb(db, corps, verifierActeur(db, acteur)));
}

export async function changerStatut(acteur, id, { nouveauStatut, ...options }) {
  return modifierDb((db) => appliquerChangement(db, id, nouveauStatut, verifierActeur(db, acteur), options));
}

export async function listerNotifications(acteur) {
  modifierDb((db) => traiterEcheancesDb(db));
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  return db.notifications
    .filter((n) => estDestinataire(n, a))
    .sort((x, y) => y.creeLe.localeCompare(x.creeLe))
    .map((n) => pourActeur(structuredClone(n), a));
}

export async function marquerNotificationLue(acteur, id) {
  return modifierDb((db) => {
    const a = verifierActeur(db, acteur);
    const n = db.notifications.find((x) => x.id === id);
    if (!n || !estDestinataire(n, a)) throw new ErreurApi("Notification introuvable", 404);
    if (!n.luePar.includes(a.id)) n.luePar.push(a.id);
    return pourActeur(n, a);
  });
}

export async function simulerRappelJ7(acteur, demandeId) {
  return modifierDb((db) => {
    exigerRole(verifierActeur(db, acteur), []);
    let demande;
    if (demandeId) {
      demande = db.demandes.find((d) => d.id === demandeId);
      if (!demande) throw new ErreurApi("Demande introuvable", 404);
      if (demande.statut !== "DEPART_PROGRAMME") {
        throw new ErreurApi(`La demande doit être au statut DEPART_PROGRAMME (statut actuel : ${demande.statut})`, 409);
      }
    } else {
      demande = db.demandes
        .filter((d) => d.statut === "DEPART_PROGRAMME")
        .sort((x, y) => x.depart.dateFermeture.localeCompare(y.depart.dateFermeture))[0];
      if (!demande) throw new ErreurApi("Aucune demande au statut DEPART_PROGRAMME", 404);
    }
    const notifs = envoyerRappel(db, demande);
    return {
      demandeId: demande.id,
      dateFermeture: demande.depart.dateFermeture,
      dateRappelNormale: ajouterJours(demande.depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE),
      notifications: notifs.map(({ luePar, ...n }) => ({ ...n, lue: false })),
    };
  });
}
