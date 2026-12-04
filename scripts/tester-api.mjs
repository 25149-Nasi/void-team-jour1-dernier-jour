// Teste toutes les routes de l'API contre un serveur lancé (npm run dev).
// Usage : npm run db:reset, puis npm run dev, puis dans un autre terminal : npm run test:api
// Adresse du serveur modifiable : BASE_URL=http://localhost:3001 npm run test:api
// Le test commence et finit par POST /api/admin/reset : les données de départ sont restaurées à la fin.
// Fonctionne aussi contre le site déployé : BASE_URL=https://mon-site.vercel.app npm run test:api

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

/* ---------- Réinitialisation (point de départ connu) ---------- */
console.log("— Réinitialisation");
await verifier("POST /api/admin/reset (RH) → 403", appel("POST", "/api/admin/reset", RH), 403);
const reset = await verifier("POST /api/admin/reset (ADMIN) → données de départ", appel("POST", "/api/admin/reset", ADMIN), 200, (d) => d.demandes === 5 && d.utilisateurs === 7);
console.log(`  (stockage utilisé par le serveur : ${reset?.stockage})`);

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

await verifier(
  "GET /api/demandes?avecHistorique=1 → historique inclus dans chaque demande",
  appel("GET", "/api/demandes?avecHistorique=1", ADMIN),
  200,
  (d) => d.length >= 5 && d.every((x) => Array.isArray(x.historique) && x.historique.length >= 1 && x.historique[0].nouveauStatut === "ENVOYEE"),
);
await verifier("GET /api/demandes sans le paramètre → pas d'historique", appel("GET", "/api/demandes", ADMIN), 200, (d) => d.every((x) => x.historique === undefined));

/* ---------- Accessibilité : libellés et annonces aria-live (données de départ) ---------- */
console.log("— Accessibilité (libellés et annonces)");
await verifier("chaque demande a un libelleStatut et une annonce", appel("GET", "/api/demandes", ADMIN), 200, (d) => d.every((x) => typeof x.libelleStatut === "string" && x.libelleStatut && typeof x.annonce === "string" && x.annonce));
await verifier(
  "IT : annonce de la pause matériel avec le nom",
  appel("GET", "/api/demandes?statut=EN_PAUSE", IT),
  200,
  (d) => d[0].libelleStatut === "En pause" && d[0].annonce === "La demande de Nicolas Garcia est en pause : matériel indisponible, une demande d'achat est lancée.",
);
await verifier("RH (demandeur) : « Votre demande est en pause… »", appel("GET", "/api/demandes?statut=EN_PAUSE", RH), 200, (d) => d[0].annonce.startsWith("Votre demande est en pause : matériel indisponible"));
await verifier("refus : libellé + motif dans l'annonce", appel("GET", "/api/demandes?statut=REFUSEE", IT), 200, (d) => d[0].libelleStatut === "Refusée" && d[0].annonce === "La demande de Chloé Roux est refusée : Poste non budgété.");
await verifier("employé : « Votre compte est actif. Identifiant : lucas.petit. »", appel("GET", "/api/demandes", EMPLOYE), 200, (d) => d[0].libelleStatut === "Compte actif" && d[0].annonce === "Votre compte est actif. Identifiant : lucas.petit.");
await verifier("départ programmé : date écrite en toutes lettres", appel("GET", "/api/demandes?statut=DEPART_PROGRAMME", MANAGER), 200, (d) => d[0].libelleStatut === "Départ programmé" && /sera fermé le \d{1,2} [a-zéû]+ \d{4}\.$/.test(d[0].annonce));
const enPause = (await appel("GET", "/api/demandes?statut=EN_PAUSE", IT)).donnees[0];
await verifier(
  "historique : libellés des statuts pour la frise",
  appel("GET", `/api/demandes/${enPause.id}`, IT),
  200,
  (d) => d.historique[0].libelleAncienStatut === null && d.historique[0].libelleNouveauStatut === "Envoyée" && d.historique.at(-1).libelleNouveauStatut === "En pause",
);
await verifier(
  "boîtes mail : libellé de l'état et annonce",
  appel("GET", "/api/boites-mail", IT),
  200,
  (d) => d.some((b) => b.libelleEtatBoiteMail === "Active" && b.libelleStatut === "Départ programmé" && b.annonce.includes("puis sera suivie par Julie Durand")),
);
const ORDRE_GUIDE = ["dashboard", "profil", "demandes", "notifications", "fonctionnalites"];
await verifier(
  "guide (Lucas, 2/5) : 5 étapes dans l'ordre, libellés, annonces des étapes terminées et du guide",
  appel("GET", "/api/guide", EMPLOYE),
  200,
  (d) => d.etapes.map((e) => e.id).join(",") === ORDRE_GUIDE.join(",") &&
    d.etapes.every((e, i) => e.ordre === i + 1 && e.titre && e.description && e.libelle === `Étape ${i + 1} sur 5 : ${e.titre}`) &&
    d.etapes[0].libelle === "Étape 1 sur 5 : Utiliser le tableau de bord" &&
    d.etapes[0].annonce === "Étape terminée : Utiliser le tableau de bord." &&
    d.etapes[2].annonce === null &&
    d.annonce === "Guide de prise en main : 2 étapes terminées sur 5." &&
    d.progression.texte === "2 étapes terminées sur 5" && d.progression.pourcentage === 40,
);

