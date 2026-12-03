// Appels à l'API du backend (voir API.md du Membre 1) pour la page d'activation.
//
// Il n'y a pas encore de vraie connexion : on utilise le compte de démo de
// l'employé. À remplacer par l'utilisateur choisi dans le sélecteur de rôle
// quand il sera disponible pour toute l'application.
export const UTILISATEUR_DEMO = { id: "u-employe", role: "EMPLOYE" };

// Erreur d'API avec le code HTTP, pour distinguer « compte pas encore activé » (409) des autres cas.
export class ErreurApi extends Error {
  constructor(message, statut) {
    super(message);
    this.statut = statut;
  }
}

export async function appelerApi(chemin, { method = "GET", corps } = {}) {
  let reponse;
  try {
    reponse = await fetch(chemin, {
      method,
      headers: {
        "x-role": UTILISATEUR_DEMO.role,
        "x-user-id": UTILISATEUR_DEMO.id,
        ...(corps ? { "Content-Type": "application/json" } : {}),
      },
      body: corps ? JSON.stringify(corps) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ErreurApi(
      "Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.",
      0,
    );
  }

  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new ErreurApi(
      donnees?.erreur ?? `Erreur inattendue du serveur (code ${reponse.status}).`,
      reponse.status,
    );
  }
  return donnees;
}

export function formaterDate(valeur, avecHeure = false) {
  if (!valeur) return "";
  // Une date seule (« 2026-12-03 ») est lue en heure locale pour ne pas décaler d'un jour.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(valeur)
    ? new Date(`${valeur}T00:00:00`)
    : new Date(valeur);
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    ...(avecHeure ? { timeStyle: "short" } : {}),
  }).format(date);
}
