// Régénère les données de démonstration dans data/db.json ET data/db.seed.json (fichier de départ versionné).
// Usage (depuis la racine du projet) : npm run db:seed
// Pour simplement revenir à l'état de départ sans régénérer : npm run db:reset
// Les demandes sont créées via les vraies fonctions du modèle : historique et notifications sont cohérents.

import { copyFile } from "fs/promises";
import { ecrireDb, modifierDb, CHEMIN_DB, CHEMIN_SEED } from "../lib/db.js";
import { creerDemande, changerStatut, verifierMateriel, jourISO, ajouterJours } from "../lib/demandes.js";

// Comptes de démo : ces ids sont à utiliser dans le header x-user-id
// (le compte EMPLOYE "u-employe" est créé plus bas par l'activation d'une demande)
const utilisateurs = [
  { id: "u-rh", nom: "Martin", prenom: "Sophie", email: "sophie.martin@flakt.example", identifiant: "sophie.martin", role: "RH", managerId: null, actif: true },
  { id: "u-it", nom: "Benali", prenom: "Karim", email: "karim.benali@flakt.example", identifiant: "karim.benali", role: "IT", managerId: null, actif: true },
  { id: "u-manager", nom: "Durand", prenom: "Julie", email: "julie.durand@flakt.example", identifiant: "julie.durand", role: "MANAGER", managerId: null, actif: true },
  { id: "u-manager2", nom: "Leroy", prenom: "Thomas", email: "thomas.leroy@flakt.example", identifiant: "thomas.leroy", role: "MANAGER", managerId: null, actif: true },
  { id: "u-admin", nom: "Admin", prenom: "Alex", email: "admin@flakt.example", identifiant: "admin", role: "ADMIN", managerId: null, actif: true },
];

const RH = { id: "u-rh", role: "RH" };
const IT = { id: "u-it", role: "IT" };
const MANAGER = { id: "u-manager", role: "MANAGER" };
const aujourdHui = jourISO();

await ecrireDb({ utilisateurs, demandes: [], historique: [], notifications: [] });

// 1. Demande tout juste envoyée
await creerDemande(
  { collaborateur: { nom: "Moreau", prenom: "Emma", email: "emma.moreau@flakt.example", poste: "Ingénieure R&D", service: "Recherche", pays: "Suède" }, managerId: "u-manager", dateArrivee: ajouterJours(aujourdHui, 14), besoinMateriel: ["ORDINATEUR", { type: "ECRAN", quantite: 2 }, "BADGE"] },
  RH,
);

// 2. Demande en pause : matériel indisponible, avec demande d'investissement
const d2 = await creerDemande(
  { collaborateur: { nom: "Garcia", prenom: "Nicolas", email: "nicolas.garcia@flakt.example", poste: "Technicien CVC", service: "Maintenance", pays: "France" }, managerId: "u-manager", dateArrivee: ajouterJours(aujourdHui, 7), besoinMateriel: ["ORDINATEUR", "TELEPHONE", "BADGE"] },
  RH,
);
await changerStatut(d2.id, "EN_COURS", IT);
// L'IT vérifie le matériel : l'ordinateur manque, une demande d'achat est lancée
await verifierMateriel(d2.id, [
  { id: "a1", disponibilite: "INDISPONIBLE" },
  { id: "a2", disponibilite: "DISPONIBLE" },
  { id: "a3", disponibilite: "DISPONIBLE" },
], IT);
await changerStatut(d2.id, "EN_PAUSE", IT, { motif: "MATERIEL_INDISPONIBLE", demandeInvestissement: true });

// 3. Demande refusée
const d3 = await creerDemande(
  { collaborateur: { nom: "Roux", prenom: "Chloé", email: "chloe.roux@flakt.example", poste: "Commerciale", service: "Ventes", pays: "Allemagne" }, managerId: "u-manager2", dateArrivee: ajouterJours(aujourdHui, 30), besoinMateriel: ["ORDINATEUR", "TELEPHONE"] },
  RH,
);
await changerStatut(d3.id, "EN_COURS", IT);
await changerStatut(d3.id, "REFUSEE", IT, { motif: "Poste non budgété" });

// 4. Collaborateur actif avec départ programmé dans 5 jours (le rappel tombera au prochain traitement des échéances)
const d4 = await creerDemande(
  { collaborateur: { nom: "Fontaine", prenom: "Léa", email: "lea.fontaine@flakt.example", poste: "Assistante", service: "Administration", pays: "France" }, managerId: "u-manager", dateArrivee: aujourdHui, besoinMateriel: ["ORDINATEUR", "BADGE"] },
  RH,
);
await changerStatut(d4.id, "EN_COURS", IT);
await verifierMateriel(d4.id, [{ id: "a1", disponibilite: "DISPONIBLE" }, { id: "a2", disponibilite: "DISPONIBLE" }], IT);
await changerStatut(d4.id, "VALIDEE", IT);
await changerStatut(d4.id, "ACTIF", IT);
await changerStatut(d4.id, "DEPART_PROGRAMME", MANAGER, {
  dateFermeture: ajouterJours(aujourdHui, 5),
  conservation: "LONGUE",
  dureeSuiviBoiteMail: 60, // suiviPar non précisé : le manager par défaut
});

// 5. Employé actif (Lucas Petit) : son compte est créé par l'activation, puis on lui donne
//    l'id fixe "u-employe" pour que le front puisse l'utiliser facilement.
const d5 = await creerDemande(
  { collaborateur: { nom: "Petit", prenom: "Lucas", email: "lucas.petit@flakt.example", poste: "Développeur", service: "Informatique", pays: "Maroc" }, managerId: "u-manager", dateArrivee: aujourdHui, besoinMateriel: ["ORDINATEUR", "ECRAN", "CASQUE"] },
  RH,
);
await changerStatut(d5.id, "EN_COURS", IT);
await verifierMateriel(d5.id, ["a1", "a2", "a3"].map((id) => ({ id, disponibilite: "DISPONIBLE" })), IT);
await changerStatut(d5.id, "VALIDEE", IT);
const { demande } = await changerStatut(d5.id, "ACTIF", IT);
await modifierDb((db) => {
  const ancienId = demande.utilisateurId;
  db.utilisateurs.find((u) => u.id === ancienId).id = "u-employe";
  db.demandes.find((d) => d.id === d5.id).utilisateurId = "u-employe";
  for (const n of db.notifications) if (n.destinataireId === ancienId) n.destinataireId = "u-employe";
  // Lucas a déjà terminé 2 étapes de son guide
  const guide = db.demandes.find((d) => d.id === d5.id).guide;
  guide.etapesTerminees = { "premiere-connexion": new Date().toISOString(), securite: new Date().toISOString() };
});

// On garde aussi une copie comme fichier de départ versionné (data/db.seed.json)
await copyFile(CHEMIN_DB, CHEMIN_SEED);

console.log("data/db.json et data/db.seed.json régénérés avec les données de démo.");
