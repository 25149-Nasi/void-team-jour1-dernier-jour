// PATCH /api/demandes/[id]/materiel — l'IT vérifie chaque article (DISPONIBLE / INDISPONIBLE) (IT, ADMIN)
// Corps : { "articles": [{ "id": "a1", "disponibilite": "DISPONIBLE" }, ...] }

import { routeApi, lireCorps } from "@/lib/api";
import { verifierMateriel } from "@/lib/demandes";

export const PATCH = routeApi(
  async ({ request, acteur, params }) => {
    const { articles } = await lireCorps(request);
    return verifierMateriel(params.id, articles, acteur);
  },
  { roles: ["IT"] },
);
