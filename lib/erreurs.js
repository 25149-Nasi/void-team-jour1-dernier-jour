// Erreur métier : porte un code HTTP pour que les routes API puissent répondre proprement.
export class ErreurMetier extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ErreurMetier";
    this.status = status;
  }
}

// Transforme une erreur en réponse JSON { erreur } avec le bon code HTTP.
// À utiliser dans le catch de chaque route API.
export function reponseErreur(erreur) {
  if (erreur instanceof ErreurMetier) {
    return Response.json({ erreur: erreur.message }, { status: erreur.status });
  }
  console.error(erreur);
  return Response.json({ erreur: "Erreur interne du serveur" }, { status: 500 });
}
