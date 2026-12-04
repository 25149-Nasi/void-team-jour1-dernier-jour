/** Les quatre workflows, dans l'ordre du parcours : du jour 1 au dernier jour. */
export const WORKFLOW_BASE = "/workflows";

export const VIEWS = [
  { id: "rh", n: "01", stage: "Arrivée", role: "RH" },
  { id: "it", n: "02", stage: "Préparation", role: "IT" },
  { id: "manager", n: "03", stage: "Accueil", role: "Manager" },
  { id: "depart", n: "04", stage: "Sortie", role: "Départ" },
].map((v) => ({ ...v, href: `${WORKFLOW_BASE}/${v.id}` }));

export const viewById = (id) => VIEWS.find((v) => v.id === id);

/** « /workflows/it » → vue IT (RH par défaut). */
export const viewFromPath = (pathname = "") => VIEWS.find((v) => pathname.startsWith(v.href)) ?? VIEWS[0];
