// Lecture des utilisateurs.

import { lireDb } from "./db.js";
import { exigerRole } from "./auth.js";

// Liste des utilisateurs (RH, IT et ADMIN). Filtre optionnel par rôle, ex. { role: "MANAGER" }.
export async function listerUtilisateurs(acteur, { role } = {}) {
  exigerRole(acteur, ["RH", "IT"]);
  const db = await lireDb();
  return db.utilisateurs.filter((u) => !role || u.role === role);
}

// Génère un identifiant de connexion unique "prenom.nom" (sans accents ni espaces).
export function genererIdentifiant(db, prenom, nom) {
  const nettoyer = (texte) =>
    texte
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const base = `${nettoyer(prenom)}.${nettoyer(nom)}`;
  let identifiant = base;
  let numero = 2;
  while (db.utilisateurs.some((u) => u.identifiant === identifiant)) {
    identifiant = `${base}${numero++}`;
  }
  return identifiant;
}
