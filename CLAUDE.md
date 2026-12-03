@AGENTS.md

# Projet Nuit de l'Info — Défi FläktGroup : cycle de vie des collaborateurs

Next.js (App Router), **JavaScript** (pas de TypeScript).

## Périmètre du Membre 1 (Backend & Données)

- Le Membre 1 travaille **uniquement sur le backend** : `lib/`, `data/`, `app/api/`.
- **Ne pas modifier les pages ni les composants** (`app/**/page.js`, `layout.js`, composants UI).

## Stockage

- Les données sont stockées dans le fichier **`data/db.json`**.
- Tout accès passe par le module **`lib/db.js`** (lire / écrire). Aucun autre fichier ne lit ou n'écrit `data/db.json` directement.

## Modules backend

- `lib/constantes.js` : rôles, statuts, transitions, droits par statut, durées de conservation
- `lib/db.js` : `lireDb`, `ecrireDb`, `modifierDb` (écritures une par une)
- `lib/auth.js` : `lireActeur(request)` (headers `x-role` / `x-user-id`), `exigerRole`
- `lib/demandes.js` : `creerDemande`, `listerDemandes`, `obtenirDemande`, `changerStatut`, `traiterEcheances`
- `lib/notifications.js`, `lib/utilisateurs.js`, `lib/erreurs.js` (`ErreurMetier`, `reponseErreur`)
- `API.md` : contrat des routes pour le front.

## Données et Git

- `data/db.json` change pendant l'utilisation : il est **ignoré par Git** (`.gitignore`). Ne jamais le commiter.
- `data/db.seed.json` est l'**état de départ versionné**. Tant que `db.json` n'existe pas, `lireDb` lit le seed ; `db.json` est créé à la première écriture.
- `npm run db:reset` : revenir à l'état de départ (supprime `db.json`).
- `npm run db:seed` : régénérer les données de démo (`db.json` + `db.seed.json`) via `scripts/seed.mjs`.

## Rôles

`RH`, `IT`, `MANAGER`, `ADMIN`, `EMPLOYE`

## Statuts

`ENVOYEE`, `EN_COURS`, `EN_PAUSE`, `VALIDEE`, `REFUSEE`, `ACTIF`, `DEPART_PROGRAMME`, `FERME`

## Transitions autorisées

Seules ces transitions sont permises ; toute autre est refusée :

| De                 | Vers               |
| ------------------ | ------------------ |
| `ENVOYEE`          | `EN_COURS`         |
| `EN_COURS`         | `EN_PAUSE`         |
| `EN_PAUSE`         | `EN_COURS`         |
| `EN_COURS`         | `VALIDEE`          |
| `EN_COURS`         | `REFUSEE`          |
| `VALIDEE`          | `ACTIF`            |
| `ACTIF`            | `DEPART_PROGRAMME` |
| `DEPART_PROGRAMME` | `FERME`            |

## Règles métier

- **Pause** (`EN_PAUSE`) et **refus** (`REFUSEE`) exigent un **motif** obligatoire.
- Une pause peut avoir le motif `MATERIEL_INDISPONIBLE` ; dans ce cas elle porte une **`demandeInvestissement`**.
- **Chaque changement de statut est écrit dans l'historique** : acteur, date, ancien statut, nouveau statut, motif.
- **Conservation des données au départ** : `STANDARD` = 30 jours, `LONGUE` = 90 jours.

## Conventions de code

- Code et commentaires **en français**.
