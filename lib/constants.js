// Format commun des données — à partager avec toute l'équipe (surtout Membre 1).
// Tout le monde utilise ces valeurs : ne pas écrire les statuts « à la main » ailleurs.

export const STATUTS = {
  ENVOYEE: "envoyee",
  EN_COURS: "en_cours",
  EN_PAUSE: "en_pause",
  VALIDEE: "validee",
  REFUSEE: "refusee",
  DEPART_PLANIFIE: "depart_planifie",
  FERME: "ferme",
};

// Chaque statut a un mot + une icône (jamais la couleur seule — exigence EX-05).
export const STATUT_LABELS = {
  envoyee: { fr: "Envoyée", en: "Sent", icone: "📨" },
  en_cours: { fr: "En cours", en: "In progress", icone: "⏳" },
  en_pause: { fr: "En pause", en: "On hold", icone: "⏸️" },
  validee: { fr: "Validée", en: "Approved", icone: "✅" },
  refusee: { fr: "Refusée", en: "Rejected", icone: "❌" },
  depart_planifie: { fr: "Départ planifié", en: "Departure scheduled", icone: "📅" },
  ferme: { fr: "Compte fermé", en: "Account closed", icone: "🔒" },
};

export const ROLES = ["rh", "it", "manager", "employe"];

export const ROLE_LABELS = {
  rh: { fr: "RH", en: "HR" },
  it: { fr: "IT / Admin", en: "IT / Admin" },
  manager: { fr: "Manager", en: "Manager" },
  employe: { fr: "Nouvel employé", en: "New employee" },
};

// Durées de conservation RGPD (valeurs d'exemple pour la démo).
export const CONSERVATION = {
  standard: { fr: "Standard (3 mois)", en: "Standard (3 months)", jours: 90 },
  longue: { fr: "Longue (12 mois)", en: "Long (12 months)", jours: 365 },
};

// Le rappel avant fermeture se déclenche à J-7.
export const JOURS_RAPPEL = 7;

/*
  Forme d'une demande (objet) :
  {
    id: "D-001",
    nom, poste, pays, manager, materiel,      // EX-01 (formulaire RH)
    statut: STATUTS.xxx,                      // EX-01 / EX-02
    motifPause: string | null,                // EX-01 (pause obligatoire avec motif)
    motifRefus: string | null,
    identifiant: string | null,               // EX-03 (récapitulatif)
    acces: string[],                          // EX-03
    depart: "AAAA-MM-JJ" | null,              // EX-04 (dernier jour)
    conservation: "standard" | "longue" | null, // EX-04 (RGPD)
    suiviMailJours: number | null,            // EX-04 (suivi boîte mail)
    historique: [{ date, statut, par, note }] // EX-02 (timeline)
  }
*/
