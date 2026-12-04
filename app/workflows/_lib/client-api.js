/*
 * Client des routes /api du membre 1 (voir API.md) : fetch("/api/...").
 * Même interface que backend-local.js : chaque fonction reçoit l'acteur
 * { id, role } et envoie les headers x-role / x-user-id.
 * Activé par NEXT_PUBLIC_FLOW_SOURCE=api (voir passerelle.js).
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
  const t = q.toString();
  return t ? `?${t}` : "";
};
const id = encodeURIComponent;

export const moi = (acteur) => appel(acteur, "/moi");
export const listerUtilisateurs = (acteur, { role } = {}) => appel(acteur, `/utilisateurs${requete({ role })}`);
export const listerDemandes = (acteur, { statut } = {}) => appel(acteur, `/demandes${requete({ statut })}`);
export const obtenirDemande = (acteur, demandeId) => appel(acteur, `/demandes/${id(demandeId)}`);
export const creerDemande = (acteur, corps) => appel(acteur, "/demandes", { method: "POST", corps });
export const verifierMateriel = (acteur, demandeId, articles) => appel(acteur, `/demandes/${id(demandeId)}/materiel`, { method: "PATCH", corps: { articles } });
export const changerStatut = (acteur, demandeId, corps) => appel(acteur, `/demandes/${id(demandeId)}/statut`, { method: "POST", corps });
export const obtenirGuide = (acteur, demandeId) => appel(acteur, `/guide${requete({ demandeId })}`);
export const marquerEtapeGuide = (acteur, corps, demandeId) => appel(acteur, `/guide${requete({ demandeId })}`, { method: "PATCH", corps });
export const listerBoitesMail = (acteur) => appel(acteur, "/boites-mail");
export const listerNotifications = (acteur) => appel(acteur, "/notifications");
export const marquerNotificationLue = (acteur, notificationId) => appel(acteur, `/notifications/${id(notificationId)}`, { method: "PATCH", corps: { lue: true } });
export const simulerRappelJ7 = (acteur, demandeId) => appel(acteur, "/simuler/rappel-j7", { method: "POST", corps: demandeId ? { demandeId } : {} });
export const reinitialiser = (acteur) => appel(acteur, "/admin/reset", { method: "POST" });
