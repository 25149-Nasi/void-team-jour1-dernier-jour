"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { agir } from "../_lib/store";
import { formatDateTime } from "../_lib/dates";
import { useAnnounce } from "./Announcer";
import Icon from "./Icon";

const TYPES = {
  NOUVELLE_DEMANDE: "Nouvelle demande",
  CHANGEMENT_STATUT: "Changement de statut",
  DEMANDE_INVESTISSEMENT: "Demande d’investissement",
  RECAPITULATIF: "Récapitulatif",
  RAPPEL_FERMETURE: "Rappel de fermeture",
};

/** Cloche + panneau des notifications de l'acteur courant (GET / PATCH /api/notifications). */
export default function NotificationsPanel({ acteur, notifications }) {
  const [ouvert, setOuvert] = useState(false);
  const [filtre, setFiltre] = useState("unread");
  const panneauId = useId();
  const racine = useRef(null);
  const bouton = useRef(null);
  const pathname = usePathname();
  const announce = useAnnounce();

  const nonLues = notifications.filter((n) => !n.lue);
  const rappel = nonLues.some((n) => n.type === "RAPPEL_FERMETURE");
  const liste = filtre === "unread" ? nonLues : notifications;

  // Fermeture : changement de page, Échap, clic à l'extérieur.
  const [cheminOuvert, setCheminOuvert] = useState(pathname);
  if (ouvert && cheminOuvert !== pathname) {
    setOuvert(false);
    setCheminOuvert(pathname);
  }
  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e) => {
      if (e.key === "Escape") {
        setOuvert(false);
        bouton.current?.focus();
      }
    };
    const surClic = (e) => {
      if (!racine.current?.contains(e.target)) setOuvert(false);
    };
    document.addEventListener("keydown", surTouche);
    document.addEventListener("pointerdown", surClic);
    return () => {
      document.removeEventListener("keydown", surTouche);
      document.removeEventListener("pointerdown", surClic);
    };
  }, [ouvert]);

  async function marquer(n) {
    try {
      await agir((api) => api.marquerNotificationLue(acteur, n.id));
      announce("Notification marquée comme lue.", "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  async function toutMarquer() {
    try {
      await agir(async (api) => {
        for (const n of nonLues) await api.marquerNotificationLue(acteur, n.id);
      });
      announce(`${nonLues.length} notification(s) marquée(s) comme lue(s).`, "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  return (
    <div className="notif" ref={racine}>
      <button
        ref={bouton}
        type="button"
        className={`icon-btn ${rappel ? "is-block" : nonLues.length ? "has-unread" : ""}`}
        aria-expanded={ouvert}
        aria-controls={panneauId}
        aria-label={`Notifications : ${nonLues.length} non lue${nonLues.length > 1 ? "s" : ""}${rappel ? ", dont un rappel de fermeture" : ""}`}
        onClick={() => {
          setCheminOuvert(pathname);
          setOuvert((o) => !o);
        }}
      >
        <Icon name="bell" size={18} />
        {nonLues.length > 0 && (
          <span className="icon-btn-count" aria-hidden="true">
            {nonLues.length}
          </span>
        )}
      </button>

      <section id={panneauId} className="notif-panel" hidden={!ouvert} aria-label="Notifications">
        <header className="notif-head">
          <h2>Notifications</h2>
          <div className="segmented notif-filter" role="group" aria-label="Filtrer les notifications">
            <button type="button" aria-pressed={filtre === "unread"} onClick={() => setFiltre("unread")}>
              Non lues <span className="seg-count">{nonLues.length}</span>
            </button>
            <button type="button" aria-pressed={filtre === "all"} onClick={() => setFiltre("all")}>
              Toutes <span className="seg-count">{notifications.length}</span>
            </button>
          </div>
        </header>
        {liste.length === 0 ? (
          <p className="notif-empty">{filtre === "unread" ? "Tout est lu." : "Aucune notification."}</p>
        ) : (
          <ul className="notif-list">
            {liste.slice(0, 30).map((n) => (
              <li key={n.id} className={`notif-item ${n.lue ? "" : "is-unread"} ${n.type === "RAPPEL_FERMETURE" ? "is-block" : ""}`}>
                <p className="notif-type">
                  {TYPES[n.type] ?? n.type}
                  {!n.lue && <span className="sr-only"> (non lue)</span>}
                  <time dateTime={n.creeLe}>{formatDateTime(n.creeLe)}</time>
                </p>
                <p className="notif-msg">{n.message}</p>
                {!n.lue && (
                  <button type="button" className="link-btn" onClick={() => marquer(n)}>
                    Marquer comme lue
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {nonLues.length > 1 && (
          <button type="button" className="btn btn-sm btn-on-dark-ghost notif-all" onClick={toutMarquer}>
            Tout marquer comme lu
          </button>
        )}
      </section>
    </div>
  );
}