/* ---------- Création (EX-01 : nom, poste, pays, manager, besoin matériel) ---------- */
console.log("— Création d'une demande");
const nouvelle = {
  collaborateur: { nom: "Testeur", prenom: "Jean", email: `jean.testeur.${Date.now()}@flakt.example`, poste: "Testeur QA", service: "Qualité", pays: "Espagne" },
  managerId: "u-manager",
  dateArrivee: dansJours(10),
  besoinMateriel: ["ORDINATEUR", { type: "ECRAN", quantite: 2 }, { type: "AUTRE", precision: "Station d'accueil" }],
};
const sansChamp = (champ) => ({ ...nouvelle, collaborateur: { ...nouvelle.collaborateur, [champ]: "" } });
await verifier("POST /api/demandes (IT) → 403", appel("POST", "/api/demandes", IT, nouvelle), 403);
await verifier("POST /api/demandes sans email → 400", appel("POST", "/api/demandes", RH, sansChamp("email")), 400);
await verifier("POST /api/demandes sans pays → 400", appel("POST", "/api/demandes", RH, sansChamp("pays")), 400);
await verifier("POST /api/demandes sans besoinMateriel → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, besoinMateriel: undefined }), 400);
await verifier("POST /api/demandes type de matériel inconnu → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, besoinMateriel: ["FUSEE"] }), 400);
await verifier("POST /api/demandes article AUTRE sans précision → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, besoinMateriel: ["AUTRE"] }), 400);
await verifier("POST /api/demandes manager invalide → 400", appel("POST", "/api/demandes", RH, { ...nouvelle, managerId: "u-it" }), 400);
await verifier("POST /api/demandes JSON cassé → 400", appel("POST", "/api/demandes", RH, "{pas du json"), 400);
const creee = await verifier(
  "POST /api/demandes (RH) → 201, pays + 3 articles À VÉRIFIER",
  appel("POST", "/api/demandes", RH, nouvelle),
  201,
  (d) => d.statut === "ENVOYEE" && d.collaborateur.pays === "Espagne" && d.besoinMateriel.length === 3 && d.besoinMateriel.every((a) => a.disponibilite === "A_VERIFIER") && d.besoinMateriel[2].libelle === "Station d'accueil",
);
const id = creee?.id;

/* ---------- Détail ---------- */
console.log("— Détail d'une demande");
await verifier("GET /api/demandes/[id] (IT) → historique de 1 entrée", appel("GET", `/api/demandes/${id}`, IT), 200, (d) => d.historique.length === 1 && d.historique[0].nouveauStatut === "ENVOYEE");
await verifier("GET /api/demandes/[id] (MANAGER2, autre équipe) → 404", appel("GET", `/api/demandes/${id}`, MANAGER2), 404);
await verifier("GET /api/demandes/inexistante → 404", appel("GET", "/api/demandes/inexistante", ADMIN), 404);

/* ---------- Statuts et vérification du matériel ---------- */
console.log("— Statuts et matériel");
const statut = (qui, corps) => appel("POST", `/api/demandes/${id}/statut`, qui, corps);
const materiel = (qui, articles) => appel("PATCH", `/api/demandes/${id}/materiel`, qui, { articles });
await verifier("sans nouveauStatut → 400", statut(IT, {}), 400);
await verifier("statut inconnu → 400", statut(IT, { nouveauStatut: "PERDUE" }), 400);
await verifier("ENVOYEE → VALIDEE (transition interdite) → 409", statut(IT, { nouveauStatut: "VALIDEE" }), 409);
await verifier("vérifier le matériel quand ENVOYEE → 409", materiel(IT, [{ id: "a1", disponibilite: "DISPONIBLE" }]), 409);
await verifier("ENVOYEE → EN_COURS par RH → 403", statut(RH, { nouveauStatut: "EN_COURS" }), 403);
await verifier("ENVOYEE → EN_COURS par IT → 200", statut(IT, { nouveauStatut: "EN_COURS" }), 200, (d) => d.demande.statut === "EN_COURS" && d.historique.ancienStatut === "ENVOYEE");
await verifier("EN_COURS → VALIDEE avec matériel non vérifié → 409", statut(IT, { nouveauStatut: "VALIDEE" }), 409);
await verifier("pause MATERIEL_INDISPONIBLE sans article indisponible → 409", statut(IT, { nouveauStatut: "EN_PAUSE", motif: "MATERIEL_INDISPONIBLE" }), 409);
await verifier("PATCH matériel par RH → 403", materiel(RH, [{ id: "a1", disponibilite: "DISPONIBLE" }]), 403);
await verifier("PATCH matériel disponibilité invalide → 400", materiel(IT, [{ id: "a1", disponibilite: "PEUT_ETRE" }]), 400);
await verifier("PATCH matériel article inconnu → 404", materiel(IT, [{ id: "a9", disponibilite: "DISPONIBLE" }]), 404);
await verifier("PATCH matériel liste vide → 400", materiel(IT, []), 400);
await verifier(
  "PATCH matériel (IT) : ordinateur INDISPONIBLE, le reste DISPONIBLE → 200",
  materiel(IT, [{ id: "a1", disponibilite: "INDISPONIBLE" }, { id: "a2", disponibilite: "DISPONIBLE" }, { id: "a3", disponibilite: "DISPONIBLE" }]),
  200,
  (d) => d.besoinMateriel[0].disponibilite === "INDISPONIBLE" && d.besoinMateriel[0].verifiePar === "u-it",
);
await verifier("EN_PAUSE sans motif → 400", statut(IT, { nouveauStatut: "EN_PAUSE" }), 400);
await verifier("pause MATERIEL_INDISPONIBLE demandeInvestissement non booléen → 400", statut(IT, { nouveauStatut: "EN_PAUSE", motif: "MATERIEL_INDISPONIBLE", demandeInvestissement: "oui" }), 400);
await verifier(
  "pause MATERIEL_INDISPONIBLE + demandeInvestissement = true → 200",
  statut(IT, { nouveauStatut: "EN_PAUSE", motif: "MATERIEL_INDISPONIBLE", demandeInvestissement: true }),
  200,
  (d) => d.demande.pause.demandeInvestissement === true && d.demande.pause.articlesIndisponibles.length === 1 && d.historique.articlesIndisponibles[0].type === "ORDINATEUR" &&
    d.demande.libelleStatut === "En pause" && d.historique.libelleNouveauStatut === "En pause" &&
    d.demande.annonce === "La demande de Jean Testeur est en pause : matériel indisponible, une demande d'achat est lancée.",
);
await verifier("l'ADMIN reçoit la demande d'achat", appel("GET", "/api/notifications", ADMIN), 200, (d) => d.some((n) => n.type === "DEMANDE_INVESTISSEMENT" && n.demandeId === id));
await verifier("PATCH matériel pendant la pause : ordinateur arrivé → 200", materiel(IT, [{ id: "a1", disponibilite: "DISPONIBLE" }]), 200, (d) => d.besoinMateriel.every((a) => a.disponibilite === "DISPONIBLE"));
await verifier("EN_PAUSE → EN_COURS (reprise) → 200", statut(IT, { nouveauStatut: "EN_COURS" }), 200, (d) => d.demande.pause === null);
await verifier("REFUSEE sans motif → 400", statut(IT, { nouveauStatut: "REFUSEE", motif: "   " }), 400);
await verifier("EN_COURS → VALIDEE (matériel prêt) → 200", statut(IT, { nouveauStatut: "VALIDEE" }), 200);
await verifier("ACTIF avec accesAccordes invalide → 400", statut(IT, { nouveauStatut: "ACTIF", accesAccordes: ["VPN", ""] }), 400);

/* ---------- Activation et récapitulatif (EX-03) ---------- */
console.log("— Activation et récapitulatif");
const active = await verifier(
  "VALIDEE → ACTIF : compte créé + récapitulatif (identifiant, accès, prochaines étapes)",
  statut(IT, { nouveauStatut: "ACTIF", accesAccordes: ["Session Windows", "Messagerie Outlook", "VPN"] }),
  200,
  (d) => {
    const r = d.demande.recapitulatif;
    return Boolean(d.demande.utilisateurId) && r.identifiant.startsWith("jean.testeur") && r.accesAccordes.includes("VPN") &&
      r.prochainesEtapes.length >= 3 && r.materielRemis.length === 3 && r.pays === "Espagne" &&
      ["MANAGER", "RH", "EMPLOYE"].every((qui) => r.envoyeA.includes(qui));
  },
);
const employeTest = { role: "EMPLOYE", id: active?.demande.utilisateurId };
await verifier("le manager reçoit le récapitulatif", appel("GET", "/api/notifications", MANAGER), 200, (d) => d.some((n) => n.type === "RECAPITULATIF" && n.demandeId === id));
await verifier("les RH reçoivent le récapitulatif", appel("GET", "/api/notifications", RH), 200, (d) => d.some((n) => n.type === "RECAPITULATIF" && n.demandeId === id));
await verifier("l'employé reçoit le récapitulatif", appel("GET", "/api/notifications", employeTest), 200, (d) => d.some((n) => n.type === "RECAPITULATIF" && n.demandeId === id));
await verifier("l'employé voit sa demande et son récapitulatif", appel("GET", `/api/demandes/${id}`, employeTest), 200, (d) => d.statut === "ACTIF" && d.recapitulatif.identifiant);

/* ---------- Guide de prise en main (EX-03) ---------- */
console.log("— Guide de prise en main");
const guide = (qui, methode = "GET", corps, requete = "") => appel(methode, `/api/guide${requete}`, qui, corps);
await verifier("GET /api/guide (employé) → 5 étapes, 0 %", guide(employeTest), 200, (d) => d.etapes.length === 5 && d.progression.total === 5 && d.progression.pourcentage === 0 && d.demandeId === id);
await verifier("PATCH étape inconnue → 400", guide(employeTest, "PATCH", { etapeId: "inconnue" }), 400);
await verifier("PATCH terminee non booléen → 400", guide(employeTest, "PATCH", { etapeId: "profil", terminee: "oui" }), 400);
await verifier("PATCH par le MANAGER → 403", guide(MANAGER, "PATCH", { etapeId: "profil" }, `?demandeId=${id}`), 403);
await verifier(
  "PATCH étape profil → 1/5 + annonce aria-live",
  guide(employeTest, "PATCH", { etapeId: "profil" }),
  200,
  (d) => d.progression.terminees === 1 && d.progression.pourcentage === 20 &&
    d.etapes.find((e) => e.id === "profil").annonce === "Étape terminée : Accéder à son profil." &&
    d.annonce === "Étape « Accéder à son profil » terminée. 1 étape terminée sur 5.",
);
await verifier("PATCH profil terminee=false → 0/5 + annonce", guide(employeTest, "PATCH", { etapeId: "profil", terminee: false }), 200, (d) => d.progression.terminees === 0 && d.annonce === "Étape « Accéder à son profil » marquée comme non terminée. 0 étape terminée sur 5.");
await verifier("PATCH ancienne étape (securite) → 400", guide(employeTest, "PATCH", { etapeId: "securite" }), 400);
await verifier("GET guide par le MANAGER sans demandeId → 400", guide(MANAGER), 400);
await verifier("GET guide par le MANAGER avec demandeId → 200", guide(MANAGER, "GET", undefined, `?demandeId=${id}`), 200, (d) => d.etapes.length === 5);
await verifier("GET guide par MANAGER2 (autre équipe) → 404", guide(MANAGER2, "GET", undefined, `?demandeId=${id}`), 404);
const enAttente = (await appel("GET", "/api/demandes?statut=ENVOYEE", ADMIN)).donnees[0].id;
await verifier("GET guide d'une demande pas encore activée → 409", guide(ADMIN, "GET", undefined, `?demandeId=${enAttente}`), 409);
const notificationsGuideTermine = async () =>
  (await appel("GET", "/api/notifications", MANAGER)).donnees.filter((n) => n.type === "GUIDE_TERMINE" && n.demandeId === id).length;
await verifier("le manager n'est pas prévenu avant la fin du guide", Promise.resolve({ status: 200, donnees: await notificationsGuideTermine() }), 200, (n) => n === 0);
for (const [index, etapeId] of ORDRE_GUIDE.entries()) {
  const n = index + 1;
  await verifier(
    `PATCH ${etapeId} → ${n}/5 (${n * 20} %)`,
    guide(employeTest, "PATCH", { etapeId }),
    200,
    (d) => d.progression.terminees === n && d.progression.total === 5 && d.progression.pourcentage === n * 20 && d.termine === (n === 5),
  );
}
await verifier(
  "5/5 → guide terminé à 100 %",
  guide(employeTest),
  200,
  (d) => d.termine && d.progression.pourcentage === 100 && d.progression.texte === "5 étapes terminées sur 5" && d.termineLe &&
    d.etapes.every((e) => e.terminee) && d.annonce === "Bravo, vous avez terminé votre guide de prise en main !",
);
await verifier("le manager est prévenu que le guide est terminé", appel("GET", "/api/notifications", MANAGER), 200, (d) => d.some((n) => n.type === "GUIDE_TERMINE" && n.demandeId === id && n.message.includes("a terminé son guide")));
await guide(employeTest, "PATCH", { etapeId: "fonctionnalites", terminee: false });
await guide(employeTest, "PATCH", { etapeId: "fonctionnalites" });
await verifier("décocher puis recocher : le manager n'est prévenu qu'une fois", Promise.resolve({ status: 200, donnees: await notificationsGuideTermine() }), 200, (n) => n === 1);

/* ---------- Départ et boîte mail (EX-04) ---------- */
console.log("— Départ et boîte mail");
const depart = (qui, extra) => statut(qui, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(20), ...extra });
await verifier("DEPART_PROGRAMME par MANAGER2 (autre équipe) → 404", depart(MANAGER2), 404);
await verifier("DEPART_PROGRAMME par IT → 403", depart(IT), 403);
await verifier("DEPART_PROGRAMME date passée → 400", statut(MANAGER, { nouveauStatut: "DEPART_PROGRAMME", dateFermeture: dansJours(-1) }), 400);
await verifier("DEPART_PROGRAMME conservation invalide → 400", depart(MANAGER, { conservation: "ETERNELLE" }), 400);
await verifier("suiviPar invalide → 400", depart(MANAGER, { suiviPar: "pas-un-email" }), 400);
await verifier("dureeSuiviBoiteMail > conservation STANDARD (30 j) → 400", depart(MANAGER, { dureeSuiviBoiteMail: 45 }), 400);
await verifier("dureeSuiviBoiteMail non entière → 400", depart(MANAGER, { dureeSuiviBoiteMail: 2.5 }), 400);
await verifier(
  "DEPART_PROGRAMME par MANAGER : redirection, STANDARD et suivi 30 j par défaut, boîte ACTIVE",
  depart(MANAGER, { suiviPar: "Accueil.Qualite@flakt.example" }),
  200,
  (d) => {
    const dp = d.demande.depart;
    return dp.conservation === "STANDARD" && dp.dateSuppressionPrevue === dansJours(50) &&
      dp.suiviPar.type === "REDIRECTION" && dp.suiviPar.adresse === "accueil.qualite@flakt.example" &&
      dp.dureeSuiviBoiteMail === 30 && dp.suiviBoiteMailJusquau === dansJours(50) && dp.etatBoiteMail === "ACTIVE";
  },
);
await verifier(
  "GET /api/boites-mail (IT) → voit la redirection et le suivi par manager par défaut (seed)",
  appel("GET", "/api/boites-mail", IT),
  200,
  (d) => d.some((b) => b.demandeId === id && b.suiviPar.type === "REDIRECTION" && b.etatBoiteMail === "ACTIVE") && d.some((b) => b.suiviPar.type === "MANAGER"),
);
await verifier("GET /api/boites-mail (MANAGER) → son équipe", appel("GET", "/api/boites-mail", MANAGER), 200, (d) => d.some((b) => b.demandeId === id));
await verifier("GET /api/boites-mail (MANAGER2) → pas les autres équipes", appel("GET", "/api/boites-mail", MANAGER2), 200, (d) => !d.some((b) => b.demandeId === id));
await verifier("GET /api/boites-mail (RH) → 403", appel("GET", "/api/boites-mail", RH), 403);
await verifier("GET /api/boites-mail (EMPLOYE) → 403", appel("GET", "/api/boites-mail", EMPLOYE), 403);

/* ---------- Notifications ---------- */
console.log("— Notifications");
const notifsManager = (await appel("GET", "/api/notifications", MANAGER)).donnees;
const notif = notifsManager?.find((n) => n.demandeId === id);
await verifier("PATCH /api/notifications/[id] { lue: true } → 200", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER, { lue: true }), 200, (d) => d.lue === true);
await verifier("PATCH { lue: false } → 400", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER, { lue: false }), 400);
await verifier("PATCH par un autre utilisateur → 404", appel("PATCH", `/api/notifications/${notif?.id}`, MANAGER2, { lue: true }), 404);

