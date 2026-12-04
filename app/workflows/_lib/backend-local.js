/*
 * Backend SIMULÉ dans le navigateur (localStorage) — isolé côté frontend.
 *
 * Reproduit lib/demandes.js, lib/guide.js, lib/notifications.js et
 * lib/utilisateurs.js du membre 1 (mêmes validations, messages, codes
 * d'erreur et effets) et renvoie les mêmes objets qu'API.md, champs
 * d'accessibilité compris (libelleStatut, annonce…).
 *
 * Même interface que client-api.js : après la fusion du backend, passer
 * NEXT_PUBLIC_FLOW_SOURCE=api (voir passerelle.js) puis supprimer ce fichier.
 * Les jours « AAAA-MM-JJ » sont en UTC, comme côté serveur.
 */

import {
  ACCES_PAR_DEFAUT,
  ACTEUR_SYSTEME,
  CONSERVATION,
  CONSERVATION_PAR_DEFAUT,
  DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT,
  ETAPES_GUIDE,
  JOURS_RAPPEL_AVANT_FERMETURE,
  MOTIF_MATERIEL_INDISPONIBLE,
  ROLES,
  ROLES_PAR_STATUT_CIBLE,
  STATUTS,
  STATUTS_AVEC_MOTIF,
  SUIVI_PAR_MANAGER,
  TEXTE_ANONYMISE,
  TRANSITIONS,
  TYPES_MATERIEL,
} from "./contrat";
import { LIBELLES_ETAT_BOITE_MAIL, annonceBoiteMail, libelleStatut, presenterDemande, presenterHistorique, texteProgression } from "./presentation";

export const CLE_STOCKAGE = "flow-backend-local-v2";

export class ErreurApi extends Error {
  constructor(message, statut = 400) {
    super(message);
    this.statut = statut;
  }
}

/* ---------- Dates (UTC) ---------- */

export const jourISO = (date = new Date()) => new Date(date).toISOString().slice(0, 10);
const estJourValide = (t) => typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t) && jourISO(`${t}T00:00:00Z`) === t;
export function ajouterJours(jour, nombre) {
  const d = new Date(`${jour}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + nombre);
  return jourISO(d);
}

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const texte = (v) => (typeof v === "string" ? v.trim() : "");
const nouvelId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const copie = (v) => structuredClone(v);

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
    /* stockage indisponible : la démo fonctionne en mémoire */
  }
}

/** Modification atomique : copie de travail, écrite seulement si tout réussit. */
function modifierDb(fn) {
  const travail = copie(lireDb());
  const resultat = fn(travail);
  ecrireDb(travail);
  return copie(resultat);
}

export function invaliderCache() {
  cacheDb = null;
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
    case "SYSTEME":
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
  if (!demande || !peutVoir(acteur, demande)) throw new ErreurApi("Demande introuvable", 404);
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

function ajouterHistorique(db, { demandeId, acteurId, ancienStatut, nouveauStatut, motif = null, demandeInvestissement = null, articlesIndisponibles = null }) {
  const e = { id: nouvelId(), demandeId, acteurId, date: new Date().toISOString(), ancienStatut, nouveauStatut, motif, demandeInvestissement, articlesIndisponibles };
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

/* ---------- Création (EX-01) ---------- */

function preparerBesoinMateriel(besoin) {
  if (!Array.isArray(besoin)) throw new ErreurApi("besoinMateriel doit être une liste d'articles (elle peut être vide)");
  return besoin.map((element, index) => {
    const article = typeof element === "string" ? { type: element } : element ?? {};
    const type = texte(article.type).toUpperCase();
    if (!(type in TYPES_MATERIEL)) {
      throw new ErreurApi(`Type de matériel inconnu : ${article.type}. Valeurs possibles : ${Object.keys(TYPES_MATERIEL).join(", ")}`);
    }
    const quantite = article.quantite === undefined ? 1 : Number(article.quantite);
    if (!Number.isInteger(quantite) || quantite < 1) throw new ErreurApi(`Quantité invalide pour l'article ${type} (entier ≥ 1)`);
    const precision = texte(article.precision);
    if (type === "AUTRE" && !precision) throw new ErreurApi("Un article de type AUTRE doit avoir une précision");
    return {
      id: `a${index + 1}`,
      type,
      libelle: type === "AUTRE" ? precision : TYPES_MATERIEL[type],
      precision,
      quantite,
      disponibilite: "A_VERIFIER",
      verifiePar: null,
      verifieLe: null,
    };
  });
}

