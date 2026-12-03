// PATCH /api/notifications/[id] — marquer une notification comme lue (destinataire uniquement)

import { routeApi, lireCorps } from "@/lib/api";
import { marquerNotificationLue } from "@/lib/notifications";
import { ErreurMetier } from "@/lib/erreurs";

export const PATCH = routeApi(async ({ request, acteur, params }) => {
  const { lue } = await lireCorps(request);
  if (lue !== true) throw new ErreurMetier('Seul { "lue": true } est accepté');
  return marquerNotificationLue(params.id, acteur);
});
