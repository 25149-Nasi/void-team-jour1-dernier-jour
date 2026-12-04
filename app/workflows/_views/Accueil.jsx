"use client";

import Link from "next/link";
import { VIEWS } from "../_lib/views";
import { useLangue } from "../_lib/i18n";
import ViewFrame from "../_components/ViewFrame";

/*
 * Contenu de la page d'accueil des workflows, dans la langue du Mode Démo (FR / EN).
 * Composant client : la langue est lue dans le navigateur (useDemo).
 * Le serveur pré-rend la version française, puis la langue choisie s'applique.
 */
export default function Accueil() {
  const L = useLangue();
  const { t } = L;

  return (
    <ViewFrame kicker={t("accueil.kicker")} title={t("accueil.titre")} intro={t("accueil.intro")}>
      <section className="sheet" aria-labelledby="accueil-roles">
        <header className="sheet-head">
          <div>
            <h2 id="accueil-roles">{t("accueil.rolesTitre")}</h2>
            <p className="sheet-sub">{t("accueil.rolesSub")}</p>
          </div>
        </header>
        <ol className="role-cards">
          {VIEWS.map((v) => (
            <li key={v.id}>
              <Link href={v.href} className="role-card">
                <span className="role-card-n" aria-hidden="true">
                  {v.n}
                </span>
                <span className="role-card-body">
                  <b>
                    {L.vue(v.id, "stage")} — {L.vue(v.id, "role")}
                  </b>
                  <span>{L.vue(v.id, "mission")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="sheet" aria-labelledby="accueil-choix">
        <header className="sheet-head">
          <div>
            <h2 id="accueil-choix">{t("accueil.choixTitre")}</h2>
          </div>
        </header>
        <ul className="rules rules-light">
          <li>
            <b>{t("accueil.statutsT")}</b> {t("accueil.statutsD")}
          </li>
          <li>
            <b>{t("accueil.a11yT")}</b> {t("accueil.a11yD")}
          </li>
          <li>
            <b>{t("accueil.rgpdT")}</b> {t("accueil.rgpdD")}
          </li>
        </ul>
      </section>
    </ViewFrame>
  );
}