function creerDemandeDb(db, donnees, acteur) {
  exigerRole(acteur, ["RH"]);
  const { collaborateur = {}, managerId, dateArrivee, besoinMateriel } = donnees ?? {};
  for (const champ of ["nom", "prenom", "email", "poste", "pays"]) {
    if (!texte(collaborateur[champ])) throw new ErreurApi(`Champ obligatoire manquant : collaborateur.${champ}`);
  }
  if (!EMAIL_VALIDE.test(collaborateur.email)) throw new ErreurApi("Email du collaborateur invalide");
  if (!estJourValide(dateArrivee)) throw new ErreurApi("dateArrivee obligatoire au format AAAA-MM-JJ");
  if (besoinMateriel === undefined) throw new ErreurApi("Champ obligatoire manquant : besoinMateriel (liste, éventuellement vide)");
  const articles = preparerBesoinMateriel(besoinMateriel);
  const manager = db.utilisateurs.find((u) => u.id === managerId && u.role === "MANAGER" && u.actif);
  if (!manager) throw new ErreurApi("managerId doit désigner un MANAGER actif");

  const maintenant = new Date().toISOString();
  const demande = {
    id: nouvelId(),
    collaborateur: {
      nom: texte(collaborateur.nom),
      prenom: texte(collaborateur.prenom),
      email: texte(collaborateur.email).toLowerCase(),
      poste: texte(collaborateur.poste),
      service: texte(collaborateur.service),
      pays: texte(collaborateur.pays),
    },
    besoinMateriel: articles,
    utilisateurId: null,
    demandeurId: acteur.id,
    managerId,
    dateArrivee,
    statut: "ENVOYEE",
    pause: null,
    motifRefus: null,
    recapitulatif: null,
    guide: null,
    depart: null,
    anonymise: false,
    creeLe: maintenant,
    modifieLe: maintenant,
  };
  db.demandes.push(demande);
  ajouterHistorique(db, { demandeId: demande.id, acteurId: acteur.id, ancienStatut: null, nouveauStatut: "ENVOYEE" });

  const nom = `${demande.collaborateur.prenom} ${demande.collaborateur.nom}`;
  const liste = articles.length ? articles.map((a) => `${a.quantite} × ${a.libelle}`).join(", ") : "aucun matériel";
  ajouterNotification(db, {
    destinataireRole: "IT",
    demandeId: demande.id,
    type: "NOUVELLE_DEMANDE",
    message: `Nouvelle demande d'arrivée : ${nom} (${demande.collaborateur.poste}, ${demande.collaborateur.pays}) le ${dateArrivee}. Matériel : ${liste}`,
  });
  ajouterNotification(db, { destinataireId: managerId, demandeId: demande.id, type: "NOUVELLE_DEMANDE", message: `Arrivée prévue dans votre équipe : ${nom} le ${dateArrivee}` });
  return demande;
}

/* ---------- Vérification du matériel (IT) ---------- */

function verifierMaterielDb(db, demandeId, verifications, acteur) {
  exigerRole(acteur, ["IT"]);
  if (!Array.isArray(verifications) || verifications.length === 0) throw new ErreurApi("articles doit être une liste non vide de { id, disponibilite }");
  const demande = trouverDemande(db, demandeId, acteur);
  if (!["EN_COURS", "EN_PAUSE"].includes(demande.statut)) {
    throw new ErreurApi(`Le matériel se vérifie quand la demande est EN_COURS ou EN_PAUSE (statut actuel : ${demande.statut})`, 409);
  }
  const maintenant = new Date().toISOString();
  for (const { id, disponibilite } of verifications) {
    const article = demande.besoinMateriel.find((a) => a.id === id);
    if (!article) throw new ErreurApi(`Article introuvable : ${id}`, 404);
    if (!["DISPONIBLE", "INDISPONIBLE"].includes(disponibilite)) throw new ErreurApi(`disponibilite doit valoir DISPONIBLE ou INDISPONIBLE (article ${id})`);
    Object.assign(article, { disponibilite, verifiePar: acteur.id, verifieLe: maintenant });
  }
  demande.modifieLe = maintenant;
  return demande;
}

