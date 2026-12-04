"use client";

import { useEffect, useId, useRef, useState } from "react";
import { appelerApi, formaterDate } from "./api";
import { adapterGuide, texteProgression } from "./guideEtapes";
import Icone from "./Icone";
import { LienZone } from "./Zone";

// Guide de prise en main (EX-03) : 5 étapes qui expliquent l'application.
// `guide` est le guide renvoyé par le backend ; chaque modification est remontée par `onGuideChange`.
export default function OnboardingGuide({ guide, onGuideChange }) {
  const vue = adapterGuide(guide);
  const { etapes, progression } = vue;
  // On ouvre le guide sur la première étape pas encore terminée.
  const [index, setIndex] = useState(() => Math.max(0, etapes.findIndex((e) => !e.terminee)));
  const [enregistrement, setEnregistrement] = useState(false);
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState("");
  const titreRef = useRef(null);
  const aDejaNavigue = useRef(false);
  const id = useId();

  const etape = etapes[index];
  const estPremiere = index === 0;
  const estDerniere = index === etapes.length - 1;

  // Après un changement d'étape (pas au chargement), le focus va sur le titre :
  // l'utilisateur clavier ou lecteur d'écran sait où il se trouve.
  useEffect(() => {
    if (aDejaNavigue.current) titreRef.current?.focus();
  }, [index]);

  function allerA(nouvelIndex) {
    aDejaNavigue.current = true;
    setErreur("");
    setIndex(Math.max(0, Math.min(etapes.length - 1, nouvelIndex)));
  }

  function patch(etapeId, terminee) {
    return appelerApi("/api/guide", { method: "PATCH", corps: { etapeId, terminee } });
  }

  async function basculerEtape(terminee) {
    if (enregistrement) return;
    setEnregistrement(true);
    setErreur("");
    setAnnonce("Enregistrement en cours…");
    try {
      let maj = await patch(etape.idBackend, terminee);
      // Étapes du backend absentes de ce guide (ancien guide) : on les aligne sur ce guide,
      // pour que le backend enregistre la fin du guide et prévienne le manager.
      const cible = adapterGuide(maj).termine;
      for (const extra of adapterGuide(maj).extras) {
        if (extra.terminee !== cible) maj = await patch(extra.id, cible);
      }
      onGuideChange(maj);

      const nouvelle = adapterGuide(maj);
      let message = terminee
        ? `Étape « ${etape.titre} » validée.`
        : `Étape « ${etape.titre} » marquée comme non terminée.`;
      message += ` ${texteProgression(nouvelle.progression)}.`;
      if (nouvelle.termine && !vue.termine) {
        message += " Guide terminé : votre manager a été prévenu.";
      }
      setAnnonce(message);
    } catch (e) {
      setAnnonce("");
      setErreur(`L'étape n'a pas pu être enregistrée. ${e.message}`);
    } finally {
      setEnregistrement(false);
    }
  }

  function onKeyDown(e) {
    // Échap : revenir à la première étape.
    if (e.key === "Escape" && index !== 0) {
      e.preventDefault();
      allerA(0);
    }
  }

  return (
    <section
      id="zone-guide"
      aria-labelledby={`${id}-titre`}
      onKeyDown={onKeyDown}
      className="onb-card onb-zone"
    >
      <div className="onb-card-head">
        <h2 id={`${id}-titre`} tabIndex={-1} data-zone-titre="">
          Guide de prise en main
        </h2>
        <span className={`onb-chip ${vue.termine ? "onb-chip--ok-light" : "onb-chip--todo"}`}>
          <Icone nom={vue.termine ? "check" : "flag"} taille={14} />
          {vue.termine ? "Terminé" : "En cours"}
        </span>
      </div>

      <p className="onb-muted onb-intro">
        5 étapes pour découvrir votre espace. Chaque étape mène à la zone qu&apos;elle
        explique. <kbd>Tab</kbd> et <kbd>Entrée</kbd> pour naviguer,{" "}
        <kbd>Espace</kbd> pour cocher, <kbd>Échap</kbd> pour revenir à la première étape.
      </p>

      {/* Progression : texte visible + barre (jamais la couleur seule) */}
      <div className="onb-progress">
        <p id={`${id}-progression`} className="onb-progress-text">
          <span>Progression</span>
          <span>{texteProgression(progression)}</span>
        </p>
        <div
          role="progressbar"
          aria-labelledby={`${id}-progression`}
          aria-valuemin={0}
          aria-valuemax={progression.total}
          aria-valuenow={progression.terminees}
          aria-valuetext={texteProgression(progression)}
          className="onb-bar"
        >
          <span style={{ width: `${progression.pourcentage}%` }} />
        </div>
      </div>

      {/* Annonces pour les lecteurs d'écran (étape validée, progression) */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {annonce}
      </p>

      {vue.termine && (
        <div className="onb-done">
          <Icone nom="check" taille={20} />
          <p>
            <strong>Guide terminé</strong>
            {vue.termineLe && <> le {formaterDate(vue.termineLe, true)}</>}.
            Votre manager a été prévenu. Bon début chez FläktGroup !
          </p>
        </div>
      )}

      <div className="onb-guide">
        {/* Liste des étapes : chaque étape est un bouton */}
        <nav aria-label="Étapes du guide">
          <ol className="onb-steps">
            {etapes.map((e, i) => (
              <li key={e.id} className={e.terminee ? "is-done" : undefined}>
                <button
                  type="button"
                  className="onb-step"
                  onClick={() => allerA(i)}
                  aria-current={i === index ? "step" : undefined}
                >
                  <span className="onb-marker" aria-hidden="true">
                    {e.terminee ? <Icone nom="check" taille={16} /> : String(e.ordre).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="onb-step-title">{e.titre}</span>
                    <span className="onb-step-state">{e.terminee ? "Terminée" : "À faire"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* Étape affichée */}
        <div className="onb-panel" aria-busy={enregistrement}>
          <p className="onb-panel-meta">
            <span>Étape {etape.ordre} sur {etapes.length}</span>
            {etape.terminee ? (
              <span className="onb-chip onb-chip--ok-light">
                <Icone nom="check" taille={14} /> Terminée
                {etape.termineeLe && <> le {formaterDate(etape.termineeLe)}</>}
              </span>
            ) : (
              <span className="onb-chip onb-chip--todo">À faire</span>
            )}
          </p>
          <h3 ref={titreRef} tabIndex={-1}>
            {etape.titre}
          </h3>
          <p className="onb-panel-desc">{etape.description}</p>

          <dl className="onb-details">
            {etape.details.map((d) => (
              <div key={d.titre}>
                <dt>{d.titre}</dt>
                <dd>{d.texte}</dd>
              </div>
            ))}
          </dl>

          <p className="onb-voir">
            <LienZone zone={etape.zone} className="onb-btn onb-btn--ghost onb-btn--small">
              {etape.lien} <Icone nom="arrowRight" taille={14} />
            </LienZone>
          </p>

          <label className="onb-check">
            <input
              type="checkbox"
              checked={etape.terminee}
              onChange={(e) => basculerEtape(e.target.checked)}
              aria-describedby={erreur ? `${id}-erreur` : undefined}
            />
            <span>
              J&apos;ai terminé cette étape
              {enregistrement && <small> (enregistrement…)</small>}
            </span>
          </label>

          {erreur && (
            <p id={`${id}-erreur`} role="alert" className="onb-alert">
              <Icone nom="alert" /> {erreur}
            </p>
          )}

          <div className="onb-nav">
            <button
              type="button"
              onClick={() => allerA(index - 1)}
              disabled={estPremiere}
              className="onb-btn onb-btn--ghost"
            >
              <Icone nom="arrowLeft" /> Précédent
            </button>
            <button
              type="button"
              onClick={() => allerA(index + 1)}
              disabled={estDerniere}
              className="onb-btn onb-btn--primary"
            >
              Suivant <Icone nom="arrowRight" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
