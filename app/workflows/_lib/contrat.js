/*
 * Contrat métier partagé avec le backend (membre 1).
 *
 * MIROIR de lib/constantes.js (branche membre1-backend) et d'API.md.
 * Quand le backend sera fusionné dans main, remplacer ces constantes
 * par un import direct de "@/lib/constantes" pour n'avoir qu'une source.
 */

export const ROLES = ["RH", "IT", "MANAGER", "ADMIN", "EMPLOYE"];

export const STATUTS = ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE", "REFUSEE", "ACTIF", "DEPART_PROGRAMME", "FERME"];

export const TRANSITIONS = {
  ENVOYEE: ["EN_COURS"],
  EN_COURS: ["EN_PAUSE", "VALIDEE", "REFUSEE"],
  EN_PAUSE: ["EN_COURS"],
  VALIDEE: ["ACTIF"],
  REFUSEE: [],
  ACTIF: ["DEPART_PROGRAMME"],
  DEPART_PROGRAMME: ["FERME"],
  FERME: [],
};

export const ROLES_PAR_STATUT_CIBLE = {
  EN_COURS: ["IT"],
  EN_PAUSE: ["IT"],
  VALIDEE: ["IT"],
  REFUSEE: ["IT"],
  ACTIF: ["IT"],
  DEPART_PROGRAMME: ["RH", "MANAGER"],
  FERME: ["IT", "SYSTEME"],
};

export const STATUTS_AVEC_MOTIF = ["EN_PAUSE", "REFUSEE"];
export const MOTIF_MATERIEL_INDISPONIBLE = "MATERIEL_INDISPONIBLE";

/** Durée de conservation des données après la fermeture (jours). */
export const CONSERVATION = { STANDARD: 30, LONGUE: 90 };
export const CONSERVATION_PAR_DEFAUT = "STANDARD";
export const JOURS_RAPPEL_AVANT_FERMETURE = 7;
export const TEXTE_ANONYMISE = "Utilisateur supprimé";
export const ACTEUR_SYSTEME = { id: "systeme", role: "SYSTEME" };

export const TYPES_NOTIFICATION = ["NOUVELLE_DEMANDE", "CHANGEMENT_STATUT", "DEMANDE_INVESTISSEMENT", "RECAPITULATIF", "RAPPEL_FERMETURE"];

/* ---------- Libellés d'affichage (front uniquement) ---------- */

export const LIBELLES_CONSERVATION = {
  STANDARD: { label: "Standard", duree: "30 jours", aide: "Données et boîte mail conservées 30 jours après la fermeture, puis anonymisées." },
  LONGUE: { label: "Longue", duree: "90 jours", aide: "Conservation 90 jours : projets clients en cours, litiges, obligations légales." },
};

export const LIBELLES_ROLE = { RH: "RH", IT: "Support IT", MANAGER: "Manager", ADMIN: "Administration", EMPLOYE: "Collaborateur" };

/** Comptes de démo (API.md) : utilisés comme acteurs des workflows. */
export const ACTEURS = {
  rh: { id: "u-rh", role: "RH" },
  it: { id: "u-it", role: "IT" },
  admin: { id: "u-admin", role: "ADMIN" },
};
export const MANAGERS_DEMO = ["u-manager", "u-manager2"];
export const acteurManager = (id) => ({ id, role: "MANAGER" });

export const nomComplet = (personne) =>
  personne ? [personne.prenom, personne.nom].filter(Boolean).join(" ") || personne.nom || "—" : "—";
