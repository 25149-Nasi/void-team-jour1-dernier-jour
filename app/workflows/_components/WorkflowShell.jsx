"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { SOURCE, reinitialiserDemo, useManagerCourant, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, LIBELLES_ROLE, acteurManager, nomComplet } from "../_lib/contrat";
import { PRODUCT } from "../_lib/seed";
import { viewFromPath } from "../_lib/views";
import { AnnouncerProvider, useAnnounce } from "./Announcer";
import Masthead from "./Masthead";

/** Écran pré-rendu (serveur), affiché jusqu'au chargement des données côté navigateur. */
function LoadingShell({ erreur }) {
  return (
    <div className="flow-loading" aria-busy={!erreur}>
      <p className="wordmark">
        <span className="wm-name">{PRODUCT.name}</span>
        <span className="wm-slash" aria-hidden="true">
          /
        </span>
        <span className="wm-tag">{PRODUCT.tagline}</span>
      </p>
      {erreur ? (
        <p className="flow-loading-error" role="alert">
          Impossible de charger les données : {erreur}
        </p>
      ) : (
        <>
          <p className="flow-loading-text">Chargement du parcours…</p>
          <span className="flow-loading-line" aria-hidden="true" />
        </>
      )}
    </div>
  );
}

function ShellInner({ children }) {
  const announce = useAnnounce();
  const pathname = usePathname();
  const view = viewFromPath(pathname).id;
  const [managerId] = useManagerCourant();
  const acteurs = { rh: ACTEURS.rh, it: ACTEURS.it, manager: acteurManager(managerId), depart: ACTEURS.rh };

  const vueRh = useVue(ACTEURS.rh);
  const vueIt = useVue(ACTEURS.it);
  const vueManager = useVue(acteurs.manager);
  const utilisateurs = useUtilisateurs();
  const dernierChemin = useRef(pathname);

  // Changement d'étape : focus sur le titre de la vue visible
  // (les routes déjà visitées restent dans le DOM, masquées par <Activity>).
  useEffect(() => {
    if (dernierChemin.current === pathname) return;
    dernierChemin.current = pathname;
    const id = window.requestAnimationFrame(() => {
      const h1 = [...document.querySelectorAll(".flow-main h1")].find((el) => el.offsetParent !== null);
      h1?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  const erreur = vueRh?.erreur ?? vueIt?.erreur;
  if (!vueRh || !vueIt || !vueManager || !utilisateurs || erreur) return <LoadingShell erreur={erreur} />;

  const counts = {
    it: vueIt.demandes.filter((d) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(d.statut)).length,
    manager: vueManager.notifications.filter((n) => n.type === "RECAPITULATIF" && !n.lue).length,
    depart: vueRh.demandes.filter((d) => d.statut === "DEPART_PROGRAMME" && d.depart?.rappelEnvoye).length,
  };
  const acteur = acteurs[view];
  const compte = utilisateurs.find((u) => u.id === acteur.id);
  const user = { name: nomComplet(compte), role: LIBELLES_ROLE[acteur.role] };
  const notifications = { rh: vueRh, it: vueIt, manager: vueManager, depart: vueRh }[view].notifications;

  async function reset() {
    if (!window.confirm("Réinitialiser toutes les données de démonstration ?")) return;
    try {
      await reinitialiserDemo();
      announce("Données de démonstration réinitialisées.", "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  return (
    <>
      <Masthead view={view} counts={counts} user={user} acteur={acteur} notifications={notifications} onReset={reset} />
      <div className="flow-main">{children}</div>
      <footer className="foot">
        <span>
          {PRODUCT.name} / {PRODUCT.tagline} · workflows RH, IT, manager et départ
        </span>
        <span>
          Source : {SOURCE === "api" ? "API /api (membre 1)" : "backend simulé dans le navigateur, conforme à API.md"} · {vueRh.demandes.length} demandes
        </span>
      </footer>
    </>
  );
}

export default function WorkflowShell({ children }) {
  return (
    <AnnouncerProvider>
      <ShellInner>{children}</ShellInner>
    </AnnouncerProvider>
  );
}
