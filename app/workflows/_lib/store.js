import { useEffect, useSyncExternalStore } from "react";
import passerelle, { SOURCE } from "./passerelle";
import { CLE_STOCKAGE, invaliderCache, reinitialiser } from "./backend-local";
import {
  CLE_ANNOTATIONS,
  abonnerAnnotations,
  instantaneAnnotations,
  invaliderAnnotations,
  reinitialiserAnnotations,
} from "./annotations";
import { ACTEURS, MANAGERS_DEMO } from "./contrat";

/*
 * Store des workflows (membre 2).
 *
 * Cache par acteur des réponses de l'API (ou du backend simulé) :
 *   vue(acteur)   → { demandes, notifications, erreur }   (GET /api/demandes + /api/notifications)
 *   detail(id)    → demande + historique                  (GET /api/demandes/[id])
 *   utilisateurs  → comptes                               (GET /api/utilisateurs)
 * Après chaque action (agir), tout ce qui est en cache est rechargé.
 *
 * Côté serveur les instantanés valent null : la page pré-rendue affiche
 * un squelette, les données sont chargées dans le navigateur.
 */

const vues = new Map(); // acteurId → { acteur, demandes, notifications, erreur }
const details = new Map(); // `${acteurId}:${demandeId}` → { acteur, demande, erreur }
let utilisateurs = null;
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

/* ---------- Chargements ---------- */

async function charger(cle, fn) {
  if (enCours.has(cle)) return;
  enCours.add(cle);
  try {
    await fn();
  } finally {
    enCours.delete(cle);
    emettre();
  }
}

function chargerVue(acteur) {
  return charger(`vue:${acteur.id}`, async () => {
    try {
      const [demandes, notifications] = await Promise.all([passerelle.listerDemandes(acteur), passerelle.listerNotifications(acteur)]);
      vues.set(acteur.id, { acteur, demandes, notifications, erreur: null });
    } catch (e) {
      vues.set(acteur.id, { acteur, demandes: [], notifications: [], erreur: e.message });
    }
  });
}

function chargerDetail(acteur, id) {
  const cle = `${acteur.id}:${id}`;
  return charger(`detail:${cle}`, async () => {
    try {
      details.set(cle, { acteur, demande: await passerelle.obtenirDemande(acteur, id), erreur: null });
    } catch (e) {
      details.set(cle, { acteur, demande: null, erreur: e.message });
    }
  });
}

function chargerUtilisateurs() {
  return charger("utilisateurs", async () => {
    try {
      utilisateurs = await passerelle.listerUtilisateurs(ACTEURS.rh);
    } catch {
      utilisateurs = [];
    }
  });
}

/** Recharge tout ce qui est en cache (après une action ou un changement dans un autre onglet). */
export async function rafraichir() {
  const aRecharger = [...vues.values()].map((v) => chargerVue(v.acteur));
  const detailsARecharger = [...details.entries()].map(([, d]) => d);
  details.clear();
  await Promise.all([
    ...aRecharger,
    ...detailsARecharger.filter((d) => d.demande).map((d) => chargerDetail(d.acteur, d.demande.id)),
    chargerUtilisateurs(),
  ]);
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
  if (SOURCE === "api") passerelle.reinitialiser();
  reinitialiser();
  reinitialiserAnnotations();
  await rafraichir();
}

/* ---------- Hooks ---------- */

export function useVue(acteur) {
  const instantane = useSyncExternalStore(abonner, () => vues.get(acteur.id) ?? null, () => null);
  useEffect(() => {
    if (!vues.has(acteur.id)) chargerVue(acteur);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acteur.id, acteur.role]);
  return instantane;
}

export function useDetail(acteur, id) {
  const cle = `${acteur.id}:${id}`;
  const instantane = useSyncExternalStore(abonner, () => (id ? details.get(cle) ?? null : null), () => null);
  useEffect(() => {
    if (id && !details.has(cle)) chargerDetail(acteur, id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return instantane;
}

export function useUtilisateurs() {
  const instantane = useSyncExternalStore(abonner, () => utilisateurs, () => null);
  useEffect(() => {
    if (utilisateurs === null) chargerUtilisateurs();
  }, []);
  return instantane;
}

export function useAnnotations() {
  return useSyncExternalStore(abonnerAnnotations, instantaneAnnotations, () => null);
}

/* ---------- Manager consulté (préférence locale) ---------- */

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
