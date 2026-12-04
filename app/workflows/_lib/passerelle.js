/*
 * Source des données des workflows.
 *
 * Par défaut : backend simulé dans le navigateur (le backend du membre 1
 * n'est pas encore fusionné dans main). Une fois fusionné, lancer avec
 *   NEXT_PUBLIC_FLOW_SOURCE=api
 * pour appeler les vraies routes /api — aucune autre modification nécessaire.
 */

import * as local from "./backend-local";
import * as api from "./client-api";

export const SOURCE = process.env.NEXT_PUBLIC_FLOW_SOURCE === "api" ? "api" : "local";

const passerelle = SOURCE === "api" ? api : local;

export default passerelle;
