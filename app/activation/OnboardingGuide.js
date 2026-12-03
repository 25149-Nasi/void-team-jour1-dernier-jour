"use client";

import { useEffect, useId, useRef, useState } from "react";

const ETAPES = [
  {
    titre: "Dashboard",
    icone: "🏠",
    description:
      "Votre tableau de bord est la page d'accueil de votre espace. Il résume vos tâches du jour, vos accès actifs et les actions qui vous attendent.",
    conseil: "Commencez chaque journée par cette page.",
  },
  {
    titre: "Profil",
    icone: "👤",
    description:
      "Dans votre profil, vous pouvez vérifier vos informations (nom, poste, pays, manager), changer votre mot de passe, activer la double authentification et choisir votre langue.",
    conseil: "Vérifiez que vos informations sont exactes dès le Jour 1.",
  },
  {
    titre: "Suivi des demandes",
    icone: "📋",
    description:
      "Suivez l'avancement de vos demandes (matériel, accès, logiciels) grâce à des statuts clairs : Envoyée, En cours, En pause, Validée ou Refusée. Chaque changement est affiché dans l'historique.",
    conseil: "Chaque statut est affiché avec une icône et un mot, pas seulement une couleur.",
  },
  {
    titre: "Notifications",
    icone: "🔔",
    description:
      "Les notifications vous informent des changements importants : demande validée, rappel d'une échéance, message de votre manager ou de l'IT.",
    conseil: "Les nouvelles notifications sont annoncées aux lecteurs d'écran.",
  },
];

const btnBase =
  "inline-flex items-center gap-2 rounded-md px-4 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed";

export default function OnboardingGuide() {
  const [index, setIndex] = useState(0);
  const [termine, setTermine] = useState(false);
  const titreRef = useRef(null);
  const aDejaNavigue = useRef(false);
  const id = useId();

  const etape = ETAPES[index];
  const estPremiere = index === 0;
  const estDerniere = index === ETAPES.length - 1;

  // Après chaque changement d'étape (sauf au chargement), le focus va sur le
  // titre de l'étape : l'utilisateur clavier / lecteur d'écran sait où il est.
  useEffect(() => {
    if (aDejaNavigue.current) titreRef.current?.focus();
  }, [index, termine]);

  function allerA(nouvelIndex) {
    aDejaNavigue.current = true;
    setTermine(false);
    setIndex(Math.max(0, Math.min(ETAPES.length - 1, nouvelIndex)));
  }

  function terminer() {
    aDejaNavigue.current = true;
    setTermine(true);
  }

  function onKeyDown(e) {
    // Échap : revenir au début du guide.
    if (e.key === "Escape") {
      e.preventDefault();
      allerA(0);
    }
  }

  return (
    <section
      aria-labelledby={`${id}-titre`}
      aria-roledescription="guide de prise en main"
      onKeyDown={onKeyDown}
      className="rounded-lg border border-slate-300 bg-white p-6 shadow-sm"
    >
      <h2 id={`${id}-titre`} className="text-xl font-bold text-blue-900">
        Guide de prise en main
      </h2>
      <p className="mt-1 text-slate-700">
        Découvrez votre espace en {ETAPES.length} étapes. Utilisez{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Tab</kbd>{" "}
        et{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Entrée</kbd>{" "}
        pour naviguer,{" "}
        <kbd className="rounded border border-slate-400 bg-slate-100 px-1">Échap</kbd>{" "}
        pour revenir au début.
      </p>

      {/* Indicateur de progression : chaque étape est un bouton accessible */}
      <nav aria-label="Étapes du guide" className="mt-5">
        <ol className="flex flex-wrap gap-2">
          {ETAPES.map((e, i) => {
            const courante = i === index && !termine;
            const faite = i < index || termine;
            return (
              <li key={e.titre}>
                <button
                  type="button"
                  onClick={() => allerA(i)}
                  aria-current={courante ? "step" : undefined}
                  className={`${btnBase} border-2 text-sm ${
                    courante
                      ? "border-blue-900 bg-blue-900 text-white"
                      : faite
                        ? "border-green-700 bg-green-50 text-green-900"
                        : "border-slate-400 bg-white text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span aria-hidden="true">{faite ? "✓" : i + 1}</span>
                  {e.titre}
                  {faite && <span className="sr-only">(vue)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div
        role="progressbar"
        aria-label="Progression du guide"
        aria-valuemin={1}
        aria-valuemax={ETAPES.length}
        aria-valuenow={termine ? ETAPES.length : index + 1}
        aria-valuetext={
          termine ? "Guide terminé" : `Étape ${index + 1} sur ${ETAPES.length}`
        }
        className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full bg-blue-800 transition-[width] motion-reduce:transition-none"
          style={{
            width: `${((termine ? ETAPES.length : index + 1) / ETAPES.length) * 100}%`,
          }}
        />
      </div>

      {/* Zone annoncée aux lecteurs d'écran à chaque changement */}
      <p aria-live="polite" className="sr-only">
        {termine
          ? "Guide terminé."
          : `Étape ${index + 1} sur ${ETAPES.length} : ${etape.titre}`}
      </p>

      <div className="mt-5 rounded-lg border border-sky-300 bg-sky-50 p-5">
        {termine ? (
          <>
            <h3
              ref={titreRef}
              tabIndex={-1}
              className="flex items-center gap-2 text-lg font-bold text-green-900 focus-visible:outline-3 focus-visible:outline-amber-500"
            >
              <span aria-hidden="true">🎉</span> Guide terminé
            </h3>
            <p className="mt-2">
              Vous connaissez maintenant les 4 espaces principaux. Bon premier
              jour chez FläktGroup !
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-700">
              Étape {index + 1} sur {ETAPES.length}
            </p>
            <h3
              ref={titreRef}
              tabIndex={-1}
              className="mt-1 flex items-center gap-2 text-lg font-bold text-blue-900 focus-visible:outline-3 focus-visible:outline-amber-500"
            >
              <span aria-hidden="true">{etape.icone}</span> {etape.titre}
            </h3>
            <p className="mt-2">{etape.description}</p>
            <p className="mt-3 border-s-4 border-blue-800 ps-3 text-slate-800">
              <strong>Conseil :</strong> {etape.conseil}
            </p>
          </>
        )}
      </div>

      <div className="mt-5 flex flex-wrap justify-between gap-3">
        <button
          type="button"
          onClick={() => (termine ? allerA(ETAPES.length - 1) : allerA(index - 1))}
          disabled={estPremiere && !termine}
          className={`${btnBase} border-2 border-blue-900 bg-white text-blue-900 hover:bg-blue-50 disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-600`}
        >
          <span aria-hidden="true">←</span> Précédent
        </button>

        {termine ? (
          <button
            type="button"
            onClick={() => allerA(0)}
            className={`${btnBase} bg-blue-900 text-white hover:bg-blue-800`}
          >
            <span aria-hidden="true">↺</span> Revoir le guide
          </button>
        ) : estDerniere ? (
          <button
            type="button"
            onClick={terminer}
            className={`${btnBase} bg-green-800 text-white hover:bg-green-900`}
          >
            Terminer <span aria-hidden="true">✓</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => allerA(index + 1)}
            className={`${btnBase} bg-blue-900 text-white hover:bg-blue-800`}
          >
            Suivant <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </section>
  );
}
