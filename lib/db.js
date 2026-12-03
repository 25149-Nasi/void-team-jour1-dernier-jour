// Accès aux données. C'est le SEUL module qui lit ou écrit la base.
//
// Deux modes de stockage, choisis automatiquement :
//  - REDIS (Vercel) : si KV_REST_API_URL / KV_REST_API_TOKEN ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
//    existent, toute la base est stockée dans Upstash Redis sous la clé "flakt:db".
//    Si la clé est vide, elle est initialisée avec data/db.seed.json.
//  - FICHIER (développement local) : data/db.json, ignoré par Git. Tant qu'il n'existe pas, on lit data/db.seed.json.

import { promises as fs } from "fs";
import path from "path";
import { Redis } from "@upstash/redis";
import { ErreurMetier } from "./erreurs.js";

export const CHEMIN_DB = path.join(process.cwd(), "data", "db.json");
export const CHEMIN_SEED = path.join(process.cwd(), "data", "db.seed.json");

const CLE_DB = "flakt:db";
const CLE_VERROU = "flakt:db:verrou";

// Structure vide utilisée si aucune donnée n'existe encore
const DB_VIDE = { utilisateurs: [], demandes: [], historique: [], notifications: [] };

/* ---------- Choix du mode de stockage ---------- */

// Identifiants Redis lus dans les variables d'environnement (paire Vercel KV, sinon paire Upstash)
function identifiantsRedis() {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return { url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN };
  }
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return { url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN };
  }
  return null;
}

// "redis" ou "fichier"
export function modeStockage() {
  return identifiantsRedis() ? "redis" : "fichier";
}

// Client Redis créé une seule fois. cache "no-store" : Next.js ne doit jamais mettre ces réponses en cache.
let clientRedis = null;
function redis() {
  clientRedis ??= new Redis({ ...identifiantsRedis(), cache: "no-store" });
  return clientRedis;
}

/* ---------- Fichiers JSON ---------- */

// Lit un fichier JSON, ou renvoie null s'il n'existe pas.
async function lireFichierJson(chemin) {
  try {
    return JSON.parse(await fs.readFile(chemin, "utf8"));
  } catch (erreur) {
    if (erreur.code === "ENOENT") return null;
    throw erreur;
  }
}

// Données de départ (data/db.seed.json)
async function lireSeed() {
  const seed = await lireFichierJson(CHEMIN_SEED);
  if (!seed) throw new Error(`Fichier de départ introuvable : ${CHEMIN_SEED}`);
  return seed;
}

/* ---------- Lecture / écriture ---------- */

// Lit toute la base et la renvoie sous forme d'objet JS.
export async function lireDb() {
  let donnees;
  if (modeStockage() === "redis") {
    donnees = await redis().get(CLE_DB);
    if (!donnees) {
      // Clé vide : on l'initialise avec les données de départ (nx = sans écraser si une autre instance l'a fait)
      await redis().set(CLE_DB, await lireSeed(), { nx: true });
      donnees = await redis().get(CLE_DB);
    }
  } else {
    // db.json n'existe pas encore : on part de db.seed.json (db.json sera créé à la première écriture)
    donnees = (await lireFichierJson(CHEMIN_DB)) ?? (await lireFichierJson(CHEMIN_SEED));
  }
  return { ...structuredClone(DB_VIDE), ...(donnees ?? {}) };
}

// Écrit toute la base.
export async function ecrireDb(db) {
  if (modeStockage() === "redis") {
    await redis().set(CLE_DB, db);
    return;
  }
  // Fichier : on écrit d'abord un fichier temporaire puis on le renomme,
  // pour ne jamais laisser un JSON à moitié écrit en cas de plantage.
  const contenu = JSON.stringify(db, null, 2) + "\n";
  await fs.mkdir(path.dirname(CHEMIN_DB), { recursive: true });
  const cheminTemp = `${CHEMIN_DB}.${process.pid}.tmp`;
  await fs.writeFile(cheminTemp, contenu, "utf8");
  try {
    await fs.rename(cheminTemp, CHEMIN_DB);
  } catch {
    // Sous Windows, le renommage peut échouer si le fichier est ouvert ailleurs : on écrit directement.
    await fs.writeFile(CHEMIN_DB, contenu, "utf8");
    await fs.rm(cheminTemp, { force: true });
  }
}

/* ---------- Modifications une par une ---------- */

// File d'attente locale : dans un même processus, les modifications passent une par une.
let fileAttente = Promise.resolve();

// En mode Redis, plusieurs instances serverless peuvent tourner en même temps :
// un verrou dans Redis garantit qu'une seule modification a lieu à la fois.
async function avecVerrouRedis(action) {
  const jeton = nouvelId();
  const limite = Date.now() + 10_000;
  while (!(await redis().set(CLE_VERROU, jeton, { nx: true, px: 10_000 }))) {
    if (Date.now() > limite) throw new ErreurMetier("La base est occupée, réessayez dans un instant", 503);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  try {
    return await action();
  } finally {
    // On ne libère que notre propre verrou (il a pu expirer et être repris entre-temps)
    if ((await redis().get(CLE_VERROU)) === jeton) await redis().del(CLE_VERROU);
  }
}

// Lit la base, applique la fonction `modification(db)`, puis enregistre.
// La valeur renvoyée par `modification` est renvoyée à l'appelant.
// Si `modification` lève une erreur, rien n'est enregistré.
// Attention : ne pas appeler modifierDb à l'intérieur d'une autre modification (blocage).
export function modifierDb(modification) {
  const executer = async () => {
    const db = await lireDb();
    const avant = JSON.stringify(db);
    const valeur = await modification(db);
    // On n'écrit que si quelque chose a changé (évite des écritures inutiles à chaque lecture)
    if (JSON.stringify(db) !== avant) await ecrireDb(db);
    return valeur;
  };
  const resultat = fileAttente.then(() => (modeStockage() === "redis" ? avecVerrouRedis(executer) : executer()));
  // La file continue même si cette modification a échoué
  fileAttente = resultat.catch(() => {});
  return resultat;
}

// Remet les données de départ (data/db.seed.json), dans Redis ou dans data/db.json.
export async function reinitialiserDb() {
  const seed = await lireSeed();
  await modifierDb((db) => {
    for (const cle of Object.keys(db)) delete db[cle];
    Object.assign(db, structuredClone(DB_VIDE), seed);
  });
  return { mode: modeStockage() };
}

// Génère un identifiant unique
export function nouvelId() {
  return crypto.randomUUID();
}
