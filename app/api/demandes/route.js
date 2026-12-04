// GET  /api/demandes?statut=… — demandes visibles par l'acteur (tous les rôles, filtré)
// POST /api/demandes          — créer une demande d'arrivée (RH, ADMIN)

import { routeApi, lireCorps } from "@/lib/api";
import { listerDemandes, creerDemande, traiterEcheances } from "@/lib/demandes";

export const GET = routeApi(async ({ request, acteur }) => {
  // Les échéances (rappel J-7, fermeture, anonymisation) sont traitées automatiquement avant la lecture
  await traiterEcheances();
  const params = request.nextUrl.searchParams;
  const statut = params.get("statut") || undefined;
  const avecHistorique = ["1", "true"].includes(params.get("avecHistorique"));
  return listerDemandes(acteur, { statut, avecHistorique });
});

export const POST = routeApi(
  async ({ request, acteur }) => {
    const demande = await creerDemande(await lireCorps(request), acteur);
    return Response.json(demande, { status: 201 });
  },
  { roles: ["RH"] },
);
