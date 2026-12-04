import Accueil from "./_views/Accueil";

export const metadata = { title: "Accueil" };

/*
 * Page d'accueil des workflows (composant serveur statique).
 * Remplace l'ancienne redirection vers /workflows/rh : la page est rendue
 * telle quelle, ce qui garde la navigation instantanée.
 * Les textes (FR / EN, selon le Mode Démo) sont dans le composant client Accueil.
 */
export default function WorkflowsIndex() {
  return <Accueil />;
}
