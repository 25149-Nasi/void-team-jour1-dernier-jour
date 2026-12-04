/*
 * Contrat métier partagé avec le backend (membre 1).
 *
 * MIROIR de lib/constantes.js (branche membre1-backend) et d'API.md.
 * Après la fusion du backend dans main, ces constantes pourront être
 * remplacées par un import direct de "@/lib/constantes" (une seule source).
 */

export const ROLES = ["RH", "IT", "MANAGER", "ADMIN", "EMPLOYE"];
export const ACTEUR_SYSTEME = { id: "systeme", role: "SYSTEME" };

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

export const TYPES_MATERIEL = {
  ORDINATEUR: "Ordinateur portable",
  ECRAN: "Écran",
  TELEPHONE: "Téléphone",
  BADGE: "Badge d'accès",
  CLAVIER_SOURIS: "Clavier et souris",
  CASQUE: "Casque",
  AUTRE: "Autre",
};
export const DISPONIBILITES = ["A_VERIFIER", "DISPONIBLE", "INDISPONIBLE"];

export const ACCES_PAR_DEFAUT = ["Session Windows", "Messagerie Outlook", "Microsoft Teams", "Intranet FläktGroup"];

export const ETAPES_GUIDE = [
  { id: "premiere-connexion", titre: "Se connecter pour la première fois", description: "Connectez-vous avec l'identifiant indiqué dans votre récapitulatif, puis changez votre mot de passe temporaire." },
  { id: "securite", titre: "Sécuriser son compte", description: "Activez la double authentification sur votre téléphone." },
  { id: "messagerie", titre: "Configurer sa messagerie et Teams", description: "Ouvrez Outlook et Teams, vérifiez votre signature et votre photo." },
  { id: "materiel", titre: "Vérifier son matériel", description: "Contrôlez que tout le matériel listé dans votre récapitulatif vous a été remis et fonctionne." },
  { id: "espace", titre: "Découvrir son espace", description: "Parcourez votre espace : suivi de votre dossier, notifications et ce guide." },
  { id: "manager", titre: "Rencontrer son manager", description: "Planifiez un premier échange avec votre manager pour faire le point sur vos missions." },
];

export const ETATS_BOITE_MAIL = ["ACTIVE", "SUIVIE", "FERMEE"];
export const SUIVI_PAR_MANAGER = "MANAGER";
export const DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT = 30;

export const CONSERVATION = { STANDARD: 30, LONGUE: 90 };
export const CONSERVATION_PAR_DEFAUT = "STANDARD";
export const JOURS_RAPPEL_AVANT_FERMETURE = 7;
export const TEXTE_ANONYMISE = "Utilisateur supprimé";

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

/* ---------- Libellés d'affichage (front uniquement) ---------- */

export const LIBELLES_CONSERVATION = {
  STANDARD: { label: "Standard", duree: "30 jours", aide: "Données conservées 30 jours après la fermeture, puis anonymisées. Cas général." },
  LONGUE: { label: "Longue", duree: "90 jours", aide: "Conservation 90 jours : projets clients en cours, litiges ou obligation légale." },
};

export const LIBELLES_DISPONIBILITE = { A_VERIFIER: "À vérifier", DISPONIBLE: "Disponible", INDISPONIBLE: "Indisponible" };

export const LIBELLES_NOTIFICATION = {
  NOUVELLE_DEMANDE: "Nouvelle demande",
  CHANGEMENT_STATUT: "Changement de statut",
  DEMANDE_INVESTISSEMENT: "Demande d’achat",
  RECAPITULATIF: "Récapitulatif d’activation",
  RAPPEL_FERMETURE: "Rappel J-7 de fermeture",
  SUIVI_BOITE_MAIL: "Suivi de boîte mail",
  BOITE_MAIL_FERMEE: "Boîte mail fermée",
  GUIDE_TERMINE: "Guide terminé",
};

export const LIBELLES_ROLE = { RH: "RH", IT: "Support IT", MANAGER: "Manager", ADMIN: "Administration", EMPLOYE: "Employé" };
export const DESTINATAIRES_RECAP = { MANAGER: "Manager", RH: "RH", EMPLOYE: "Employé" };

/** Accès proposés à l'IT à l'activation (les quatre premiers sont cochés par défaut). */
export const ACCES_PROPOSES = [...ACCES_PAR_DEFAUT, "VPN", "SAP", "Outil CRM", "Dossiers partagés de l’équipe"];

/** Comptes de démo (API.md) : un par rôle. */
export const ACTEURS = {
  rh: { id: "u-rh", role: "RH" },
  it: { id: "u-it", role: "IT" },
  admin: { id: "u-admin", role: "ADMIN" },
  employe: { id: "u-employe", role: "EMPLOYE" },
};
export const MANAGERS_DEMO = ["u-manager", "u-manager2"];
export const acteurManager = (id) => ({ id, role: "MANAGER" });

/** Noms des comptes de démo, connus sans appel réseau (affichage immédiat du rôle actif). */
export const NOMS_DEMO = {
  "u-rh": "Sophie Martin",
  "u-it": "Karim Benali",
  "u-manager": "Julie Durand",
  "u-manager2": "Thomas Leroy",
  "u-admin": "Alex Admin",
  "u-employe": "Lucas Petit",
};

export const nomComplet = (personne) =>
  personne ? [personne.prenom, personne.nom].filter(Boolean).join(" ") || personne.nom || "—" : "—";
