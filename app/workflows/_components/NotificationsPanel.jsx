"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { agir } from "../_lib/store";
import { LIBELLES_NOTIFICATION } from "../_lib/contrat";
import { formatDateTime } from "../_lib/dates";
import { useAnnounce } from "./Announcer";
import Icon from "./Icon";

/** Bouton + panneau des notifications du rôle actif (GET / PATCH /api/notifications). Échap ferme. */
export default function NotificationsPanel({ acteur, notifications }) {
  const [ouvert, setOuvert] = useState(false);
  const [filtre, setFiltre] = useState("unread");
  const panneauId = useId();
  const racine = useRef(null);
  const bouton = useRef(null);
  const pathname = usePathname();
  const announce = useAnnounce();

  const toutes = notifications ?? [];
  const nonLues = toutes.filter((n) => !n.lue);
  const rappel = nonLues.some((n) => n.type === "RAPPEL_FERMETURE");
  const liste = filtre === "unread" ? nonLues : toutes;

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
      const n = nonLues.length;
      await agir(async (api) => {
        for (const x of nonLues) await api.marquerNotificationLue(acteur, x.id);
      });
      announce(`${n} notification${n > 1 ? "s" : ""} marquée${n > 1 ? "s" : ""} comme lue${n > 1 ? "s" : ""}.`, "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  const libelle =
    notifications === null
      ? "Notifications : chargement"
      : `Notifications : ${nonLues.length} non lue${nonLues.length > 1 ? "s" : ""}${rappel ? ", dont un rappel de fermeture" : ""}`;

  return (
    <div className="notif" ref={racine}>
      <button
        ref={bouton}
        type="button"
        className={`notif-btn ${rappel ? "is-block" : ""}`}
        aria-expanded={ouvert}
        aria-controls={panneauId}
        aria-label={libelle}
        onClick={() => {
          setCheminOuvert(pathname);
          setOuvert((o) => !o);
        }}
      >
        <Icon name="bell" size={18} />
        <span aria-hidden="true">Notifications</span>
        <span className="notif-count" aria-hidden="true">
          {notifications === null ? "…" : nonLues.length}
        </span>
      </button>

      <section id={panneauId} className="notif-panel" hidden={!ouvert} aria-label="Notifications du rôle actif">
        <header className="notif-head">
          <h2>Notifications</h2>
          <div className="segmented" role="group" aria-label="Filtrer les notifications">
            <button type="button" aria-pressed={filtre === "unread"} onClick={() => setFiltre("unread")}>
              Non lues ({nonLues.length})
            </button>
            <button type="button" aria-pressed={filtre === "all"} onClick={() => setFiltre("all")}>
              Toutes ({toutes.length})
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
                  {n.type === "RAPPEL_FERMETURE" && <Icon name="alert" size={14} />}
                  <b>{LIBELLES_NOTIFICATION[n.type] ?? n.type}</b>
                  <span>{n.lue ? "lue" : "non lue"}</span>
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
          <button type="button" className="btn btn-sm btn-ghost notif-all" onClick={toutMarquer}>
            Tout marquer comme lu
          </button>
        )}
      </section>
    </div>
  );
}
