// Teste toutes les routes de l'API contre un serveur lancé (npm run dev).
// Usage : npm run db:reset, puis npm run dev, puis dans un autre terminal : npm run test:api
// Adresse du serveur modifiable : BASE_URL=http://localhost:3001 npm run test:api
// Attention : le test modifie data/db.json. Lancer ensuite `npm run db:reset` pour revenir à l'état de départ.

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

// Comptes de démo (voir API.md)
const RH = { role: "RH", id: "u-rh" };
const IT = { role: "IT", id: "u-it" };
const MANAGER = { role: "MANAGER", id: "u-manager" };
const MANAGER2 = { role: "MANAGER", id: "u-manager2" };
const ADMIN = { role: "ADMIN", id: "u-admin" };
const EMPLOYE = { role: "EMPLOYE", id: "u-employe" };

let reussis = 0;
let echoues = 0;

// Appelle une route. `qui` = compte utilisé (null = sans headers). `corps` = objet JSON ou texte brut.
async function appel(methode, chemin, qui, corps) {
  const headers = {};
  if (qui) Object.assign(headers, { "x-role": qui.role, "x-user-id": qui.id });
  if (corps !== undefined) headers["Content-Type"] = "application/json";
  const reponse = await fetch(BASE + chemin, {
    method: methode,
    headers,
    body: corps === undefined ? undefined : typeof corps === "string" ? corps : JSON.stringify(corps),
  });
  let donnees = null;
  try {
    donnees = await reponse.json();
  } catch {
    // réponse non JSON
  }
  return { status: reponse.status, donnees };
}

// Vérifie le code HTTP attendu (et une condition facultative sur les données)
async function verifier(description, promesse, statusAttendu, condition = () => true) {
  const { status, donnees } = await promesse;
  let ok = status === statusAttendu;
  let detail = "";
  if (ok) {
    try {
      ok = Boolean(condition(donnees));
      if (!ok) detail = "condition non remplie";
    } catch (e) {
      ok = false;
      detail = e.message;
    }
  } else {
    detail = `reçu ${status}, attendu ${statusAttendu}`;
  }
  if (ok) reussis++;
  else echoues++;
  console.log(`${ok ? "✔" : "✘"} ${description}${ok ? "" : `  →  ${detail} ${JSON.stringify(donnees)}`}`);
  return donnees;
}

