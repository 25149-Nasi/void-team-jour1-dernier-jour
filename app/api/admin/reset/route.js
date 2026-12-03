// POST /api/admin/reset — remet les données de départ (data/db.seed.json) (ADMIN)
// Sert à réinitialiser la démo sur Vercel (Redis) avant le passage devant le jury.

import { routeApi } from "@/lib/api";
import { reinitialiserDb, lireDb } from "@/lib/db";

export const POST = routeApi(
  async () => {
    const { mode } = await reinitialiserDb();
    const db = await lireDb();
    return {
      message: "Données de départ restaurées",
      stockage: mode,
      utilisateurs: db.utilisateurs.length,
      demandes: db.demandes.length,
    };
  },
  { roles: ["ADMIN"] },
);
