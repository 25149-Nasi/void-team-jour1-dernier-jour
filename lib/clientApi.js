// Client navigateur des routes /api (voir API.md).
// Repris du client du Membre 2 (app/workflows/_lib/client-api.js), avec en plus :
//  - une limite de temps (pour détecter vite une API qui ne répond pas) ;
//  - les routes ajoutées depuis : reset, matériel, guide, boîtes mail.
// Chaque fonction reçoit l'acteur { id, role } et envoie les headers x-role / x-user-id.

export class ErreurApi extends Error {
  // statut : code HTTP, ou 0 si le serveur n'a pas répondu (réseau, délai dépassé)
  constructor(message, statut = 400) {
    super(message);
    this.name = "ErreurApi";
    this.statut = statut;
  }

  // Vrai si l'API est injoignable ou en panne (et non une simple règle métier refusée)
  get apiIndisponible() {
    return this.statut === 0 || this.statut >= 500;
  }
}

const DELAI_MS = 4000;

async function appel(acteur, chemin, { method = "GET", corps } = {}) {
  let reponse;
  try {
    reponse = await fetch(`/api${chemin}`, {
      method,
      headers: {
        "x-role": acteur.role,
        "x-user-id": acteur.id,
        ...(corps !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: corps !== undefined ? JSON.stringify(corps) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(DELAI_MS),
    });
  } catch {
    throw new ErreurApi("Le serveur ne répond pas", 0);
  }
  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    // réponse sans JSON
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
export const listerDemandes = (acteur, { statut, avecHistorique } = {}) =>
  appel(acteur, `/demandes${requete({ statut, avecHistorique: avecHistorique ? 1 : undefined })}`);
export const obtenirDemande = (acteur, id) => appel(acteur, `/demandes/${encodeURIComponent(id)}`);
export const creerDemande = (acteur, corps) => appel(acteur, "/demandes", { method: "POST", corps });
export const verifierMateriel = (acteur, id, articles) =>
  appel(acteur, `/demandes/${encodeURIComponent(id)}/materiel`, { method: "PATCH", corps: { articles } });
export const changerStatut = (acteur, id, corps) => appel(acteur, `/demandes/${encodeURIComponent(id)}/statut`, { method: "POST", corps });
export const listerNotifications = (acteur) => appel(acteur, "/notifications");
export const marquerNotificationLue = (acteur, id) => appel(acteur, `/notifications/${encodeURIComponent(id)}`, { method: "PATCH", corps: { lue: true } });
export const listerBoitesMail = (acteur) => appel(acteur, "/boites-mail");
export const obtenirGuide = (acteur, demandeId) => appel(acteur, `/guide${requete({ demandeId })}`);
export const marquerEtapeGuide = (acteur, corps, demandeId) => appel(acteur, `/guide${requete({ demandeId })}`, { method: "PATCH", corps });
export const simulerRappelJ7 = (acteur, demandeId) => appel(acteur, "/simuler/rappel-j7", { method: "POST", corps: demandeId ? { demandeId } : {} });
export const reinitialiser = (acteur) => appel(acteur, "/admin/reset", { method: "POST" });
