// Guide de prise en main du nouvel employé (EX-03).
// Le backend fournit les étapes et enregistre celles que l'employé a terminées.
// La progression est stockée dans demande.guide = { etapesTerminees: { [etapeId]: date }, termineLe }.

import { lireDb, modifierDb } from "./db.js";
import { ErreurMetier } from "./erreurs.js";
import { ETAPES_GUIDE } from "./constantes.js";
import { trouverDemande } from "./demandes.js";
import { ajouterNotification } from "./notifications.js";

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

// Met en forme le guide pour le front : étapes avec leur état, et progression.
function formaterGuide(demande) {
  const { etapesTerminees, termineLe } = demande.guide;
  const etapes = ETAPES_GUIDE.map((etape, index) => ({
    ...etape,
    ordre: index + 1,
    terminee: etape.id in etapesTerminees,
    termineeLe: etapesTerminees[etape.id] ?? null,
  }));
  const terminees = etapes.filter((e) => e.terminee).length;
  return {
    demandeId: demande.id,
    etapes,
    progression: { terminees, total: etapes.length, pourcentage: Math.round((terminees / etapes.length) * 100) },
    termine: terminees === etapes.length,
    termineLe,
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
      if (guide.managerPrevenu) return formaterGuide(demande);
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
    return formaterGuide(demande);
  });
}
