/*
 * Annotations front, absentes du contrat d'API (API.md) :
 *   - site       : site d'arrivée (carte des sites, fuseau, météo d'accueil)
 *   - delegation : adresse de délégation e-mail + réponse automatique au départ
 *   - checklist  : checklist d'accueil du manager
 *
 * Stockées localement par id de demande, JAMAIS envoyées à l'API.
 * Écart à proposer au membre 1 si l'équipe veut les persister côté serveur.
 */

const CLE = "flow-annotations-v1";

let cache = null;
const ecouteurs = new Set();

function lire() {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(CLE) ?? "{}");
  } catch {
    cache = {};
  }
  return cache;
}

function ecrire(suivant) {
  cache = suivant;
  try {
    localStorage.setItem(CLE, JSON.stringify(suivant));
  } catch {
    /* ignore */
  }
  ecouteurs.forEach((l) => l());
}

export function annotationsDe(id) {
  return lire()[id] ?? {};
}

export function annoter(id, patch) {
  const tout = lire();
  ecrire({ ...tout, [id]: { ...tout[id], ...patch } });
}

export function basculerChecklist(id, item) {
  const liste = annotationsDe(id).checklist ?? [];
  annoter(id, { checklist: liste.includes(item) ? liste.filter((x) => x !== item) : [...liste, item] });
}

export function reinitialiserAnnotations() {
  ecrire({});
}

export function invaliderAnnotations() {
  cache = null;
  ecouteurs.forEach((l) => l());
}

export function abonnerAnnotations(l) {
  ecouteurs.add(l);
  return () => ecouteurs.delete(l);
}

export function instantaneAnnotations() {
  return lire();
}

export const CLE_ANNOTATIONS = CLE;
