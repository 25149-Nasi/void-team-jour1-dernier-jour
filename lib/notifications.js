// Notifications : création (utilisée par les demandes), lecture et marquage "lue".

import { lireDb, modifierDb, nouvelId } from "./db.js";
import { ErreurMetier } from "./erreurs.js";

// Ajoute une notification dans la base (db déjà chargée, pas d'écriture ici).
// On vise soit une personne précise (destinataireId), soit tout un rôle (destinataireRole).
export function ajouterNotification(db, { destinataireId = null, destinataireRole = null, demandeId, type, message }) {
  const notification = {
    id: nouvelId(),
    destinataireId,
    destinataireRole,
    demandeId,
    type,
    message,
    luePar: [], // ids des utilisateurs qui l'ont lue (une notification de rôle est partagée)
    creeLe: new Date().toISOString(),
  };
  db.notifications.push(notification);
  return notification;
}

// Une notification concerne-t-elle cet acteur ?
function estDestinataire(notification, acteur) {
  return notification.destinataireId === acteur.id || notification.destinataireRole === acteur.role;
}

// Version renvoyée au front : `lue` est calculé pour l'acteur courant.
function pourActeur(notification, acteur) {
  const { luePar, ...reste } = notification;
  return { ...reste, lue: luePar.includes(acteur.id) };
}

// Liste les notifications de l'acteur, les plus récentes d'abord.
export async function listerNotifications(acteur) {
  const db = await lireDb();
  return db.notifications
    .filter((n) => estDestinataire(n, acteur))
    .sort((a, b) => b.creeLe.localeCompare(a.creeLe))
    .map((n) => pourActeur(n, acteur));
}

// Marque une notification comme lue par l'acteur.
export async function marquerNotificationLue(notificationId, acteur) {
  return modifierDb((db) => {
    const notification = db.notifications.find((n) => n.id === notificationId);
    if (!notification || !estDestinataire(notification, acteur)) {
      throw new ErreurMetier("Notification introuvable", 404);
    }
    if (!notification.luePar.includes(acteur.id)) notification.luePar.push(acteur.id);
    return pourActeur(notification, acteur);
  });
}