/* ---------- Changement de statut ---------- */

function verifierDroit(acteur, demande, cible) {
  if (acteur.role === "ADMIN") return;
  if (!(ROLES_PAR_STATUT_CIBLE[cible] ?? []).includes(acteur.role)) throw new ErreurApi(`Le rôle ${acteur.role} ne peut pas passer une demande en ${cible}`, 403);
  if (acteur.role === "MANAGER" && demande.managerId !== acteur.id) throw new ErreurApi("Ce collaborateur ne fait pas partie de votre équipe", 403);
}

function preparerPauseMateriel(demande, options) {
  const indisponibles = demande.besoinMateriel.filter((a) => a.disponibilite === "INDISPONIBLE");
  if (indisponibles.length === 0) throw new ErreurApi("MATERIEL_INDISPONIBLE : aucun article n'a été vérifié INDISPONIBLE", 409);
  const demandeInvestissement = options.demandeInvestissement ?? true;
  if (typeof demandeInvestissement !== "boolean") throw new ErreurApi("demandeInvestissement doit valoir true ou false");
  return { demandeInvestissement, articlesIndisponibles: indisponibles.map(({ id, type, libelle, quantite }) => ({ id, type, libelle, quantite })) };
}

function verifierMaterielPret(demande) {
  const pasPrets = demande.besoinMateriel.filter((a) => a.disponibilite !== "DISPONIBLE");
  if (pasPrets.length) {
    throw new ErreurApi(`Impossible de valider : matériel non prêt — ${pasPrets.map((a) => `${a.libelle} (${a.disponibilite})`).join(", ")}`, 409);
  }
}

function activerCompte(db, demande, options, maintenant) {
  const { nom, prenom, email } = demande.collaborateur;
  if (db.utilisateurs.some((u) => u.email === email && u.actif)) throw new ErreurApi(`Un compte actif utilise déjà l'email ${email}`, 409);
  let accesAccordes = ACCES_PAR_DEFAUT;
  if (options.accesAccordes !== undefined) {
    if (!Array.isArray(options.accesAccordes) || options.accesAccordes.some((a) => !texte(a))) throw new ErreurApi("accesAccordes doit être une liste de textes non vides");
    accesAccordes = options.accesAccordes.map(texte);
  }
  const utilisateur = { id: nouvelId(), nom, prenom, email, identifiant: genererIdentifiant(db, prenom, nom), role: "EMPLOYE", managerId: demande.managerId, actif: true };
  db.utilisateurs.push(utilisateur);
  demande.utilisateurId = utilisateur.id;

  const manager = db.utilisateurs.find((u) => u.id === demande.managerId);
  const materiel = demande.besoinMateriel.map((a) => `${a.quantite} × ${a.libelle}`);
  const prochainesEtapes = [`Première connexion le ${demande.dateArrivee} avec l'identifiant ${utilisateur.identifiant}`, "Changer le mot de passe temporaire dès la première connexion"];
  if (materiel.length) prochainesEtapes.push(`Récupérer le matériel auprès de l'IT : ${materiel.join(", ")}`);
  if (manager) prochainesEtapes.push(`Rencontrer son manager : ${manager.prenom} ${manager.nom}`);
  prochainesEtapes.push("Suivre le guide de prise en main dans son espace");

  demande.recapitulatif = {
    genereLe: maintenant.toISOString(),
    identifiant: utilisateur.identifiant,
    email: utilisateur.email,
    poste: demande.collaborateur.poste,
    service: demande.collaborateur.service,
    pays: demande.collaborateur.pays,
    dateArrivee: demande.dateArrivee,
    manager: manager ? { id: manager.id, prenom: manager.prenom, nom: manager.nom } : null,
    accesAccordes,
    materielRemis: materiel,
    prochainesEtapes,
    envoyeA: ["MANAGER", "RH", "EMPLOYE"],
  };
  demande.guide = { etapesTerminees: {}, termineLe: null, managerPrevenu: false };
}

