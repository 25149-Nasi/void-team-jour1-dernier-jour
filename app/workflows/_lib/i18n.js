/*
 * Dictionnaire FR / EN des écrans FLOW (/workflows) — un seul fichier.
 *
 * La langue vient du Mode Démo : useDemo().lang (« fr » ou « en »).
 * Usage dans un composant :  const { t, statut, formatDate, tr } = useLangue();
 *
 * Rien ici ne modifie les données : les textes envoyés par l'API (annonces,
 * notifications, prochaines étapes) restent tels quels dans les données ;
 * tr() n'en traduit que l'AFFICHAGE quand la langue est l'anglais.
 */

import { useMemo } from "react";
import { useDemo } from "@/lib/store";

const pl = (n, s = "s") => (n > 1 ? s : "");
const enPl = (n, mot, pluriel = `${mot}s`) => (n === 1 ? mot : pluriel);

/* ------------------------------------------------------------------ */
/* Dictionnaire                                                        */
/* ------------------------------------------------------------------ */

export const DICO = {
  /* --- Commun --- */
  commun: {
    annuler: { fr: "Annuler", en: "Cancel" },
    envoi: { fr: "Envoi…", en: "Sending…" },
    chargement: { fr: "Chargement…", en: "Loading…" },
    chargementDonnees: { fr: "Chargement des données…", en: "Loading data…" },
    erreurChargement: { fr: (e) => `Impossible de charger les données : ${e}`, en: (e) => `Unable to load the data: ${e}` },
    manager: { fr: "Manager", en: "Manager" },
    pays: { fr: "Pays", en: "Country" },
    identifiant: { fr: "Identifiant", en: "Username" },
    email: { fr: "E-mail", en: "Email" },
    poste: { fr: "Poste", en: "Job title" },
    statut: { fr: "Statut", en: "Status" },
    statutPrefixe: { fr: "Statut : ", en: "Status: " },
    motif: { fr: "Motif", en: "Reason" },
    marquerLue: { fr: "Marquer comme lue", en: "Mark as read" },
    champsObligatoires: { fr: "Les champs marqués d’un astérisque (*) sont obligatoires.", en: "Fields marked with an asterisk (*) are required." },
    erreursFormulaire: {
      fr: (n) => `Le formulaire contient ${n} erreur${pl(n)}. La liste est en haut du formulaire.`,
      en: (n) => `The form contains ${n} ${enPl(n, "error")}. The list is at the top of the form.`,
    },
    champsACorriger: { fr: (n) => (n === 1 ? "1 champ à corriger" : `${n} champs à corriger`), en: (n) => (n === 1 ? "1 field to fix" : `${n} fields to fix`) },
    emailInvalide: { fr: "Adresse e-mail invalide (ex. prenom.nom@flakt.example).", en: "Invalid email address (e.g. firstname.lastname@flakt.example)." },
    choisirDate: { fr: "Choisissez une date.", en: "Choose a date." },
    synthese: { fr: "Synthèse", en: "Summary" },
    etapeSr: { fr: "Étape ", en: "Step " },
    surSr: { fr: " sur 04 · ", en: " of 04 · " },
    fermerMessage: { fr: "Fermer le message", en: "Close message" },
    allerContenu: { fr: "Aller au contenu principal", en: "Skip to main content" },
    aucunMateriel: { fr: "Aucun matériel demandé.", en: "No equipment requested." },
    jours: { fr: (n) => `${n} jour${pl(n)}`, en: (n) => `${n} ${enPl(n, "day")}` },
    joursCourt: { fr: (n) => `${n} j`, en: (n) => `${n} d` },
  },

  /* --- En-tête, parcours, pied de page --- */
  shell: {
    accueil: { fr: "accueil", en: "home" },
    role: { fr: "Rôle", en: "Role" },
    choisir: { fr: "Choisir…", en: "Choose…" },
    son: { fr: "Son & vibration", en: "Sound & vibration" },
    sonAide: {
      fr: "Son discret et vibration après une action réussie. Chaque action reste aussi confirmée par un message.",
      en: "Soft sound and vibration after a successful action. Every action is also confirmed by a message.",
    },
    confirmerReset: { fr: "Confirmer la réinitialisation", en: "Confirm reset" },
    reinitialiser: { fr: "Réinitialiser", en: "Reset" },
    resetAria: { fr: "Réinitialiser les données de démonstration", en: "Reset demo data" },
    resetOk: { fr: "Données de démonstration réinitialisées.", en: "Demo data reset." },
    vousEtes: { fr: "Vous êtes : ", en: "You are: " },
    pied: {
      fr: (nom, tag) => `${nom} / ${tag} · workflows RH, IT, manager et départ · Nuit de l’Info`,
      en: (nom, tag) => `${nom} / ${tag} · HR, IT, manager and departure workflows · Nuit de l’Info`,
    },
    sourceApi: { fr: "Données : API du backend (/api, membre 1)", en: "Data: backend API (/api, member 1)" },
    sourceLocale: { fr: "Données simulées dans le navigateur, conformes à API.md", en: "Data simulated in the browser, matching API.md" },
    railAria: { fr: "Parcours collaborateur : changer de rôle de démonstration", en: "Employee journey: switch demo role" },
    jour1: { fr: "Jour 1", en: "Day 1" },
    dernierJour: { fr: "Dernier jour", en: "Last day" },
    roleActif: { fr: " (rôle actif)", en: " (active role)" },
    fermetures7j: { fr: " fermeture(s) dans les 7 jours", en: " closure(s) within 7 days" },
    aTraiter: { fr: " à traiter", en: " to handle" },
  },

  /* --- Les quatre espaces (views.js) --- */
  vues: {
    rh: {
      stage: { fr: "Arrivée", en: "Arrival" },
      role: { fr: "RH", en: "HR" },
      mission: { fr: "Saisir l’arrivée et suivre la demande", en: "Enter the arrival and track the request" },
    },
    it: {
      stage: { fr: "Préparation", en: "Preparation" },
      role: { fr: "Support IT", en: "IT support" },
      mission: { fr: "Vérifier le matériel, décider, activer le compte", en: "Check equipment, decide, activate the account" },
    },
    manager: {
      stage: { fr: "Accueil", en: "Welcome" },
      role: { fr: "Manager", en: "Manager" },
      mission: { fr: "Recevoir le récapitulatif, préparer l’accueil, suivre les rappels", en: "Receive the summary, prepare the welcome, follow reminders" },
    },
    depart: {
      stage: { fr: "Départ", en: "Departure" },
      role: { fr: "RH", en: "HR" },
      mission: { fr: "Programmer la fermeture, la conservation RGPD et le suivi e-mail", en: "Schedule closure, GDPR retention and email follow-up" },
    },
  },

  /* --- Page d'accueil /workflows --- */
  accueil: {
    kicker: { fr: "Démonstration · Nuit de l’Info", en: "Demo · Nuit de l’Info" },
    titre: { fr: "Défi FläktGroup — Jour 1 → Dernier jour", en: "FläktGroup challenge — Day 1 → Last day" },
    intro: {
      fr: "Un compte collaborateur suivi de bout en bout : la demande du RH, la vérification du matériel par l’IT, l’activation avec récapitulatif et guide, puis le départ avec conservation RGPD et rappel avant fermeture.",
      en: "An employee account tracked end to end: the HR request, IT’s equipment check, activation with summary and guide, then departure with GDPR retention and a reminder before closure.",
    },
    rolesTitre: { fr: "Choisir un rôle de démonstration", en: "Choose a demo role" },
    rolesSub: {
      fr: "Pas de vrai compte : chaque espace utilise un compte de démo. Vous pouvez changer de rôle à tout moment depuis l’en-tête.",
      en: "No real account: each space uses a demo account. You can switch roles at any time from the header.",
    },
    choixTitre: { fr: "Choix de conception", en: "Design choices" },
    statutsT: { fr: "Statuts.", en: "Statuses." },
    statutsD: {
      fr: "Envoyée → En cours → En pause → Validée ou Refusée → Compte actif → Départ programmé → Compte fermé : chaque étape est écrite en toutes lettres, avec l’historique des changements et leur motif.",
      en: "Sent → In progress → On hold → Approved or Rejected → Account active → Departure scheduled → Account closed: every step is spelled out, with the change history and its reason.",
    },
    a11yT: { fr: "Accessibilité.", en: "Accessibility." },
    a11yD: {
      fr: "Navigation complète au clavier, focus visible, contrastes WCAG AA (4,5:1 minimum), aides affichées sous les champs, annonces aria-live après chaque action, états jamais indiqués par la couleur seule.",
      en: "Full keyboard navigation, visible focus, WCAG AA contrast (4.5:1 minimum), help shown under fields, aria-live announcements after every action, states never shown by colour alone.",
    },
    rgpdT: { fr: "RGPD.", en: "GDPR." },
    rgpdD: {
      fr: "Conservation Standard (30 jours) ou Longue (90 jours), suivi de la boîte mail pendant une durée choisie, rappel automatique à l’IT et au manager 7 jours avant la fermeture, puis anonymisation.",
      en: "Standard (30 days) or Long (90 days) retention, mailbox follow-up for a chosen period, automatic reminder to IT and the manager 7 days before closure, then anonymisation.",
    },
  },

  /* --- Notifications --- */
  notif: {
    titre: { fr: "Notifications", en: "Notifications" },
    chargementAria: { fr: "Notifications : chargement", en: "Notifications: loading" },
    aria: {
      fr: (n, rappel) => `Notifications : ${n} non lue${pl(n)}${rappel ? ", dont un rappel de fermeture" : ""}`,
      en: (n, rappel) => `Notifications: ${n} unread${rappel ? ", including a closure reminder" : ""}`,
    },
    panneau: { fr: "Notifications du rôle actif", en: "Notifications for the active role" },
    filtrer: { fr: "Filtrer les notifications", en: "Filter notifications" },
    nonLues: { fr: (n) => `Non lues (${n})`, en: (n) => `Unread (${n})` },
    toutes: { fr: (n) => `Toutes (${n})`, en: (n) => `All (${n})` },
    toutLu: { fr: "Tout est lu.", en: "All read." },
    aucune: { fr: "Aucune notification.", en: "No notifications." },
    lue: { fr: "lue", en: "read" },
    nonLue: { fr: "non lue", en: "unread" },
    toutMarquer: { fr: "Tout marquer comme lu", en: "Mark all as read" },
    marquee: { fr: "Notification marquée comme lue.", en: "Notification marked as read." },
    marquees: {
      fr: (n) => `${n} notification${pl(n)} marquée${pl(n)} comme lue${pl(n)}.`,
      en: (n) => `${n} ${enPl(n, "notification")} marked as read.`,
    },
  },

  /* --- Dialogue de motif (pause / refus) --- */
  dialogue: {
    pauseTitre: { fr: "Mettre la demande en pause", en: "Put the request on hold" },
    pauseIntro: {
      fr: "Le motif est inscrit dans l’historique et notifié au RH et au manager. La demande pourra être reprise plus tard.",
      en: "The reason is written to the history and sent to HR and the manager. The request can be resumed later.",
    },
    pauseOk: { fr: "Mettre en pause", en: "Put on hold" },
    refusTitre: { fr: "Refuser la demande", en: "Reject the request" },
    refusIntro: {
      fr: "Le refus clôt la demande : aucune autre étape n’est possible ensuite. Le RH devra en créer une nouvelle si besoin.",
      en: "Rejection closes the request: no further step is possible. HR will need to create a new one if needed.",
    },
    refusOk: { fr: "Refuser la demande", en: "Reject the request" },
    choisirMotif: { fr: "Choisissez un motif.", en: "Choose a reason." },
    preciser: { fr: "Précisez le motif (3 caractères minimum).", en: "Specify the reason (at least 3 characters)." },
    aucunIndispo: {
      fr: "Aucun article n’est vérifié « Indisponible » : enregistrez d’abord la vérification du matériel.",
      en: "No item is checked “Unavailable”: save the equipment check first.",
    },
    aidePause: { fr: "« Matériel indisponible » reprend les articles vérifiés indisponibles.", en: "“Equipment unavailable” uses the items checked as unavailable." },
    aideRefus: { fr: "Le motif sera visible par le RH et le manager.", en: "The reason will be visible to HR and the manager." },
    selectionner: { fr: "Sélectionner un motif…", en: "Select a reason…" },
    materielIndispo: { fr: "Matériel indisponible", en: "Equipment unavailable" },
    autre: { fr: "Autre motif…", en: "Other reason…" },
    aucunIndispoHint: { fr: "Aucun article vérifié « Indisponible » pour le moment.", en: "No item checked “Unavailable” yet." },
    investir: { fr: "Lancer une demande d’investissement (achat du matériel manquant)", en: "Start an investment request (purchase of the missing equipment)" },
    investirAide: {
      fr: "L’administration reçoit la demande d’achat en notification. Quand le matériel arrive, marquez-le « Disponible » puis reprenez la demande.",
      en: "Administration receives the purchase request as a notification. When the equipment arrives, mark it “Available” then resume the request.",
    },
    precisions: { fr: "Précisions (facultatif)", en: "Details (optional)" },
    precisionsAide: { fr: "Ex. date de livraison prévue, information attendue…", en: "E.g. expected delivery date, missing information…" },
  },

  /* --- Suivi d'une demande --- */
  suivi: {
    titre: { fr: "Suivi de la demande", en: "Request tracking" },
    aria: { fr: (nom) => `Suivi de la demande de ${nom}`, en: (nom) => `Tracking of ${nom}’s request` },
    statutActuel: { fr: "Statut actuel :", en: "Current status:" },
    etapesAria: { fr: "Étapes du parcours", en: "Journey steps" },
    etat_done: { fr: "Terminé", en: "Done" },
    etat_now: { fr: "En cours", en: "In progress" },
    etat_todo: { fr: "À venir", en: "Upcoming" },
    autoApi: {
      fr: (h) => `Actualisé automatiquement toutes les 5 secondes${h ? ` (dernière mise à jour à ${h})` : ""}.`,
      en: (h) => `Refreshed automatically every 5 seconds${h ? ` (last update at ${h})` : ""}.`,
    },
    autoLocal: {
      fr: "Mis à jour immédiatement après chaque action. Données de démonstration simulées dans le navigateur, en attendant le branchement de l’API.",
      en: "Updated immediately after each action. Demo data simulated in the browser until the API is connected.",
    },
    historique: { fr: (n) => `Historique des changements (${n})`, en: (n) => `Change history (${n})` },
    chargementHisto: { fr: "Chargement de l’historique…", en: "Loading history…" },
    creation: { fr: (s) => `Création : ${s}`, en: (s) => `Created: ${s}` },
    par: { fr: (x) => `Par ${x}`, en: (x) => `By ${x}` },
    systeme: { fr: "le système (automatique)", en: "the system (automatic)" },
    motif: { fr: (m) => `Motif : ${m}`, en: (m) => `Reason: ${m}` },
    indispo: { fr: (l) => `Matériel indisponible : ${l}`, en: (l) => `Equipment unavailable: ${l}` },
    investEnvoyee: { fr: "Demande d’investissement envoyée à l’administration", en: "Investment request sent to administration" },
    prochaine: {
      ENVOYEE: { fr: "Prochaine étape : prise en charge par le support IT.", en: "Next step: IT support picks up the request." },
      EN_COURS: {
        fr: "Prochaine étape : l’IT vérifie chaque article, puis valide, met en pause ou refuse.",
        en: "Next step: IT checks each item, then approves, puts on hold or rejects.",
      },
      EN_PAUSE_ACHAT: {
        fr: "Prochaine étape : réception du matériel acheté, puis reprise du traitement par l’IT.",
        en: "Next step: the purchased equipment arrives, then IT resumes processing.",
      },
      EN_PAUSE: { fr: "Prochaine étape : reprise par l’IT dès que le blocage est levé.", en: "Next step: IT resumes as soon as the blocker is cleared." },
      VALIDEE: {
        fr: "Prochaine étape : activation du compte par l’IT (récapitulatif envoyé au manager, au RH et à l’employé).",
        en: "Next step: IT activates the account (summary sent to the manager, HR and the employee).",
      },
      REFUSEE: { fr: "Demande close. Le RH peut créer une nouvelle demande si nécessaire.", en: "Request closed. HR can create a new request if needed." },
      ACTIF: { fr: "Compte actif. Un départ pourra être programmé par le RH ou le manager.", en: "Account active. HR or the manager can schedule a departure later." },
      DEPART_PROGRAMME: { fr: (d) => `Prochaine étape : fermeture du compte le ${d}.`, en: (d) => `Next step: account closure on ${d}.` },
      FERME: { fr: "Parcours terminé.", en: "Journey complete." },
    },
  },

  /* --- Étapes de la frise (parcours.js) --- */
  parcours: {
    envoyee: { fr: "Demande envoyée", en: "Request sent" },
    envoyeeD: { fr: "Saisie par le RH.", en: "Entered by HR." },
    it: { fr: "Traitement par l’IT", en: "Processing by IT" },
    itEnvoyee: { fr: "En attente de prise en charge par l’IT.", en: "Waiting for IT to pick it up." },
    itEnCours: { fr: "L’IT vérifie le matériel demandé.", en: "IT is checking the requested equipment." },
    itPause: {
      fr: (motif, liste, invest) => `En pause — ${motif}${liste ? ` : ${liste}` : ""}${invest ? ". Demande d’investissement lancée" : ""}.`,
      en: (motif, liste, invest) => `On hold — ${motif}${liste ? `: ${liste}` : ""}${invest ? ". Investment request started" : ""}.`,
    },
    itFait: { fr: "Matériel vérifié par l’IT.", en: "Equipment checked by IT." },
    refusee: { fr: "Refusée", en: "Rejected" },
    refuseeD: { fr: (m) => `Motif : ${m}. Parcours interrompu.`, en: (m) => `Reason: ${m}. Journey stopped.` },
    validee: { fr: "Validée", en: "Approved" },
    valideeD: { fr: "Tout le matériel est disponible.", en: "All equipment is available." },
    active: { fr: "Compte activé", en: "Account activated" },
    activeValidee: { fr: "Activation du compte par l’IT.", en: "Account activation by IT." },
    activeD: { fr: "Récapitulatif envoyé au manager, au RH et à l’employé.", en: "Summary sent to the manager, HR and the employee." },
    depart: { fr: "Départ programmé", en: "Departure scheduled" },
    departD: { fr: (d) => `Fermeture prévue le ${d}.`, en: (d) => `Closure planned on ${d}.` },
    departPlus: { fr: "Programmé par le RH ou le manager, le moment venu.", en: "Scheduled by HR or the manager when the time comes." },
    ferme: { fr: "Compte fermé", en: "Account closed" },
    fermeProg: {
      fr: (d, envoye) => `Fermeture le ${d} · rappel J-7 ${envoye ? "envoyé" : "pas encore envoyé"}.`,
      en: (d, envoye) => `Closure on ${d} · D-7 reminder ${envoye ? "sent" : "not sent yet"}.`,
    },
    fermeAnon: { fr: "Données personnelles anonymisées.", en: "Personal data anonymised." },
    fermeAnonPrevue: { fr: (d) => `Anonymisation prévue le ${d}.`, en: (d) => `Anonymisation planned on ${d}.` },
    fermeDate: { fr: "Fermeture à la date prévue.", en: "Closure on the planned date." },
    motifNonPrecise: { fr: "motif non précisé", en: "reason not specified" },
  },

  /* --- Récapitulatif et guide --- */
  recap: {
    aria: { fr: (nom) => `Récapitulatif d’activation de ${nom}`, en: (nom) => `Activation summary for ${nom}` },
    titre: { fr: "Récapitulatif d’activation", en: "Activation summary" },
    envoye: { fr: (d) => `Envoyé le ${d} à : `, en: (d) => `Sent on ${d} to: ` },
    premierJour: { fr: "Premier jour", en: "First day" },
    acces: { fr: "Accès accordés", en: "Access granted" },
    materiel: { fr: "Matériel remis", en: "Equipment handed over" },
    prochaines: { fr: "Prochaines étapes", en: "Next steps" },
    ouvrirGuide: { fr: (id) => `Ouvrir le guide de prise en main de ${id}`, en: (id) => `Open ${id}’s onboarding guide` },
    guideTitre: { fr: "Guide de prise en main", en: "Onboarding guide" },
    chargementGuide: { fr: "Chargement du guide…", en: "Loading guide…" },
    guideTermine: { fr: "· guide terminé", en: "· guide complete" },
    progressAria: { fr: "Progression du guide de prise en main", en: "Onboarding guide progress" },
    termine: { fr: "Terminé", en: "Done" },
    aFaire: { fr: "À faire", en: "To do" },
    guideAide: {
      fr: "L’employé coche lui-même chaque étape depuis son espace ; la progression s’affiche ici.",
      en: "The employee ticks each step from their own space; progress is shown here.",
    },
    etape: { fr: (i, n, titre) => `Étape ${i} sur ${n} : ${titre}`, en: (i, n, titre) => `Step ${i} of ${n}: ${titre}` },
  },

  /* --- Météo du premier jour --- */
  meteo: {
    titre: { fr: (v) => `Météo du premier jour à ${v}`, en: (v) => `First-day weather in ${v}` },
    meta: { fr: (d, utc) => `${d} · arrivée 9:00 heure locale (${utc})`, en: (d, utc) => `${d} · arrival 9:00 local time (${utc})` },
    chargement: { fr: "Prévision météo en cours de chargement…", en: "Loading weather forecast…" },
    pluie: { fr: (p) => `${p} % de risque de pluie`, en: (p) => `${p}% chance of rain` },
    source: { fr: "Prévision Open-Meteo", en: "Open-Meteo forecast" },
    indispo: {
      fr: "Prévision indisponible pour le moment. Pensez à vérifier la météo la veille de l’arrivée pour adapter l’accueil.",
      en: "Forecast unavailable for now. Check the weather the day before the arrival to adapt the welcome.",
    },
    plusTard: {
      fr: (d) => `La prévision sera disponible à partir du ${d}, quinze jours avant l’arrivée.`,
      en: (d) => `The forecast will be available from ${d}, fifteen days before the arrival.`,
    },
    clear: { fr: "Ciel dégagé", en: "Clear sky" },
    cloud: { fr: "Nuageux", en: "Cloudy" },
    fog: { fr: "Brouillard", en: "Fog" },
    snow: { fr: "Neige", en: "Snow" },
    snowShowers: { fr: "Averses de neige", en: "Snow showers" },
    storm: { fr: "Orages", en: "Thunderstorms" },
    showers: { fr: "Averses", en: "Showers" },
    rain: { fr: "Pluie", en: "Rain" },
    variable: { fr: "Variable", en: "Variable" },
    tipSnow: { fr: "Neige prévue : anticipez des retards et décalez le café d’accueil de 30 minutes.", en: "Snow expected: allow for delays and push the welcome coffee back 30 minutes." },
    tipRain: { fr: "Pluie probable : prévoyez la visite du site en intérieur et un accueil à l’abri.", en: "Rain likely: plan an indoor site tour and a sheltered welcome." },
    tipFog: { fr: "Brouillard : prévenez la nouvelle recrue des conditions de trajet la veille.", en: "Fog: warn the new hire about travel conditions the day before." },
    tipHot: { fr: "Forte chaleur : prévoyez de l’eau et une visite du site en début de matinée.", en: "Heat: provide water and do the site tour early in the morning." },
    tipCold: { fr: "Gel possible : signalez l’accès au parking et les allées à éviter.", en: "Possible frost: point out car park access and paths to avoid." },
    tipOk: { fr: "Météo clémente : la visite du site peut se faire en extérieur.", en: "Mild weather: the site tour can be done outdoors." },
  },

  /* --- Carte des sites et filtre par pays --- */
  sites: {
    titre: { fr: "Demandes par site", en: "Requests by site" },
    demandes: { fr: (n) => `${n} demande${pl(n)}`, en: (n) => `${n} ${enPl(n, "request")}` },
    nodeAria: {
      fr: (pays, ville, n, bloque, heure, utc) => `${pays}, site de ${ville} : ${n}${bloque ? ", dont une bloquée" : ""}. ${heure} heure locale, ${utc}.`,
      en: (pays, ville, n, bloque, heure, utc) => `${pays}, ${ville} site: ${n}${bloque ? ", including one blocked" : ""}. ${heure} local time, ${utc}.`,
    },
    autres: { fr: "Autres pays", en: "Other countries" },
    aucune: { fr: "Aucune demande dans ce pays.", en: "No requests in this country." },
    tous: { fr: "Voir tous les sites", en: "Show all sites" },
    aide: {
      fr: "Schéma non à l’échelle · sites de démonstration. Choisissez un site pour filtrer la liste et voir son heure locale.",
      en: "Not to scale · demo sites. Choose a site to filter the list and see its local time.",
    },
    parPays: { fr: "Par pays", en: "By country" },
    dontBloquee: { fr: " · dont bloquée", en: " · incl. blocked" },
    tousPays: { fr: "Afficher tous les pays", en: "Show all countries" },
  },

  /* --- Espace RH --- */
  rh: {
    kicker: { fr: "Arrivée · espace RH", en: "Arrival · HR space" },
    titre: { fr: "Préparer l’arrivée d’un collaborateur", en: "Prepare an employee’s arrival" },
    intro: {
      fr: "Une seule saisie lance tout le parcours : l’IT vérifie le matériel et décide, puis active le compte ; le récapitulatif part au manager, au RH et à l’employé.",
      en: "One entry starts the whole journey: IT checks the equipment and decides, then activates the account; the summary goes to the manager, HR and the employee.",
    },
    figBientot: { fr: (n) => `arrivée${pl(n)} en préparation dans les 14 jours`, en: (n) => `${enPl(n, "arrival")} being prepared within 14 days` },
    figBloquees: { fr: (n) => `demande${pl(n)} bloquée${pl(n)} (pause ou refus)`, en: (n) => `blocked ${enPl(n, "request")} (on hold or rejected)` },
    formTitre: { fr: "Nouvelle demande d’arrivée", en: "New arrival request" },
    formSub: {
      fr: "Les champs marqués d’un astérisque (*) sont obligatoires. Statut initial : « Envoyée ».",
      en: "Fields marked with an asterisk (*) are required. Initial status: “Sent”.",
    },
    identite: { fr: "Identité", en: "Identity" },
    prenom: { fr: "Prénom", en: "First name" },
    nom: { fr: "Nom", en: "Last name" },
    emailPro: { fr: "E-mail professionnel", en: "Work email" },
    emailAide: { fr: "Format : prenom.nom@flakt.example. Il servira à créer le compte.", en: "Format: firstname.lastname@flakt.example. It will be used to create the account." },
    posteAide: { fr: "Intitulé du poste, ex. Ingénieure R&D.", en: "Job title, e.g. R&D Engineer." },
    service: { fr: "Service (facultatif)", en: "Department (optional)" },
    serviceAide: { fr: "Ex. Recherche, Maintenance.", en: "E.g. Research, Maintenance." },
    paysAide: { fr: "Pays du site d’arrivée : il figure dans le récapitulatif.", en: "Country of the arrival site: it appears in the summary." },
    choisirPays: { fr: "Choisir un pays…", en: "Choose a country…" },
    managerAide: { fr: "Il recevra le récapitulatif d’activation et les rappels.", en: "They will receive the activation summary and reminders." },
    choisirManager: { fr: "Choisir un manager…", en: "Choose a manager…" },
    dateArrivee: { fr: "Date d’arrivée", en: "Arrival date" },
    dateArriveeLong: { fr: "Date d’arrivée (premier jour)", en: "Arrival date (first day)" },
    dateAide: { fr: "Aujourd’hui ou plus tard.", en: "Today or later." },
    materiel: { fr: "Matériel", en: "Equipment" },
    materielAide: {
      fr: (n) => `Cochez le matériel à préparer (${n} article${pl(n)} choisi${pl(n)}). L’IT vérifiera la disponibilité de chaque article.`,
      en: (n) => `Tick the equipment to prepare (${n} ${enPl(n, "item")} selected). IT will check each item’s availability.`,
    },
    quantite: { fr: "Quantité", en: "Quantity" },
    quantiteDe: { fr: (l) => `Quantité — ${l}`, en: (l) => `Quantity — ${l}` },
    precision: { fr: "Précision", en: "Details" },
    precisionAide: { fr: "Ex. station d’accueil.", en: "E.g. docking station." },
    precisionAutre: { fr: "Précision du matériel « Autre »", en: "Details for “Other” equipment" },
    envoyer: { fr: "Envoyer la demande à l’IT", en: "Send the request to IT" },
    effacer: { fr: "Effacer le formulaire", en: "Clear the form" },
    errObligatoire: { fr: "Champ obligatoire.", en: "Required field." },
    errPays: { fr: "Choisissez le pays d’arrivée.", en: "Choose the arrival country." },
    errManager: { fr: "Choisissez le manager.", en: "Choose the manager." },
    errPassee: { fr: "La date d’arrivée ne peut pas être passée.", en: "The arrival date cannot be in the past." },
    errQuantite: { fr: "Quantité entre 1 et 99.", en: "Quantity between 1 and 99." },
    errPrecision: { fr: "Précisez le matériel demandé.", en: "Specify the requested equipment." },
    envoyee: {
      fr: (nom, s) => `Demande envoyée pour ${nom}. Statut : ${s}. L’IT et le manager sont prévenus.`,
      en: (nom, s) => `Request sent for ${nom}. Status: ${s}. IT and the manager have been notified.`,
    },
    refuseeServeur: { fr: (m) => `Demande refusée par le serveur : ${m}`, en: (m) => `Request rejected by the server: ${m}` },
    suiviTitre: { fr: "Suivi des demandes", en: "Request tracking" },
    filtreSur: { fr: (p) => `Filtré sur : ${p}`, en: (p) => `Filtered on: ${p}` },
    tousPays: { fr: "Tous les pays · mise à jour à chaque action", en: "All countries · updated after every action" },
    filtrerAria: { fr: "Filtrer les demandes par état", en: "Filter requests by state" },
    f_all: { fr: "Toutes", en: "All" },
    f_open: { fr: "En traitement", en: "In progress" },
    f_block: { fr: "Bloquées", en: "Blocked" },
    f_active: { fr: "Comptes actifs", en: "Active accounts" },
    f_out: { fr: "Départs", en: "Departures" },
    aucuneFiltre: { fr: "Aucune demande pour ce filtre.", en: "No requests for this filter." },
    demandesAria: { fr: "Demandes", en: "Requests" },
    arrivee: { fr: (r) => `arrivée ${r}`, en: (r) => `arrival ${r}` },
    arriveeLe: { fr: (d) => `arrivée le ${d}`, en: (d) => `arrival on ${d}` },
    materielDemande: { fr: "Matériel demandé", en: "Requested equipment" },
  },

  /* --- Espace IT --- */
  it: {
    kicker: { fr: "Préparation · espace support IT", en: "Preparation · IT support space" },
    titre: { fr: "Vérifier, décider, activer", en: "Check, decide, activate" },
    intro: {
      fr: "Prendre en charge, vérifier chaque article, puis valider, mettre en pause ou refuser. Chaque pause ou refus porte un motif, inscrit dans l’historique.",
      en: "Pick up, check each item, then approve, put on hold or reject. Every hold or rejection carries a reason, written to the history.",
    },
    o_new: { fr: "À prendre en charge", en: "To pick up" },
    o_doing: { fr: "En cours", en: "In progress" },
    o_paused: { fr: "En pause", en: "On hold" },
    o_activate: { fr: "À activer", en: "To activate" },
    o_closing: { fr: "Fermetures", en: "Closures" },
    o_done: { fr: "Terminées", en: "Finished" },
    figATraiter: {
      fr: (n, u) => `demande${pl(n)} à traiter (à prendre en charge, en cours ou à activer), dont ${u} arrivée${pl(u)} dans moins de 7 jours`,
      en: (n, u) => `${enPl(n, "request")} to handle (to pick up, in progress or to activate), including ${u} ${enPl(u, "arrival")} within 7 days`,
    },
    figPause: {
      fr: (n) => `demande${pl(n)} en pause (matériel indisponible ou information manquante)`,
      en: (n) => `${enPl(n, "request")} on hold (equipment unavailable or missing information)`,
    },
    fileTitre: { fr: "File de traitement", en: "Processing queue" },
    trieeFermeture: { fr: "Triée par date de fermeture", en: "Sorted by closure date" },
    trieeArrivee: { fr: "Triée par date d’arrivée", en: "Sorted by arrival date" },
    filtrerAria: { fr: "Filtrer la file IT par état", en: "Filter the IT queue by state" },
    fileVide: { fr: "Aucune demande dans cette file.", en: "No requests in this queue." },
    fermeture: { fr: "fermeture", en: "closure" },
    arrivee: { fr: "arrivée", en: "arrival" },
    arriveeDt: { fr: "Arrivée", en: "Arrival" },
    creeActivation: { fr: "créé à l’activation", en: "created on activation" },
    enPause: { fr: (m) => `En pause — ${m}`, en: (m) => `On hold — ${m}` },
    depuis: { fr: (d) => `depuis le ${d}.`, en: (d) => `since ${d}.` },
    articlesIndispo: { fr: (l) => `Articles indisponibles : ${l}.`, en: (l) => `Unavailable items: ${l}.` },
    etatDe: { fr: "État de la ", en: "Status of the " },
    investissement: { fr: "Demande d’investissement :", en: "Investment request:" },
    investAttente: { fr: "envoyée à l’administration — en attente du matériel", en: "sent to administration — waiting for equipment" },
    investRecu: { fr: "matériel reçu — la demande peut être reprise", en: "equipment received — the request can be resumed" },
    investNon: { fr: "non demandée", en: "not requested" },
    refusee: { fr: "Refusée.", en: "Rejected." },
    verifTitre: { fr: "Vérification du matériel", en: "Equipment check" },
    verifAide: {
      fr: "Indiquez pour chaque article s’il est disponible en stock. Validation possible quand tout est « Disponible ».",
      en: "Indicate for each item whether it is in stock. Approval is possible once everything is “Available”.",
    },
    actuellement: { fr: "Actuellement : ", en: "Currently: " },
    dispoAria: { fr: (l) => `Disponibilité : ${l}`, en: (l) => `Availability: ${l}` },
    enregistrement: { fr: "Enregistrement…", en: "Saving…" },
    enregistrer: { fr: "Enregistrer la vérification", en: "Save the check" },
    errChoix: { fr: "Choisissez « Disponible » ou « Indisponible » pour au moins un article.", en: "Choose “Available” or “Unavailable” for at least one item." },
    verifOk: {
      fr: (nom, indispo, aVerifier) =>
        `Vérification enregistrée pour ${nom}. ${indispo ? `${indispo} article(s) indisponible(s) : vous pouvez mettre la demande en pause.` : aVerifier ? `${aVerifier} article(s) encore à vérifier.` : "Tout le matériel est disponible."}`,
      en: (nom, indispo, aVerifier) =>
        `Check saved for ${nom}. ${indispo ? `${indispo} unavailable item(s): you can put the request on hold.` : aVerifier ? `${aVerifier} item(s) still to check.` : "All equipment is available."}`,
    },
    sansMateriel: { fr: "Aucun matériel demandé : la demande peut être validée directement.", en: "No equipment requested: the request can be approved directly." },
    nonPret: {
      fr: (l) => `Impossible de valider : matériel non prêt — ${l}.`,
      en: (l) => `Cannot approve: equipment not ready — ${l}.`,
    },
    indispoMin: { fr: "indisponible", en: "unavailable" },
    aVerifierMin: { fr: "à vérifier", en: "to check" },
    validee: { fr: "Demande validée.", en: "Request approved." },
    priseEnCharge: { fr: "Demande prise en charge.", en: "Request picked up." },
    reprise: { fr: "Traitement repris.", en: "Processing resumed." },
    activeOk: { fr: "Compte activé, récapitulatif envoyé au manager, au RH et à l’employé.", en: "Account activated, summary sent to the manager, HR and the employee." },
    fermeOk: { fr: "Compte fermé, boîte mail passée en suivi.", en: "Account closed, mailbox now monitored." },
    prendre: { fr: "Prendre en charge", en: "Pick up" },
    prendreAide: { fr: "La demande passe « En cours » ; le RH et le manager le voient immédiatement.", en: "The request moves to “In progress”; HR and the manager see it immediately." },
    valider: { fr: "Valider la demande", en: "Approve the request" },
    pause: { fr: "Mettre en pause", en: "Put on hold" },
    refuser: { fr: "Refuser", en: "Reject" },
    actionsAide: {
      fr: "Matériel manquant ? Marquez-le « Indisponible », puis « Mettre en pause » avec le motif « Matériel indisponible » et une demande d’achat.",
      en: "Missing equipment? Mark it “Unavailable”, then “Put on hold” with the reason “Equipment unavailable” and a purchase request.",
    },
    reprendre: { fr: "Reprendre le traitement", en: "Resume processing" },
    reprendreAide: { fr: "Quand le matériel est arrivé, marquez-le « Disponible » puis reprenez la demande.", en: "When the equipment has arrived, mark it “Available” then resume the request." },
    activation: { fr: "Activation du compte : accès accordés", en: "Account activation: access granted" },
    activationAide: {
      fr: "Les accès cochés figureront dans le récapitulatif envoyé au manager, au RH et à l’employé.",
      en: "The ticked access will appear in the summary sent to the manager, HR and the employee.",
    },
    unAcces: { fr: "Cochez au moins un accès avant d’activer le compte.", en: "Tick at least one access before activating the account." },
    activer: { fr: "Activer le compte et envoyer le récapitulatif", en: "Activate the account and send the summary" },
    fermetureLe: { fr: (d) => `Fermeture le ${d}`, en: (d) => `Closure on ${d}` },
    fermetureDetail: {
      fr: (c, j, envoye) => ` · conservation ${c} (${j} jours) · rappel J-7 ${envoye ? "envoyé" : "pas encore envoyé"}.`,
      en: (c, j, envoye) => ` · ${c} retention (${j} days) · D-7 reminder ${envoye ? "sent" : "not sent yet"}.`,
    },
    boite: { fr: "Boîte mail : ", en: "Mailbox: " },
    confirmerFermeture: { fr: "Confirmer la fermeture maintenant", en: "Confirm closure now" },
    fermerMaintenant: { fr: "Fermer le compte maintenant", en: "Close the account now" },
    fermetureAuto: { fr: "Sinon, la fermeture est automatique à la date prévue.", en: "Otherwise, closure is automatic on the planned date." },
  },

  /* --- Espace Manager --- */
  manager: {
    kicker: { fr: "Accueil · espace manager", en: "Welcome · manager space" },
    titre: { fr: "Accueillir son équipe et suivre les départs", en: "Welcome your team and follow departures" },
    intro: {
      fr: "L’IT a activé le compte : relisez le récapitulatif (identifiant, accès, prochaines étapes), préparez l’accueil, suivez le guide de l’employé. Avant un départ, vous recevez le rappel J-7.",
      en: "IT has activated the account: review the summary (username, access, next steps), prepare the welcome, follow the employee’s guide. Before a departure, you receive the D-7 reminder.",
    },
    choixManager: { fr: "Manager de démo affiché", en: "Demo manager shown" },
    choixAide: { fr: "Chaque manager ne voit que son équipe.", en: "Each manager only sees their own team." },
    changeManager: { fr: (n) => `Vous consultez maintenant l’espace de ${n}.`, en: (n) => `You are now viewing ${n}’s space.` },
    figRecaps: { fr: (n) => `récapitulatif${pl(n)} à confirmer`, en: (n) => `${enPl(n, "summary", "summaries")} to confirm` },
    figRappels: { fr: (n) => `rappel${pl(n)} J-7 de fermeture non lu${pl(n)}`, en: (n) => `unread D-7 closure ${enPl(n, "reminder")}` },
    figPrepa: { fr: (n) => `arrivée${pl(n)} en préparation chez l’IT`, en: (n) => `${enPl(n, "arrival")} being prepared by IT` },
    alertesTitre: { fr: "Rappels et alertes", en: "Reminders and alerts" },
    alertesSub: { fr: "Rappels J-7 avant fermeture, suivi des boîtes mail, guides terminés.", en: "D-7 reminders before closure, mailbox follow-up, completed guides." },
    aucuneAlerte: { fr: "Aucune alerte non lue.", en: "No unread alerts." },
    alerteLue: { fr: "Alerte marquée comme lue.", en: "Alert marked as read." },
    recapsTitre: { fr: "Récapitulatifs reçus", en: "Summaries received" },
    equipeDe: { fr: (n) => `Équipe de ${n}`, en: (n) => `${n}’s team` },
    aucunRecap: {
      fr: "Aucun récapitulatif pour le moment. Il arrive dès que l’IT active le compte d’un membre de votre équipe.",
      en: "No summary yet. It arrives as soon as IT activates the account of a team member.",
    },
    recapsAria: { fr: "Récapitulatifs", en: "Summaries" },
    recuLe: { fr: (d) => `reçu le ${d}`, en: (d) => `received ${d}` },
    confirme: { fr: "✓ Confirmé", en: "✓ Confirmed" },
    aConfirmer: { fr: "● À confirmer", en: "● To confirm" },
    preparation: { fr: (f, n) => `Préparation de l’accueil (${f} sur ${n})`, en: (f, n) => `Welcome preparation (${f} of ${n})` },
    enregistreeAuto: { fr: "Enregistrée automatiquement sur cet appareil.", en: "Saved automatically on this device." },
    receptionConfirmee: { fr: "Réception du récapitulatif confirmée.", en: "Summary receipt confirmed." },
    note: { fr: (n) => ` Note : ${n}`, en: (n) => ` Note: ${n}` },
    confirmationTitre: { fr: "Confirmation de lecture", en: "Read confirmation" },
    jaiLu: {
      fr: "J’ai lu ce récapitulatif et je remettrai l’identifiant au collaborateur le premier jour.",
      en: "I have read this summary and will give the username to the employee on the first day.",
    },
    errCocher: { fr: "Cochez cette case pour confirmer la réception du récapitulatif.", en: "Tick this box to confirm receipt of the summary." },
    noteTitre: { fr: "Note d’accueil", en: "Welcome note" },
    noteLabel: { fr: "Votre note (facultatif)", en: "Your note (optional)" },
    noteAide: { fr: "Ex. parrain désigné, réunion d’équipe le mardi.", en: "E.g. buddy assigned, team meeting on Tuesday." },
    validerTitre: { fr: "Valider", en: "Confirm" },
    validerAide: {
      fr: "Le récapitulatif sera marqué comme lu ; la note reste enregistrée sur cet appareil.",
      en: "The summary will be marked as read; the note stays saved on this device.",
    },
    confirmer: { fr: "Confirmer la réception", en: "Confirm receipt" },
    confirmeOk: {
      fr: (nom, reste) =>
        `Récapitulatif de ${nom} confirmé.${reste ? ` ${reste} élément${pl(reste)} d’accueil encore à préparer.` : " Tout est prêt pour le premier jour."}`,
      en: (nom, reste) => `${nom}’s summary confirmed.${reste ? ` ${reste} welcome ${enPl(reste, "item")} still to prepare.` : " Everything is ready for the first day."}`,
    },
    boitesTitre: { fr: "Suivi des boîtes mail après départ", en: "Mailbox follow-up after departure" },
    boitesSub: { fr: "Boîtes mail de votre équipe suivies après la fermeture du compte.", en: "Your team’s mailboxes monitored after account closure." },
    aucunDepart: { fr: "Aucun départ dans votre équipe.", en: "No departures in your team." },
    boite: { fr: "boîte mail", en: "mailbox" },
    equipeTitre: { fr: "Votre équipe", en: "Your team" },
    equipeSub: { fr: "État de chaque demande, en texte.", en: "Status of each request, in text." },
    aucunMembre: { fr: "Aucun membre d’équipe.", en: "No team members." },
    membresAria: { fr: "Membres de l’équipe", en: "Team members" },
    fermetureLe: { fr: (d) => `fermeture le ${d}`, en: (d) => `closure on ${d}` },
    arriveeLe: { fr: (d) => `arrivée le ${d}`, en: (d) => `arrival on ${d}` },
    selection: { fr: "Personne sélectionnée", en: "Selected person" },
    aucunRecu: { fr: "Aucun récapitulatif reçu pour le moment.", en: "No summary received yet." },
    recapDt: { fr: "Récapitulatif", en: "Summary" },
    receptionOk: { fr: "✓ Réception confirmée", en: "✓ Receipt confirmed" },
    prepaDt: { fr: "Préparation", en: "Preparation" },
    prepaDd: { fr: (f, n) => `${f} sur ${n} éléments prêts`, en: (f, n) => `${f} of ${n} items ready` },
    prochaineDt: { fr: "Prochaine étape", en: "Next step" },
    pConfirmer: { fr: "Confirmer la réception du récapitulatif", en: "Confirm receipt of the summary" },
    pPreparer: { fr: (l) => `Préparer : ${l}`, en: (l) => `Prepare: ${l}` },
    pPret: { fr: "Tout est prêt pour le premier jour", en: "Everything is ready for the first day" },
  },

  /* --- Espace Départ --- */
  depart: {
    kicker: { fr: "Départ · espace RH", en: "Departure · HR space" },
    titre: { fr: "Programmer le dernier jour", en: "Schedule the last day" },
    intro: {
      fr: "Choisissez la date de fermeture, la durée de conservation RGPD et qui suit la boîte mail. Le rappel J-7, la fermeture, la fin du suivi et l’anonymisation suivent automatiquement.",
      en: "Choose the closure date, the GDPR retention period and who monitors the mailbox. The D-7 reminder, closure, end of follow-up and anonymisation follow automatically.",
    },
    figProgrammes: {
      fr: (n) => `départ${pl(n)} programmé${pl(n)}, compte${pl(n)} encore ouvert${pl(n)}`,
      en: (n) => `${enPl(n, "departure")} scheduled, ${enPl(n, "account")} still open`,
    },
    figImminents: {
      fr: (n, j) => `fermeture${pl(n)} de compte prévue${pl(n)} dans les ${j} prochains jours`,
      en: (n, j) => `account ${enPl(n, "closure")} planned in the next ${j} days`,
    },
    regles: { fr: "Règles appliquées", en: "Rules applied" },
    regle1: { fr: (j) => `Rappel ${j} jours avant la fermeture à l’équipe IT et au manager.`, en: (j) => `Reminder ${j} days before closure to the IT team and the manager.` },
    regle2: { fr: "Fermeture automatique à la date prévue ; la boîte mail passe alors « Suivie ».", en: "Automatic closure on the planned date; the mailbox then becomes “Monitored”." },
    regle3: {
      fr: (s, l) => `Conservation Standard ${s} jours ou Longue ${l} jours, puis anonymisation (« Utilisateur supprimé »).`,
      en: (s, l) => `Standard retention ${s} days or Long ${l} days, then anonymisation (“Deleted user”).`,
    },
    formTitre: { fr: "Programmer un départ", en: "Schedule a departure" },
    formSub: {
      fr: "Comptes actifs uniquement. Les champs marqués d’un astérisque (*) sont obligatoires.",
      en: "Active accounts only. Fields marked with an asterisk (*) are required.",
    },
    section1: { fr: "1. Collaborateur et dernier jour", en: "1. Employee and last day" },
    collaborateur: { fr: "Collaborateur", en: "Employee" },
    collabAide: { fr: (m, e) => `Manager : ${m} · ${e}`, en: (m, e) => `Manager: ${m} · ${e}` },
    collabAideVide: { fr: "Seuls les comptes actifs peuvent être programmés.", en: "Only active accounts can be scheduled." },
    choisirActif: { fr: "Choisir un compte actif…", en: "Choose an active account…" },
    aucunActif: { fr: "Aucun compte actif", en: "No active account" },
    dateFermeture: { fr: "Date d’échéance (fermeture du compte)", en: "Due date (account closure)" },
    dateAide: {
      fr: "Dernier jour du collaborateur : aujourd’hui ou plus tard. Le compte est fermé automatiquement à cette date.",
      en: "Employee’s last day: today or later. The account is closed automatically on this date.",
    },
    section2: { fr: "2. Conservation des données (RGPD)", en: "2. Data retention (GDPR)" },
    section2Aide: { fr: "Durée pendant laquelle les données restent conservées après la fermeture.", en: "How long the data is kept after closure." },
    section3: { fr: "3. Suivi de la boîte mail", en: "3. Mailbox follow-up" },
    section3Aide: { fr: "Après la fermeture, les e-mails reçus restent suivis pendant la durée choisie.", en: "After closure, incoming emails stay monitored for the chosen period." },
    suiviManager: { fr: (m) => `Suivie par le manager${m ? ` (${m})` : ""}`, en: (m) => `Monitored by the manager${m ? ` (${m})` : ""}` },
    suiviManagerAide: { fr: "Le manager reçoit une notification à la fermeture.", en: "The manager receives a notification at closure." },
    redirigee: { fr: "Redirigée vers une adresse", en: "Redirected to an address" },
    redirigeeAide: { fr: "L’IT reçoit la consigne de redirection à la fermeture.", en: "IT receives the redirection instruction at closure." },
    adresse: { fr: "Adresse de redirection", en: "Redirection address" },
    adresseAide: { fr: "Ex. equipe.support@flakt.example", en: "E.g. support.team@flakt.example" },
    duree: { fr: "Durée du suivi (jours)", en: "Follow-up period (days)" },
    dureeLong: { fr: "Durée du suivi de la boîte mail", en: "Mailbox follow-up period" },
    dureeAide: { fr: (m) => `Entre 1 et ${m} jours (au plus la durée de conservation).`, en: (m) => `Between 1 and ${m} days (at most the retention period).` },
    errCollab: { fr: "Choisissez un collaborateur dont le compte est actif.", en: "Choose an employee whose account is active." },
    errPasse: { fr: "La date ne peut pas être dans le passé.", en: "The date cannot be in the past." },
    errDuree: {
      fr: (m, c) => `Nombre de jours entre 1 et ${m} (durée de conservation ${c}).`,
      en: (m, c) => `Number of days between 1 and ${m} (${c} retention period).`,
    },
    echeancier: { fr: "Échéancier prévu", en: "Planned schedule" },
    eRappel: { fr: "Rappel J-7 à l’IT et au manager", en: "D-7 reminder to IT and the manager" },
    eRappelTot: {
      fr: " (envoyé dès la programmation : fermeture dans moins de 7 jours)",
      en: " (sent at scheduling: closure in less than 7 days)",
    },
    eFermeture: { fr: "Fermeture du compte, boîte mail « Suivie »", en: "Account closure, mailbox “Monitored”" },
    eFinSuivi: { fr: "Fin du suivi, boîte mail « Fermée »", en: "End of follow-up, mailbox “Closed”" },
    eAnon: { fr: (j) => `Anonymisation des données (${j} jours)`, en: (j) => `Data anonymisation (${j} days)` },
    programmer: { fr: "Programmer le départ", en: "Schedule the departure" },
    programmeOk: {
      fr: (a) => `Départ programmé. ${a} Rappel J-7 automatique à l’IT et au manager.`,
      en: (a) => `Departure scheduled. ${a} Automatic D-7 reminder to IT and the manager.`,
    },
    programmeKo: { fr: (m) => `Programmation refusée : ${m}`, en: (m) => `Scheduling rejected: ${m}` },
    laDemande: { fr: "la demande", en: "the request" },
    rappelSimule: {
      fr: (nom, n, f, r) => `Rappel J-7 simulé pour ${nom} : ${n} notifications envoyées (équipe IT et manager), fermeture le ${f}. Rappel normalement prévu le ${r}.`,
      en: (nom, n, f, r) => `D-7 reminder simulated for ${nom}: ${n} notifications sent (IT team and manager), closure on ${f}. Reminder normally planned on ${r}.`,
    },
    simTitre: { fr: "Rappel J-7 (démonstration)", en: "D-7 reminder (demo)" },
    simSub: {
      fr: "Déclenche tout de suite le rappel « fermeture dans 7 jours », sans attendre la date.",
      en: "Triggers the “closure in 7 days” reminder right away, without waiting for the date.",
    },
    simuler: { fr: "Simuler rappel J-7", en: "Simulate D-7 reminder" },
    simAide: {
      fr: "Prend le départ programmé le plus proche. Action d’administration (démo jury). Le rappel apparaît ensuite dans les notifications de l’IT et du manager.",
      en: "Takes the nearest scheduled departure. Administration action (jury demo). The reminder then appears in IT’s and the manager’s notifications.",
    },
    simVide: { fr: "Aucun départ programmé : programmez d’abord un départ.", en: "No departure scheduled: schedule one first." },
    suiviTitre: { fr: "Suivi des départs", en: "Departure tracking" },
    trie: { fr: "Triés par date de fermeture", en: "Sorted by closure date" },
    aucunDepart: { fr: "Aucun départ programmé.", en: "No departure scheduled." },
    caption: { fr: "Départs programmés et comptes fermés", en: "Scheduled departures and closed accounts" },
    cFermeture: { fr: "Fermeture", en: "Closure" },
    cConservation: { fr: "Conservation", en: "Retention" },
    cBoite: { fr: "Boîte mail", en: "Mailbox" },
    cRappel: { fr: "Rappel J-7", en: "D-7 reminder" },
    cActions: { fr: "Actions", en: "Actions" },
    programmePar: { fr: (n) => `programmé par ${n}`, en: (n) => `scheduled by ${n}` },
    fermeLe: { fr: (d) => `fermé le ${d}`, en: (d) => `closed on ${d}` },
    anonymisees: { fr: "données anonymisées", en: "data anonymised" },
    jusquau: { fr: (d) => `jusqu’au ${d}`, en: (d) => `until ${d}` },
    suiviePar: { fr: "suivie par", en: "monitored by" },
    redirigeeVers: { fr: "redirigée vers", en: "redirected to" },
    envoye: { fr: "✓ Envoyé", en: "✓ Sent" },
    prevu: { fr: "Prévu", en: "Planned" },
    voirSuivi: { fr: "Voir le suivi", en: "Show tracking" },
    masquerSuivi: { fr: "Masquer le suivi", en: "Hide tracking" },
    de: { fr: (n) => ` de ${n}`, en: (n) => ` for ${n}` },
    pour: { fr: (n) => ` pour ${n}`, en: (n) => ` for ${n}` },
  },

  /* --- Libellés métier (affichage) --- */
  statuts: {
    ENVOYEE: { fr: "Envoyée", en: "Sent" },
    EN_COURS: { fr: "En cours", en: "In progress" },
    EN_PAUSE: { fr: "En pause", en: "On hold" },
    VALIDEE: { fr: "Validée", en: "Approved" },
    REFUSEE: { fr: "Refusée", en: "Rejected" },
    ACTIF: { fr: "Compte actif", en: "Account active" },
    DEPART_PROGRAMME: { fr: "Départ programmé", en: "Departure scheduled" },
    FERME: { fr: "Compte fermé", en: "Account closed" },
    anonymisees: { fr: " · données anonymisées", en: " · data anonymised" },
  },
  dispo: {
    A_VERIFIER: { fr: "À vérifier", en: "To check" },
    DISPONIBLE: { fr: "Disponible", en: "Available" },
    INDISPONIBLE: { fr: "Indisponible", en: "Unavailable" },
  },
  boite: {
    ACTIVE: { fr: "Active", en: "Active" },
    SUIVIE: { fr: "Suivie", en: "Monitored" },
    FERMEE: { fr: "Fermée", en: "Closed" },
  },
  roles: {
    RH: { fr: "RH", en: "HR" },
    IT: { fr: "Support IT", en: "IT support" },
    MANAGER: { fr: "Manager", en: "Manager" },
    ADMIN: { fr: "Administration", en: "Administration" },
    EMPLOYE: { fr: "Employé", en: "Employee" },
  },
  typesNotif: {
    NOUVELLE_DEMANDE: { fr: "Nouvelle demande", en: "New request" },
    CHANGEMENT_STATUT: { fr: "Changement de statut", en: "Status change" },
    DEMANDE_INVESTISSEMENT: { fr: "Demande d’achat", en: "Purchase request" },
    RECAPITULATIF: { fr: "Récapitulatif d’activation", en: "Activation summary" },
    RAPPEL_FERMETURE: { fr: "Rappel J-7 de fermeture", en: "D-7 closure reminder" },
    SUIVI_BOITE_MAIL: { fr: "Suivi de boîte mail", en: "Mailbox follow-up" },
    BOITE_MAIL_FERMEE: { fr: "Boîte mail fermée", en: "Mailbox closed" },
    GUIDE_TERMINE: { fr: "Guide terminé", en: "Guide completed" },
  },
  conservation: {
    STANDARD: {
      label: { fr: "Standard", en: "Standard" },
      duree: { fr: "30 jours", en: "30 days" },
      aide: { fr: "Données conservées 30 jours après la fermeture, puis anonymisées. Cas général.", en: "Data kept 30 days after closure, then anonymised. General case." },
    },
    LONGUE: {
      label: { fr: "Longue", en: "Long" },
      duree: { fr: "90 jours", en: "90 days" },
      aide: { fr: "Conservation 90 jours : projets clients en cours, litiges ou obligation légale.", en: "90-day retention: ongoing client projects, disputes or legal obligation." },
    },
  },
  checklist: {
    desk: { fr: "Poste de travail et matériel vérifiés sur place", en: "Workstation and equipment checked on site" },
    buddy: { fr: "Parrain ou marraine désigné(e)", en: "Buddy assigned" },
    meeting: { fr: "Réunion d’accueil planifiée la première semaine", en: "Welcome meeting planned in the first week" },
    login: { fr: "Identifiant prêt à être remis le premier jour", en: "Username ready to hand over on the first day" },
  },
  guide: {
    "premiere-connexion": {
      titre: { fr: "Se connecter pour la première fois", en: "Log in for the first time" },
      description: {
        fr: "Connectez-vous avec l'identifiant indiqué dans votre récapitulatif, puis changez votre mot de passe temporaire.",
        en: "Log in with the username shown in your summary, then change your temporary password.",
      },
    },
    securite: {
      titre: { fr: "Sécuriser son compte", en: "Secure your account" },
      description: { fr: "Activez la double authentification sur votre téléphone.", en: "Turn on two-factor authentication on your phone." },
    },
    messagerie: {
      titre: { fr: "Configurer sa messagerie et Teams", en: "Set up email and Teams" },
      description: { fr: "Ouvrez Outlook et Teams, vérifiez votre signature et votre photo.", en: "Open Outlook and Teams, check your signature and photo." },
    },
    materiel: {
      titre: { fr: "Vérifier son matériel", en: "Check your equipment" },
      description: {
        fr: "Contrôlez que tout le matériel listé dans votre récapitulatif vous a été remis et fonctionne.",
        en: "Check that all the equipment listed in your summary has been handed over and works.",
      },
    },
    espace: {
      titre: { fr: "Découvrir son espace", en: "Explore your space" },
      description: { fr: "Parcourez votre espace : suivi de votre dossier, notifications et ce guide.", en: "Browse your space: file tracking, notifications and this guide." },
    },
    manager: {
      titre: { fr: "Rencontrer son manager", en: "Meet your manager" },
      description: {
        fr: "Planifiez un premier échange avec votre manager pour faire le point sur vos missions.",
        en: "Plan a first conversation with your manager to go over your assignments.",
      },
    },
  },
};

