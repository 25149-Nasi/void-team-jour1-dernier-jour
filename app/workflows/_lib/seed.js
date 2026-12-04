/*
 * Données d'interface des workflows (front uniquement).
 * Les données métier (demandes, comptes, notifications) viennent de l'API
 * ou du backend simulé : voir passerelle.js.
 */

export const PRODUCT = { name: "FLOW", tagline: "People journey" };

/**
 * Sites de démonstration (annotation front, absente de l'API).
 * x / y : position sur le schéma (0–100), pas une projection géographique.
 * lat / lon : prévision météo d'accueil.
 */
export const SITES = [
  { id: "lille", city: "Lille", country: "France", tz: "Europe/Paris", lat: 50.63, lon: 3.06, x: 30, y: 40, hub: true },
  { id: "leeds", city: "Leeds", country: "Royaume-Uni", tz: "Europe/London", lat: 53.8, lon: -1.55, x: 13, y: 22 },
  { id: "madrid", city: "Madrid", country: "Espagne", tz: "Europe/Madrid", lat: 40.42, lon: -3.7, x: 12, y: 66 },
  { id: "munich", city: "Munich", country: "Allemagne", tz: "Europe/Berlin", lat: 48.14, lon: 11.58, x: 50, y: 50 },
  { id: "jonkoping", city: "Jönköping", country: "Suède", tz: "Europe/Stockholm", lat: 57.78, lon: 14.16, x: 50, y: 14 },
  { id: "dubai", city: "Dubaï", country: "Émirats arabes unis", tz: "Asia/Dubai", lat: 25.2, lon: 55.27, x: 72, y: 70 },
  { id: "bangalore", city: "Bangalore", country: "Inde", tz: "Asia/Kolkata", lat: 12.97, lon: 77.59, x: 88, y: 88 },
];
export const SITE_PAR_DEFAUT = "lille";
export const siteById = (id) => SITES.find((s) => s.id === id) ?? SITES[0];

/** Checklist d'accueil du manager (annotation front). */
export const MANAGER_CHECKLIST = [
  { id: "desk", label: "Poste de travail et matériel vérifiés sur place" },
  { id: "badge", label: "Badge d’accès au site demandé" },
  { id: "buddy", label: "Parrain ou marraine désigné(e)" },
  { id: "meeting", label: "Réunion d’accueil planifiée la première semaine" },
  { id: "login", label: "Identifiant prêt à être remis le jour J" },
];

/** Motifs proposés à l'IT (le motif reste un texte libre côté API). */
export const MOTIFS_PAUSE = ["En attente du contrat signé", "Informations manquantes", "Licence en attente d’approbation"];
export const MOTIFS_REFUS = ["Poste non budgété", "Doublon d’une demande existante", "Date d’arrivée incohérente"];

/** Sites des collaborateurs de démo (seed du membre 1), tant qu'aucune annotation n'existe. */
const SITES_DEMO_PAR_EMAIL = {
  "emma.moreau@flakt.example": "munich",
  "nicolas.garcia@flakt.example": "lille",
  "chloe.roux@flakt.example": "leeds",
  "lea.fontaine@flakt.example": "lille",
  "lucas.petit@flakt.example": "jonkoping",
};

/** Site d'une demande : annotation front, sinon site de démo, sinon site par défaut. */
export function siteDe(demande, annotations) {
  return annotations?.[demande.id]?.site ?? SITES_DEMO_PAR_EMAIL[demande.collaborateur.email] ?? SITE_PAR_DEFAUT;
}