function preparerDepart(db, demande, options, acteur, maintenant) {
  const { dateFermeture } = options;
  const conservation = options.conservation ?? CONSERVATION_PAR_DEFAUT;
  if (!estJourValide(dateFermeture)) throw new ErreurApi("dateFermeture obligatoire au format AAAA-MM-JJ");
  if (dateFermeture < jourISO(maintenant)) throw new ErreurApi("dateFermeture ne peut pas être dans le passé");
  if (!(conservation in CONSERVATION)) throw new ErreurApi(`conservation doit valoir ${Object.keys(CONSERVATION).join(" ou ")}`);
  const dureeConservationJours = CONSERVATION[conservation];

  const choixSuivi = options.suiviPar === undefined ? SUIVI_PAR_MANAGER : texte(options.suiviPar);
  let suiviPar;
  if (choixSuivi === SUIVI_PAR_MANAGER) {
    const manager = db.utilisateurs.find((u) => u.id === demande.managerId);
    suiviPar = { type: "MANAGER", utilisateurId: demande.managerId, libelle: manager ? `${manager.prenom} ${manager.nom}` : "Manager" };
  } else if (EMAIL_VALIDE.test(choixSuivi)) {
    suiviPar = { type: "REDIRECTION", adresse: choixSuivi.toLowerCase(), libelle: choixSuivi.toLowerCase() };
  } else {
    throw new ErreurApi('suiviPar doit valoir "MANAGER" ou une adresse email de redirection');
  }

  const dureeSuiviBoiteMail = options.dureeSuiviBoiteMail === undefined ? DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT : Number(options.dureeSuiviBoiteMail);
  if (!Number.isInteger(dureeSuiviBoiteMail) || dureeSuiviBoiteMail < 1 || dureeSuiviBoiteMail > dureeConservationJours) {
    throw new ErreurApi(`dureeSuiviBoiteMail doit être un nombre de jours entre 1 et ${dureeConservationJours} (durée de conservation ${conservation})`);
  }

  return {
    dateFermeture,
    conservation,
    dureeConservationJours,
    dateSuppressionPrevue: ajouterJours(dateFermeture, dureeConservationJours),
    programmePar: acteur.id,
    rappelEnvoye: false,
    compteDesactiveLe: null,
    suiviPar,
    dureeSuiviBoiteMail,
    suiviBoiteMailJusquau: ajouterJours(dateFermeture, dureeSuiviBoiteMail),
    etatBoiteMail: "ACTIVE",
  };
}

function fermerCompte(db, demande, maintenant) {
  const u = db.utilisateurs.find((x) => x.id === demande.utilisateurId);
  if (u) u.actif = false;
  if (!demande.depart) return;
  demande.depart.compteDesactiveLe = maintenant.toISOString();
  demande.depart.etatBoiteMail = "SUIVIE";
  const { prenom, nom } = demande.collaborateur;
  const { suiviPar, suiviBoiteMailJusquau } = demande.depart;
  if (suiviPar.type === "MANAGER") {
    ajouterNotification(db, {
      destinataireId: suiviPar.utilisateurId,
      demandeId: demande.id,
      type: "SUIVI_BOITE_MAIL",
      message: `Vous suivez la boîte mail de ${prenom} ${nom} jusqu'au ${suiviBoiteMailJusquau}`,
    });
  } else {
    ajouterNotification(db, {
      destinataireRole: "IT",
      demandeId: demande.id,
      type: "SUIVI_BOITE_MAIL",
      message: `Rediriger la boîte mail de ${prenom} ${nom} vers ${suiviPar.adresse} jusqu'au ${suiviBoiteMailJusquau}`,
    });
  }
}

