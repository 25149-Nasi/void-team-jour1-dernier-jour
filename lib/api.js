// Outils communs aux routes de app/api : vérification de l'acteur, lecture du corps, gestion des erreurs.

import { unstable_rethrow } from "next/navigation";
import { lireActeur, exigerRole } from "./auth.js";
import { ErreurMetier, reponseErreur } from "./erreurs.js";

// Enveloppe une route :
//  - lit et vérifie l'acteur (headers x-role / x-user-id) à CHAQUE appel ;
//  - vérifie les rôles autorisés si `roles` est donné (ADMIN passe toujours) ;
//  - attend les paramètres dynamiques (params est une promesse dans cette version de Next.js) ;
//  - transforme les erreurs en réponse JSON { erreur }.
// Le handler reçoit { request, acteur, params } et renvoie soit une Response, soit des données (envoyées en JSON).
export function routeApi(handler, { roles } = {}) {
  return async function (request, contexte) {
    try {
      const acteur = await lireActeur(request);
      if (roles) exigerRole(acteur, roles);
      const params = contexte?.params ? await contexte.params : {};
      const resultat = await handler({ request, acteur, params });
      return resultat instanceof Response ? resultat : Response.json(resultat);
    } catch (erreur) {
      // Les signaux internes de Next.js (ex. arrêt du prérendu au build quand on lit les headers)
      // ne sont pas de vraies erreurs : on les relance pour que Next.js les gère lui-même.
      unstable_rethrow(erreur);
      return reponseErreur(erreur);
    }
  };
}

// Lit le corps JSON de la requête. Un corps vide donne {}.
export async function lireCorps(request) {
  const texte = await request.text();
  if (!texte.trim()) return {};
  try {
    const corps = JSON.parse(texte);
    if (corps === null || typeof corps !== "object" || Array.isArray(corps)) throw new Error();
    return corps;
  } catch {
    throw new ErreurMetier("Corps de requête JSON invalide");
  }
}
