// GET /api/utilisateurs?role=MANAGER — liste des utilisateurs (RH, IT, ADMIN)

import { routeApi } from "@/lib/api";
import { listerUtilisateurs } from "@/lib/utilisateurs";

export const GET = routeApi(
  async ({ request, acteur }) => {
    const role = request.nextUrl.searchParams.get("role") || undefined;
    return listerUtilisateurs(acteur, { role });
  },
  { roles: ["RH", "IT"] },
);
