// POST /api/simuler/rappel-j7 — DÉMO JURY : déclenche tout de suite le rappel J-7 (ADMIN)
// Corps facultatif { "demandeId": "…" }. Sans demandeId : la demande en départ programmé
// dont la fermeture est la plus proche.

import { routeApi, lireCorps } from "@/lib/api";
import { simulerRappelJ7 } from "@/lib/demandes";

export const POST = routeApi(
  async ({ request }) => {
    const { demandeId } = await lireCorps(request);
    return simulerRappelJ7(demandeId);
  },
  { roles: ["ADMIN"] },
);
