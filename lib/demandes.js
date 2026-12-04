// Modèle "Demande" : création, lecture, vérification du matériel, changement de statut
// (avec historique et notifications), récapitulatif d'activation, départ avec suivi de la boîte mail,
// et traitement automatique des échéances (rappel, fermeture, fin de suivi mail, anonymisation).

import { lireDb, modifierDb, nouvelId } from "./db.js";
import { exigerRole } from "./auth.js";
import { ErreurMetier } from "./erreurs.js";
import { ajouterNotification } from "./notifications.js";
import { genererIdentifiant } from "./utilisateurs.js";
import { presenterDemande, presenterHistorique, annonceBoiteMail, libelleStatut, LIBELLES_ETAT_BOITE_MAIL } from "./presentation.js";
import {
  ACCES_PAR_DEFAUT,
  ACTEUR_SYSTEME,
  CONSERVATION,
  CONSERVATION_PAR_DEFAUT,
  DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT,
  JOURS_RAPPEL_AVANT_FERMETURE,
  MOTIF_MATERIEL_INDISPONIBLE,
  ROLES_PAR_STATUT_CIBLE,
  STATUTS,
  STATUTS_AVEC_MOTIF,
  SUIVI_PAR_MANAGER,
  TEXTE_ANONYMISE,
  TRANSITIONS,
  TYPES_MATERIEL,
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

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Texte non vide après nettoyage, sinon ""
function texte(valeur) {
  return typeof valeur === "string" ? valeur.trim() : "";
}

/* ---------- Visibilité ---------- */

// Un acteur peut-il voir cette demande ?
export function peutVoir(acteur, demande) {
  switch (acteur.role) {
    case "ADMIN":
    case "RH":
    case "IT":
    case "SYSTEME":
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
export function trouverDemande(db, demandeId, acteur) {
  const demande = db.demandes.find((d) => d.id === demandeId);
  if (!demande || !peutVoir(acteur, demande)) {
    throw new ErreurMetier("Demande introuvable", 404);
  }
  return demande;
}

/* ---------- Lecture ---------- */

// Liste les demandes visibles par l'acteur, les plus récentes d'abord.
// Filtre optionnel par statut. Chaque demande reçoit libelleStatut et annonce (accessibilité).
// avecHistorique : ajoute l'historique de chaque demande (évite un appel par demande côté écran).
export async function listerDemandes(acteur, { statut, avecHistorique = false } = {}) {
  const db = await lireDb();
  return db.demandes
    .filter((d) => peutVoir(acteur, d))
    .filter((d) => !statut || d.statut === statut)
    .sort((a, b) => b.creeLe.localeCompare(a.creeLe))
    .map((d) => {
      const demande = presenterDemande(d, acteur);
      if (!avecHistorique) return demande;
      const historique = db.historique
        .filter((h) => h.demandeId === d.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(presenterHistorique);
      return { ...demande, historique };
    });
}

// Renvoie une demande avec son historique (du plus ancien au plus récent).
export async function obtenirDemande(demandeId, acteur) {
  const db = await lireDb();
  const demande = trouverDemande(db, demandeId, acteur);
  const historique = db.historique
    .filter((h) => h.demandeId === demandeId)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(presenterHistorique);
  return { ...presenterDemande(demande, acteur), historique };
}

// Journal global de tous les changements de statut (ADMIN uniquement).
export async function listerHistorique(acteur) {
  exigerRole(acteur, []);
  const db = await lireDb();
  return [...db.historique].sort((a, b) => b.date.localeCompare(a.date));
}

// Suivi des boîtes mail des départs (IT, MANAGER pour son équipe, ADMIN).
export async function listerBoitesMail(acteur) {
  exigerRole(acteur, ["IT", "MANAGER"]);
  const db = await lireDb();
  return db.demandes
    .filter((d) => d.depart && peutVoir(acteur, d))
    .sort((a, b) => a.depart.dateFermeture.localeCompare(b.depart.dateFermeture))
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
    }));
}

/* ---------- Création ---------- */

// Transforme le besoin matériel saisi par le RH en articles à vérifier par l'IT.
// Chaque élément peut être une chaîne ("ORDINATEUR") ou un objet { type, quantite, precision }.
function preparerBesoinMateriel(besoin) {
  if (!Array.isArray(besoin)) {
    throw new ErreurMetier("besoinMateriel doit être une liste d'articles (elle peut être vide)");
  }
  return besoin.map((element, index) => {
    const article = typeof element === "string" ? { type: element } : element ?? {};
    const type = texte(article.type).toUpperCase();
    if (!(type in TYPES_MATERIEL)) {
      throw new ErreurMetier(`Type de matériel inconnu : ${article.type}. Valeurs possibles : ${Object.keys(TYPES_MATERIEL).join(", ")}`);
    }
    const quantite = article.quantite === undefined ? 1 : Number(article.quantite);
    if (!Number.isInteger(quantite) || quantite < 1) {
      throw new ErreurMetier(`Quantité invalide pour l'article ${type} (entier ≥ 1)`);
    }
    const precision = texte(article.precision);
    if (type === "AUTRE" && !precision) {
      throw new ErreurMetier("Un article de type AUTRE doit avoir une précision");
    }
    return {
      id: `a${index + 1}`,
      type,
      libelle: type === "AUTRE" ? precision : TYPES_MATERIEL[type],
      precision,
      quantite,
      disponibilite: "A_VERIFIER", // l'IT passera l'article en DISPONIBLE ou INDISPONIBLE
      verifiePar: null,
      verifieLe: null,
    };
  });
}

// Crée une demande d'arrivée (RH ou ADMIN). Statut initial : ENVOYEE.
// donnees = { collaborateur: { nom, prenom, email, poste, service, pays }, managerId, dateArrivee, besoinMateriel }
export async function creerDemande(donnees, acteur) {
  exigerRole(acteur, ["RH"]);
  const { collaborateur = {}, managerId, dateArrivee, besoinMateriel } = donnees ?? {};

  // Validation des champs du formulaire RH (EX-01 : nom, poste, pays, manager, besoin matériel)
  for (const champ of ["nom", "prenom", "email", "poste", "pays"]) {
    if (!texte(collaborateur[champ])) {
      throw new ErreurMetier(`Champ obligatoire manquant : collaborateur.${champ}`);
    }
  }
  if (!EMAIL_VALIDE.test(collaborateur.email)) {
    throw new ErreurMetier("Email du collaborateur invalide");
  }
  if (!estJourValide(dateArrivee)) {
    throw new ErreurMetier("dateArrivee obligatoire au format AAAA-MM-JJ");
  }
  if (besoinMateriel === undefined) {
    throw new ErreurMetier("Champ obligatoire manquant : besoinMateriel (liste, éventuellement vide)");
  }
  const articles = preparerBesoinMateriel(besoinMateriel);

  const creee = await modifierDb((db) => {
    const manager = db.utilisateurs.find((u) => u.id === managerId && u.role === "MANAGER" && u.actif);
    if (!manager) throw new ErreurMetier("managerId doit désigner un MANAGER actif");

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
      utilisateurId: null, // rempli à l'activation du compte
      demandeurId: acteur.id,
      managerId,
      dateArrivee,
      statut: "ENVOYEE",
      pause: null,
      motifRefus: null,
      recapitulatif: null, // rempli à l'activation (EX-03)
      guide: null, // progression du guide de prise en main, créée à l'activation
      depart: null,
      anonymise: false,
      creeLe: maintenant,
      modifieLe: maintenant,
    };
    db.demandes.push(demande);

    // Première entrée d'historique : création (pas d'ancien statut)
    ajouterHistorique(db, { demandeId: demande.id, acteurId: acteur.id, ancienStatut: null, nouveauStatut: "ENVOYEE" });

    const nomComplet = `${demande.collaborateur.prenom} ${demande.collaborateur.nom}`;
    const listeMateriel = articles.length ? articles.map((a) => `${a.quantite} × ${a.libelle}`).join(", ") : "aucun matériel";
    ajouterNotification(db, {
      destinataireRole: "IT",
      demandeId: demande.id,
      type: "NOUVELLE_DEMANDE",
      message: `Nouvelle demande d'arrivée : ${nomComplet} (${demande.collaborateur.poste}, ${demande.collaborateur.pays}) le ${dateArrivee}. Matériel : ${listeMateriel}`,
    });
    ajouterNotification(db, {
      destinataireId: managerId,
      demandeId: demande.id,
      type: "NOUVELLE_DEMANDE",
      message: `Arrivée prévue dans votre équipe : ${nomComplet} le ${dateArrivee}`,
    });

    return demande;
  });
  return presenterDemande(creee, acteur);
}

