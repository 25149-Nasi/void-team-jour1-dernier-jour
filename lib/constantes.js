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

// Types d'articles possibles dans le besoin matériel (clé -> libellé affiché)
export const TYPES_MATERIEL = {
  ORDINATEUR: "Ordinateur portable",
  ECRAN: "Écran",
  TELEPHONE: "Téléphone",
  BADGE: "Badge d'accès",
  CLAVIER_SOURIS: "Clavier et souris",
  CASQUE: "Casque",
  AUTRE: "Autre",
};

// Disponibilité d'un article, vérifiée par l'IT
export const DISPONIBILITES = ["A_VERIFIER", "DISPONIBLE", "INDISPONIBLE"];

// Accès accordés par défaut à l'activation (l'IT peut fournir sa propre liste)
export const ACCES_PAR_DEFAUT = [
  "Session Windows",
  "Messagerie Outlook",
  "Microsoft Teams",
  "Intranet FläktGroup",
];

// Étapes du guide de prise en main du nouvel employé (EX-03), dans cet ordre.
// Mêmes identifiants et textes que la page du Membre 3 (app/activation/guideEtapes.js).
export const ETAPES_GUIDE = [
  { id: "dashboard", titre: "Utiliser le tableau de bord", description: "Le tableau de bord, en haut de votre espace, résume votre situation en un coup d'œil : état de votre compte, avancement de votre demande, notifications non lues et progression de ce guide." },
  { id: "profil", titre: "Accéder à son profil", description: "La zone « Mon profil » rassemble vos informations : nom, identifiant, adresse e-mail, poste, pays, manager et date d'arrivée." },
  { id: "demandes", titre: "Consulter ses demandes", description: "La zone « Mes demandes » montre où en est votre dossier : Envoyée, En cours, Validée puis Compte actif, avec l'historique de chaque changement." },
  { id: "notifications", titre: "Consulter les notifications", description: "La zone « Notifications » liste les messages qui vous concernent : récapitulatif d'activation, changements de statut de votre demande." },
  { id: "fonctionnalites", titre: "Découvrir les principales fonctionnalités", description: "L'application suit votre compte du Jour 1 au Dernier jour : demande des RH, vérification du matériel par l'IT, activation avec récapitulatif, puis départ programmé dans le respect du RGPD." },
];

// Boîte mail après le départ (EX-04)
export const ETATS_BOITE_MAIL = ["ACTIVE", "SUIVIE", "FERMEE"]; // active -> suivie après la fermeture -> fermée
export const SUIVI_PAR_MANAGER = "MANAGER"; // valeur par défaut de suiviPar
export const DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT = 30; // en jours après la date de fermeture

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
  "SUIVI_BOITE_MAIL",
  "BOITE_MAIL_FERMEE",
  "GUIDE_TERMINE",
];
