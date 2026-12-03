// GET /api/demandes/[id] — une demande avec son historique (tous les rôles, si visible)

import { routeApi } from "@/lib/api";
import { obtenirDemande } from "@/lib/demandes";

export const GET = routeApi(async ({ acteur, params }) => obtenirDemande(params.id, acteur));
