"use client";

import { useEffect, useState } from "react";
import { appelerApi, formaterDate } from "./api";
import OnboardingGuide from "./OnboardingGuide";

const LIBELLES_DESTINATAIRES = {
  MANAGER: "Manager",
  RH: "RH",
  EMPLOYE: "Vous",
};

const CONSIGNES_SECURITE = [
  "Votre mot de passe temporaire vous est transmis séparément par l'IT : il n'est jamais affiché sur cette page.",
  "Changez ce mot de passe dès votre première connexion.",
  "Activez la double authentification (MFA) sur votre téléphone.",
  "Ne communiquez jamais vos identifiants : l'IT ne vous les demandera jamais.",
];

const carte = "rounded-lg border border-slate-300 bg-white p-6 shadow-sm";
const titreCarte = "mb-4 text-xl font-bold text-blue-900";
const bouton =
  "inline-flex items-center gap-2 rounded-md bg-blue-900 px-4 py-2 font-semibold text-white hover:bg-blue-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

// Charge la demande de l'employé (avec son récapitulatif) puis son guide.
async function chargerDonnees() {
  const demandes = await appelerApi("/api/demandes");
  const demande = Array.isArray(demandes) ? demandes[0] : null;
  if (!demande?.recapitulatif) return { etat: "non-active" };
  const guide = await appelerApi("/api/guide");
  return { etat: "pret", demande, guide };
}

export default function ActivationContenu() {
  const [donnees, setDonnees] = useState({ etat: "chargement" });
  const [tentative, setTentative] = useState(0);

  useEffect(() => {
    let annule = false;
    chargerDonnees()
      .then((resultat) => !annule && setDonnees(resultat))
      .catch((erreur) => {
        if (annule) return;
        setDonnees(
          erreur.statut === 409
            ? { etat: "non-active" }
            : { etat: "erreur", message: erreur.message },
        );
      });
    return () => {
      annule = true;
    };
  }, [tentative]);

  function reessayer() {
    setDonnees({ etat: "chargement" });
    setTentative((n) => n + 1);
  }

  if (donnees.etat === "chargement") {
    return (
      <p role="status" className="flex items-center gap-2 text-slate-800">
        <span aria-hidden="true">⏳</span> Chargement de votre compte…
      </p>
    );
  }

  if (donnees.etat === "erreur") {
    return (
      <div role="alert" className="rounded-lg border-2 border-red-700 bg-red-50 p-5 text-red-950">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden="true">⚠️</span> Impossible de charger votre compte
        </h2>
        <p className="mt-2">{donnees.message}</p>
        <button type="button" onClick={reessayer} className={`${bouton} mt-4`}>
          <span aria-hidden="true">↻</span> Réessayer
        </button>
      </div>
    );
  }

  if (donnees.etat === "non-active") {
    return (
      <div role="status" className="rounded-lg border-2 border-amber-600 bg-amber-50 p-5 text-amber-950">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden="true">⏸️</span> Votre compte n&apos;est pas encore activé
        </h2>
        <p className="mt-2">
          Votre récapitulatif et votre guide de prise en main apparaîtront ici
          dès que l&apos;IT aura activé votre compte.
        </p>
      </div>
    );
  }

  const { demande, guide } = donnees;
  const { collaborateur, recapitulatif: recap } = demande;
  const destinataires = (recap.envoyeA ?? []).map(
    (d) => LIBELLES_DESTINATAIRES[d] ?? d,
  );

  return (
    <>
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-blue-900">
          Bienvenue, {collaborateur.prenom} !
        </h2>
        <p className="text-slate-800">
          Votre compte a été validé et créé. Voici votre récapitulatif
          d&apos;activation.
        </p>
      </div>

      {/* État du compte : icône + texte, jamais la couleur seule */}
      <div className="flex items-start gap-3 rounded-lg border-2 border-green-700 bg-green-50 p-4 text-green-950">
        <span aria-hidden="true" className="text-2xl leading-none">✅</span>
        <p>
          <strong>État du compte : actif.</strong> Récapitulatif généré le{" "}
          {formaterDate(recap.genereLe, true)}
          {destinataires.length > 0 && <> et envoyé à : {destinataires.join(", ")}</>}.
        </p>
      </div>

      <section aria-labelledby="titre-recap" className={carte}>
        <h2 id="titre-recap" className={titreCarte}>Récapitulatif du compte</h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr]">
          <dt className="font-semibold text-slate-700">Nom</dt>
          <dd>{collaborateur.prenom} {collaborateur.nom}</dd>

          <dt className="font-semibold text-slate-700">Adresse e-mail</dt>
          <dd className="break-all">{recap.email}</dd>

          <dt className="font-semibold text-slate-700">Identifiant</dt>
          <dd>
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">{recap.identifiant}</code>
          </dd>

          <dt className="font-semibold text-slate-700">Poste</dt>
          <dd>
            {recap.poste}
            {recap.service && <> — {recap.service}</>}
          </dd>

          <dt className="font-semibold text-slate-700">Pays</dt>
          <dd>{recap.pays}</dd>

          {recap.manager && (
            <>
              <dt className="font-semibold text-slate-700">Manager</dt>
              <dd>{recap.manager.prenom} {recap.manager.nom}</dd>
            </>
          )}

          <dt className="font-semibold text-slate-700">Date d&apos;arrivée</dt>
          <dd>
            <time dateTime={recap.dateArrivee}>{formaterDate(recap.dateArrivee)}</time>
          </dd>

          <dt className="font-semibold text-slate-700">État</dt>
          <dd>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-green-700 bg-green-50 px-2.5 py-0.5 text-sm font-semibold text-green-900">
              <span aria-hidden="true">✓</span> Actif
            </span>
          </dd>
        </dl>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold text-blue-900">Accès accordés</h3>
            <ul className="list-disc space-y-1 ps-5">
              {(recap.accesAccordes ?? []).map((acces) => (
                <li key={acces}>{acces}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-bold text-blue-900">Matériel remis</h3>
            {recap.materielRemis?.length ? (
              <ul className="list-disc space-y-1 ps-5">
                {recap.materielRemis.map((article) => (
                  <li key={article}>{article}</li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-700">Aucun matériel prévu.</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="titre-securite" className="rounded-lg border border-amber-400 bg-amber-50 p-6">
        <h2 id="titre-securite" className="mb-3 flex items-center gap-2 text-xl font-bold text-amber-950">
          <span aria-hidden="true">🔒</span> Accès sécurisé
        </h2>
        <ul className="list-disc space-y-2 ps-5 text-slate-900">
          {CONSIGNES_SECURITE.map((consigne) => (
            <li key={consigne}>{consigne}</li>
          ))}
        </ul>
      </section>

      {recap.prochainesEtapes?.length > 0 && (
        <section aria-labelledby="titre-etapes" className={carte}>
          <h2 id="titre-etapes" className={titreCarte}>Prochaines étapes</h2>
          <ol className="list-decimal space-y-2 ps-5">
            {recap.prochainesEtapes.map((etape) => (
              <li key={etape}>{etape}</li>
            ))}
          </ol>
        </section>
      )}

      <OnboardingGuide guideInitial={guide} />
    </>
  );
}
