"use client";

// Panneau « Mode Démo » pour le jury :
// - changer de rôle en 1 clic (RH / IT / Manager / Nouvel employé)
// - FR / EN
// - « Simuler rappel J-7 » (EX-04) et réinitialiser la démo
// Accessible : boutons natifs, aria-pressed, focus visible, annonces aria-live.

import { useDemo } from "@/lib/store";
import { ROLES, ROLE_LABELS } from "@/lib/constants";

const T = {
  titre: { fr: "Mode Démo (jury)", en: "Demo mode (jury)" },
  role: { fr: "Voir l'application en tant que :", en: "View the app as:" },
  langue: { fr: "Langue", en: "Language" },
  simuler: { fr: "⏩ Simuler rappel J-7", en: "⏩ Simulate D-7 reminder" },
  reset: { fr: "↺ Réinitialiser la démo", en: "↺ Reset demo" },
  date: { fr: "Date simulée :", en: "Simulated date:" },
  rappels: { fr: "Rappels avant fermeture", en: "Reminders before closure" },
  jours: { fr: "jour(s) restant(s)", en: "day(s) left" },
  aucun: { fr: "Aucun rappel pour le moment.", en: "No reminders for now." },
};

const btn =
  "rounded-md border-2 px-3 py-1.5 text-sm font-semibold transition " +
  "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-500";

export default function DemoPanel() {
  const {
    role, setRole, lang, setLang, dateDuJour, decalageJours,
    rappels, annonce, setAnnonce, simulerRappelJ7, reinitialiser,
  } = useDemo();

  function choisirRole(r) {
    setRole(r);
    setAnnonce((lang === "en" ? "Current role: " : "Rôle actuel : ") + ROLE_LABELS[r][lang]);
  }

  return (
    <aside
      aria-labelledby="demo-titre"
      className="border-b-4 border-sky-700 bg-slate-900 px-4 py-3 text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3">
        <h2 id="demo-titre" className="text-base font-bold">
          🎬 {T.titre[lang]}
        </h2>

        {/* Choix du rôle */}
        <div role="group" aria-label={T.role[lang]} className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-200">{T.role[lang]}</span>
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => choisirRole(r)}
              className={
                btn +
                (role === r
                  ? " border-amber-400 bg-amber-400 text-black"
                  : " border-white bg-white text-slate-900 hover:bg-slate-200")
              }
            >
              {role === r ? "✓ " : ""}
              {ROLE_LABELS[r][lang]}
            </button>
          ))}
        </div>

        {/* Langue */}
        <div role="group" aria-label={T.langue[lang]} className="flex gap-2">
          {[
            ["fr", "Français"],
            ["en", "English"],
          ].map(([code, nom]) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
              className={
                btn +
                (lang === code
                  ? " border-amber-400 bg-amber-400 text-black"
                  : " border-white bg-white text-slate-900 hover:bg-slate-200")
              }
            >
              {nom}
            </button>
          ))}
        </div>

        {/* Simulation du temps */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={simulerRappelJ7}
            className={btn + " border-sky-300 bg-sky-600 text-white hover:bg-sky-500"}
          >
            {T.simuler[lang]}
          </button>
          <button
            type="button"
            onClick={reinitialiser}
            className={btn + " border-slate-300 bg-transparent text-white hover:bg-slate-700"}
          >
            {T.reset[lang]}
          </button>
          <span className="text-sm text-slate-200">
            {T.date[lang]} <strong>{dateDuJour}</strong>
            {decalageJours > 0 ? ` (+${decalageJours})` : ""}
          </span>
        </div>
      </div>

      {/* Rappels RGPD visibles */}
      <section aria-labelledby="rappels-titre" className="mx-auto mt-3 max-w-6xl">
        <h3 id="rappels-titre" className="text-sm font-bold">
          🔔 {T.rappels[lang]} ({rappels.length})
        </h3>
        {rappels.length === 0 ? (
          <p className="text-sm text-slate-300">{T.aucun[lang]}</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {rappels.map((d) => (
              <li
                key={d.id}
                className="rounded-md border-2 border-amber-400 bg-amber-100 px-3 py-1.5 text-sm text-black"
              >
                ⚠️ <strong>{d.nom}</strong> — {d.depart} — {d.joursRestants} {T.jours[lang]} —{" "}
                {lang === "en" ? "Notified: IT + " : "Notifiés : IT + "}
                {d.manager}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Annonces pour lecteur d'écran (et visibles) */}
      <p aria-live="polite" role="status" className="mx-auto mt-2 max-w-6xl text-sm text-amber-200">
        {annonce}
      </p>
    </aside>
  );
}