/* ------------------------------------------------------------------ */
/* Valeurs métier en texte libre (les valeurs envoyées restent en FR)  */
/* ------------------------------------------------------------------ */

/** Matériel, accès, pays, motifs proposés, destinataires : FR → EN (affichage seulement). */
const TERMES_EN = {
  // Matériel
  "Ordinateur portable": "Laptop",
  "Écran": "Monitor",
  "Téléphone": "Phone",
  "Badge d'accès": "Access badge",
  "Badge d’accès": "Access badge",
  "Clavier et souris": "Keyboard and mouse",
  "Casque": "Headset",
  "Autre": "Other",
  "aucun matériel": "no equipment",
  // Accès
  "Session Windows": "Windows session",
  "Messagerie Outlook": "Outlook email",
  "Outil CRM": "CRM tool",
  "Dossiers partagés de l’équipe": "Team shared folders",
  "Dossiers partagés de l'équipe": "Team shared folders",
  // Pays
  France: "France",
  Allemagne: "Germany",
  "Suède": "Sweden",
  "Royaume-Uni": "United Kingdom",
  Espagne: "Spain",
  Italie: "Italy",
  Maroc: "Morocco",
  "Émirats arabes unis": "United Arab Emirates",
  Inde: "India",
  // Villes
  "Dubaï": "Dubai",
  // Motifs proposés
  "En attente du contrat signé": "Waiting for the signed contract",
  "Informations manquantes": "Missing information",
  "Licence en attente d’approbation": "Licence awaiting approval",
  "Poste non budgété": "Position not budgeted",
  "Doublon d’une demande existante": "Duplicate of an existing request",
  "Date d’arrivée incohérente": "Inconsistent arrival date",
  "matériel indisponible": "equipment unavailable",
  "Matériel indisponible": "Equipment unavailable",
  "motif non précisé": "reason not specified",
  // Destinataires
  Manager: "Manager",
  RH: "HR",
  "Employé": "Employee",
  "Utilisateur supprimé": "Deleted user",
};

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** « 8 décembre 2026 » → « 8 December 2026 » ; sinon inchangé. */
function dateEn(s) {
  return s.replace(/\b(\d{1,2})(?:er)? (janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre) (\d{4})\b/g, (_, j, m, a) => `${j} ${MONTHS[MOIS.indexOf(m)]} ${a}`);
}

