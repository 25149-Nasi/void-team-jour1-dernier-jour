"use client";

import { useState } from "react";
import { appelerApi, formaterDate } from "./api";
import Icone from "./Icone";
import { Zone } from "./Zone";

const LIBELLES_TYPE = {
  NOUVELLE_DEMANDE: "Nouvelle demande",
  CHANGEMENT_STATUT: "Changement de statut",
  DEMANDE_INVESTISSEMENT: "Demande d'achat",
  RECAPITULATIF: "Récapitulatif d'activation",
  RAPPEL_FERMETURE: "Rappel avant fermeture",
  SUIVI_BOITE_MAIL: "Suivi de la boîte mail",
  BOITE_MAIL_FERMEE: "Boîte mail fermée",
  GUIDE_TERMINE: "Guide terminé",
};

// `notifications` vaut null si elles n'ont pas pu être chargées.
export default function MesNotifications({ notifications, onChange }) {
  const [enCours, setEnCours] = useState(null);
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState("");

  const nonLues = notifications?.filter((n) => !n.lue).length ?? 0;

  async function marquerLue(notification) {
    setEnCours(notification.id);
    setErreur("");
    try {
      await appelerApi(`/api/notifications/${notification.id}`, {
        method: "PATCH",
        corps: { lue: true },
      });
      onChange(notifications.map((n) => (n.id === notification.id ? { ...n, lue: true } : n)));
      const reste = nonLues - 1;
      setAnnonce(
        `Notification marquée comme lue. ${reste === 0 ? "Plus aucune notification non lue." : `${reste} non lue${reste > 1 ? "s" : ""}.`}`,
      );
      // Le bouton disparaît : on garde le focus sur la notification elle-même.
      requestAnimationFrame(() => document.getElementById(`notif-${notification.id}`)?.focus());
    } catch (e) {
      setErreur(`La notification n'a pas pu être marquée comme lue. ${e.message}`);
    } finally {
      setEnCours(null);
    }
  }

  return (
    <Zone
      id="zone-notifications"
      titre="Notifications"
      actions={
        notifications && (
          <span className={`onb-chip ${nonLues ? "onb-chip--todo" : "onb-chip--ok-light"}`}>
            <Icone nom={nonLues ? "bell" : "check"} taille={14} />
            {nonLues ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est lu"}
          </span>
        )
      }
    >
      <p aria-live="polite" aria-atomic="true" className="sr-only">{annonce}</p>

      {notifications === null ? (
        <p className="onb-muted">Les notifications n&apos;ont pas pu être chargées.</p>
      ) : notifications.length === 0 ? (
        <p className="onb-muted">Aucune notification pour le moment.</p>
      ) : (
        <ul className="onb-notifs">
          {notifications.map((n) => (
            <li
              key={n.id}
              id={`notif-${n.id}`}
              tabIndex={-1}
              className={n.lue ? "is-read" : "is-unread"}
            >
              <div className="onb-notif-head">
                <strong>{LIBELLES_TYPE[n.type] ?? n.type}</strong>
                <span className={`onb-chip ${n.lue ? "onb-chip--ok-light" : "onb-chip--todo"}`}>
                  <Icone nom={n.lue ? "check" : "bell"} taille={14} />
                  {n.lue ? "Lue" : "Non lue"}
                </span>
              </div>
              <p>{n.message}</p>
              <div className="onb-notif-foot">
                <time dateTime={n.creeLe} className="onb-mono">{formaterDate(n.creeLe, true)}</time>
                {!n.lue && (
                  <button
                    type="button"
                    className="onb-btn onb-btn--ghost onb-btn--small"
                    onClick={() => marquerLue(n)}
                    disabled={enCours === n.id}
                  >
                    <Icone nom="check" taille={14} />
                    {enCours === n.id ? "Enregistrement…" : "Marquer comme lue"}
                    <span className="sr-only"> : {LIBELLES_TYPE[n.type] ?? n.type}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {erreur && (
        <p role="alert" className="onb-alert">
          <Icone nom="alert" /> {erreur}
        </p>
      )}
    </Zone>
  );
}
