"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { reinitialiserDemo, useManagerCourant, useVue } from "../_lib/store";
import { ACTEURS, JOURS_RAPPEL_AVANT_FERMETURE, LIBELLES_ROLE, NOMS_DEMO, acteurManager } from "../_lib/contrat";
import { diffDays, jourUTC } from "../_lib/dates";
import { PRODUCT } from "../_lib/seed";
import { VIEWS, WORKFLOW_BASE, viewById, viewFromPath } from "../_lib/views";
import { useAnnounce, useSensory } from "./Announcer";
import FlowRail from "./FlowRail";
import NotificationsPanel from "./NotificationsPanel";
import Icon from "./Icon";

/** Notifications de l'acteur courant (chargées dans le navigateur). */
function Cloche({ acteur }) {
  const vue = useVue(acteur);
  return <NotificationsPanel acteur={acteur} notifications={vue?.notifications ?? null} />;
}

/** Compteurs de la ligne de parcours, calculés sur la vue RH (qui voit toutes les demandes). */
function useCompteurs() {
  const vue = useVue(ACTEURS.rh);
  if (!vue) return {}; // pré-rendu / chargement : pas de date lue côté serveur
  const demandes = vue.demandes;
  const aujourdhui = jourUTC();
  return {
    it: demandes.filter((d) => d.statut === "ENVOYEE").length,
    depart: demandes.filter((d) => d.statut === "DEPART_PROGRAMME" && d.depart && diffDays(aujourdhui, d.depart.dateFermeture) <= JOURS_RAPPEL_AVANT_FERMETURE).length,
  };
}

export default function Masthead({ pathname }) {
  const router = useRouter();
  const view = viewFromPath(pathname);
  const [managerId] = useManagerCourant();
  const announce = useAnnounce();
  const { enabled, setEnabled } = useSensory();
  const counts = useCompteurs();
  const [reset, setReset] = useState(false);

  const acteur = !view ? null : view.id === "manager" ? acteurManager(managerId) : { id: view.acteurId, role: view.id === "it" ? "IT" : "RH" };
  const nom = acteur ? NOMS_DEMO[acteur.id] : null;

  async function reinitialiser() {
    setReset(false);
    try {
      await reinitialiserDemo();
      announce("Données de démonstration réinitialisées.", "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  return (
    <header className="masthead">
      <div className="mast-top">
        <Link href={WORKFLOW_BASE} className="wordmark" aria-label={`${PRODUCT.name} / ${PRODUCT.tagline} — accueil`}>
          <span className="wm-name">{PRODUCT.name}</span>
          <span className="wm-slash" aria-hidden="true">
            /
          </span>
          <span className="wm-tag">{PRODUCT.tagline}</span>
        </Link>

        <div className="mast-controls">
          <div className="ctl">
            <label htmlFor="flow-role-select">Rôle</label>
            <select id="flow-role-select" value={view?.id ?? ""} onChange={(e) => e.target.value && router.push(viewById(e.target.value).href)}>
              {!view && <option value="">Choisir…</option>}
              {VIEWS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.role} — {v.stage}
                </option>
              ))}
            </select>
          </div>

          <button type="button" role="switch" aria-checked={enabled} aria-describedby="flow-sensory-hint" className="switch" onClick={() => setEnabled(!enabled)}>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
            <span className="switch-label">Son &amp; vibration</span>
          </button>
          <span id="flow-sensory-hint" className="sr-only">
            Son discret et vibration après une action réussie. Chaque action reste aussi confirmée par un message.
          </span>

          {acteur && <Cloche key={acteur.id} acteur={acteur} />}

          {reset ? (
            <span className="confirm-inline" role="group" aria-label="Confirmer la réinitialisation">
              <button type="button" className="btn btn-sm btn-on-dark" onClick={reinitialiser} autoFocus>
                Réinitialiser
              </button>
              <button type="button" className="btn btn-sm btn-on-dark-ghost" onClick={() => setReset(false)}>
                Annuler
              </button>
            </span>
          ) : (
            <button type="button" className="icon-btn" onClick={() => setReset(true)} aria-label="Réinitialiser les données de démonstration">
              <Icon name="reset" size={18} />
            </button>
          )}

          {acteur && (
            <p className="session" aria-live="polite">
              <span className="sr-only">Vous êtes : </span>
              {nom}
              <small>{LIBELLES_ROLE[acteur.role]}</small>
            </p>
          )}
        </div>
      </div>

      <FlowRail view={view?.id ?? null} counts={counts} />
    </header>
  );
}