/* ---------- Vérification du matériel (IT) ---------- */

// L'IT indique pour chaque article s'il est DISPONIBLE ou INDISPONIBLE.
// verifications = [{ id: "a1", disponibilite: "DISPONIBLE" }, ...]
// Possible quand la demande est EN_COURS ou EN_PAUSE (ex. le matériel commandé est arrivé).
export async function verifierMateriel(demandeId, verifications, acteur) {
  exigerRole(acteur, ["IT"]);
  if (!Array.isArray(verifications) || verifications.length === 0) {
    throw new ErreurMetier("articles doit être une liste non vide de { id, disponibilite }");
  }
  const verifiee = await modifierDb((db) => {
    const demande = trouverDemande(db, demandeId, acteur);
    if (!["EN_COURS", "EN_PAUSE"].includes(demande.statut)) {
      throw new ErreurMetier(`Le matériel se vérifie quand la demande est EN_COURS ou EN_PAUSE (statut actuel : ${demande.statut})`, 409);
    }
    const maintenant = new Date().toISOString();
    for (const { id, disponibilite } of verifications) {
      const article = demande.besoinMateriel.find((a) => a.id === id);
      if (!article) throw new ErreurMetier(`Article introuvable : ${id}`, 404);
      if (!["DISPONIBLE", "INDISPONIBLE"].includes(disponibilite)) {
        throw new ErreurMetier(`disponibilite doit valoir DISPONIBLE ou INDISPONIBLE (article ${id})`);
      }
      Object.assign(article, { disponibilite, verifiePar: acteur.id, verifieLe: maintenant });
    }
    demande.modifieLe = maintenant;
    return demande;
  });
  return presenterDemande(verifiee, acteur);
}

