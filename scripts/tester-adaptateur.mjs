// Teste l'adaptateur du Mode Démo (lib/adaptateurApi.js) contre un serveur lancé (npm run dev) :
// on joue le rôle des écrans (format du Membre 4) et on vérifie ce que l'API reçoit et renvoie.
// Usage : npm run dev, puis : npm run test:adaptateur   (BASE_URL modifiable comme pour test:api)
// Le test commence et finit par POST /api/admin/reset.

import {
  ACTEURS,
  versEcran,
  etapesChangerStatut,
  corpsCreation,
  materielDepuisTexte,
  verifierTransitionLocale,
} from "../lib/adaptateurApi.js";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let reussis = 0;
let echoues = 0;

async function appel(methode, chemin, acteur, corps) {
  const reponse = await fetch(BASE + "/api" + chemin, {
    method: methode,
    headers: { "x-role": acteur.role, "x-user-id": acteur.id, ...(corps ? { "Content-Type": "application/json" } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) throw new Error(`${reponse.status} ${donnees?.erreur}`);
  return donnees;
}

function verifier(description, condition, detail = "") {
  if (condition) reussis++;
  else echoues++;
  console.log(`${condition ? "✔" : "✘"} ${description}${condition ? "" : `  →  ${detail}`}`);
}

// Utilisateurs (noms) et lecture d'une demande au format écran, comme le fait lib/store.jsx
const utilisateurs = new Map((await appel("GET", "/utilisateurs", ACTEURS.rh)).map((u) => [u.id, u]));
const managers = [...utilisateurs.values()].filter((u) => u.role === "MANAGER");
async function lireEcran(id, acteur = ACTEURS.it) {
  const liste = await appel("GET", "/demandes?avecHistorique=1", acteur);
  return liste.map((d) => versEcran(d, utilisateurs)).find((d) => d.id === id);
}
async function appliquer(demande, statut, note, extra, acteur) {
  let derniere;
  for (const corps of etapesChangerStatut(demande, statut, note, extra)) {
    derniere = await appel("POST", `/demandes/${demande.id}/statut`, acteur, corps);
  }
  return derniere;
}

console.log(`Test de l'adaptateur sur ${BASE}\n`);
await appel("POST", "/admin/reset", ACTEURS.admin);

/* ---------- API -> écran ---------- */
console.log("— Lecture (API → format écran)");
const ecran = (await appel("GET", "/demandes?avecHistorique=1", ACTEURS.it)).map((d) => versEcran(d, utilisateurs));
const pause = ecran.find((d) => d.statutApi === "EN_PAUSE");
verifier("statuts traduits en minuscules (ACTIF → validee, DEPART_PROGRAMME → depart_planifie)",
  ecran.some((d) => d.statutApi === "ACTIF" && d.statut === "validee") && ecran.some((d) => d.statut === "depart_planifie"));
verifier("champs de l'écran présents (nom, poste, pays, manager, materiel, historique)",
  pause.nom === "Nicolas Garcia" && pause.pays === "France" && pause.manager === "Julie Durand" && pause.materiel.includes("Ordinateur portable") && pause.historique.length === 3,
  JSON.stringify(pause));
verifier("motifPause lisible", pause.motifPause === "Matériel indisponible : demande d'achat lancée", pause.motifPause);
verifier("historique au format { date, statut, par, note }",
  pause.historique[0].statut === "envoyee" && pause.historique[0].par === "rh" && pause.historique.at(-1).par === "it" && /^\d{4}-\d{2}-\d{2}$/.test(pause.historique[0].date));
const lea = ecran.find((d) => d.statut === "depart_planifie");
verifier("départ : depart (date), conservation en minuscules, suiviMailJours", lea.depart && lea.conservation === "longue" && lea.suiviMailJours === 60);
const lucas = ecran.find((d) => d.nom === "Lucas Petit");
verifier("récapitulatif : identifiant et acces", lucas.identifiant === "lucas.petit" && lucas.acces.length >= 1);
verifier("champs ajoutés : libelleStatut, annonce, statutApi, source", Boolean(lucas.libelleStatut && lucas.annonce && lucas.statutApi && lucas.source === "api"));

/* ---------- écran -> API : parcours complet ---------- */
console.log("— Parcours depuis le format écran");
verifier("materiel : texte libre → codes", JSON.stringify(materielDepuisTexte("PC portable + écran")) === '["ORDINATEUR","ECRAN"]');
const formulaire = { nom: "Amina Diallo", email: `amina.${Date.now()}@flakt.example`, poste: "Ingénieure HVAC", pays: "France", manager: "Julie Durand", materielCodes: ["ORDINATEUR", "BADGE"] };
const corps = corpsCreation(formulaire, managers);
verifier("corpsCreation : prénom/nom séparés, managerId retrouvé, matériel, date par défaut",
  corps.collaborateur.prenom === "Amina" && corps.collaborateur.nom === "Diallo" && corps.managerId === "u-manager" && corps.besoinMateriel.length === 2 && /^\d{4}-/.test(corps.dateArrivee));
let erreurSansEmail = "";
try { await appel("POST", "/demandes", ACTEURS.rh, corpsCreation({ ...formulaire, email: "" }, managers)); } catch (e) { erreurSansEmail = e.message; }
verifier("sans email → refusé par l'API (400)", erreurSansEmail.startsWith("400"), erreurSansEmail);
const creee = await appel("POST", "/demandes", ACTEURS.rh, corps);
let d = await lireEcran(creee.id);
verifier("demande créée visible à l'écran en « envoyee »", d.statut === "envoyee" && d.nom === "Amina Diallo");

await appliquer(d, "en_cours", "", {}, ACTEURS.it);
d = await lireEcran(creee.id);
let refus = "";
try { await appliquer(d, "validee", "", {}, ACTEURS.it); } catch (e) { refus = e.message; }
verifier("« validee » sans vérification du matériel → 409 (règle EX-01 conservée)", refus.startsWith("409"), refus);
await appel("PATCH", `/demandes/${d.id}/materiel`, ACTEURS.it, { articles: [{ id: "a1", disponibilite: "INDISPONIBLE" }, { id: "a2", disponibilite: "DISPONIBLE" }] });
await appliquer(d, "en_pause", "Matériel indisponible : demande d'achat lancée", {}, ACTEURS.it);
d = await lireEcran(creee.id);
verifier("pause écran « Matériel indisponible… » → MATERIEL_INDISPONIBLE + demande d'achat",
  d.statut === "en_pause" && d.motifPause === "Matériel indisponible : demande d'achat lancée");
await appel("PATCH", `/demandes/${d.id}/materiel`, ACTEURS.it, { articles: [{ id: "a1", disponibilite: "DISPONIBLE" }] });
await appliquer(d, "en_cours", "", {}, ACTEURS.it);
d = await lireEcran(creee.id);
verifier("un clic « validee » = 2 étapes (VALIDEE puis ACTIF)", etapesChangerStatut(d, "validee", "", { acces: ["Email", "VPN"] }).length === 2);
await appliquer(d, "validee", "", { acces: ["Email", "VPN"] }, ACTEURS.it);
d = await lireEcran(creee.id);
verifier("après « validee » : compte actif, identifiant et accès de l'écran",
  d.statutApi === "ACTIF" && d.statut === "validee" && d.identifiant === "amina.diallo" && d.acces.join() === "Email,VPN", JSON.stringify(d.acces));
await appliquer(d, "depart_planifie", "Départ planifié", { depart: new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10), conservation: "standard", suiviMailJours: 30 }, ACTEURS.rh);
d = await lireEcran(creee.id);
verifier("planifierDepart (standard, 30 j de suivi) → DEPART_PROGRAMME",
  d.statut === "depart_planifie" && d.conservation === "standard" && d.suiviMailJours === 30 && d.departApi.dateSuppressionPrevue);
verifier("historique écran du parcours complet", d.historique.map((h) => h.statut).join(">") === "envoyee>en_cours>en_pause>en_cours>validee>validee>depart_planifie",
  d.historique.map((h) => h.statut).join(">"));

/* ---------- Mode local : mêmes règles que le backend ---------- */
console.log("— Mode local (secours)");
// Demandes au format des données locales du Membre 4 (lib/demoData.js) : "validee" = compte créé
const envoyee = { id: "D-001", statut: "envoyee" };
const enCours = { id: "D-002", statut: "en_cours" };
const actif = { id: "D-004", statut: "validee" };
verifier("envoyee → ferme interdit", verifierTransitionLocale(envoyee, "ferme", "it")?.startsWith("Transition interdite"));
verifier("envoyee → en_cours par l'employé interdit", verifierTransitionLocale(envoyee, "en_cours", "employe")?.startsWith("Le rôle EMPLOYE"));
verifier("envoyee → en_cours par l'IT autorisé", verifierTransitionLocale(envoyee, "en_cours", "it") === null);
verifier("pause sans motif interdite", verifierTransitionLocale(enCours, "en_pause", "it", " ")?.startsWith("Un motif"));
verifier("en_cours → validee par l'IT autorisé", verifierTransitionLocale(enCours, "validee", "it") === null);
verifier("compte actif → depart_planifie par le RH autorisé", verifierTransitionLocale(actif, "depart_planifie", "rh") === null);
verifier("compte actif → depart_planifie par l'IT interdit", verifierTransitionLocale(actif, "depart_planifie", "it") !== null);

await appel("POST", "/admin/reset", ACTEURS.admin);
console.log(`\n${reussis} réussis, ${echoues} échoués`);
process.exit(echoues ? 1 : 0);
