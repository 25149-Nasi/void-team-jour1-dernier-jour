// POST /api/demandes/[id]/statut — changer le statut d'une demande
// Les rôles autorisés dépendent de la transition : la vérification est faite dans changerStatut.

import { routeApi, lireCorps } from "@/lib/api";
import { changerStatut } from "@/lib/demandes";
import { ErreurMetier } from "@/lib/erreurs";

export const POST = routeApi(async ({ request, acteur, params }) => {
  const { nouveauStatut, ...options } = await lireCorps(request);
  if (!nouveauStatut) throw new ErreurMetier("nouveauStatut est obligatoire");
  return changerStatut(params.id, nouveauStatut, acteur, options);
});
