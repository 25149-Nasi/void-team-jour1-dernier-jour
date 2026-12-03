// GET   /api/guide               — guide de prise en main et progression
// PATCH /api/guide               — marquer une étape terminée : { "etapeId": "securite", "terminee": true }
// EMPLOYE : son propre guide. Autres rôles (lecture) et ADMIN (écriture) : ajouter ?demandeId=…

import { routeApi, lireCorps } from "@/lib/api";
import { obtenirGuide, marquerEtapeGuide } from "@/lib/guide";

export const GET = routeApi(async ({ request, acteur }) => {
  const demandeId = request.nextUrl.searchParams.get("demandeId") || undefined;
  return obtenirGuide(acteur, demandeId);
});

export const PATCH = routeApi(async ({ request, acteur }) => {
  const demandeId = request.nextUrl.searchParams.get("demandeId") || undefined;
  return marquerEtapeGuide(acteur, await lireCorps(request), demandeId);
});
