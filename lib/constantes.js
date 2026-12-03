// Constantes métier partagées par tout le backend.

// Rôles des utilisateurs
export const ROLES = ["RH", "IT", "MANAGER", "ADMIN", "EMPLOYE"];

// Acteur technique utilisé par les tâches automatiques (fermetures, anonymisation)
export const ACTEUR_SYSTEME = { id: "systeme", role: "SYSTEME" };

// Statuts possibles d'une demande
export const STATUTS = [
  "ENVOYEE",
  "EN_COURS",
  "EN_PAUSE",
  "VALIDEE",
  "REFUSEE",
  "ACTIF",
  "DEPART_PROGRAMME",
  "FERME",
];

// Transitions autorisées : statut actuel -> statuts suivants possibles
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

// Rôles autorisés à faire passer une demande VERS chaque statut.
// ADMIN peut tout faire (vérifié à part). Le MANAGER doit en plus être le manager de la demande.
export const ROLES_PAR_STATUT_CIBLE = {
  EN_COURS: ["IT"], // prise en charge, ou reprise après une pause
  EN_PAUSE: ["IT"],
  VALIDEE: ["IT"],
  REFUSEE: ["IT"],
  ACTIF: ["IT"], // activation du compte
  DEPART_PROGRAMME: ["RH", "MANAGER"],
  FERME: ["IT", "SYSTEME"], // fermeture manuelle par l'IT ou automatique à la date prévue
};

// Statuts qui exigent un motif
export const STATUTS_AVEC_MOTIF = ["EN_PAUSE", "REFUSEE"];

// Motif de pause particulier qui exige une demande d'investissement
export const MOTIF_MATERIEL_INDISPONIBLE = "MATERIEL_INDISPONIBLE";

// Durées de conservation des données après la fermeture (en jours)
export const CONSERVATION = {
  STANDARD: 30,
  LONGUE: 90,
};
export const CONSERVATION_PAR_DEFAUT = "STANDARD";

// Nombre de jours avant la fermeture pour envoyer le rappel à l'IT et au manager
export const JOURS_RAPPEL_AVANT_FERMETURE = 7;

// Texte qui remplace les données personnelles lors de l'anonymisation
export const TEXTE_ANONYMISE = "Utilisateur supprimé";

// Types de notifications
export const TYPES_NOTIFICATION = [
  "NOUVELLE_DEMANDE",
  "CHANGEMENT_STATUT",
  "DEMANDE_INVESTISSEMENT",
  "RECAPITULATIF",
  "RAPPEL_FERMETURE",
];