function appliquerChangement(db, demandeId, nouveauStatut, acteur, options = {}, maintenant = new Date()) {
  if (!STATUTS.includes(nouveauStatut)) throw new ErreurApi(`Statut inconnu : ${nouveauStatut}`);
  const demande = trouverDemande(db, demandeId, acteur);
  const ancienStatut = demande.statut;
  verifierDroit(acteur, demande, nouveauStatut);
  if (!TRANSITIONS[ancienStatut].includes(nouveauStatut)) throw new ErreurApi(`Transition interdite : ${ancienStatut} → ${nouveauStatut}`, 409);
  const motif = texte(options.motif);
  if (STATUTS_AVEC_MOTIF.includes(nouveauStatut) && !motif) throw new ErreurApi(`Un motif est obligatoire pour passer en ${nouveauStatut}`);

  let demandeInvestissement = null;
  let articlesIndisponibles = null;
  switch (nouveauStatut) {
    case "EN_PAUSE":
      if (motif === MOTIF_MATERIEL_INDISPONIBLE) ({ demandeInvestissement, articlesIndisponibles } = preparerPauseMateriel(demande, options));
      demande.pause = { motif, depuis: maintenant.toISOString(), demandeInvestissement, articlesIndisponibles };
      break;
    case "EN_COURS":
      demande.pause = null;
      break;
    case "VALIDEE":
      verifierMaterielPret(demande);
      break;
    case "REFUSEE":
      demande.motifRefus = motif;
      break;
    case "ACTIF":
      activerCompte(db, demande, options, maintenant);
      break;
    case "DEPART_PROGRAMME":
      demande.depart = preparerDepart(db, demande, options, acteur, maintenant);
      break;
    case "FERME":
      fermerCompte(db, demande, maintenant);
      break;
  }

  demande.statut = nouveauStatut;
  demande.modifieLe = maintenant.toISOString();
  const entree = ajouterHistorique(db, { demandeId, acteurId: acteur.id, ancienStatut, nouveauStatut, motif: motif || null, demandeInvestissement, articlesIndisponibles });
  notifierChangement(db, demande, ancienStatut, acteur, motif);
  return { demande, historique: entree };
}

function notifierChangement(db, demande, ancienStatut, acteur, motif) {
  const { prenom, nom } = demande.collaborateur;
  const nomC = `${prenom} ${nom}`;
  if (demande.statut === "ACTIF") {
    const recap = demande.recapitulatif;
    const message = `Compte activé pour ${nomC} — identifiant : ${recap.identifiant}, accès : ${recap.accesAccordes.join(", ")}. Voir le récapitulatif de la demande.`;
    ajouterNotification(db, { destinataireId: demande.managerId, demandeId: demande.id, type: "RECAPITULATIF", message });
    ajouterNotification(db, { destinataireRole: "RH", demandeId: demande.id, type: "RECAPITULATIF", message });
    ajouterNotification(db, {
      destinataireId: demande.utilisateurId,
      demandeId: demande.id,
      type: "RECAPITULATIF",
      message: `Bienvenue ${prenom} ! Votre identifiant : ${recap.identifiant}. Consultez votre récapitulatif et votre guide de prise en main.`,
    });
    return;
  }
  let message = `Demande de ${nomC} : ${ancienStatut} → ${demande.statut}`;
  if (motif) message += ` (motif : ${motif})`;
  const dest = new Set([demande.demandeurId, demande.managerId, demande.utilisateurId]);
  dest.delete(acteur.id);
  dest.delete(null);
  for (const destinataireId of dest) ajouterNotification(db, { destinataireId, demandeId: demande.id, type: "CHANGEMENT_STATUT", message });
  if (demande.statut === "EN_PAUSE" && demande.pause?.demandeInvestissement) {
    const liste = demande.pause.articlesIndisponibles.map((a) => `${a.quantite} × ${a.libelle}`).join(", ");
    ajouterNotification(db, { destinataireRole: "ADMIN", demandeId: demande.id, type: "DEMANDE_INVESTISSEMENT", message: `Demande d'achat pour ${nomC} : ${liste}` });
  }
}

/* ---------- Échéances (EX-04) ---------- */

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

function fermerBoiteMail(db, demande) {
  demande.depart.etatBoiteMail = "FERMEE";
  const message = `Suivi terminé : la boîte mail de ${demande.collaborateur.prenom} ${demande.collaborateur.nom} est fermée`;
  ajouterNotification(db, { destinataireRole: "IT", demandeId: demande.id, type: "BOITE_MAIL_FERMEE", message });
  ajouterNotification(db, { destinataireId: demande.managerId, demandeId: demande.id, type: "BOITE_MAIL_FERMEE", message });
}