/* ---------- Historique global ---------- */
console.log("— Historique");
await verifier("GET /api/historique (ADMIN) → 7 entrées pour la demande de test", appel("GET", "/api/historique", ADMIN), 200, (d) => d.filter((h) => h.demandeId === id).length === 7);
await verifier("GET /api/historique (RH) → 403", appel("GET", "/api/historique", RH), 403);

/* ---------- Simulation du rappel J-7 ---------- */
console.log("— Simulation rappel J-7");
await verifier("POST /api/simuler/rappel-j7 (IT) → 403", appel("POST", "/api/simuler/rappel-j7", IT), 403);
await verifier("POST /api/simuler/rappel-j7 sur une demande ENVOYEE → 409", appel("POST", "/api/simuler/rappel-j7", ADMIN, { demandeId: enAttente }), 409);
await verifier(
  "POST /api/simuler/rappel-j7 (ADMIN) sur la demande de test → 2 notifications",
  appel("POST", "/api/simuler/rappel-j7", ADMIN, { demandeId: id }),
  200,
  (d) => d.demandeId === id && d.notifications.length === 2 && d.dateRappelNormale === dansJours(13),
);
await verifier("POST /api/simuler/rappel-j7 sans corps → 200", appel("POST", "/api/simuler/rappel-j7", ADMIN), 200, (d) => d.notifications.length === 2);
await verifier("l'IT reçoit le rappel", appel("GET", "/api/notifications", IT), 200, (d) => d.some((n) => n.type === "RAPPEL_FERMETURE" && n.demandeId === id));

