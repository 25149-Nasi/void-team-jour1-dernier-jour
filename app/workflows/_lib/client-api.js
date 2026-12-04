/*
 * Client des routes /api du membre 1 (voir API.md).
 * Même interface que backend-local.js : chaque fonction reçoit l'acteur
 * { id, role } et envoie les headers x-role / x-user-id.
 */

export class ErreurApi extends Error {
  constructor(message, statut = 400) {
    super(message);
    this.statut = statut;
  }
}

async function appel(acteur, chemin, { method = "GET", corps } = {}) {
  const reponse = await fetch(`/api${chemin}`, {
    method,
    headers: {
      "x-role": acteur.role,
      "x-user-id": acteur.id,
      ...(corps !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: corps !== undefined ? JSON.stringify(corps) : undefined,
    cache: "no-store",
  });
  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    /* réponse sans JSON */
  }
  if (!reponse.ok) throw new ErreurApi(donnees?.erreur ?? `Erreur ${reponse.status}`, reponse.status);
  return donnees;
}

const requete = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const texte = q.toString();
  return texte ? `?${texte}` : "";
};

export const moi = (acteur) => appel(acteur, "/moi");
export const listerUtilisateurs = (acteur, { role } = {}) => appel(acteur, `/utilisateurs${requete({ role })}`);
export const listerDemandes = (acteur, { statut } = {}) => appel(acteur, `/demandes${requete({ statut })}`);
export const obtenirDemande = (acteur, id) => appel(acteur, `/demandes/${encodeURIComponent(id)}`);
export const creerDemande = (acteur, corps) => appel(acteur, "/demandes", { method: "POST", corps });
export const changerStatut = (acteur, id, corps) => appel(acteur, `/demandes/${encodeURIComponent(id)}/statut`, { method: "POST", corps });
export const listerNotifications = (acteur) => appel(acteur, "/notifications");
export const marquerNotificationLue = (acteur, id) => appel(acteur, `/notifications/${encodeURIComponent(id)}`, { method: "PATCH", corps: { lue: true } });
export const simulerRappelJ7 = (acteur, demandeId) =>
  appel(acteur, "/simuler/rappel-j7", { method: "POST", corps: demandeId ? { demandeId } : {} });

/** Côté API, la base se réinitialise avec `npm run db:reset` (pas de route). */
export function reinitialiser() {
  throw new ErreurApi("Avec l'API, réinitialisez les données avec « npm run db:reset ».", 400);
}