function anonymiser(db, demande, maintenant) {
  Object.assign(demande.collaborateur, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE });
  demande.anonymise = true;
  demande.depart.etatBoiteMail = "FERMEE";
  demande.modifieLe = maintenant.toISOString();
  const u = db.utilisateurs.find((x) => x.id === demande.utilisateurId);
  if (demande.recapitulatif) {
    const ancien = demande.recapitulatif.identifiant;
    Object.assign(demande.recapitulatif, {
      identifiant: TEXTE_ANONYMISE,
      email: TEXTE_ANONYMISE,
      prochainesEtapes: demande.recapitulatif.prochainesEtapes.map((e) => e.replaceAll(ancien, TEXTE_ANONYMISE)),
    });
  }
  if (u) Object.assign(u, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE, identifiant: TEXTE_ANONYMISE, actif: false });
  for (const n of db.notifications) if (n.demandeId === demande.id) n.message = `Données anonymisées (${TEXTE_ANONYMISE})`;
}

function traiterEcheancesDb(db, maintenant = new Date()) {
  const aujourdHui = jourISO(maintenant);
  const bilan = { rappels: 0, fermetures: 0, boitesMailFermees: 0, anonymisations: 0 };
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
    if (demande.statut === "FERME" && depart.etatBoiteMail === "SUIVIE" && aujourdHui >= depart.suiviBoiteMailJusquau) {
      fermerBoiteMail(db, demande);
      bilan.boitesMailFermees++;
    }
    if (demande.statut === "FERME" && !demande.anonymise && aujourdHui >= depart.dateSuppressionPrevue) {
      anonymiser(db, demande, maintenant);
      bilan.anonymisations++;
    }
  }
  return bilan;
}

/* ---------- Guide (EX-03) ---------- */

function trouverDemandeDuGuide(db, acteur, demandeId) {
  let demande;
  if (acteur.role === "EMPLOYE") {
    demande = db.demandes.find((d) => d.utilisateurId === acteur.id);
    if (!demande) throw new ErreurApi("Aucune demande liée à votre compte", 404);
  } else {
    if (!demandeId) throw new ErreurApi("Paramètre demandeId obligatoire pour ce rôle");
    demande = trouverDemande(db, demandeId, acteur);
  }
  if (!demande.guide) throw new ErreurApi("Le guide est disponible une fois le compte activé", 409);
  return demande;
}

