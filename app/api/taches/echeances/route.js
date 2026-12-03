// POST /api/taches/echeances — traiter les échéances (ADMIN)
// Corps facultatif { "date": "AAAA-MM-JJ" } pour simuler une autre date du jour (démo).

import { routeApi, lireCorps } from "@/lib/api";
import { traiterEcheances, jourISO } from "@/lib/demandes";
import { ErreurMetier } from "@/lib/erreurs";

export const POST = routeApi(
  async ({ request }) => {
    const { date } = await lireCorps(request);
    let maintenant = new Date();
    if (date !== undefined) {
      // Midi UTC pour rester sur le bon jour quel que soit le fuseau
      maintenant = new Date(`${date}T12:00:00Z`);
      if (typeof date !== "string" || isNaN(maintenant) || jourISO(maintenant) !== date) {
        throw new ErreurMetier("date doit être au format AAAA-MM-JJ");
      }
    }
    return traiterEcheances(maintenant);
  },
  { roles: ["ADMIN"] },
);
