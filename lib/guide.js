// Guide de prise en main du nouvel employé (EX-03).
// Le backend fournit les étapes et enregistre celles que l'employé a terminées.
// La progression est stockée dans demande.guide = { etapesTerminees: { [etapeId]: date }, termineLe }.

import { lireDb, modifierDb } from "./db.js";
import { ErreurMetier } from "./erreurs.js";
import { ETAPES_GUIDE } from "./constantes.js";
import { trouverDemande } from "./demandes.js";
import { ajouterNotification } from "./notifications.js";
import { texteProgression } from "./presentation.js";

// Trouve la demande dont on veut le guide :
//  - EMPLOYE : sa propre demande (demandeId ignoré) ;
//  - autres rôles : demandeId obligatoire, et la demande doit être visible (ex. le manager suit son équipe).
function trouverDemandeDuGuide(db, acteur, demandeId) {
  let demande;
  if (acteur.role === "EMPLOYE") {
    demande = db.demandes.find((d) => d.utilisateurId === acteur.id);
    if (!demande) throw new ErreurMetier("Aucune demande liée à votre compte", 404);
  } else {
    if (!demandeId) throw new ErreurMetier("Paramètre demandeId obligatoire pour ce rôle");
    demande = trouverDemande(db, demandeId, acteur);
  }
  if (!demande.guide) {
    throw new ErreurMetier("Le guide est disponible une fois le compte activé", 409);
  }
  return demande;
}

const ANNONCE_GUIDE_TERMINE = "Bravo, vous avez terminé votre guide de prise en main !";

// Met en forme le guide pour le front : étapes avec leur état, progression et textes d'accessibilité.
//  - etape.libelle : "Étape 2 sur 6 : Sécuriser son compte" (pour l'intitulé ou un aria-label) ;
//  - etape.annonce : phrase aria-live quand l'étape est terminée (null sinon) ;
//  - annonce du guide : décrit la dernière action (PATCH) ou la progression (GET), pour une zone aria-live.
// `derniereAction` = { etapeId, terminee } après un PATCH.
function formaterGuide(demande, derniereAction = null) {
  const { etapesTerminees, termineLe } = demande.guide;
  const total = ETAPES_GUIDE.length;
  const etapes = ETAPES_GUIDE.map((etape, index) => {
    const terminee = etape.id in etapesTerminees;
    return {
      ...etape,
      ordre: index + 1,
      libelle: `Étape ${index + 1} sur ${total} : ${etape.titre}`,
      terminee,
      termineeLe: etapesTerminees[etape.id] ?? null,
      annonce: terminee ? `Étape terminée : ${etape.titre}.` : null,
    };
  });
  const terminees = etapes.filter((e) => e.terminee).length;
  const termine = terminees === total;
  const progression = texteProgression(terminees, total);

  let annonce;
  if (termine) {
    annonce = ANNONCE_GUIDE_TERMINE;
  } else if (derniereAction) {
    const titre = ETAPES_GUIDE.find((e) => e.id === derniereAction.etapeId).titre;
    annonce = derniereAction.terminee
      ? `Étape « ${titre} » terminée. ${progression}.`
      : `Étape « ${titre} » marquée comme non terminée. ${progression}.`;
  } else {
    annonce = `Guide de prise en main : ${progression}.`;
  }

  return {
    demandeId: demande.id,
    etapes,
    progression: { terminees, total, pourcentage: Math.round((terminees / total) * 100), texte: progression },
    termine,
    termineLe,
    annonce,
  };
}

// GET : le guide et sa progression.
export async function obtenirGuide(acteur, demandeId) {
  const db = await lireDb();
  return formaterGuide(trouverDemandeDuGuide(db, acteur, demandeId));
}

// PATCH : marque une étape comme terminée (ou non). Réservé à l'employé (et à l'ADMIN).
export async function marquerEtapeGuide(acteur, { etapeId, terminee = true } = {}, demandeId) {
  if (!["EMPLOYE", "ADMIN"].includes(acteur.role)) {
    throw new ErreurMetier("Seul l'employé peut mettre à jour son guide", 403);
  }
  if (!ETAPES_GUIDE.some((e) => e.id === etapeId)) {
    throw new ErreurMetier(`Étape inconnue : ${etapeId}. Valeurs possibles : ${ETAPES_GUIDE.map((e) => e.id).join(", ")}`);
  }
  if (typeof terminee !== "boolean") {
    throw new ErreurMetier("terminee doit valoir true ou false");
  }

  return modifierDb((db) => {
    const demande = trouverDemandeDuGuide(db, acteur, demandeId);
    const guide = demande.guide;
    const maintenant = new Date().toISOString();

    if (terminee) {
      guide.etapesTerminees[etapeId] ??= maintenant;
    } else {
      delete guide.etapesTerminees[etapeId];
    }

    // Guide entièrement terminé : on le note et on prévient le manager (une seule fois)
    const toutTermine = ETAPES_GUIDE.every((e) => e.id in guide.etapesTerminees);
    if (toutTermine && !guide.termineLe) {
      guide.termineLe = maintenant;
      if (guide.managerPrevenu) return formaterGuide(demande, { etapeId, terminee });
      guide.managerPrevenu = true;
      ajouterNotification(db, {
        destinataireId: demande.managerId,
        demandeId: demande.id,
        type: "GUIDE_TERMINE",
        message: `${demande.collaborateur.prenom} ${demande.collaborateur.nom} a terminé son guide de prise en main`,
      });
    } else if (!toutTermine) {
      guide.termineLe = null;
    }
    return formaterGuide(demande, { etapeId, terminee });
  });
}
