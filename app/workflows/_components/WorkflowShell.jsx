"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { SOURCE } from "../_lib/store";
import { PRODUCT } from "../_lib/seed";
import { AnnouncerProvider } from "./Announcer";
import Masthead from "./Masthead";

/*
 * Cadre commun des workflows. Il rend TOUJOURS {children} : chaque vue
 * affiche son propre squelette tant que ses données ne sont pas chargées.
 * (Ne jamais masquer {children} ici : Next.js ne pourrait plus valider la
 * navigation instantanée du segment de page.)
 */
export default function WorkflowShell({ children }) {
  const pathname = usePathname();
  const dernierChemin = useRef(pathname);

  // Changement d'espace : focus sur le titre de la vue visible
  // (les routes déjà visitées restent dans le DOM, masquées).
  useEffect(() => {
    if (dernierChemin.current === pathname) return;
    dernierChemin.current = pathname;
    const id = window.requestAnimationFrame(() => {
      const h1 = [...document.querySelectorAll("#flow-contenu h1")].find((el) => el.offsetParent !== null);
      h1?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <AnnouncerProvider>
      <a className="skip-link" href="#flow-contenu">
        Aller au contenu principal
      </a>
      <Masthead pathname={pathname} />
      <main id="flow-contenu" className="flow-main" tabIndex={-1}>
        {children}
      </main>
      <footer className="foot">
        <span>
          {PRODUCT.name} / {PRODUCT.tagline} · workflows RH, IT, manager et départ · Nuit de l’Info
        </span>
        <span>{SOURCE === "api" ? "Données : API du backend (/api, membre 1)" : "Données simulées dans le navigateur, conformes à API.md"}</span>
      </footer>
    </AnnouncerProvider>
  );
}
