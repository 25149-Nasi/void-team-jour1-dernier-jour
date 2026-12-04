/*
 * Données d'interface des workflows (front uniquement).
 * Les données métier (demandes, comptes, notifications) viennent de l'API
 * ou du backend simulé : voir passerelle.js.
 */

export const DEFI = "Défi FläktGroup — Jour 1 → Dernier jour";

/** Nom du produit affiché dans l'en-tête (identité visuelle des workflows). */
export const PRODUCT = { name: "FLOW", tagline: "People journey" };

/**
 * Pays proposés dans le formulaire RH (collaborateur.pays, texte libre côté API).
 * ville / tz / lat / lon : site FläktGroup de référence, pour l'heure locale
 * et la météo du premier jour ; x / y : position sur le schéma des sites
 * (0–100, non à l'échelle ; hub = site pivot). Informations d'affichage, jamais envoyées.
 */
export const PAYS = [
  { nom: "France", ville: "Lille", tz: "Europe/Paris", lat: 50.63, lon: 3.06, x: 30, y: 40, hub: true },
  { nom: "Allemagne", ville: "Munich", tz: "Europe/Berlin", lat: 48.14, lon: 11.58, x: 50, y: 50 },
  { nom: "Suède", ville: "Jönköping", tz: "Europe/Stockholm", lat: 57.78, lon: 14.16, x: 50, y: 14 },
  { nom: "Royaume-Uni", ville: "Leeds", tz: "Europe/London", lat: 53.8, lon: -1.55, x: 13, y: 22 },
  { nom: "Espagne", ville: "Madrid", tz: "Europe/Madrid", lat: 40.42, lon: -3.7, x: 12, y: 66 },
  { nom: "Italie", ville: "Milan", tz: "Europe/Rome", lat: 45.46, lon: 9.19, x: 40, y: 68 },
  { nom: "Maroc", ville: "Casablanca", tz: "Africa/Casablanca", lat: 33.57, lon: -7.59, x: 10, y: 88 },
  { nom: "Émirats arabes unis", ville: "Dubaï", tz: "Asia/Dubai", lat: 25.2, lon: 55.27, x: 72, y: 70 },
  { nom: "Inde", ville: "Bangalore", tz: "Asia/Kolkata", lat: 12.97, lon: 77.59, x: 88, y: 88 },
];

/** Infos d'affichage d'un pays (null si pays saisi hors liste). */
export const paysInfo = (nom) => PAYS.find((p) => p.nom === nom) ?? null;

/** Checklist d'accueil du manager (annotation front, enregistrée sur l'appareil). */
export const MANAGER_CHECKLIST = [
  { id: "desk", label: "Poste de travail et matériel vérifiés sur place" },
  { id: "buddy", label: "Parrain ou marraine désigné(e)" },
  { id: "meeting", label: "Réunion d’accueil planifiée la première semaine" },
  { id: "login", label: "Identifiant prêt à être remis le premier jour" },
];

/** Motifs proposés à l'IT (le motif reste un texte libre côté API). */
export const MOTIFS_PAUSE = ["En attente du contrat signé", "Informations manquantes", "Licence en attente d’approbation"];
export const MOTIFS_REFUS = ["Poste non budgété", "Doublon d’une demande existante", "Date d’arrivée incohérente"];
