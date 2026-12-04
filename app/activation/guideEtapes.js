// Contenu du guide de prise en main (EX-03) : 5 étapes qui expliquent l'application.
// Les identifiants sont ceux du backend (ETAPES_GUIDE dans lib/constantes.js) ;
// ce fichier ajoute ce que l'écran affiche en plus : détails, zone ciblée et lien.

export const ETAPES_APPLICATION = [
  {
    id: "dashboard",
    titre: "Utiliser le tableau de bord",
    description:
      "Le tableau de bord, en haut de votre espace, résume votre situation en un coup d'œil : état de votre compte, avancement de votre demande, notifications non lues et progression de ce guide.",
    details: [
      { titre: "Des cartes cliquables", texte: "Chaque carte du tableau de bord est un lien : Entrée ouvre la zone correspondante." },
      { titre: "Le menu « Mon espace »", texte: "Sous le bandeau d'accueil, il mène directement à chaque zone : Tab pour passer d'un lien à l'autre, Entrée pour y aller." },
    ],
    zone: "zone-dashboard",
    lien: "Voir le tableau de bord",
  },
  {
    id: "profil",
    titre: "Accéder à son profil",
    description:
      "La zone « Mon profil » rassemble vos informations : nom, identifiant, adresse e-mail, poste, pays, manager et date d'arrivée.",
    details: [
      { titre: "Une information est fausse ?", texte: "Prévenez les RH : ce sont eux qui ont créé votre demande d'arrivée." },
      { titre: "Votre mot de passe", texte: "Il n'est jamais affiché dans l'application : l'IT vous le transmet séparément (voir « Accès sécurisé »)." },
    ],
    zone: "zone-profil",
    lien: "Voir mon profil",
  },
  {
    id: "demandes",
    titre: "Consulter ses demandes",
    description:
      "La zone « Mes demandes » montre où en est votre dossier : Envoyée, En cours, Validée puis Compte actif, avec l'historique de chaque changement.",
    details: [
      { titre: "En pause", texte: "S'il manque du matériel, l'IT met la demande en pause avec un motif et lance une demande d'achat. Le dossier reprend ensuite." },
      { titre: "Historique", texte: "Chaque changement est daté, avec son motif quand il y en a un : rien ne se perd entre les équipes." },
    ],
    zone: "zone-demandes",
    lien: "Voir mes demandes",
  },
  {
    id: "notifications",
    titre: "Consulter les notifications",
    description:
      "La zone « Notifications » liste les messages qui vous concernent : récapitulatif d'activation, changements de statut de votre demande.",
    details: [
      { titre: "Lue ou non lue", texte: "L'état est écrit en toutes lettres, avec une icône, jamais indiqué par la couleur seule." },
      { titre: "Marquer comme lue", texte: "Le bouton met aussi à jour le compteur du tableau de bord." },
    ],
    zone: "zone-notifications",
    lien: "Voir mes notifications",
  },
  {
    id: "fonctionnalites",
    titre: "Découvrir les principales fonctionnalités",
    description:
      "L'application suit votre compte du Jour 1 au Dernier jour : demande des RH, vérification du matériel par l'IT, activation avec récapitulatif, puis départ programmé dans le respect du RGPD.",
    details: [
      { titre: "Accessible à tous", texte: "Tout se fait au clavier (Tab, Entrée, Échap) et les changements sont annoncés aux lecteurs d'écran." },
      { titre: "Au départ", texte: "La fermeture du compte est programmée à une date, avec un rappel à l'IT et au manager 7 jours avant." },
    ],
    zone: "zone-fonctionnalites",
    lien: "Voir les fonctionnalités",
  },
];

// Associe chaque étape renvoyée par le backend (état, date) à son contenu d'écran.
// L'ordre et la progression sont ceux du backend.
export function adapterGuide(guideBackend) {
  const contenus = new Map(ETAPES_APPLICATION.map((c) => [c.id, c]));
  const etapes = guideBackend.etapes.map((etape, i) => ({
    details: [],
    ...contenus.get(etape.id),
    ...etape,
    ordre: i + 1,
    terminee: Boolean(etape.terminee),
    termineeLe: etape.termineeLe ?? null,
  }));
  const terminees = etapes.filter((e) => e.terminee).length;
  const total = etapes.length;
  return {
    etapes,
    progression: { terminees, total, pourcentage: total ? Math.round((terminees / total) * 100) : 0 },
    termine: total > 0 && terminees === total,
    termineLe: guideBackend.termineLe ?? null,
  };
}

export function texteProgression({ terminees, total, pourcentage }) {
  const mot = terminees > 1 ? "étapes terminées" : "étape terminée";
  return `${terminees} ${mot} sur ${total} (${pourcentage} %)`;
}
