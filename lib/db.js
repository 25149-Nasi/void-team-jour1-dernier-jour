// Accès au fichier de données data/db.json.
// C'est le SEUL module qui lit ou écrit ce fichier.

import { promises as fs } from "fs";
import path from "path";

// db.json change pendant l'utilisation : il est ignoré par Git.
// db.seed.json est l'état de départ versionné, utilisé tant que db.json n'existe pas.
export const CHEMIN_DB = path.join(process.cwd(), "data", "db.json");
export const CHEMIN_SEED = path.join(process.cwd(), "data", "db.seed.json");

// Structure vide utilisée si le fichier n'existe pas encore
const DB_VIDE = { utilisateurs: [], demandes: [], historique: [], notifications: [] };

// File d'attente : les modifications passent une par une pour éviter
// que deux requêtes simultanées s'écrasent mutuellement.
let fileAttente = Promise.resolve();

// Lit un fichier JSON, ou renvoie null s'il n'existe pas.
async function lireFichierJson(chemin) {
  try {
    return JSON.parse(await fs.readFile(chemin, "utf8"));
  } catch (erreur) {
    if (erreur.code === "ENOENT") return null;
    throw erreur;
  }
}

// Lit toute la base et la renvoie sous forme d'objet JS.
// Si db.json n'existe pas encore, on part de db.seed.json (db.json sera créé à la première écriture).
export async function lireDb() {
  const donnees = (await lireFichierJson(CHEMIN_DB)) ?? (await lireFichierJson(CHEMIN_SEED)) ?? {};
  return { ...structuredClone(DB_VIDE), ...donnees };
}

// Écrit toute la base. On écrit d'abord un fichier temporaire puis on le renomme,
// pour ne jamais laisser un JSON à moitié écrit en cas de plantage.
export async function ecrireDb(db) {
  await fs.mkdir(path.dirname(CHEMIN_DB), { recursive: true });
  const cheminTemp = `${CHEMIN_DB}.${process.pid}.tmp`;
  await fs.writeFile(cheminTemp, JSON.stringify(db, null, 2) + "\n", "utf8");
  try {
    await fs.rename(cheminTemp, CHEMIN_DB);
  } catch (erreur) {
    // Sous Windows, le renommage peut échouer si le fichier est ouvert ailleurs : on écrit directement.
    await fs.writeFile(CHEMIN_DB, JSON.stringify(db, null, 2) + "\n", "utf8");
    await fs.rm(cheminTemp, { force: true });
  }
}

// Lit la base, applique la fonction `modification(db)`, puis enregistre.
// La valeur renvoyée par `modification` est renvoyée à l'appelant.
// Si `modification` lève une erreur, rien n'est enregistré.
// Attention : ne pas appeler modifierDb à l'intérieur d'une autre modification (blocage).
export function modifierDb(modification) {
  const resultat = fileAttente.then(async () => {
    const db = await lireDb();
    const avant = JSON.stringify(db);
    const valeur = await modification(db);
    // On n'écrit que si quelque chose a changé (évite des écritures inutiles à chaque lecture)
    if (JSON.stringify(db) !== avant) await ecrireDb(db);
    return valeur;
  });
  // La file continue même si cette modification a échoué
  fileAttente = resultat.catch(() => {});
  return resultat;
}

// Génère un identifiant unique
export function nouvelId() {
  return crypto.randomUUID();
}
