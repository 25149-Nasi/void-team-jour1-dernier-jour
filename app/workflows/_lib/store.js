import { useEffect, useSyncExternalStore } from "react";
import passerelle, { SOURCE } from "./passerelle";
import { CLE_STOCKAGE, invaliderCache } from "./backend-local";
import { CLE_ANNOTATIONS, abonnerAnnotations, instantaneAnnotations, invaliderAnnotations, reinitialiserAnnotations } from "./annotations";
import { ACTEURS, MANAGERS_DEMO } from "./contrat";

/*
 * Store des workflows (membre 2).
 *
 * Cache des réponses de l'API (ou du backend simulé), une entrée par ressource :
 *   vue:<acteur>            GET /api/demandes + GET /api/notifications
 *   detail:<acteur>:<id>    GET /api/demandes/[id] (avec historique)
 *   guide:<acteur>:<id>     GET /api/guide?demandeId=
 *   boites:<acteur>         GET /api/boites-mail
 *   utilisateurs            GET /api/utilisateurs
 * Après chaque action (agir), toutes les entrées en cache sont rechargées :
 * le suivi est donc à jour immédiatement dans chaque vue.
 *
 * Côté serveur les instantanés valent null : chaque vue pré-rend son
 * squelette, les données arrivent dans le navigateur.
 */

const cache = new Map(); // cle → { valeur, erreur }
const chargeurs = new Map(); // cle → () => Promise
const enCours = new Set();
const ecouteurs = new Set();

const emettre = () => ecouteurs.forEach((l) => l());

function surStockage(e) {
  if (e.key === CLE_STOCKAGE) {
    invaliderCache();
    rafraichir();
  } else if (e.key === CLE_ANNOTATIONS) {
    invaliderAnnotations();
  } else if (e.key === CLE_MANAGER) {
    emettre();
  }
}

function abonner(l) {
  ecouteurs.add(l);
  if (ecouteurs.size === 1) window.addEventListener("storage", surStockage);
  return () => {
    ecouteurs.delete(l);
    if (ecouteurs.size === 0) window.removeEventListener("storage", surStockage);
  };
}

async function charger(cle) {
  if (enCours.has(cle)) return;
  enCours.add(cle);
  try {
    cache.set(cle, { valeur: await chargeurs.get(cle)(), erreur: null });
  } catch (e) {
    cache.set(cle, { valeur: null, erreur: e.message });
  } finally {
    enCours.delete(cle);
    emettre();
  }
}

/** Recharge tout ce qui est en cache (après une action ou un changement dans un autre onglet). */
export function rafraichir() {
  return Promise.all([...cache.keys()].map(charger));
}

/**
 * Exécute une action métier puis rafraîchit le cache.
 *   await agir((api) => api.changerStatut(ACTEURS.it, id, { nouveauStatut: "VALIDEE" }))
 * Les erreurs de l'API ({ erreur }) remontent avec leur message.
 */
export async function agir(operation) {
  const resultat = await operation(passerelle);
  await rafraichir();
  return resultat;
}

export async function reinitialiserDemo() {
  const r = await passerelle.reinitialiser(ACTEURS.admin);
  reinitialiserAnnotations();
  await rafraichir();
  return r;
}

/* ---------- Hooks ---------- */

function useRessource(cle, chargeur) {
  const instantane = useSyncExternalStore(abonner, () => (cle ? cache.get(cle) ?? null : null), () => null);
  useEffect(() => {
    if (!cle) return;
    chargeurs.set(cle, chargeur);
    if (!cache.has(cle)) charger(cle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return instantane;
}

/** { demandes, notifications } de l'acteur, ou null pendant le chargement. erreur si l'appel échoue. */
export function useVue(acteur) {
  const r = useRessource(`vue:${acteur.id}`, async () => {
    const [demandes, notifications] = await Promise.all([passerelle.listerDemandes(acteur), passerelle.listerNotifications(acteur)]);
    return { demandes, notifications };
  });
  if (!r) return null;
  return r.erreur ? { demandes: [], notifications: [], erreur: r.erreur } : { ...r.valeur, erreur: null };
}

/**
 * Recharge une seule demande (GET /api/demandes/[id]). Sans effet si un
 * chargement de cette demande est déjà en cours : pas de requêtes concurrentes.
 */
export function rechargerDetail(acteur, id) {
  const cle = `detail:${acteur.id}:${id}`;
  if (!chargeurs.has(cle) || enCours.has(cle)) return Promise.resolve();
  return charger(cle);
}

/** Demande + historique. */
export function useDetail(acteur, id) {
  return useRessource(id ? `detail:${acteur.id}:${id}` : null, () => passerelle.obtenirDemande(acteur, id));
}

/** Guide de prise en main d'une demande activée (lecture). */
export function useGuide(acteur, demandeId) {
  return useRessource(demandeId ? `guide:${acteur.id}:${demandeId}` : null, () => passerelle.obtenirGuide(acteur, demandeId));
}

export function useBoitesMail(acteur) {
  return useRessource(`boites:${acteur.id}`, () => passerelle.listerBoitesMail(acteur));
}

export function useUtilisateurs() {
  return useRessource("utilisateurs", () => passerelle.listerUtilisateurs(ACTEURS.rh))?.valeur ?? null;
}

export function useAnnotations() {
  return useSyncExternalStore(abonnerAnnotations, instantaneAnnotations, () => null);
}

/* ---------- Manager consulté (préférence locale de démo) ---------- */

const CLE_MANAGER = "flow-manager-courant";

function lireManager() {
  try {
    const id = localStorage.getItem(CLE_MANAGER);
    if (MANAGERS_DEMO.includes(id)) return id;
  } catch {
    /* ignore */
  }
  return MANAGERS_DEMO[0];
}

export function useManagerCourant() {
  const id = useSyncExternalStore(abonner, lireManager, () => MANAGERS_DEMO[0]);
  const changer = (nouveau) => {
    try {
      localStorage.setItem(CLE_MANAGER, nouveau);
    } catch {
      /* ignore */
    }
    emettre();
  };
  return [id, changer];
}

export { SOURCE };
