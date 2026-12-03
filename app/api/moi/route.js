// GET /api/moi — l'utilisateur courant (tous les rôles)

import { routeApi } from "@/lib/api";

export const GET = routeApi(async ({ acteur }) => acteur.utilisateur);
