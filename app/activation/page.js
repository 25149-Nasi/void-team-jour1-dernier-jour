import ActivationContenu from "./ActivationContenu";

export const metadata = {
  title: "Activation du compte — FläktGroup",
  description:
    "Récapitulatif d'activation du compte et guide de prise en main du Jour 1.",
};

export default function ActivationPage() {
  return (
    <div className="flex-1 bg-slate-50 text-slate-900">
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
            Activation de votre compte
          </h1>
        </div>
      </header>

      <main
        id="contenu"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 focus:outline-none"
      >
        <ActivationContenu />
      </main>
    </div>
  );
}
