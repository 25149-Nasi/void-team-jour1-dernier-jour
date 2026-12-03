// GET /api/boites-mail — suivi des boîtes mail des départs (IT, MANAGER pour son équipe, ADMIN)

import { routeApi } from "@/lib/api";
import { listerBoitesMail, traiterEcheances } from "@/lib/demandes";

export const GET = routeApi(
  async ({ acteur }) => {
    // Les échéances sont traitées avant la lecture, pour que les états soient à jour
    await traiterEcheances();
    return listerBoitesMail(acteur);
  },
  { roles: ["IT", "MANAGER"] },
);
