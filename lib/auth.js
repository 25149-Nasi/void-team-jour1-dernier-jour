// "Authentification" simplifiée : pas de vrai login.
// Le front envoie le rôle et l'identifiant de l'utilisateur dans les headers
//   x-role    : RH | IT | MANAGER | ADMIN | EMPLOYE
//   x-user-id : id de l'utilisateur (voir data/db.json)

import { lireDb } from "./db.js";
import { ROLES } from "./constantes.js";
import { ErreurMetier } from "./erreurs.js";

// Lit et vérifie l'acteur de la requête. Renvoie { id, role, utilisateur }.
// On vérifie que l'utilisateur existe, qu'il est actif et que son rôle correspond au header.
export async function lireActeur(request) {
  const role = request.headers.get("x-role");
  const id = request.headers.get("x-user-id");

  if (!role || !id) {
    throw new ErreurMetier("Headers x-role et x-user-id obligatoires", 401);
  }
  if (!ROLES.includes(role)) {
    throw new ErreurMetier(`Rôle inconnu : ${role}`, 401);
  }

  const db = await lireDb();
  const utilisateur = db.utilisateurs.find((u) => u.id === id);
  if (!utilisateur) {
    throw new ErreurMetier("Utilisateur inconnu", 401);
  }
  if (utilisateur.role !== role) {
    throw new ErreurMetier("Le rôle ne correspond pas à cet utilisateur", 403);
  }
  if (!utilisateur.actif) {
    throw new ErreurMetier("Compte désactivé", 403);
  }

  return { id, role, utilisateur };
}

// Vérifie que l'acteur a l'un des rôles demandés (ADMIN passe toujours).
export function exigerRole(acteur, roles) {
  if (acteur.role === "ADMIN") return;
  if (!roles.includes(acteur.role)) {
    throw new ErreurMetier(`Action réservée aux rôles : ${roles.join(", ")}`, 403);
  }
}
