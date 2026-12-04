"use client";

// Panneau « Mode Démo » pour le jury :
// - changer de rôle en 1 clic (RH / IT / Manager / Nouvel employé)
// - FR / EN
// - « Simuler rappel J-7 » (EX-04) et réinitialiser la démo
// Accessible : boutons natifs, aria-current (écran affiché), aria-pressed (langue), focus visible, annonces aria-live.
// Style : charte FLOW du membre 2 (voir DemoPanel.css).
//
// Synchronisation avec le sélecteur « Rôle » de FLOW (/workflows) :
// FLOW choisit son espace par l'URL (router.push). L'URL est donc l'état partagé :
// - les boutons ci-dessous écrivent dans l'URL (router.push), comme le sélecteur de FLOW ;
// - le bouton actif est lu depuis l'URL, comme le sélecteur de FLOW ;
// - le rôle de useDemo est recopié depuis l'URL pour le reste de l'application.

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDemo } from "@/lib/store";
import { ROLE_LABELS } from "@/lib/constants";
import { WORKFLOW_BASE, viewFromPath } from "@/app/workflows/_lib/views";
import { body, display, mono } from "./demoFonts";
import "./DemoPanel.css";

const T = {
  eyebrow: { fr: "Outil de présentation", en: "Presentation tool" },
  titre: { fr: "Mode Démo (jury)", en: "Demo mode (jury)" },
  role: { fr: "Voir l'application en tant que", en: "View the app as" },
  langue: { fr: "Langue", en: "Language" },
  temps: { fr: "Temps simulé", en: "Simulated time" },
  simuler: { fr: "Simuler rappel J-7", en: "Simulate D-7 reminder" },
  reset: { fr: "Réinitialiser la démo", en: "Reset demo" },
  date: { fr: "Date simulée :", en: "Simulated date:" },
  rappels: { fr: "Rappels avant fermeture", en: "Reminders before closure" },
  jours: { fr: "jour(s) restant(s)", en: "day(s) left" },
  aucun: { fr: "Aucun rappel pour le moment.", en: "No reminders for now." },
};

// Boutons de navigation : un par écran de FLOW.
// Pas de page « guide d'accueil » dédiée : le guide de l'employé est suivi dans l'écran Manager.
const BOUTONS = [
  { id: "rh", page: `${WORKFLOW_BASE}/rh`, role: "rh" },
  { id: "it", page: `${WORKFLOW_BASE}/it`, role: "it" },
  { id: "manager", page: `${WORKFLOW_BASE}/manager`, role: "manager" },
  { id: "employe", page: `${WORKFLOW_BASE}/manager`, role: "employe" },
  { id: "depart", page: `${WORKFLOW_BASE}/depart`, role: "rh" },
];
const LIBELLE_DEPART = { fr: "Départ", en: "Departure" };
const libelleBouton = (b, lang) => (b.id === "depart" ? LIBELLE_DEPART[lang] : ROLE_LABELS[b.id][lang]);

// Rôle de useDemo attendu pour un écran FLOW (l'écran Manager accepte aussi « Nouvel employé »).
function roleCompatible(vueId, role) {
  if (vueId === "manager") return role === "manager" || role === "employe";
  if (vueId === "depart") return role === "rh";
  return role === vueId;
}
const ROLE_PAR_DEFAUT = { rh: "rh", it: "it", manager: "manager", depart: "rh" };

export default function DemoPanel() {
  const {
    role, setRole, lang, setLang, dateDuJour, decalageJours,
    rappels, annonce, setAnnonce, simulerRappelJ7, reinitialiser,
  } = useDemo();
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const pageAttendue = useRef(null); // navigation lancée depuis ce panneau, pas encore arrivée
  const vue = viewFromPath(pathname); // écran FLOW affiché (null hors des écrans)

  // URL → useDemo : le rôle partagé suit l'écran affiché (sélecteur de FLOW, lien ou bouton ici).
  useEffect(() => {
    if (pageAttendue.current) {
      if (pageAttendue.current !== pathname) return; // navigation en cours : ne rien écraser
      pageAttendue.current = null;
    }
    const v = viewFromPath(pathname);
    if (v && !roleCompatible(v.id, role)) setRole(ROLE_PAR_DEFAUT[v.id]);
  }, [pathname, role, setRole]);

  // Bouton actif = écran affiché (même règle que le sélecteur « Rôle » de FLOW)
  const actif = !vue
    ? null
    : vue.id === "manager"
      ? (role === "employe" ? "employe" : "manager")
      : vue.id;

  function choisir(b) {
    setRole(b.role);
    setAnnonce((lang === "en" ? "Current screen: " : "Écran affiché : ") + libelleBouton(b, lang));
    if (pathname !== b.page) {
      pageAttendue.current = b.page;
      router.push(b.page);
    }
  }

  return (
    <div className="demo-flow-cadre">
      <aside
        aria-labelledby="demo-titre"
        className={`demo-flow ${display.variable} ${body.variable} ${mono.variable}`}
      >
        <div className="demo-entete">
          <span className="demo-eyebrow">{T.eyebrow[lang]}</span>
          <h2 id="demo-titre" className="demo-titre">
            {T.titre[lang]}
          </h2>
        </div>

        <div className="demo-controles">
          {/* Choix du rôle */}
          <div className="demo-groupe">
            <span id="demo-label-role" className="demo-label">
              {T.role[lang]}
            </span>
            <nav aria-labelledby="demo-label-role" className="demo-boutons">
              {BOUTONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-current={actif === b.id ? "page" : undefined}
                  onClick={() => choisir(b)}
                  className="demo-btn"
                >
                  {actif === b.id && (
                    <span className="demo-coche" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  {libelleBouton(b, lang)}
                </button>
              ))}
            </nav>
          </div>

          {/* Langue */}
          <div className="demo-groupe">
            <span id="demo-label-langue" className="demo-label">
              {T.langue[lang]}
            </span>
            <div role="group" aria-labelledby="demo-label-langue" className="demo-boutons">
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
                  className="demo-btn"
                >
                  {nom}
                </button>
              ))}
            </div>
          </div>

          {/* Simulation du temps */}
          <div className="demo-groupe">
            <span className="demo-label">{T.temps[lang]}</span>
            <div className="demo-boutons">
              <button type="button" onClick={simulerRappelJ7} className="demo-btn demo-btn-action">
                {T.simuler[lang]}
              </button>
              <button type="button" onClick={reinitialiser} className="demo-btn">
                {T.reset[lang]}
              </button>
              <span className="demo-date">
                {T.date[lang]} <strong>{dateDuJour}</strong>
                {decalageJours > 0 ? ` (+${decalageJours})` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Rappels RGPD visibles */}
        <section aria-labelledby="rappels-titre" className="demo-rappels">
          <h3 id="rappels-titre" className="demo-label">
            {T.rappels[lang]} ({rappels.length})
          </h3>
          {rappels.length === 0 ? (
            <p className="demo-vide">{T.aucun[lang]}</p>
          ) : (
            <ul className="demo-liste">
              {rappels.map((d) => (
                <li key={d.id} className="demo-rappel">
                  <strong>{d.nom}</strong> — {d.depart} —{" "}
                  <span className="demo-jours">
                    {d.joursRestants} {T.jours[lang]}
                  </span>{" "}
                  — {lang === "en" ? "Notified: IT + " : "Notifiés : IT + "}
                  {d.manager}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Annonces pour lecteur d'écran (et visibles) */}
        <p aria-live="polite" role="status" className="demo-annonce">
          {annonce}
        </p>
      </aside>
    </div>
  );
}
