// Contenu du guide de prise en main (EX-03) : 5 étapes qui expliquent l'application.
// Chaque étape mène à une vraie zone de la page (attribut `zone`).
//
// La progression est enregistrée par le backend (PATCH /api/guide), qui ne connaît
// que ses propres identifiants d'étapes (ETAPES_GUIDE dans lib/constantes.js, Membre 1).
// Tant que le backend n'a pas repris ces 5 identifiants, chaque étape est enregistrée
// sous l'identifiant correspondant de l'ancien guide (`ancienId`).
// Dès que le backend renverra « dashboard », « profil »… ces identifiants seront utilisés
// directement et `ancienId` ne servira plus.

export const ETAPES_APPLICATION = [
  {
    id: "dashboard",
    ancienId: "premiere-connexion",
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
    ancienId: "securite",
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
    ancienId: "messagerie",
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
    ancienId: "materiel",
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
    ancienId: "espace",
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

// Transforme le guide renvoyé par le backend en guide à 5 étapes.
// `extras` : étapes du backend qui ne font pas partie de ce guide (ex. « manager » de l'ancien guide).
export function adapterGuide(guideBackend) {
  const parId = new Map(guideBackend.etapes.map((e) => [e.id, e]));
  const etapes = ETAPES_APPLICATION.map((contenu, i) => {
    const etapeBackend = parId.get(contenu.id) ?? parId.get(contenu.ancienId);
    return {
      ...contenu,
      ordre: i + 1,
      idBackend: etapeBackend?.id ?? contenu.id,
      terminee: Boolean(etapeBackend?.terminee),
      termineeLe: etapeBackend?.termineeLe ?? null,
    };
  });
  const utilises = new Set(etapes.map((e) => e.idBackend));
  const extras = guideBackend.etapes.filter((e) => !utilises.has(e.id));
  const terminees = etapes.filter((e) => e.terminee).length;
  const total = etapes.length;
  return {
    etapes,
    extras,
    progression: { terminees, total, pourcentage: Math.round((terminees / total) * 100) },
    termine: terminees === total,
    termineLe: guideBackend.termineLe ?? null,
  };
}

export function texteProgression({ terminees, total, pourcentage }) {
  const mot = terminees > 1 ? "étapes terminées" : "étape terminée";
  return `${terminees} ${mot} sur ${total} (${pourcentage} %)`;
}
