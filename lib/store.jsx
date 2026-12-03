"use client";

// État partagé de toute l'application (rôle, langue, demandes, date simulée).
// Chaque écran l'utilise avec :  const { demandes, role, lang, ... } = useDemo();
// Les données sont gardées dans le navigateur (localStorage) : pas de serveur à configurer.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { creerDonneesDemo } from "./demoData";
import { STATUTS, JOURS_RAPPEL } from "./constants";

const CLE = "void-team-demo-v1";
const DemoContext = createContext(null);

function ajouterJours(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function joursEntre(a, b) {
  const debut = new Date(a.toISOString().slice(0, 10));
  const fin = new Date(b.toISOString().slice(0, 10));
  return Math.round((fin - debut) / 86400000);
}

export function DemoProvider({ children }) {
  const [demandes, setDemandes] = useState([]);
  const [base, setBase] = useState(null); // date réelle, lue après affichage
  const [role, setRole] = useState("rh");
  const [lang, setLang] = useState("fr");
  const [decalageJours, setDecalageJours] = useState(0); // pour « Simuler J-7 »
  const [annonce, setAnnonce] = useState(""); // texte lu par le lecteur d'écran
  const [charge, setCharge] = useState(false);

  // Charger la sauvegarde après l'affichage (évite les erreurs d'hydratation Next.js)
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- chargement unique au démarrage */
    setBase(new Date());
    setDemandes(creerDonneesDemo());
    try {
      const brut = localStorage.getItem(CLE);
      if (brut) {
        const s = JSON.parse(brut);
        if (s.demandes) setDemandes(s.demandes);
        if (s.role) setRole(s.role);
        if (s.lang) setLang(s.lang);
        if (typeof s.decalageJours === "number") setDecalageJours(s.decalageJours);
      }
    } catch {}
    setCharge(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Sauvegarder à chaque changement
  useEffect(() => {
    if (!charge) return;
    try {
      localStorage.setItem(CLE, JSON.stringify({ demandes, role, lang, decalageJours }));
    } catch {}
  }, [demandes, role, lang, decalageJours, charge]);

  // Langue et sens de lecture de toute la page
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = "ltr";
  }, [lang]);

  const aujourdhui = useMemo(
    () => (base ? ajouterJours(base, decalageJours) : null),
    [base, decalageJours]
  );
  const dateDuJour = aujourdhui ? aujourdhui.toISOString().slice(0, 10) : "";

  // Rappels RGPD : départs planifiés dans 7 jours ou moins
  const rappels = useMemo(
    () =>
      !aujourdhui ? [] : demandes
        .filter((d) => d.statut === STATUTS.DEPART_PLANIFIE && d.depart)
        .map((d) => ({ ...d, joursRestants: joursEntre(aujourdhui, new Date(d.depart)) }))
        .filter((d) => d.joursRestants >= 0 && d.joursRestants <= JOURS_RAPPEL),
    [demandes, aujourdhui]
  );

  // --- Actions utilisées par les écrans ---

  function ajouterDemande(donnees) {
    const id = "D-" + String(demandes.length + 1).padStart(3, "0");
    const nouvelle = {
      id,
      statut: STATUTS.ENVOYEE,
      motifPause: null,
      motifRefus: null,
      identifiant: null,
      acces: [],
      depart: null,
      conservation: null,
      suiviMailJours: null,
      ...donnees,
      historique: [{ date: dateDuJour, statut: STATUTS.ENVOYEE, par: role, note: "" }],
    };
    setDemandes((liste) => [nouvelle, ...liste]);
    return id;
  }

  function changerStatut(id, statut, note = "", extra = {}) {
    setDemandes((liste) =>
      liste.map((d) =>
        d.id !== id
          ? d
          : {
              ...d,
              ...extra,
              statut,
              motifPause: statut === STATUTS.EN_PAUSE ? note : d.motifPause,
              motifRefus: statut === STATUTS.REFUSEE ? note : d.motifRefus,
              historique: [...d.historique, { date: dateDuJour, statut, par: role, note }],
            }
      )
    );
  }

  function planifierDepart(id, { depart, conservation, suiviMailJours }) {
    changerStatut(id, STATUTS.DEPART_PLANIFIE, "Départ planifié", {
      depart,
      conservation,
      suiviMailJours,
    });
  }

  // Bouton « Simuler rappel J-7 » : avance la date jusqu'au prochain rappel
  function simulerRappelJ7() {
    if (!aujourdhui) return;
    const prochains = demandes
      .filter((d) => d.statut === STATUTS.DEPART_PLANIFIE && d.depart)
      .map((d) => ({ d, restant: joursEntre(aujourdhui, new Date(d.depart)) }))
      .filter((x) => x.restant > JOURS_RAPPEL)
      .sort((a, b) => a.restant - b.restant);

    if (prochains.length === 0) {
      setAnnonce(lang === "en" ? "No upcoming departure to simulate." : "Aucun départ à venir à simuler.");
      return;
    }
    const { d, restant } = prochains[0];
    setDecalageJours((x) => x + (restant - JOURS_RAPPEL));
    setAnnonce(
      lang === "en"
        ? `Reminder: ${d.nom}'s account will be closed in 7 days. IT and Manager notified.`
        : `Rappel : le compte de ${d.nom} sera fermé dans 7 jours. IT et Manager prévenus.`
    );
  }

  function reinitialiser() {
    setDemandes(creerDonneesDemo());
    setDecalageJours(0);
    setRole("rh");
    setAnnonce(lang === "en" ? "Demo data reset." : "Données de démo réinitialisées.");
  }

  const valeur = {
    demandes,
    role,
    setRole,
    lang,
    setLang,
    dateDuJour,
    decalageJours,
    rappels,
    annonce,
    setAnnonce,
    ajouterDemande,
    changerStatut,
    planifierDepart,
    simulerRappelJ7,
    reinitialiser,
  };

  return <DemoContext.Provider value={valeur}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo doit être utilisé à l'intérieur de <DemoProvider>");
  return ctx;
}
