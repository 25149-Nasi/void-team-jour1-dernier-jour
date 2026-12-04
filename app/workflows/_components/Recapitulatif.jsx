"use client";

import { nomComplet } from "../_lib/contrat";
import { useLangue } from "../_lib/i18n";
import { useGuide } from "../_lib/store";
import Icon from "./Icon";

/** Progression du guide de prise en main (GET /api/guide?demandeId=), en lecture. */
export function GuideProgress({ acteur, demandeId }) {
  const guide = useGuide(acteur, demandeId);
  const L = useLangue();
  const { t } = L;
  if (!guide) return <p className="hint">{t("recap.chargementGuide")}</p>;
  if (guide.erreur) return <p className="hint">{guide.erreur}</p>;
  const g = guide.valeur;
  return (
    <div className="guide">
      <p className="guide-progress">
        <b>{L.tr(g.progression.texte)}</b> {g.termine && t("recap.guideTermine")}
      </p>
      <div
        className="meter"
        role="progressbar"
        aria-label={t("recap.progressAria")}
        aria-valuemin={0}
        aria-valuemax={g.progression.total}
        aria-valuenow={g.progression.terminees}
        aria-valuetext={L.tr(g.progression.texte)}
      >
        <span style={{ width: `${g.progression.pourcentage}%` }} />
      </div>
      <ol className="guide-steps">
        {g.etapes.map((e, i) => {
          const et = L.etapeGuide(e, i, g.etapes.length);
          return (
          <li key={e.id} className={e.terminee ? "is-done" : ""}>
            <span className="guide-glyph" aria-hidden="true">
              {e.terminee ? "✓" : "○"}
            </span>
            <span className="guide-corps">
              <span className="guide-ligne">
                <b>{et.titre}</b>
                <span className={`guide-badge ${e.terminee ? "is-done" : "is-todo"}`}>
                  <span className="sr-only"> — </span>
                  {e.terminee ? t("recap.termine") : t("recap.aFaire")}
                </span>
              </span>
              {et.description && <small>{et.description}</small>}
            </span>
          </li>
          );
        })}
      </ol>
      <p className="hint">{t("recap.guideAide")}</p>
    </div>
  );
}

/** Lien interne : focus sur la section du guide sans modifier l'URL (routes des vues). */
function allerAuGuide(e, id) {
  e.preventDefault();
  const cible = document.getElementById(`guide-${id}`);
  cible?.scrollIntoView({ block: "start" });
  cible?.focus({ preventScroll: true });
}

/**
 * Récapitulatif d'activation (EX-03) : identifiant, accès accordés,
 * matériel remis, prochaines étapes et destinataires (manager, RH, employé).
 */
export default function Recapitulatif({ demande, acteur, titreNiveau = 3, avecGuide = true }) {
  const L = useLangue();
  const { t } = L;
  const r = demande.recapitulatif;
  if (!r) return null;
  const H = `h${titreNiveau}`;
  const H2 = `h${Math.min(titreNiveau + 1, 6)}`;
  return (
    <section className="recap" aria-label={t("recap.aria", nomComplet(demande.collaborateur))}>
      <H className="sub-title">
        <Icon name="mail" size={18} /> {t("recap.titre")}
      </H>
      <p className="recap-sent">
        {t("recap.envoye", L.formatDateTime(r.genereLe))}
        <b>{r.envoyeA.map((d) => L.role(d)).join(" · ")}</b>
      </p>
      <dl className="spec">
        <div>
          <dt>{t("commun.identifiant")}</dt>
          <dd className="mono">{r.identifiant}</dd>
        </div>
        <div>
          <dt>{t("commun.email")}</dt>
          <dd className="mono">{r.email}</dd>
        </div>
        <div>
          <dt>{t("commun.poste")}</dt>
          <dd>
            {r.poste}
            {r.service && ` · ${r.service}`}
          </dd>
        </div>
        <div>
          <dt>{t("commun.pays")}</dt>
          <dd>{L.pays(r.pays)}</dd>
        </div>
        <div>
          <dt>{t("recap.premierJour")}</dt>
          <dd>{L.formatDate(r.dateArrivee)}</dd>
        </div>
        <div>
          <dt>{t("commun.manager")}</dt>
          <dd>{nomComplet(r.manager)}</dd>
        </div>
      </dl>
      <div className="recap-cols">
        <div>
          <H2 className="mini-title">
            <Icon name="key" size={16} /> {t("recap.acces")}
          </H2>
          <ul className="tick-list">
            {r.accesAccordes.map((a) => (
              <li key={a}>{L.terme(a)}</li>
            ))}
          </ul>
        </div>
        <div>
          <H2 className="mini-title">
            <Icon name="box" size={16} /> {t("recap.materiel")}
          </H2>
          {r.materielRemis.length ? (
            <ul className="tick-list">
              {r.materielRemis.map((m) => (
                <li key={m}>{L.terme(m)}</li>
              ))}
            </ul>
          ) : (
            <p className="hint">{t("commun.aucunMateriel")}</p>
          )}
        </div>
      </div>
      <H2 className="mini-title">{t("recap.prochaines")}</H2>
      <ol className="num-list">
        {r.prochainesEtapes.map((e) => (
          <li key={e}>{L.tr(e)}</li>
        ))}
      </ol>
      {avecGuide && demande.guide !== null && (
        <>
          <p className="recap-guide-link">
            <Icon name="arrowRight" size={16} />{" "}
            <a href={`#guide-${demande.id}`} onClick={(e) => allerAuGuide(e, demande.id)}>
              {t("recap.ouvrirGuide", r.identifiant)}
            </a>
          </p>
          <section id={`guide-${demande.id}`} className="guide-section" tabIndex={-1} aria-labelledby={`guide-titre-${demande.id}`}>
            <H2 className="mini-title" id={`guide-titre-${demande.id}`}>
              {t("recap.guideTitre")}
            </H2>
            <GuideProgress acteur={acteur} demandeId={demande.id} />
          </section>
        </>
      )}
    </section>
  );
}
