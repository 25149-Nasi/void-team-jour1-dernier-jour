/** Les quatre espaces de démo, dans l'ordre du parcours : du Jour 1 au Dernier jour. */
export const WORKFLOW_BASE = "/workflows";

export const VIEWS = [
  { id: "rh", n: "01", stage: "Arrivée", role: "RH", acteurId: "u-rh", mission: "Saisir l’arrivée et suivre la demande" },
  { id: "it", n: "02", stage: "Préparation", role: "Support IT", acteurId: "u-it", mission: "Vérifier le matériel, décider, activer le compte" },
  { id: "manager", n: "03", stage: "Accueil", role: "Manager", acteurId: null, mission: "Recevoir le récapitulatif, préparer l’accueil, suivre les rappels" },
  { id: "depart", n: "04", stage: "Départ", role: "RH", acteurId: "u-rh", mission: "Programmer la fermeture, la conservation RGPD et le suivi e-mail" },
].map((v) => ({ ...v, href: `${WORKFLOW_BASE}/${v.id}` }));

export const viewById = (id) => VIEWS.find((v) => v.id === id);

/** « /workflows/it » → vue IT ; « /workflows » → null (page d'accueil). */
export const viewFromPath = (pathname = "") => VIEWS.find((v) => pathname === v.href || pathname.startsWith(`${v.href}/`)) ?? null;
