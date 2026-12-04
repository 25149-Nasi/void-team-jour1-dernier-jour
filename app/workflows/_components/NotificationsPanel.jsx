"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { agir } from "../_lib/store";
import { useLangue } from "../_lib/i18n";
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
  const L = useLangue();
  const { t } = L;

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
      announce(t("notif.marquee"), "info");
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
      announce(t("notif.marquees", n), "info");
    } catch (e) {
      announce(e.message, "warn");
    }
  }

  const libelle =
    notifications === null
      ? t("notif.chargementAria")
      : t("notif.aria", nonLues.length, rappel);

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
        <span aria-hidden="true">{t("notif.titre")}</span>
        <span className="notif-count" aria-hidden="true">
          {notifications === null ? "…" : nonLues.length}
        </span>
      </button>

      <section id={panneauId} className="notif-panel" hidden={!ouvert} aria-label={t("notif.panneau")}>
        <header className="notif-head">
          <h2>{t("notif.titre")}</h2>
          <div className="segmented" role="group" aria-label={t("notif.filtrer")}>
            <button type="button" aria-pressed={filtre === "unread"} onClick={() => setFiltre("unread")}>
              {t("notif.nonLues", nonLues.length)}
            </button>
            <button type="button" aria-pressed={filtre === "all"} onClick={() => setFiltre("all")}>
              {t("notif.toutes", toutes.length)}
            </button>
          </div>
        </header>
        {liste.length === 0 ? (
          <p className="notif-empty">{filtre === "unread" ? t("notif.toutLu") : t("notif.aucune")}</p>
        ) : (
          <ul className="notif-list">
            {liste.slice(0, 30).map((n) => (
              <li key={n.id} className={`notif-item ${n.lue ? "" : "is-unread"} ${n.type === "RAPPEL_FERMETURE" ? "is-block" : ""}`}>
                <p className="notif-type">
                  {n.type === "RAPPEL_FERMETURE" && <Icon name="alert" size={14} />}
                  <b>{L.typeNotif(n.type)}</b>
                  <span>{n.lue ? t("notif.lue") : t("notif.nonLue")}</span>
                  <time dateTime={n.creeLe}>{L.formatDateTime(n.creeLe)}</time>
                </p>
                <p className="notif-msg">{L.tr(n.message)}</p>
                {!n.lue && (
                  <button type="button" className="link-btn" onClick={() => marquer(n)}>
                    {t("commun.marquerLue")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {nonLues.length > 1 && (
          <button type="button" className="btn btn-sm btn-ghost notif-all" onClick={toutMarquer}>
            {t("notif.toutMarquer")}
          </button>
        )}
      </section>
    </div>
  );
}
