// GET /api/notifications — notifications de l'utilisateur ou de son rôle (tous les rôles)

import { routeApi } from "@/lib/api";
import { listerNotifications } from "@/lib/notifications";
import { traiterEcheances } from "@/lib/demandes";

export const GET = routeApi(async ({ acteur }) => {
  // Les échéances sont traitées avant la lecture, pour que les rappels apparaissent à temps
  await traiterEcheances();
  return listerNotifications(acteur);
});