// Ajoute des jours à aujourd'hui (format AAAA-MM-JJ)
function dansJours(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

console.log(`Test de l'API sur ${BASE}\n`);

/* ---------- Authentification par headers ---------- */
console.log("— Headers");
await verifier("GET /api/moi sans headers → 401", appel("GET", "/api/moi", null), 401);
await verifier("GET /api/moi rôle inconnu → 401", appel("GET", "/api/moi", { role: "PDG", id: "u-rh" }), 401);
await verifier("GET /api/moi rôle qui ne correspond pas → 403", appel("GET", "/api/moi", { role: "ADMIN", id: "u-rh" }), 403);
await verifier("GET /api/moi utilisateur inconnu → 401", appel("GET", "/api/moi", { role: "RH", id: "inconnu" }), 401);
await verifier("GET /api/moi (RH) → 200", appel("GET", "/api/moi", RH), 200, (d) => d.id === "u-rh" && d.role === "RH");

/* ---------- Utilisateurs ---------- */
console.log("— Utilisateurs");
await verifier("GET /api/utilisateurs?role=MANAGER (RH) → 2 managers", appel("GET", "/api/utilisateurs?role=MANAGER", RH), 200, (d) => d.length === 2 && d.every((u) => u.role === "MANAGER"));
await verifier("GET /api/utilisateurs (ADMIN) → 200", appel("GET", "/api/utilisateurs", ADMIN), 200, (d) => d.length >= 6);
await verifier("GET /api/utilisateurs (EMPLOYE) → 403", appel("GET", "/api/utilisateurs", EMPLOYE), 403);
await verifier("GET /api/utilisateurs (MANAGER) → 403", appel("GET", "/api/utilisateurs", MANAGER), 403);

/* ---------- Liste des demandes ---------- */
console.log("— Liste des demandes");
await verifier("GET /api/demandes (ADMIN) → toutes", appel("GET", "/api/demandes", ADMIN), 200, (d) => d.length >= 5);
await verifier("GET /api/demandes (MANAGER2) → seulement son équipe", appel("GET", "/api/demandes", MANAGER2), 200, (d) => d.length >= 1 && d.every((x) => x.managerId === "u-manager2"));
await verifier("GET /api/demandes (EMPLOYE) → seulement la sienne", appel("GET", "/api/demandes", EMPLOYE), 200, (d) => d.length === 1 && d[0].utilisateurId === "u-employe");
await verifier("GET /api/demandes?statut=REFUSEE (IT) → filtrées", appel("GET", "/api/demandes?statut=REFUSEE", IT), 200, (d) => d.length >= 1 && d.every((x) => x.statut === "REFUSEE"));

/* ---------- Création ---------- */
console.log("— Création d'une demande");
const nouvelle = {
  collaborateur: { nom: "Testeur", prenom: "Jean", email: `jean.testeur.${Date.now()}@flakt.example`, poste: "Testeur QA", service: "Qualité" },
  managerId: "u-manager",
  dateArrivee: dansJours(10),
};
await verifier("POST /api/demandes (IT) → 403", appel("POST", "/api/demandes", IT, nouvelle), 403);
await verifier("POST /api/demandes sans email → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, collaborateur: { ...nouvelle.collaborateur, email: "" } }), 400);
await verifier("POST /api/demandes manager invalide → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, managerId: "u-it" }), 400);
await verifier("POST /api/demandes JSON cassé → 400", appel("POST", "/api/demandes", RH, "{pas du json"), 400);
const creee = await verifier("POST /api/demandes (RH) → 201 ENVOYEE", appel("POST", "/api/demandes", RH, nouvelle), 201, (d) => d.statut === "ENVOYEE" && d.id);
const id = creee?.id;

/* ---------- Détail ---------- */
console.log("— Détail d'une demande");
await verifier("GET /api/demandes/[id] (IT) → historique de 1 entrée", appel("GET", `/api/demandes/${id}`, IT), 200, (d) => d.historique.length === 1 && d.historique[0].nouveauStatut === "ENVOYEE");
await verifier("GET /api/demandes/[id] (MANAGER2, autre équipe) → 404", appel("GET", `/api/demandes/${id}`, MANAGER2), 404);
await verifier("GET /api/demandes/inexistante → 404", appel("GET", "/api/demandes/inexistante", ADMIN), 404);

/* ---------- Changements de statut ---------- */
console.log("— Changements de statut");
const statut = (qui, corps) => appel("POST", `/api/demandes/${id}/statut`, qui, corps);
await verifier("sans nouveauStatut → 400", statut(IT, {}), 400);
await verifier("statut inconnu → 400", statut(IT, { nouveauStatut: "PERDUE" }), 400);
await verifier("ENVOYEE → VALIDEE (transition interdite) → 409", statut(IT, { nouveauStatut: "VALIDEE" }), 409);
await verifier("ENVOYEE → EN_COURS par RH → 403", statut(RH, { nouveauStatut: "EN_COURS" }), 403);
await verifier("ENVOYEE → EN_COURS par IT → 200", statut(IT, { nouveauStatut: "EN_COURS" }), 200, (d) => d.demande.statut === "EN_COURS" && d.historique.ancienStatut === "ENVOYEE");
await verifier("EN_PAUSE sans motif → 400", statut(IT, { nouveauStatut: "EN_PAUSE" }), 400);
await verifier("EN_PAUSE MATERIEL_INDISPONIBLE sans investissement → 400", statut(IT, { nouveauStatut: "EN_PAUSE", motif: "MATERIEL_INDISPONIBLE" }), 400);
await verifier(
  "EN_PAUSE MATERIEL_INDISPONIBLE avec investissement → 200",
  statut(IT, { nouveauStatut: "EN_PAUSE", motif: "MATERIEL_INDISPONIBLE", demandeInvestissement: { materiel: "Écran 27 pouces", quantite: 2, montantEstime: 500 } }),
  200,
  (d) => d.demande.pause.demandeInvestissement.quantite === 2,
);
await verifier("EN_PAUSE → EN_COURS (reprise) → 200", statut(IT, { nouveauStatut: "EN_COURS" }), 200, (d) => d.demande.pause === null);
await verifier("REFUSEE sans motif → 400", statut(IT, { nouveauStatut: "REFUSEE", motif: "   " }), 400);
await verifier("EN_COURS → VALIDEE → 200", statut(IT, { nouveauStatut: "VALIDEE" }), 200);
const active = await verifier("VALIDEE → ACTIF (crée le compte) → 200", statut(IT, { nouveauStatut: "ACTIF" }), 200, (d) => d.demande.utilisateurId);
const employeTest = { role: "EMPLOYE", id: active?.demande.utilisateurId };
await verifier("le nouvel employé voit sa demande", appel("GET", `/api/demandes/${id}`, employeTest), 200, (d) => d.statut === "ACTIF");
await verifier("DEPART_PROGRAMME par MANAGER2 (autre équipe) → 404", statut(MANAGER2, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(20) }), 404);
await verifier("DEPART_PROGRAMME par IT → 403", statut(IT, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(20) }), 403);
await verifier("DEPART_PROGRAMME date passée → 400", statut(MANAGER, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(-1) }), 400);
await verifier("DEPART_PROGRAMME conservation invalide → 400", statut(MANAGER, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(20), conservation: "ETERNELLE" }), 400);
await verifier(
  "DEPART_PROGRAMME par MANAGER (son équipe), STANDARD par défaut → +30 jours",
  statut(MANAGER, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(20) }),
  200,
  (d) => d.demande.depart.conservation === "STANDARD" && d.demande.depart.dateSuppressionPrevue === dansJours(50),
);

