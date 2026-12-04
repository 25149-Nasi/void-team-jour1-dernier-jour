"use client";

import { DESTINATAIRES_RECAP, nomComplet } from "../_lib/contrat";
import { formatDate, formatDateTime } from "../_lib/dates";
import { useGuide } from "../_lib/store";
import Icon from "./Icon";

/** Progression du guide de prise en main (GET /api/guide?demandeId=), en lecture. */
export function GuideProgress({ acteur, demandeId }) {
  const guide = useGuide(acteur, demandeId);
  if (!guide) return <p className="hint">Chargement du guide…</p>;
  if (guide.erreur) return <p className="hint">{guide.erreur}</p>;
  const g = guide.valeur;
  return (
    <div className="guide">
      <p className="guide-progress">
        <b>{g.progression.texte}</b> {g.termine && "· guide terminé"}
      </p>
      <div
        className="meter"
        role="progressbar"
        aria-label="Progression du guide de prise en main"
        aria-valuemin={0}
        aria-valuemax={g.progression.total}
        aria-valuenow={g.progression.terminees}
        aria-valuetext={g.progression.texte}
      >
        <span style={{ width: `${g.progression.pourcentage}%` }} />
      </div>
      <ol className="guide-steps">
        {g.etapes.map((e) => (
          <li key={e.id} className={e.terminee ? "is-done" : ""}>
            <span className="guide-glyph" aria-hidden="true">
              {e.terminee ? "✓" : "○"}
            </span>
            <span>
              <b>{e.libelle ?? e.titre}</b> <span className="guide-state">— {e.terminee ? "Terminé" : "À faire"}</span>
              {e.description && <small>{e.description}</small>}
            </span>
          </li>
        ))}
      </ol>
      <p className="hint">L’employé coche lui-même chaque étape depuis son espace ; la progression s’affiche ici.</p>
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
  const r = demande.recapitulatif;
  if (!r) return null;
  const H = `h${titreNiveau}`;
  const H2 = `h${Math.min(titreNiveau + 1, 6)}`;
  return (
    <section className="recap" aria-label={`Récapitulatif d’activation de ${nomComplet(demande.collaborateur)}`}>
      <H className="sub-title">
        <Icon name="mail" size={18} /> Récapitulatif d’activation
      </H>
      <p className="recap-sent">
        Envoyé le {formatDateTime(r.genereLe)} à : <b>{r.envoyeA.map((d) => DESTINATAIRES_RECAP[d] ?? d).join(" · ")}</b>
      </p>
      <dl className="spec">
        <div>
          <dt>Identifiant</dt>
          <dd className="mono">{r.identifiant}</dd>
        </div>
        <div>
          <dt>E-mail</dt>
          <dd className="mono">{r.email}</dd>
        </div>
        <div>
          <dt>Poste</dt>
          <dd>
            {r.poste}
            {r.service && ` · ${r.service}`}
          </dd>
        </div>
        <div>
          <dt>Pays</dt>
          <dd>{r.pays}</dd>
        </div>
        <div>
          <dt>Premier jour</dt>
          <dd>{formatDate(r.dateArrivee)}</dd>
        </div>
        <div>
          <dt>Manager</dt>
          <dd>{nomComplet(r.manager)}</dd>
        </div>
      </dl>
      <div className="recap-cols">
        <div>
          <H2 className="mini-title">
            <Icon name="key" size={16} /> Accès accordés
          </H2>
          <ul className="tick-list">
            {r.accesAccordes.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
        <div>
          <H2 className="mini-title">
            <Icon name="box" size={16} /> Matériel remis
          </H2>
          {r.materielRemis.length ? (
            <ul className="tick-list">
              {r.materielRemis.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          ) : (
            <p className="hint">Aucun matériel demandé.</p>
          )}
        </div>
      </div>
      <H2 className="mini-title">Prochaines étapes</H2>
      <ol className="num-list">
        {r.prochainesEtapes.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ol>
      {avecGuide && demande.guide !== null && (
        <>
          <p className="recap-guide-link">
            <Icon name="arrowRight" size={16} />{" "}
            <a href={`#guide-${demande.id}`} onClick={(e) => allerAuGuide(e, demande.id)}>
              Ouvrir le guide de prise en main de {r.identifiant}
            </a>
          </p>
          <section id={`guide-${demande.id}`} className="guide-section" tabIndex={-1} aria-labelledby={`guide-titre-${demande.id}`}>
            <H2 className="mini-title" id={`guide-titre-${demande.id}`}>
              Guide de prise en main
            </H2>
            <GuideProgress acteur={acteur} demandeId={demande.id} />
          </section>
        </>
      )}
    </section>
  );
}
