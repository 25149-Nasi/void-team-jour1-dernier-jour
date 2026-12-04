"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { departurePhase, dueReminders, useWorkflowStore } from "../_lib/store";
import { PRODUCT, USERS, managerById } from "../_lib/seed";
import { viewById, viewFromPath } from "../_lib/views";
import { AnnouncerProvider, useAnnounce } from "./Announcer";
import Masthead from "./Masthead";

/** Écran pré-rendu (serveur) et affiché jusqu'au chargement de l'état côté navigateur. */
function LoadingShell() {
  return (
    <div className="flow-loading" aria-busy="true">
      <p className="wordmark">
        <span className="wm-name">{PRODUCT.name}</span>
        <span className="wm-slash" aria-hidden="true">
          /
        </span>
        <span className="wm-tag">{PRODUCT.tagline}</span>
      </p>
      <p className="flow-loading-text">Chargement du parcours…</p>
      <span className="flow-loading-line" aria-hidden="true" />
    </div>
  );
}

function ShellInner({ children }) {
  const { state, dispatch } = useWorkflowStore();
  const announce = useAnnounce();
  const pathname = usePathname();
  const router = useRouter();
  const view = viewFromPath(pathname).id;
  const lastPath = useRef(pathname);

  // Changement de rôle / d'étape : focus sur le titre de la vue visible.
  // (Les routes déjà visitées restent dans le DOM, masquées par <Activity>.)
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    const id = window.requestAnimationFrame(() => {
      const h1 = [...document.querySelectorAll(".flow-main h1")].find((el) => el.offsetParent !== null);
      h1?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  if (!state) return <LoadingShell />;

  const reminders = dueReminders(state.departures);
  const counts = {
    it: state.requests.filter((r) => r.status === "pending_it").length,
    manager: state.requests.filter((r) => r.status === "pending_manager").length,
    depart: reminders.length,
  };
  const manager = managerById(state.managerId);
  const user = view === "manager" ? { name: manager.name, role: "Manager" } : USERS[view];

  function reset() {
    if (window.confirm("Réinitialiser toutes les données de démonstration ?")) {
      dispatch({ type: "reset" });
      announce("Données de démonstration réinitialisées.", "info");
    }
  }

  function showReminders() {
    if (reminders.length === 0) {
      announce("Aucun rappel de fermeture à traiter.", "info");
      return;
    }
    const focusReminders = () => {
      const region = [...document.querySelectorAll("#flow-reminders")].find((el) => el.offsetParent !== null);
      region?.focus({ preventScroll: true });
      region?.scrollIntoView({ block: "center" });
    };
    if (view === "depart") focusReminders();
    else {
      router.push(viewById("depart").href);
      window.setTimeout(focusReminders, 250);
    }
  }

  return (
    <>
      <Masthead view={view} counts={counts} user={user} reminders={reminders.length} onShowReminders={showReminders} onReset={reset} />
      <div className="flow-main">{children}</div>
      <footer className="foot">
        <span>
          {PRODUCT.name} / {PRODUCT.tagline} · workflows RH, IT, manager et départ
        </span>
        <span>
          Données simulées dans le navigateur · {state.requests.length} arrivées,{" "}
          {state.departures.filter((d) => departurePhase(d) !== "closed").length} départs suivis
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
