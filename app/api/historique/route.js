// GET /api/historique — journal global des changements de statut (ADMIN)

import { routeApi } from "@/lib/api";
import { listerHistorique } from "@/lib/demandes";

export const GET = routeApi(async ({ acteur }) => listerHistorique(acteur), { roles: ["ADMIN"] });