function formaterGuide(demande, derniereAction = null) {
  const { etapesTerminees, termineLe } = demande.guide;
  const total = ETAPES_GUIDE.length;
  const etapes = ETAPES_GUIDE.map((etape, i) => {
    const terminee = etape.id in etapesTerminees;
    return {
      ...etape,
      ordre: i + 1,
      libelle: `Étape ${i + 1} sur ${total} : ${etape.titre}`,
      terminee,
      termineeLe: etapesTerminees[etape.id] ?? null,
      annonce: terminee ? `Étape terminée : ${etape.titre}.` : null,
    };
  });
  const terminees = etapes.filter((e) => e.terminee).length;
  const termine = terminees === total;
  const progression = texteProgression(terminees, total);
  let annonce;
  if (termine) annonce = "Bravo, vous avez terminé votre guide de prise en main !";
  else if (derniereAction) {
    const titre = ETAPES_GUIDE.find((e) => e.id === derniereAction.etapeId).titre;
    annonce = derniereAction.terminee ? `Étape « ${titre} » terminée. ${progression}.` : `Étape « ${titre} » marquée comme non terminée. ${progression}.`;
  } else annonce = `Guide de prise en main : ${progression}.`;
  return { demandeId: demande.id, etapes, progression: { terminees, total, pourcentage: Math.round((terminees / total) * 100), texte: progression }, termine, termineLe, annonce };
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
  const creer = (collaborateur, managerId, dateArrivee, besoinMateriel) => creerDemandeDb(db, { collaborateur, managerId, dateArrivee, besoinMateriel }, RH);
  const passer = (d, statut, acteur, options) => appliquerChangement(db, d.id, statut, acteur, options);
  const verifier = (d, dispo) => verifierMaterielDb(db, d.id, Object.entries(dispo).map(([id, disponibilite]) => ({ id, disponibilite })), IT);

  creer(
    { nom: "Moreau", prenom: "Emma", email: "emma.moreau@flakt.example", poste: "Ingénieure R&D", service: "Recherche", pays: "Suède" },
    "u-manager",
    ajouterJours(j, 14),
    ["ORDINATEUR", { type: "ECRAN", quantite: 2 }, "BADGE"],
  );

  const d2 = creer(
    { nom: "Garcia", prenom: "Nicolas", email: "nicolas.garcia@flakt.example", poste: "Technicien CVC", service: "Maintenance", pays: "France" },
    "u-manager",
    ajouterJours(j, 7),
    ["ORDINATEUR", "TELEPHONE", "BADGE"],
  );
  passer(d2, "EN_COURS", IT);
  verifier(d2, { a1: "INDISPONIBLE", a2: "DISPONIBLE", a3: "DISPONIBLE" });
  passer(d2, "EN_PAUSE", IT, { motif: MOTIF_MATERIEL_INDISPONIBLE, demandeInvestissement: true });

  const d3 = creer(
    { nom: "Roux", prenom: "Chloé", email: "chloe.roux@flakt.example", poste: "Commerciale", service: "Ventes", pays: "Allemagne" },
    "u-manager2",
    ajouterJours(j, 30),
    ["ORDINATEUR", "TELEPHONE"],
  );
  passer(d3, "EN_COURS", IT);
  passer(d3, "REFUSEE", IT, { motif: "Poste non budgété" });

  const d4 = creer(
    { nom: "Fontaine", prenom: "Léa", email: "lea.fontaine@flakt.example", poste: "Assistante", service: "Administration", pays: "France" },
    "u-manager",
    j,
    ["ORDINATEUR", "BADGE"],
  );
  passer(d4, "EN_COURS", IT);
  verifier(d4, { a1: "DISPONIBLE", a2: "DISPONIBLE" });
  passer(d4, "VALIDEE", IT);
  passer(d4, "ACTIF", IT);
  passer(d4, "DEPART_PROGRAMME", MANAGER, { dateFermeture: ajouterJours(j, 5), conservation: "LONGUE", dureeSuiviBoiteMail: 60 });

  const d5 = creer(
    { nom: "Petit", prenom: "Lucas", email: "lucas.petit@flakt.example", poste: "Développeur", service: "Informatique", pays: "Maroc" },
    "u-manager",
    j,
    ["ORDINATEUR", "ECRAN", "CASQUE"],
  );
  passer(d5, "EN_COURS", IT);
  verifier(d5, { a1: "DISPONIBLE", a2: "DISPONIBLE", a3: "DISPONIBLE" });
  passer(d5, "VALIDEE", IT);
  const { demande } = passer(d5, "ACTIF", IT);
  const ancienId = demande.utilisateurId;
  db.utilisateurs.find((u) => u.id === ancienId).id = "u-employe";
  const d5db = db.demandes.find((d) => d.id === d5.id);
  d5db.utilisateurId = "u-employe";
  for (const n of db.notifications) if (n.destinataireId === ancienId) n.destinataireId = "u-employe";
  const maintenant = new Date().toISOString();
  d5db.guide.etapesTerminees = { "premiere-connexion": maintenant, securite: maintenant };

  return db;
}

/* ---------- Interface identique à client-api.js ---------- */

const echeances = () => modifierDb((db) => traiterEcheancesDb(db));

export async function moi(acteur) {
  return copie(verifierActeur(lireDb(), acteur).utilisateur);
}

export async function listerUtilisateurs(acteur, { role } = {}) {
  const db = lireDb();
  exigerRole(verifierActeur(db, acteur), ["RH", "IT"]);
  return copie(db.utilisateurs.filter((u) => !role || u.role === role));
}

export async function listerDemandes(acteur, { statut } = {}) {
  echeances();
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  return copie(
    db.demandes
      .filter((d) => peutVoir(a, d))
      .filter((d) => !statut || d.statut === statut)
      .sort((x, y) => y.creeLe.localeCompare(x.creeLe))
      .map((d) => presenterDemande(d, a)),
  );
}

export async function obtenirDemande(acteur, id) {
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  const demande = trouverDemande(db, id, a);
  const historique = db.historique
    .filter((h) => h.demandeId === id)
    .sort((x, y) => x.date.localeCompare(y.date))
    .map(presenterHistorique);
  return copie({ ...presenterDemande(demande, a), historique });
}

export async function creerDemande(acteur, corps) {
  return modifierDb((db) => {
    const a = verifierActeur(db, acteur);
    return presenterDemande(creerDemandeDb(db, corps, a), a);
  });
}

export async function verifierMateriel(acteur, id, articles) {
  return modifierDb((db) => {
    const a = verifierActeur(db, acteur);
    return presenterDemande(verifierMaterielDb(db, id, articles, a), a);
  });
}

