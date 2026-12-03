"use client";

import { useEffect, useId, useRef, useState } from "react";
import { appelerApi, formaterDate } from "./api";

// Détails affichés en plus pour certaines étapes du backend.
// « Suivi des demandes » et « Notifications » font partie de l'étape « espace ».
const DETAILS_ETAPE = {
  espace: [
    {
      titre: "Suivi de votre dossier",
      texte:
        "Voyez où en est votre demande grâce à des statuts clairs (Envoyée, En cours, En pause, Validée ou Refusée) et à l'historique de chaque changement.",
    },
    {
      titre: "Notifications",
      texte:
        "Recevez les informations importantes : récapitulatif d'activation, rappels d'échéance et messages de votre manager ou de l'IT.",
    },
  ],
};

const btnBase =
  "inline-flex items-center gap-2 rounded-md px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed";

function texteProgression({ terminees, total, pourcentage }) {
  const mot = terminees > 1 ? "étapes terminées" : "étape terminée";
  return `${terminees} ${mot} sur ${total} (${pourcentage} %)`;
}

export default function OnboardingGuide({ guideInitial }) {
  const [guide, setGuide] = useState(guideInitial);
  // On ouvre le guide sur la première étape pas encore terminée.
  const [index, setIndex] = useState(() =>
    Math.max(0, guideInitial.etapes.findIndex((e) => !e.terminee)),
  );
  const [enregistrement, setEnregistrement] = useState(false);
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState("");
  const titreRef = useRef(null);
  const aDejaNavigue = useRef(false);
  const id = useId();

  const { etapes, progression } = guide;
  const etape = etapes[index];
  const details = DETAILS_ETAPE[etape.id];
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

  async function basculerEtape(terminee) {
    if (enregistrement) return;
    setEnregistrement(true);
    setErreur("");
    setAnnonce("Enregistrement en cours…");
    try {
      const maj = await appelerApi("/api/guide", {
        method: "PATCH",
        corps: { etapeId: etape.id, terminee },
      });
      setGuide(maj);
      let message = terminee
        ? `Étape « ${etape.titre} » validée.`
        : `Étape « ${etape.titre} » marquée comme non terminée.`;
      message += ` ${texteProgression(maj.progression)}.`;
      if (maj.termine && !guide.termine) {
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
      aria-labelledby={`${id}-titre`}
      onKeyDown={onKeyDown}
      className="rounded-lg border border-slate-300 bg-white p-6 shadow-sm"
    >
      <h2 id={`${id}-titre`} className="text-xl font-bold text-blue-900">
        Guide de prise en main
      </h2>
      <p className="mt-1 text-slate-700">
        Avancez à votre rythme : cochez chaque étape une fois terminée, votre
        progression est enregistrée. Utilisez{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Tab</kbd>,{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Entrée</kbd>{" "}
        ou{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Espace</kbd>{" "}
        pour naviguer, et{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Échap</kbd>{" "}
        pour revenir à la première étape.
      </p>

      {/* Progression : texte visible + barre (jamais la couleur seule) */}
      <div className="mt-5">
        <p id={`${id}-progression`} className="font-semibold text-slate-900">
          Progression : {texteProgression(progression)}
        </p>
        <div
          role="progressbar"
          aria-labelledby={`${id}-progression`}
          aria-valuemin={0}
          aria-valuemax={progression.total}
          aria-valuenow={progression.terminees}
          aria-valuetext={texteProgression(progression)}
          className="mt-2 h-3 w-full overflow-hidden rounded-full border border-slate-400 bg-slate-100"
        >
          <div
            className="h-full bg-blue-800 transition-[width] motion-reduce:transition-none"
            style={{ width: `${progression.pourcentage}%` }}
          />
        </div>
      </div>

      {/* Annonces pour les lecteurs d'écran (étape validée, progression) */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">
        {annonce}
      </p>

      {guide.termine && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border-2 border-green-700 bg-green-50 p-4 text-green-950">
          <span aria-hidden="true" className="text-2xl leading-none">🎉</span>
          <p>
            <strong>Guide terminé</strong>
            {guide.termineLe && <> le {formaterDate(guide.termineLe, true)}</>}.
            Votre manager a été prévenu. Bon début chez FläktGroup !
          </p>
        </div>
      )}

      {/* Liste des étapes : chaque étape est un bouton */}
      <nav aria-label="Étapes du guide" className="mt-5">
        <ol className="flex flex-wrap gap-2">
          {etapes.map((e, i) => {
            const courante = i === index;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => allerA(i)}
                  aria-current={courante ? "step" : undefined}
                  className={`${btnBase} border-2 text-sm ${
                    courante
                      ? "border-blue-900 bg-blue-900 text-white"
                      : e.terminee
                        ? "border-green-700 bg-green-50 text-green-900 hover:bg-green-100"
                        : "border-slate-400 bg-white text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span aria-hidden="true">{e.terminee ? "✓" : e.ordre}</span>
                  {e.titre}
                  <span className="sr-only">
                    {e.terminee ? " (terminée)" : " (à faire)"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Étape affichée */}
      <div
        aria-busy={enregistrement}
        className="mt-5 rounded-lg border border-sky-300 bg-sky-50 p-5"
      >
        <p className="text-sm font-semibold text-slate-700">
          Étape {etape.ordre} sur {etapes.length} —{" "}
          {etape.terminee ? (
            <span className="text-green-900">
              <span aria-hidden="true">✓</span> Terminée
              {etape.termineeLe && <> le {formaterDate(etape.termineeLe, true)}</>}
            </span>
          ) : (
            <span>
              <span aria-hidden="true">○</span> À faire
            </span>
          )}
        </p>
        <h3
          ref={titreRef}
          tabIndex={-1}
          className="mt-1 text-lg font-bold text-blue-900 focus-visible:outline-3 focus-visible:outline-amber-500"
        >
          {etape.titre}
        </h3>
        <p className="mt-2">{etape.description}</p>

        {details && (
          <dl className="mt-3 space-y-2 border-s-4 border-blue-800 ps-3">
            {details.map((d) => (
              <div key={d.titre}>
                <dt className="font-semibold text-slate-900">{d.titre}</dt>
                <dd className="text-slate-800">{d.texte}</dd>
              </div>
            ))}
          </dl>
        )}

        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-md border-2 border-slate-400 bg-white px-4 py-3 font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-amber-500">
          <input
            type="checkbox"
            checked={etape.terminee}
            onChange={(e) => basculerEtape(e.target.checked)}
            aria-describedby={erreur ? `${id}-erreur` : undefined}
            className="h-5 w-5 accent-blue-900"
          />
          J&apos;ai terminé cette étape
          {enregistrement && (
            <span className="font-normal text-slate-700">(enregistrement…)</span>
          )}
        </label>

        {erreur && (
          <p
            id={`${id}-erreur`}
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-md border-2 border-red-700 bg-red-50 p-3 text-red-950"
          >
            <span aria-hidden="true">⚠️</span> {erreur}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <button
          type="button"
          onClick={() => allerA(index - 1)}
          disabled={estPremiere}
          className={`${btnBase} border-2 border-blue-900 bg-white text-blue-900 hover:bg-blue-50 disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-600`}
        >
          <span aria-hidden="true">←</span> Précédent
        </button>
        <button
          type="button"
          onClick={() => allerA(index + 1)}
          disabled={estDerniere}
          className={`${btnBase} bg-blue-900 text-white hover:bg-blue-800 disabled:bg-slate-100 disabled:text-slate-600`}
        >
          Suivant <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
