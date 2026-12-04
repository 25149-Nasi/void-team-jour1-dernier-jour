"use client";

// État partagé de toute l'application (rôle, langue, demandes, date simulée).
// Chaque écran l'utilise avec :  const { demandes, role, lang, ... } = useDemo();
//
// Source des données :
//  - MODE API (normal) : lecture et écriture via les routes /api du backend (API.md),
//    avec rafraîchissement toutes les 5 s (suivi en temps réel, EX-02). Les règles métier
//    (transitions, motifs, matériel, rôles) sont appliquées par le serveur.
//  - MODE LOCAL (secours) : si l'API ne répond pas, données de démo gardées dans le navigateur
//    (localStorage), avec les MÊMES règles de transition. Un indicateur « Mode démo hors ligne » s'affiche.
// L'interface de useDemo() est inchangée pour les écrans ; seuls des champs ont été ajoutés
// (source, managers, verifierMateriel, rafraichir).

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { creerDonneesDemo } from "./demoData";
import { STATUTS, JOURS_RAPPEL, MATERIELS } from "./constants";
import * as api from "./clientApi";
import {
  ACTEURS,
  acteurPourRole,
  versEcran,
  etapesChangerStatut,
  corpsCreation,
  verifierTransitionLocale,
  statutApiApres,
} from "./adaptateurApi";

const CLE = "void-team-demo-v1";
const RAFRAICHISSEMENT_MS = 5000;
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

const MESSAGE_HORS_LIGNE = {
  fr: "Le serveur ne répond pas : mode démo hors ligne, les données restent dans ce navigateur.",
  en: "The server is not responding: offline demo mode, data stays in this browser.",
};