/* ---------- Historique ---------- */

// Ajoute une entrée d'historique (jamais modifiée ensuite)
function ajouterHistorique(db, { demandeId, acteurId, ancienStatut, nouveauStatut, motif = null, demandeInvestissement = null, articlesIndisponibles = null }) {
  const entree = {
    id: nouvelId(),
    demandeId,
    acteurId,
    date: new Date().toISOString(),
    ancienStatut,
    nouveauStatut,
    motif,
    demandeInvestissement,
    articlesIndisponibles,
  };
  db.historique.push(entree);
  return entree;
}

/* ---------- Changement de statut ---------- */

// Change le statut d'une demande.
//   acteur  : { id, role } (renvoyé par lireActeur, ou ACTEUR_SYSTEME)
//   options : { motif, demandeInvestissement, accesAccordes, dateFermeture, conservation, suiviPar, dureeSuiviBoiteMail }
// Vérifie le rôle, la transition et les champs obligatoires, puis met à jour la demande,
// écrit l'historique et crée les notifications, le tout en une seule écriture.
// La réponse contient libelleStatut et annonce (calculés, non stockés).
export async function changerStatut(demandeId, nouveauStatut, acteur, options = {}) {
  const { demande, historique } = await modifierDb((db) => appliquerChangementStatut(db, demandeId, nouveauStatut, acteur, options));
  return { demande: presenterDemande(demande, acteur), historique: presenterHistorique(historique) };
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
  const motif = texte(options.motif);
  if (STATUTS_AVEC_MOTIF.includes(nouveauStatut) && !motif) {
    throw new ErreurMetier(`Un motif est obligatoire pour passer en ${nouveauStatut}`);
  }

  // 4. Effets propres à chaque statut
  let demandeInvestissement = null;
  let articlesIndisponibles = null;
  switch (nouveauStatut) {
    case "EN_PAUSE":
      if (motif === MOTIF_MATERIEL_INDISPONIBLE) {
        ({ demandeInvestissement, articlesIndisponibles } = preparerPauseMateriel(demande, options));
      }
      demande.pause = { motif, depuis: maintenant.toISOString(), demandeInvestissement, articlesIndisponibles };
      break;

    case "EN_COURS":
      demande.pause = null; // reprise : on efface la pause (elle reste dans l'historique)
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

  // 5. Historique
  const entree = ajouterHistorique(db, {
    demandeId,
    acteurId: acteur.id,
    ancienStatut,
    nouveauStatut,
    motif: motif || null,
    demandeInvestissement,
    articlesIndisponibles,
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

// Pause MATERIEL_INDISPONIBLE : il faut au moins un article vérifié INDISPONIBLE.
// demandeInvestissement est un booléen (true par défaut) : true = une demande d'achat est lancée.
function preparerPauseMateriel(demande, options) {
  const indisponibles = demande.besoinMateriel.filter((a) => a.disponibilite === "INDISPONIBLE");
  if (indisponibles.length === 0) {
    throw new ErreurMetier("MATERIEL_INDISPONIBLE : aucun article n'a été vérifié INDISPONIBLE", 409);
  }
  const demandeInvestissement = options.demandeInvestissement ?? true;
  if (typeof demandeInvestissement !== "boolean") {
    throw new ErreurMetier("demandeInvestissement doit valoir true ou false");
  }
  return {
    demandeInvestissement,
    articlesIndisponibles: indisponibles.map(({ id, type, libelle, quantite }) => ({ id, type, libelle, quantite })),
  };
}

// Validation : tout le matériel doit avoir été vérifié et être disponible (on n'oublie rien).
function verifierMaterielPret(demande) {
  const pasPrets = demande.besoinMateriel.filter((a) => a.disponibilite !== "DISPONIBLE");
  if (pasPrets.length) {
    const liste = pasPrets.map((a) => `${a.libelle} (${a.disponibilite})`).join(", ");
    throw new ErreurMetier(`Impossible de valider : matériel non prêt — ${liste}`, 409);
  }
}

// Activation : crée le compte Utilisateur (rôle EMPLOYE), le récapitulatif et le guide.
function activerCompte(db, demande, options, maintenant) {
  const { nom, prenom, email } = demande.collaborateur;
  if (db.utilisateurs.some((u) => u.email === email && u.actif)) {
    throw new ErreurMetier(`Un compte actif utilise déjà l'email ${email}`, 409);
  }

  // Accès accordés : liste fournie par l'IT, sinon la liste par défaut
  let accesAccordes = ACCES_PAR_DEFAUT;
  if (options.accesAccordes !== undefined) {
    if (!Array.isArray(options.accesAccordes) || options.accesAccordes.some((a) => !texte(a))) {
      throw new ErreurMetier("accesAccordes doit être une liste de textes non vides");
    }
    accesAccordes = options.accesAccordes.map(texte);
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

  demande.recapitulatif = construireRecapitulatif(db, demande, utilisateur, accesAccordes, maintenant);
  demande.guide = { etapesTerminees: {}, termineLe: null, managerPrevenu: false };
}

// Récapitulatif d'activation (EX-03) : identifiant, accès accordés, prochaines étapes.
function construireRecapitulatif(db, demande, utilisateur, accesAccordes, maintenant) {
  const manager = db.utilisateurs.find((u) => u.id === demande.managerId);
  const materiel = demande.besoinMateriel.map((a) => `${a.quantite} × ${a.libelle}`);
  const prochainesEtapes = [
    `Première connexion le ${demande.dateArrivee} avec l'identifiant ${utilisateur.identifiant}`,
    "Changer le mot de passe temporaire dès la première connexion",
  ];
  if (materiel.length) prochainesEtapes.push(`Récupérer le matériel auprès de l'IT : ${materiel.join(", ")}`);
  if (manager) prochainesEtapes.push(`Rencontrer son manager : ${manager.prenom} ${manager.nom}`);
  prochainesEtapes.push("Suivre le guide de prise en main dans son espace");

  return {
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
}

// Départ : date de fermeture, conservation RGPD et suivi de la boîte mail (EX-04).
function preparerDepart(db, demande, options, acteur, maintenant) {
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
  const dureeConservationJours = CONSERVATION[conservation];

  // Qui suit la boîte mail : le manager (par défaut) ou une adresse de redirection
  const choixSuivi = options.suiviPar === undefined ? SUIVI_PAR_MANAGER : texte(options.suiviPar);
  let suiviPar;
  if (choixSuivi === SUIVI_PAR_MANAGER) {
    const manager = db.utilisateurs.find((u) => u.id === demande.managerId);
    suiviPar = { type: "MANAGER", utilisateurId: demande.managerId, libelle: manager ? `${manager.prenom} ${manager.nom}` : "Manager" };
  } else if (EMAIL_VALIDE.test(choixSuivi)) {
    suiviPar = { type: "REDIRECTION", adresse: choixSuivi.toLowerCase(), libelle: choixSuivi.toLowerCase() };
  } else {
    throw new ErreurMetier('suiviPar doit valoir "MANAGER" ou une adresse email de redirection');
  }

  // Durée du suivi : choix séparé, 30 jours par défaut, sans dépasser la conservation des données
  const dureeSuiviBoiteMail = options.dureeSuiviBoiteMail === undefined ? DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT : Number(options.dureeSuiviBoiteMail);
  if (!Number.isInteger(dureeSuiviBoiteMail) || dureeSuiviBoiteMail < 1 || dureeSuiviBoiteMail > dureeConservationJours) {
    throw new ErreurMetier(`dureeSuiviBoiteMail doit être un nombre de jours entre 1 et ${dureeConservationJours} (durée de conservation ${conservation})`);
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
    etatBoiteMail: "ACTIVE", // ACTIVE jusqu'à la fermeture, puis SUIVIE, puis FERMEE
  };
}

// Fermeture : désactive le compte ; la boîte mail passe en suivi.
function fermerCompte(db, demande, maintenant) {
  const utilisateur = db.utilisateurs.find((u) => u.id === demande.utilisateurId);
  if (utilisateur) utilisateur.actif = false;
  if (!demande.depart) return;
  demande.depart.compteDesactiveLe = maintenant.toISOString();
  demande.depart.etatBoiteMail = "SUIVIE";

  // Prévenir celui qui doit agir pour le suivi de la boîte mail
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

// Notifications envoyées après un changement de statut.
function notifierChangement(db, demande, ancienStatut, acteur, motif) {
  const { prenom, nom } = demande.collaborateur;
  const nomComplet = `${prenom} ${nom}`;

  // Activation : le récapitulatif remplace la notification générique (manager, RH et employé)
  if (demande.statut === "ACTIF") {
    const recap = demande.recapitulatif;
    const message = `Compte activé pour ${nomComplet} — identifiant : ${recap.identifiant}, accès : ${recap.accesAccordes.join(", ")}. Voir le récapitulatif de la demande.`;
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
    const liste = demande.pause.articlesIndisponibles.map((a) => `${a.quantite} × ${a.libelle}`).join(", ");
    ajouterNotification(db, {
      destinataireRole: "ADMIN",
      demandeId: demande.id,
      type: "DEMANDE_INVESTISSEMENT",
      message: `Demande d'achat pour ${nomComplet} : ${liste}`,
    });
  }
}

/* ---------- Échéances automatiques ---------- */

// Traite les échéances de toutes les demandes à la date `maintenant` :
//  - rappel à l'IT et au manager 7 jours avant la fermeture ;
//  - passage en FERME (compte désactivé, boîte mail SUIVIE) à la date de fermeture ;
//  - fin du suivi de la boîte mail (FERMEE) à la date prévue ;
//  - anonymisation à la date de suppression prévue.
// Peut être appelée autant de fois qu'on veut : chaque action n'est faite qu'une fois.
export async function traiterEcheances(maintenant = new Date()) {
  const aujourdHui = jourISO(maintenant);
  return modifierDb((db) => {
    const bilan = { rappels: 0, fermetures: 0, boitesMailFermees: 0, anonymisations: 0 };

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

      // Fin du suivi de la boîte mail
      if (demande.statut === "FERME" && depart.etatBoiteMail === "SUIVIE" && aujourdHui >= depart.suiviBoiteMailJusquau) {
        fermerBoiteMail(db, demande);
        bilan.boitesMailFermees++;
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

// Fin du suivi : la boîte mail est fermée, l'IT et le manager sont prévenus.
function fermerBoiteMail(db, demande) {
  demande.depart.etatBoiteMail = "FERMEE";
  const message = `Suivi terminé : la boîte mail de ${demande.collaborateur.prenom} ${demande.collaborateur.nom} est fermée`;
  ajouterNotification(db, { destinataireRole: "IT", demandeId: demande.id, type: "BOITE_MAIL_FERMEE", message });
  ajouterNotification(db, { destinataireId: demande.managerId, demandeId: demande.id, type: "BOITE_MAIL_FERMEE", message });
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
  demande.depart.etatBoiteMail = "FERMEE"; // par sécurité : plus aucun suivi après la suppression
  demande.modifieLe = maintenant.toISOString();

  const utilisateur = db.utilisateurs.find((u) => u.id === demande.utilisateurId);
  if (demande.recapitulatif) {
    const ancienIdentifiant = demande.recapitulatif.identifiant;
    Object.assign(demande.recapitulatif, {
      identifiant: TEXTE_ANONYMISE,
      email: TEXTE_ANONYMISE,
      prochainesEtapes: demande.recapitulatif.prochainesEtapes.map((e) => e.replaceAll(ancienIdentifiant, TEXTE_ANONYMISE)),
    });
  }
  if (utilisateur) {
    Object.assign(utilisateur, { nom: TEXTE_ANONYMISE, prenom: "", email: TEXTE_ANONYMISE, identifiant: TEXTE_ANONYMISE, actif: false });
  }

  // Les messages des notifications contenaient le nom : on les efface
  for (const notification of db.notifications) {
    if (notification.demandeId === demande.id) notification.message = `Données anonymisées (${TEXTE_ANONYMISE})`;
  }
}