/** Terme isolé ou liste « 2 × Écran, 1 × Badge d'accès ». */
function termesEn(s) {
  if (!s) return s;
  if (TERMES_EN[s]) return TERMES_EN[s];
  return s
    .split(", ")
    .map((p) => {
      const m = p.match(/^(\d+ × )(.+)$/);
      if (m) return m[1] + (TERMES_EN[m[2]] ?? m[2]);
      return TERMES_EN[p] ?? p;
    })
    .join(", ");
}

/** Motif libre : « Informations manquantes — précisions » → partie connue traduite. */
function motifEn(m) {
  if (!m) return m;
  const [debut, ...reste] = m.split(" — ");
  return [TERMES_EN[debut] ?? debut, ...reste].join(" — ");
}

const sujetDemande = (s) => (s === "Votre demande" ? "Your request" : `${s.replace(/^La demande de /, "")}’s request`);
const sujetCompte = (s) => (s === "Votre compte" ? "Your account" : `${s.replace(/^Le compte de /, "")}’s account`);

const SUJET_D = "(Votre demande|La demande de .+?)";
const SUJET_C = "(Votre compte|Le compte de .+?)";
const A = "['’]"; // apostrophe droite ou typographique

/** Phrases produites par l'API (annonces, notifications, récapitulatif, guide) : FR → EN. */
const PHRASES = [
  [new RegExp(`^${SUJET_D} a été envoyée et attend sa prise en charge par l${A}IT\\.$`), (s) => `${sujetDemande(s)} has been sent and is waiting for IT to pick it up.`],
  [new RegExp(`^${SUJET_D} est en cours de traitement par l${A}IT\\.$`), (s) => `${sujetDemande(s)} is being processed by IT.`],
  [
    new RegExp(`^${SUJET_D} est en pause : (.+?)(, une demande d${A}achat est lancée)?\\.$`),
    (s, m, achat) => `${sujetDemande(s)} is on hold: ${motifEn(m)}${achat ? ", a purchase request has been made" : ""}.`,
  ],
  [new RegExp(`^${SUJET_D} est validée : le compte va être activé\\.$`), (s) => `${sujetDemande(s)} is approved: the account will be activated.`],
  [new RegExp(`^${SUJET_D} est refusée : (.*)\\.$`), (s, m) => `${sujetDemande(s)} is rejected: ${motifEn(m)}.`],
  [new RegExp(`^${SUJET_C} est actif\\. Identifiant : (.+)\\.$`), (s, id) => `${sujetCompte(s)} is active. Username: ${id}.`],
  [new RegExp(`^${SUJET_C} est actif\\.$`), (s) => `${sujetCompte(s)} is active.`],
  [new RegExp(`^${SUJET_C} sera fermé le (.+)\\.$`), (s, d) => `${sujetCompte(s)} will be closed on ${dateEn(d)}.`],
  [new RegExp(`^${SUJET_C} est fermé\\. Les données personnelles ont été supprimées\\.$`), (s) => `${sujetCompte(s)} is closed. Personal data has been deleted.`],
  [new RegExp(`^${SUJET_C} est fermé\\.$`), (s) => `${sujetCompte(s)} is closed.`],
  [
    new RegExp(`^La boîte mail de (.+?) reste active jusqu${A}à la fermeture du (.+?), puis sera suivie par (.+)\\.$`),
    (n, d, p) => `${n}’s mailbox stays active until closure on ${dateEn(d)}, then will be monitored by ${p}.`,
  ],
  [new RegExp(`^La boîte mail de (.+?) est suivie par (.+?) jusqu${A}au (.+)\\.$`), (n, p, d) => `${n}’s mailbox is monitored by ${p} until ${dateEn(d)}.`],
  [/^La boîte mail de (.+) est fermée\.$/, (n) => `${n}’s mailbox is closed.`],
  [/^(\d+) étapes? terminées? sur (\d+)$/, (a, b) => `${a} of ${b} steps completed`],
  [
    new RegExp(`^Nouvelle demande d${A}arrivée : (.+?) \\((.+), (.+?)\\) le (.+?)\\. Matériel : (.*)$`),
    (n, p, pays, d, l) => `New arrival request: ${n} (${p}, ${termesEn(pays)}) on ${d}. Equipment: ${termesEn(l)}`,
  ],
  [/^Arrivée prévue dans votre équipe : (.+) le (.+)$/, (n, d) => `Arrival planned in your team: ${n} on ${d}`],
  [new RegExp(`^Vous suivez la boîte mail de (.+) jusqu${A}au (.+)$`), (n, d) => `You are monitoring ${n}’s mailbox until ${d}`],
  [new RegExp(`^Rediriger la boîte mail de (.+) vers (.+) jusqu${A}au (.+)$`), (n, a, d) => `Redirect ${n}’s mailbox to ${a} until ${d}`],
  [
    /^Compte activé pour (.+) — identifiant : (.+?), accès : (.+)\. Voir le récapitulatif de la demande\.$/,
    (n, id, l) => `Account activated for ${n} — username: ${id}, access: ${termesEn(l)}. See the request summary.`,
  ],
  [
    /^Bienvenue (.+) ! Votre identifiant : (.+)\. Consultez votre récapitulatif et votre guide de prise en main\.$/,
    (p, id) => `Welcome ${p}! Your username: ${id}. Check your summary and your onboarding guide.`,
  ],
  [/^Demande de (.+) : (\w+) → (\w+) \(motif : (.+)\)$/, (n, a, b, m) => `${n}’s request: ${a} → ${b} (reason: ${motifEn(m)})`],
  [/^Demande de (.+) : (\w+) → (\w+)$/, (n, a, b) => `${n}’s request: ${a} → ${b}`],
  [new RegExp(`^Demande d${A}achat pour (.+) : (.+)$`), (n, l) => `Purchase request for ${n}: ${termesEn(l)}`],
  [/^Rappel : fermeture du compte de (.+) le (.+)$/, (n, d) => `Reminder: ${n}’s account closes on ${d}`],
  [/^Suivi terminé : la boîte mail de (.+) est fermée$/, (n) => `Follow-up ended: ${n}’s mailbox is closed`],
  [/^(.+) a terminé son guide de prise en main$/, (n) => `${n} has completed the onboarding guide`],
  [/^Données anonymisées \((.+)\)$/, () => "Data anonymised (Deleted user)"],
  [/^Première connexion le (.+) avec l['’]identifiant (.+)$/, (d, id) => `First login on ${d} with username ${id}`],
  [/^Changer le mot de passe temporaire dès la première connexion$/, () => "Change the temporary password at first login"],
  [new RegExp(`^Récupérer le matériel auprès de l${A}IT : (.+)$`), (l) => `Collect equipment from IT: ${termesEn(l)}`],
  [/^Rencontrer son manager : (.+)$/, (n) => `Meet their manager: ${n}`],
  [/^Suivre le guide de prise en main dans son espace$/, () => "Follow the onboarding guide in their space"],
  [/^Données de départ restaurées$/, () => "Initial data restored"],
];

/** Traduit l'affichage d'un texte venu de l'API (inchangé en français ou si inconnu). */
export function traduireTexte(texte, lang) {
  if (lang !== "en" || typeof texte !== "string" || !texte) return texte;
  for (const [re, f] of PHRASES) {
    const m = texte.match(re);
    if (m) return f(...m.slice(1));
  }
  return termesEn(texte);
}

/* ------------------------------------------------------------------ */
/* Accès au dictionnaire et outils de formatage                        */
/* ------------------------------------------------------------------ */

function chercher(cle) {
  return cle.split(".").reduce((o, k) => (o == null ? o : o[k]), DICO);
}

const parse = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** Tous les outils d'affichage pour une langue (« fr » ou « en »). */
export function outilsLangue(langue) {
  const lang = langue === "en" ? "en" : "fr";
  const locale = lang === "en" ? "en-GB" : "fr-FR";
  const fmtCourt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });
  const fmtLong = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fmtHeure = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const fmtLisible = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  const t = (cle, ...args) => {
    const e = chercher(cle);
    if (!e) return cle;
    const v = e[lang] ?? e.fr;
    return typeof v === "function" ? v(...args) : v;
  };
  const tr = (texte) => traduireTexte(texte, lang);
  const terme = (s) => (lang === "en" ? termesEn(s) : s);
  const motif = (m) => {
    if (!m) return "";
    if (m === "MATERIEL_INDISPONIBLE") return lang === "en" ? "equipment unavailable" : "matériel indisponible";
    return lang === "en" ? motifEn(m) : m;
  };
  const statut = (code) => (code ? (DICO.statuts[code] ? t(`statuts.${code}`) : code) : null);

  return {
    lang,
    locale,
    t,
    tr,
    terme,
    motif,
    /** Motif avec majuscule initiale (historique, encadrés). */
    motifMaj: (m) => {
      const s = motif(m);
      return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
    },
    statut,
    /** « En pause — matériel indisponible » quand la pause porte un motif. */
    libelleAffiche: (code, motifPause) => {
      const base = statut(code);
      return code === "EN_PAUSE" && motifPause ? `${base} — ${motif(motifPause)}` : base;
    },
    dispo: (v) => t(`dispo.${v}`),
    etatBoite: (v) => (DICO.boite[v] ? t(`boite.${v}`) : v),
    role: (r) => (DICO.roles[r] ? t(`roles.${r}`) : r),
    typeNotif: (ty) => (DICO.typesNotif[ty] ? t(`typesNotif.${ty}`) : ty),
    conservation: (k, champ) => t(`conservation.${k}.${champ}`),
    checklist: (id) => t(`checklist.${id}`),
    vue: (id, champ) => t(`vues.${id}.${champ}`),
    pays: (nom) => (lang === "en" ? TERMES_EN[nom] ?? nom : nom),
    ville: (v) => (lang === "en" ? TERMES_EN[v] ?? v : v),
    /** Libellé d'un article : traduit par son type, sauf « Autre » (texte saisi). */
    article: (a) => (lang === "en" && a.type && a.type !== "AUTRE" ? termesEn(a.libelle) : a.libelle),
    /** Étape du guide, traduite par son identifiant. */
    etapeGuide: (e, i, n) => {
      const g = DICO.guide[e.id];
      if (!g) return { titre: e.libelle ?? e.titre, description: e.description };
      const titre = t(`guide.${e.id}.titre`);
      return { titre: e.libelle ? t("recap.etape", i + 1, n, titre) : titre, description: e.description ? t(`guide.${e.id}.description`) : null };
    },
    formatDate: (iso) => (iso ? fmtCourt.format(parse(iso)) : "—"),
    formatLongDate: (iso) => (iso ? fmtLong.format(parse(iso)) : "—"),
    formatDateTime: (iso) => (iso ? fmtHeure.format(new Date(iso)) : "—"),
    /** « 8 décembre 2026 » / « 8 December 2026 » */
    dateLisible: (jour) => (jour ? fmtLisible.format(new Date(`${jour.slice(0, 10)}T00:00:00Z`)) : ""),
    heure: (date) => date.toLocaleTimeString(locale),
    relativeDays: (n) => {
      if (lang === "en") {
        if (n === 0) return "today";
        if (n === 1) return "tomorrow";
        if (n === -1) return "yesterday";
        return n > 0 ? `in ${n} days` : `${-n} days ago`;
      }
      if (n === 0) return "aujourd’hui";
      if (n === 1) return "demain";
      if (n === -1) return "hier";
      return n > 0 ? `dans ${n} jours` : `il y a ${-n} jours`;
    },
  };
}

/** Hook des écrans FLOW : suit la langue choisie dans le Mode Démo (useDemo). */
export function useLangue() {
  const { lang } = useDemo();
  return useMemo(() => outilsLangue(lang), [lang]);
}