export function DemoProvider({ children }) {
  const [demandes, setDemandes] = useState([]);
  const [base, setBase] = useState(null); // date réelle, lue après affichage
  const [role, setRole] = useState("rh");
  const [lang, setLang] = useState("fr");
  const [decalageJours, setDecalageJours] = useState(0); // pour « Simuler J-7 »
  const [annonce, setAnnonce] = useState(""); // texte lu par le lecteur d'écran
  const [charge, setCharge] = useState(false);
  const [source, setSource] = useState("chargement"); // "chargement" | "api" | "local"
  const [managers, setManagers] = useState([]); // comptes MANAGER (mode API), pour le formulaire RH

  // Valeurs courantes lisibles depuis les fonctions asynchrones (mises à jour après chaque rendu)
  const roleRef = useRef(role);
  const langRef = useRef(lang);
  useEffect(() => {
    roleRef.current = role;
    langRef.current = lang;
  }, [role, lang]);

  // --- Lecture depuis l'API ---

  // Recharge les demandes visibles par le rôle courant (+ historique) et la liste des utilisateurs.
  async function chargerDepuisApi(roleCourant = roleRef.current) {
    const [liste, utilisateurs] = await Promise.all([
      api.listerDemandes(acteurPourRole(roleCourant), { avecHistorique: true }),
      api.listerUtilisateurs(ACTEURS.rh), // comptes de démo : sert à afficher les noms
    ]);
    const parId = new Map(utilisateurs.map((u) => [u.id, u]));
    setDemandes(liste.map((d) => versEcran(d, parId)));
    setManagers(utilisateurs.filter((u) => u.role === "MANAGER" && u.actif));
  }

  function passerHorsLigne() {
    setSource("local");
    setAnnonce(MESSAGE_HORS_LIGNE[langRef.current] ?? MESSAGE_HORS_LIGNE.fr);
  }

  // Exécute un appel API ; si l'API est injoignable on bascule en local, sinon on annonce l'erreur métier.
  async function executerApi(action) {
    try {
      return { ok: true, resultat: await action() };
    } catch (e) {
      if (e instanceof api.ErreurApi && e.apiIndisponible) passerHorsLigne();
      else setAnnonce(e.message);
      return { ok: false, erreur: e.message };
    }
  }

  // Démarrage : préférences sauvegardées, puis essai de l'API ; sinon données locales.
  useEffect(() => {
    let annule = false;
    /* eslint-disable react-hooks/set-state-in-effect -- chargement unique au démarrage */
    setBase(new Date());
    let sauvegarde = null;
    try {
      sauvegarde = JSON.parse(localStorage.getItem(CLE) ?? "null");
    } catch {}
    const roleInitial = sauvegarde?.role ?? "rh";
    if (sauvegarde?.role) setRole(sauvegarde.role);
    if (sauvegarde?.lang) setLang(sauvegarde.lang);
    if (typeof sauvegarde?.decalageJours === "number") setDecalageJours(sauvegarde.decalageJours);
    /* eslint-enable react-hooks/set-state-in-effect */

    chargerDepuisApi(roleInitial)
      .then(() => {
        if (!annule) setSource("api");
      })
      .catch(() => {
        if (annule) return;
        setDemandes(Array.isArray(sauvegarde?.demandes) ? sauvegarde.demandes : creerDonneesDemo());
        passerHorsLigne();
      })
      .finally(() => {
        if (!annule) setCharge(true);
      });
    return () => {
      annule = true;
    };
  }, []);

  // Mode API : recharger quand le rôle change, puis toutes les 5 s (EX-02)
  useEffect(() => {
    if (source !== "api") return;
    const recharger = () =>
      chargerDepuisApi(role).catch((e) => {
        if (e instanceof api.ErreurApi && e.apiIndisponible) passerHorsLigne();
      });
    recharger();
    const minuterie = setInterval(recharger, RAFRAICHISSEMENT_MS);
    return () => clearInterval(minuterie);
  }, [source, role]);

  // Sauvegarder les préférences (et les demandes en mode local) à chaque changement
  useEffect(() => {
    if (!charge) return;
    try {
      const aGarder = { role, lang, decalageJours };
      if (source === "local") aGarder.demandes = demandes;
      localStorage.setItem(CLE, JSON.stringify(aGarder));
    } catch {}
  }, [demandes, role, lang, decalageJours, charge, source]);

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
  // Elles renvoient une promesse ; les écrans peuvent l'ignorer (les erreurs sont annoncées via `annonce`).

  // Formulaire RH (EX-01) : nom, email (obligatoire), poste, pays, manager, matériel (codes cochés, voir MATERIELS)
  async function ajouterDemande(donnees) {
    if (source === "api") {
      const r = await executerApi(() => api.creerDemande(acteurPourRole(role), corpsCreation(donnees, managers)));
      if (!r.ok) return null;
      setAnnonce(r.resultat.annonce);
      await chargerDepuisApi().catch(() => {});
      return r.resultat.id;
    }

    // Mode local : mêmes champs obligatoires que l'API
    const corps = corpsCreation(donnees);
    if (!corps.collaborateur.email) {
      setAnnonce(lang === "en" ? "Email is required." : "L'email est obligatoire.");
      return null;
    }
    const id = "D-" + String(demandes.length + 1).padStart(3, "0");
    const libelles = corps.besoinMateriel.map((code) => MATERIELS.find((m) => m.code === code)?.[lang] ?? code);
    const nouvelle = {
      id,
      statut: STATUTS.ENVOYEE,
      statutApi: "ENVOYEE",
      motifPause: null,
      motifRefus: null,
      identifiant: null,
      acces: [],
      depart: null,
      conservation: null,
      suiviMailJours: null,
      ...donnees,
      materiel: libelles.length ? libelles.join(" + ") : "Aucun",
      materielCodes: corps.besoinMateriel,
      source: "local",
      historique: [{ date: dateDuJour, statut: STATUTS.ENVOYEE, par: role, note: "" }],
    };
    setDemandes((liste) => [nouvelle, ...liste]);
    return id;
  }

  async function changerStatut(id, statut, note = "", extra = {}) {
    const demande = demandes.find((d) => d.id === id);

    if (source === "api") {
      let etapes;
      try {
        etapes = etapesChangerStatut(demande, statut, note, extra);
      } catch (e) {
        setAnnonce(e.message);
        return { ok: false, erreur: e.message };
      }
      let derniere = null;
      for (const corps of etapes) {
        const r = await executerApi(() => api.changerStatut(acteurPourRole(role), id, corps));
        if (!r.ok) {
          await chargerDepuisApi().catch(() => {});
          return r;
        }
        derniere = r.resultat;
      }
      if (derniere?.demande?.annonce) setAnnonce(derniere.demande.annonce);
      await chargerDepuisApi().catch(() => {});
      return { ok: true };
    }

    // Mode local : mêmes transitions, rôles et motifs obligatoires que le backend
    if (!demande) return { ok: false, erreur: "Demande introuvable" };
    const erreur = verifierTransitionLocale(demande, statut, role, note);
    if (erreur) {
      setAnnonce(erreur);
      return { ok: false, erreur };
    }
    setDemandes((liste) =>
      liste.map((d) =>
        d.id !== id
          ? d
          : {
              ...d,
              ...extra,
              statut,
              statutApi: statutApiApres(statut),
              motifPause: statut === STATUTS.EN_PAUSE ? note : d.motifPause,
              motifRefus: statut === STATUTS.REFUSEE ? note : d.motifRefus,
              historique: [...d.historique, { date: dateDuJour, statut, par: role, note }],
            }
      )
    );
    return { ok: true };
  }

  function planifierDepart(id, { depart, conservation, suiviMailJours, suiviPar }) {
    return changerStatut(id, STATUTS.DEPART_PLANIFIE, "Départ planifié", {
      depart,
      conservation,
      suiviMailJours,
      ...(suiviPar ? { suiviPar } : {}),
    });
  }

  // NOUVEAU (mode API) : l'IT vérifie le matériel article par article avant de valider (EX-01).
  // articles : [{ id: "a1", disponibilite: "DISPONIBLE" | "INDISPONIBLE" }]
  async function verifierMateriel(id, articles) {
    if (source !== "api") {
      setAnnonce(lang === "en" ? "Equipment check needs the server." : "La vérification du matériel nécessite le serveur.");
      return { ok: false };
    }
    const r = await executerApi(() => api.verifierMateriel(acteurPourRole(role), id, articles));
    if (r.ok) {
      setAnnonce(r.resultat.annonce);
      await chargerDepuisApi().catch(() => {});
    }
    return r;
  }

  // Bouton « Simuler rappel J-7 » : envoie le vrai rappel (mode API) et avance la date affichée si besoin
  async function simulerRappelJ7() {
    if (!aujourdhui) return;
    const prochains = demandes
      .filter((d) => d.statut === STATUTS.DEPART_PLANIFIE && d.depart)
      .map((d) => ({ d, restant: joursEntre(aujourdhui, new Date(d.depart)) }))
      .filter((x) => (source === "api" ? x.restant >= 0 : x.restant > JOURS_RAPPEL))
      .sort((a, b) => a.restant - b.restant);

    if (prochains.length === 0) {
      setAnnonce(lang === "en" ? "No upcoming departure to simulate." : "Aucun départ à venir à simuler.");
      return;
    }
    const { d, restant } = prochains[0];
    if (source === "api") {
      const r = await executerApi(() => api.simulerRappelJ7(ACTEURS.admin, d.id));
      if (!r.ok) return;
    }
    if (restant > JOURS_RAPPEL) setDecalageJours((x) => x + (restant - JOURS_RAPPEL));
    setAnnonce(
      lang === "en"
        ? `Reminder: ${d.nom}'s account will be closed in 7 days. IT and Manager notified.`
        : `Rappel : le compte de ${d.nom} sera fermé dans 7 jours. IT et Manager prévenus.`
    );
  }

  // Réinitialiser la démo : données de départ du serveur (POST /api/admin/reset), sinon données locales.
  // En mode hors ligne, c'est aussi l'occasion de retenter le serveur.
  async function reinitialiser() {
    setDecalageJours(0);
    setRole("rh");
    try {
      await api.reinitialiser(ACTEURS.admin);
      await chargerDepuisApi("rh");
      setSource("api");
      setAnnonce(lang === "en" ? "Demo data reset." : "Données de démo réinitialisées.");
    } catch {
      setDemandes(creerDonneesDemo());
      setSource("local");
      setAnnonce(lang === "en" ? "Demo data reset (offline)." : "Données de démo réinitialisées (hors ligne).");
    }
  }

  async function rafraichir() {
    if (source === "api") await executerApi(() => chargerDepuisApi());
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
    // Ajouts (n'impactent pas les écrans existants)
    source,
    managers,
    verifierMateriel,
    rafraichir,
  };

  return (
    <DemoContext.Provider value={valeur}>
      {children}
      {source === "local" && (
        <p
          role="status"
          className="fixed bottom-3 right-3 z-50 rounded-md border-2 border-amber-600 bg-amber-100 px-3 py-1.5 text-sm font-semibold text-black shadow"
        >
          <span aria-hidden="true">⚠️ </span>
          {lang === "en" ? "Offline demo mode" : "Mode démo hors ligne"}
        </p>
      )}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo doit être utilisé à l'intérieur de <DemoProvider>");
  return ctx;
}
