// Traduction entre le format des écrans (Mode Démo du Membre 4, lib/constants.js)
// et le format de l'API (API.md, lib/constantes.js). Fonctions pures, sans React : testables seules.
//
//   API  -> écran : versEcran(demandeApi, utilisateurs)
//   écran -> API  : etapesChangerStatut(...), corpsCreation(...)
//   mode local    : verifierTransitionLocale(...) applique les MÊMES règles que le backend

import {
  TRANSITIONS,
  ROLES_PAR_STATUT_CIBLE,
  STATUTS_AVEC_MOTIF,
  MOTIF_MATERIEL_INDISPONIBLE,
} from "./constantes.js";

// Rôle de l'écran -> compte de démo utilisé pour les headers x-role / x-user-id
export const ACTEURS = {
  rh: { id: "u-rh", role: "RH" },
  it: { id: "u-it", role: "IT" },
  manager: { id: "u-manager", role: "MANAGER" },
  employe: { id: "u-employe", role: "EMPLOYE" },
  admin: { id: "u-admin", role: "ADMIN" }, // reset et simulation J-7
};

export function acteurPourRole(role) {
  return ACTEURS[role] ?? ACTEURS.rh;
}

// Statut API -> statut écran. À l'écran, "validee" veut dire « compte créé » : VALIDEE et ACTIF y correspondent.
export const STATUT_VERS_ECRAN = {
  ENVOYEE: "envoyee",
  EN_COURS: "en_cours",
  EN_PAUSE: "en_pause",
  VALIDEE: "validee",
  REFUSEE: "refusee",
  ACTIF: "validee",
  DEPART_PROGRAMME: "depart_planifie",
  FERME: "ferme",
};

// Statut écran -> statut API visé
export const STATUT_ECRAN_VERS_API = {
  envoyee: "ENVOYEE",
  en_cours: "EN_COURS",
  en_pause: "EN_PAUSE",
  validee: "VALIDEE", // puis ACTIF dans la foulée (voir etapesChangerStatut)
  refusee: "REFUSEE",
  depart_planifie: "DEPART_PROGRAMME",
  ferme: "FERME",
};

// Dans les données locales du Membre 4, "validee" = compte créé, donc ACTIF côté backend
const STATUT_LOCAL_VERS_API = { ...STATUT_ECRAN_VERS_API, validee: "ACTIF" };

// Rôle API -> rôle écran (l'écran n'a pas d'ADMIN : « IT / Admin »)
function roleVersEcran(roleApi) {
  if (!roleApi || roleApi === "ADMIN" || roleApi === "SYSTEME") return "it";
  return roleApi.toLowerCase();
}

// Motif -> texte lisible pour l'écran
function noteMotif(motif, demandeInvestissement) {
  if (!motif) return "";
  if (motif === MOTIF_MATERIEL_INDISPONIBLE) {
    return demandeInvestissement ? "Matériel indisponible : demande d'achat lancée" : "Matériel indisponible";
  }
  return motif;
}

/* ---------- API -> écran ---------- */

// utilisateurs : Map id -> utilisateur (pour afficher le nom du manager et le rôle de l'auteur de chaque étape)
export function versEcran(d, utilisateurs = new Map()) {
  const manager = utilisateurs.get(d.managerId) ?? d.recapitulatif?.manager ?? null;
  const articles = d.besoinMateriel ?? [];
  return {
    id: d.id,
    nom: [d.collaborateur.prenom, d.collaborateur.nom].filter(Boolean).join(" "),
    email: d.collaborateur.email,
    poste: d.collaborateur.poste,
    pays: d.collaborateur.pays ?? "",
    service: d.collaborateur.service ?? "",
    manager: manager ? `${manager.prenom} ${manager.nom}` : "",
    managerId: d.managerId,
    materiel: articles.length ? articles.map((a) => (a.quantite > 1 ? `${a.quantite} × ${a.libelle}` : a.libelle)).join(" + ") : "Aucun",
    materielCodes: articles.map((a) => a.type),
    besoinMateriel: articles,
    statut: STATUT_VERS_ECRAN[d.statut] ?? d.statut,
    statutApi: d.statut,
    libelleStatut: d.libelleStatut,
    annonce: d.annonce,
    motifPause: d.pause ? noteMotif(d.pause.motif, d.pause.demandeInvestissement) : null,
    motifRefus: d.motifRefus ?? null,
    identifiant: d.recapitulatif?.identifiant ?? null,
    acces: d.recapitulatif?.accesAccordes ?? [],
    recapitulatif: d.recapitulatif ?? null,
    depart: d.depart?.dateFermeture ?? null,
    departApi: d.depart ?? null,
    conservation: d.depart?.conservation ? d.depart.conservation.toLowerCase() : null,
    suiviMailJours: d.depart?.dureeSuiviBoiteMail ?? null,
    historique: (d.historique ?? []).map((h) => ({
      date: h.date.slice(0, 10),
      statut: STATUT_VERS_ECRAN[h.nouveauStatut] ?? h.nouveauStatut,
      par: roleVersEcran(h.acteurId === "systeme" ? "SYSTEME" : utilisateurs.get(h.acteurId)?.role),
      note: h.nouveauStatut === "ACTIF" ? "Compte créé" : noteMotif(h.motif, h.demandeInvestissement),
    })),
    source: "api",
  };
}

/* ---------- écran -> API ---------- */