export async function changerStatut(acteur, id, { nouveauStatut, ...options }) {
  return modifierDb((db) => {
    const a = verifierActeur(db, acteur);
    const { demande, historique } = appliquerChangement(db, id, nouveauStatut, a, options);
    return { demande: presenterDemande(demande, a), historique: presenterHistorique(historique) };
  });
}

export async function obtenirGuide(acteur, demandeId) {
  const db = lireDb();
  return copie(formaterGuide(trouverDemandeDuGuide(db, verifierActeur(db, acteur), demandeId)));
}

export async function marquerEtapeGuide(acteur, { etapeId, terminee = true } = {}, demandeId) {
  return modifierDb((db) => {
    const a = verifierActeur(db, acteur);
    if (!["EMPLOYE", "ADMIN"].includes(a.role)) throw new ErreurApi("Seul l'employé peut mettre à jour son guide", 403);
    if (!ETAPES_GUIDE.some((e) => e.id === etapeId)) throw new ErreurApi(`Étape inconnue : ${etapeId}`);
    if (typeof terminee !== "boolean") throw new ErreurApi("terminee doit valoir true ou false");
    const demande = trouverDemandeDuGuide(db, a, demandeId);
    const guide = demande.guide;
    const maintenant = new Date().toISOString();
    if (terminee) guide.etapesTerminees[etapeId] ??= maintenant;
    else delete guide.etapesTerminees[etapeId];
    const toutTermine = ETAPES_GUIDE.every((e) => e.id in guide.etapesTerminees);
    if (toutTermine && !guide.termineLe) {
      guide.termineLe = maintenant;
      if (!guide.managerPrevenu) {
        guide.managerPrevenu = true;
        ajouterNotification(db, {
          destinataireId: demande.managerId,
          demandeId: demande.id,
          type: "GUIDE_TERMINE",
          message: `${demande.collaborateur.prenom} ${demande.collaborateur.nom} a terminé son guide de prise en main`,
        });
      }
    } else if (!toutTermine) guide.termineLe = null;
    return formaterGuide(demande, { etapeId, terminee });
  });
}

export async function listerBoitesMail(acteur) {
  echeances();
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  exigerRole(a, ["IT", "MANAGER"]);
  return copie(
    db.demandes
      .filter((d) => d.depart && peutVoir(a, d))
      .sort((x, y) => x.depart.dateFermeture.localeCompare(y.depart.dateFermeture))
      .map((d) => ({
        demandeId: d.id,
        collaborateur: { nom: d.collaborateur.nom, prenom: d.collaborateur.prenom, email: d.collaborateur.email },
        statut: d.statut,
        libelleStatut: libelleStatut(d.statut),
        dateFermeture: d.depart.dateFermeture,
        suiviPar: d.depart.suiviPar,
        dureeSuiviBoiteMail: d.depart.dureeSuiviBoiteMail,
        suiviBoiteMailJusquau: d.depart.suiviBoiteMailJusquau,
        etatBoiteMail: d.depart.etatBoiteMail,
        libelleEtatBoiteMail: LIBELLES_ETAT_BOITE_MAIL[d.depart.etatBoiteMail],
        annonce: annonceBoiteMail(d),
      })),
  );
}

export async function listerNotifications(acteur) {
  echeances();
  const db = lireDb();
  const a = verifierActeur(db, acteur);
  return db.notifications
    .filter((n) => estDestinataire(n, a))
    .sort((x, y) => y.creeLe.localeCompare(x.creeLe))
    .map((n) => pourActeur(copie(n), a));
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
      if (demande.statut !== "DEPART_PROGRAMME") throw new ErreurApi(`La demande doit être au statut DEPART_PROGRAMME (statut actuel : ${demande.statut})`, 409);
    } else {
      demande = db.demandes.filter((d) => d.statut === "DEPART_PROGRAMME").sort((x, y) => x.depart.dateFermeture.localeCompare(y.depart.dateFermeture))[0];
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

export async function reinitialiser(acteur) {
  exigerRole(verifierActeur(lireDb(), acteur), []);
  const db = genererDemo();
  ecrireDb(db);
  return { message: "Données de départ restaurées", stockage: "navigateur", utilisateurs: db.utilisateurs.length, demandes: db.demandes.length };
}