/* ---------- Notifications ---------- */
console.log("— Notifications");
const notifsManager = await verifier("GET /api/notifications (MANAGER) → contient le récapitulatif", appel("GET", "/api/notifications", MANAGER), 200, (d) => d.some((n) => n.type === "RECAPITULATIF" && n.demandeId === id));
const notif = notifsManager?.find((n) => n.demandeId === id);
await verifier("PATCH /api/notifications/[id] { lue: true } → 200", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER, { lue: true }), 200, (d) => d.lue === true);
await verifier("PATCH { lue: false } → 400", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER, { lue: false }), 400);
await verifier("PATCH par un autre utilisateur → 404", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER2, { lue: true }), 404);
await verifier("GET /api/notifications (ADMIN) → contient la demande d'investissement", appel("GET", "/api/notifications", ADMIN), 200, (d) => d.some((n) => n.type === "DEMANDE_INVESTISSEMENT" && n.demandeId === id));

/* ---------- Historique global ---------- */
console.log("— Historique");
await verifier("GET /api/historique (ADMIN) → 200", appel("GET", "/api/historique", ADMIN), 200, (d) => d.filter((h) => h.demandeId === id).length === 7);
await verifier("GET /api/historique (RH) → 403", appel("GET", "/api/historique", RH), 403);

/* ---------- Simulation du rappel J-7 ---------- */
console.log("— Simulation rappel J-7");
await verifier("POST /api/simuler/rappel-j7 (IT) → 403", appel("POST", "/api/simuler/rappel-j7", IT), 403);
await verifier("POST /api/simuler/rappel-j7 sur une demande ENVOYEE → 409", appel("POST", "/api/simuler/rappel-j7", ADMIN, { demandeId: (await appel("GET", "/api/demandes?statut=ENVOYEE", ADMIN)).donnees[0].id }), 409);
await verifier(
  "POST /api/simuler/rappel-j7 (ADMIN) sur la demande de test → 2 notifications",
  appel("POST", "/api/simuler/rappel-j7", ADMIN, { demandeId: id }),
  200,
  (d) => d.demandeId === id && d.notifications.length === 2 && d.dateRappelNormale === dansJours(13),
);
await verifier("POST /api/simuler/rappel-j7 sans corps → 200", appel("POST", "/api/simuler/rappel-j7", ADMIN), 200, (d) => d.notifications.length === 2);
await verifier("l'IT reçoit le rappel", appel("GET", "/api/notifications", IT), 200, (d) => d.some((n) => n.type === "RAPPEL_FERMETURE" && n.demandeId === id));

/* ---------- Échéances ---------- */
console.log("— Échéances");
await verifier("POST /api/taches/echeances (RH) → 403", appel("POST", "/api/taches/echeances", RH), 403);
await verifier("POST /api/taches/echeances date invalide → 400", appel("POST", "/api/taches/echeances", ADMIN, { date: "2026-13-45" }), 400);
await verifier("POST /api/taches/echeances (aujourd'hui) → 200", appel("POST", "/api/taches/echeances", ADMIN), 200, (d) => "rappels" in d);
await verifier(
  "POST /api/taches/echeances à J+100 → fermeture + anonymisation",
  appel("POST", "/api/taches/echeances", ADMIN, { date: dansJours(100) }),
  200,
  (d) => d.fermetures >= 1 && d.anonymisations >= 1,
);
await verifier(
  "la demande de test est anonymisée, historique conservé",
  appel("GET", `/api/demandes/${id}`, ADMIN),
  200,
  (d) => d.anonymise && d.collaborateur.nom === "Utilisateur supprimé" && d.historique.at(-1).nouveauStatut === "FERME" && d.historique.at(-1).acteurId === "systeme",
);
await verifier("le compte de l'employé parti est désactivé → 403", appel("GET", "/api/moi", employeTest), 403);

console.log(`\n${reussis} réussis, ${echoues} échoués`);
process.exit(echoues ? 1 : 0);