/* ---------- Échéances : fermeture, suivi mail, anonymisation ---------- */
console.log("— Échéances");
await verifier("POST /api/taches/echeances (RH) → 403", appel("POST", "/api/taches/echeances", RH), 403);
await verifier("POST /api/taches/echeances date invalide → 400", appel("POST", "/api/taches/echeances", ADMIN, { date: "2026-13-45" }), 400);
await verifier("POST /api/taches/echeances (aujourd'hui) → 200", appel("POST", "/api/taches/echeances", ADMIN), 200, (d) => "boitesMailFermees" in d);
await verifier("à J+20 : fermeture du compte", appel("POST", "/api/taches/echeances", ADMIN, { date: dansJours(20) }), 200, (d) => d.fermetures >= 1);
await verifier("après fermeture : boîte mail SUIVIE", appel("GET", `/api/demandes/${id}`, ADMIN), 200, (d) => d.statut === "FERME" && d.depart.etatBoiteMail === "SUIVIE" && d.depart.compteDesactiveLe);
await verifier("l'IT doit mettre en place la redirection", appel("GET", "/api/notifications", IT), 200, (d) => d.some((n) => n.type === "SUIVI_BOITE_MAIL" && n.demandeId === id && n.message.includes("accueil.qualite@flakt.example")));
await verifier("le compte de l'employé parti est désactivé → 403", appel("GET", "/api/moi", employeTest), 403);
await verifier(
  "à J+100 : fin du suivi mail + anonymisation",
  appel("POST", "/api/taches/echeances", ADMIN, { date: dansJours(100) }),
  200,
  (d) => d.boitesMailFermees >= 1 && d.anonymisations >= 1,
);
await verifier(
  "demande anonymisée (récapitulatif compris), boîte FERMEE, historique conservé",
  appel("GET", `/api/demandes/${id}`, ADMIN),
  200,
  (d) => d.anonymise && d.collaborateur.nom === "Utilisateur supprimé" && d.recapitulatif.identifiant === "Utilisateur supprimé" &&
    d.depart.etatBoiteMail === "FERMEE" && d.historique.at(-1).nouveauStatut === "FERME" && d.historique.at(-1).acteurId === "systeme",
);
await verifier("le manager est prévenu de la fermeture de la boîte mail", appel("GET", "/api/notifications", MANAGER), 200, (d) => d.some((n) => n.type === "BOITE_MAIL_FERMEE" && n.demandeId === id));

/* ---------- Retour à l'état de départ ---------- */
console.log("— Retour à l'état de départ");
await verifier("POST /api/admin/reset (ADMIN) → 200", appel("POST", "/api/admin/reset", ADMIN), 200, (d) => d.demandes === 5);
await verifier("la demande de test a disparu", appel("GET", `/api/demandes/${id}`, ADMIN), 404);
await verifier("Lucas (u-employe) est de nouveau actif", appel("GET", "/api/moi", EMPLOYE), 200, (d) => d.actif === true);

console.log(`\n${reussis} réussis, ${echoues} échoués`);
process.exit(echoues ? 1 : 0);