// Corps des appels POST /api/demandes/[id]/statut pour un changement demandé par l'écran.
// Un seul clic « validee » depuis EN_COURS donne deux étapes : VALIDEE puis ACTIF (création du compte).
export function etapesChangerStatut(demande, statutEcran, note = "", extra = {}) {
  const cible = STATUT_ECRAN_VERS_API[statutEcran];
  if (!cible) throw new Error(`Statut inconnu : ${statutEcran}`);
  const motifTexte = String(note ?? "").trim();

  switch (statutEcran) {
    case "validee": {
      const activation = { nouveauStatut: "ACTIF" };
      if (Array.isArray(extra.acces) && extra.acces.length) activation.accesAccordes = extra.acces;
      if (demande?.statutApi === "VALIDEE") return [activation];
      return [{ nouveauStatut: "VALIDEE" }, activation];
    }
    case "en_pause": {
      const materiel = extra.motif === MOTIF_MATERIEL_INDISPONIBLE || /^mat[ée]riel indisponible/i.test(motifTexte);
      if (materiel) {
        return [{ nouveauStatut: "EN_PAUSE", motif: MOTIF_MATERIEL_INDISPONIBLE, demandeInvestissement: extra.demandeInvestissement ?? true }];
      }
      return [{ nouveauStatut: "EN_PAUSE", motif: motifTexte }];
    }
    case "refusee":
      return [{ nouveauStatut: "REFUSEE", motif: motifTexte }];
    case "depart_planifie": {
      const corps = { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: extra.depart };
      if (extra.conservation) corps.conservation = String(extra.conservation).toUpperCase();
      if (extra.suiviMailJours != null && extra.suiviMailJours !== "") corps.dureeSuiviBoiteMail = Number(extra.suiviMailJours);
      if (extra.suiviPar) corps.suiviPar = extra.suiviPar;
      return [corps];
    }
    default:
      return [{ nouveauStatut: cible }];
  }
}

// Devine les codes de matériel à partir d'un ancien texte libre ("PC portable + écran")
export function materielDepuisTexte(texte) {
  const t = String(texte ?? "").toLowerCase();
  const codes = [];
  if (/pc|ordinateur|portable|laptop/.test(t)) codes.push("ORDINATEUR");
  if (/[ée]cran|monitor/.test(t)) codes.push("ECRAN");
  if (/t[ée]l[ée]phone|phone/.test(t)) codes.push("TELEPHONE");
  if (/badge/.test(t)) codes.push("BADGE");
  return codes;
}

// Jour "AAAA-MM-JJ" dans n jours
function dansJours(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Corps de POST /api/demandes à partir des données du formulaire de l'écran.
// donnees : { nom (ou prenom + nom), email, poste, pays, service?, manager (texte) ou managerId,
//             materielCodes (cases cochées) ou materiel (liste de codes ou ancien texte), dateArrivee? }
// managers : liste des comptes MANAGER (pour retrouver managerId à partir du nom)
export function corpsCreation(donnees, managers = []) {
  let prenom = String(donnees.prenom ?? "").trim();
  let nom = String(donnees.nom ?? "").trim();
  if (!prenom && nom.includes(" ")) {
    const morceaux = nom.split(/\s+/);
    prenom = morceaux[0];
    nom = morceaux.slice(1).join(" ");
  }

  let managerId = donnees.managerId;
  if (!managerId && donnees.manager) {
    const texte = String(donnees.manager).toLowerCase();
    managerId = managers.find((m) => texte.includes(`${m.prenom} ${m.nom}`.toLowerCase()))?.id;
  }

  let besoinMateriel = donnees.materielCodes;
  if (!Array.isArray(besoinMateriel)) {
    besoinMateriel = Array.isArray(donnees.materiel) ? donnees.materiel : materielDepuisTexte(donnees.materiel);
  }

  return {
    collaborateur: {
      prenom: prenom || nom,
      nom,
      email: String(donnees.email ?? "").trim(),
      poste: String(donnees.poste ?? "").trim(),
      pays: String(donnees.pays ?? "").trim(),
      service: String(donnees.service ?? "").trim(),
    },
    managerId,
    // Le formulaire du Mode Démo n'a pas encore de date d'arrivée : dans 14 jours par défaut
    dateArrivee: donnees.dateArrivee || dansJours(14),
    besoinMateriel,
  };
}

/* ---------- Mode local (secours) : mêmes règles que le backend ---------- */

// Renvoie un message d'erreur (en français) si le changement est interdit, sinon null.
export function verifierTransitionLocale(demande, statutEcran, roleEcran, note = "") {
  const depuis = demande.statutApi ?? STATUT_LOCAL_VERS_API[demande.statut];
  const cible = STATUT_ECRAN_VERS_API[statutEcran];
  if (!cible) return `Statut inconnu : ${statutEcran}`;

  // « validee » depuis EN_COURS = VALIDEE puis ACTIF ; depuis VALIDEE = activation seule
  const autorisee = statutEcran === "validee" ? ["EN_COURS", "VALIDEE"].includes(depuis) : (TRANSITIONS[depuis] ?? []).includes(cible);
  if (!autorisee) return `Transition interdite : ${depuis} → ${statutEcran === "validee" ? "VALIDEE" : cible}`;

  const roleApi = acteurPourRole(roleEcran).role;
  const rolesAutorises = ROLES_PAR_STATUT_CIBLE[cible] ?? [];
  if (!rolesAutorises.includes(roleApi)) return `Le rôle ${roleApi} ne peut pas passer une demande en ${cible}`;

  if (STATUTS_AVEC_MOTIF.includes(cible) && !String(note ?? "").trim()) return `Un motif est obligatoire pour passer en ${cible}`;
  return null;
}

// Statut API à retenir localement après un changement autorisé
export function statutApiApres(statutEcran) {
  return STATUT_LOCAL_VERS_API[statutEcran];
}
