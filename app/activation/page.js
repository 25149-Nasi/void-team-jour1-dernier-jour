import OnboardingGuide from "./OnboardingGuide";

export const metadata = {
  title: "Activation du compte — FläktGroup",
  description:
    "Récapitulatif d'activation du compte et guide de prise en main du Jour 1.",
};

// Données fictives (à remplacer par les données réelles de la demande validée).
const compte = {
  prenom: "Amina",
  nom: "Diallo",
  email: "amina.diallo@flaktgroup.example",
  identifiant: "adiallo",
  role: "Ingénieure commerciale",
  pays: "France",
  manager: "Lars Johansson (Suède)",
  dateArrivee: "2026-12-07",
  etat: "Actif",
  materiel: "Ordinateur portable remis par l'IT",
};

const accesSecurises = [
  "Mot de passe temporaire envoyé par un canal séparé (SMS) : il expire 24 h après réception.",
  "Changement du mot de passe obligatoire à la première connexion.",
  "Double authentification (MFA) à activer avec l'application d'authentification.",
  "Ne partagez jamais vos identifiants : l'IT ne vous les demandera jamais.",
];

const prochainesEtapes = [
  "Se connecter et changer le mot de passe temporaire.",
  "Activer la double authentification (MFA).",
  "Compléter son profil (photo, téléphone, langue).",
  "Suivre le guide de prise en main ci-dessous.",
  "Rencontrer son manager (rendez-vous prévu le Jour 1).",
];

const destinataires = ["Manager", "RH", "Nouvel employé"];

function formaterDate(iso) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
    new Date(iso),
  );
}

export default function ActivationPage() {
  const nomComplet = `${compte.prenom} ${compte.nom}`;

  return (
    <div lang="fr" className="flex-1 bg-slate-50 text-slate-900">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-blue-900 focus:outline-3 focus:outline-amber-500"
      >
        Aller au contenu principal
      </a>

      <header className="border-b-4 border-sky-600 bg-blue-900 px-4 py-6 text-white">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-sky-100">
            FläktGroup — Jour 1
          </p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Bienvenue, {compte.prenom} !
          </h1>
          <p className="mt-2 text-sky-50">
            Votre compte a été validé et créé. Voici votre récapitulatif
            d&apos;activation.
          </p>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="mx-auto max-w-4xl space-y-6 px-4 py-8 focus:outline-none">
        {/* État du compte : icône + texte, jamais la couleur seule */}
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border-2 border-green-700 bg-green-50 p-4"
        >
          <span aria-hidden="true" className="text-2xl leading-none">
            ✅
          </span>
          <p>
            <strong>État du compte : {compte.etat}.</strong> Le récapitulatif a
            été envoyé à : {destinataires.join(", ")}.
          </p>
        </div>

        <section
          aria-labelledby="titre-recap"
          className="rounded-lg border border-slate-300 bg-white p-6 shadow-sm"
        >
          <h2 id="titre-recap" className="mb-4 text-xl font-bold text-blue-900">
            Récapitulatif du compte
          </h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr]">
            <dt className="font-semibold text-slate-700">Nom</dt>
            <dd>{nomComplet}</dd>

            <dt className="font-semibold text-slate-700">Adresse e-mail</dt>
            <dd className="break-all">{compte.email}</dd>

            <dt className="font-semibold text-slate-700">Identifiant</dt>
            <dd>
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">
                {compte.identifiant}
              </code>
            </dd>

            <dt className="font-semibold text-slate-700">Rôle</dt>
            <dd>{compte.role}</dd>

            <dt className="font-semibold text-slate-700">Pays</dt>
            <dd>{compte.pays}</dd>

            <dt className="font-semibold text-slate-700">Manager</dt>
            <dd>{compte.manager}</dd>

            <dt className="font-semibold text-slate-700">Date d&apos;arrivée</dt>
            <dd>
              <time dateTime={compte.dateArrivee}>
                {formaterDate(compte.dateArrivee)}
              </time>
            </dd>

            <dt className="font-semibold text-slate-700">Matériel</dt>
            <dd>{compte.materiel}</dd>

            <dt className="font-semibold text-slate-700">État</dt>
            <dd>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-green-700 bg-green-50 px-2.5 py-0.5 text-sm font-semibold text-green-900">
                <span aria-hidden="true">●</span> {compte.etat}
              </span>
            </dd>
          </dl>
        </section>

        <section
          aria-labelledby="titre-securite"
          className="rounded-lg border border-amber-400 bg-amber-50 p-6"
        >
          <h2 id="titre-securite" className="mb-3 flex items-center gap-2 text-xl font-bold text-amber-950">
            <span aria-hidden="true">🔒</span> Accès sécurisé
          </h2>
          <ul className="list-disc space-y-2 ps-5 text-slate-900">
            {accesSecurises.map((info) => (
              <li key={info}>{info}</li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="titre-etapes"
          className="rounded-lg border border-slate-300 bg-white p-6 shadow-sm"
        >
          <h2 id="titre-etapes" className="mb-3 text-xl font-bold text-blue-900">
            Prochaines étapes
          </h2>
          <ol className="list-decimal space-y-2 ps-5">
            {prochainesEtapes.map((etape) => (
              <li key={etape}>{etape}</li>
            ))}
          </ol>
        </section>

        <OnboardingGuide />
      </main>
    </div>
  );
}
