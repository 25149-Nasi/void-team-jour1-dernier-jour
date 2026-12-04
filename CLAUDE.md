@AGENTS.md

# Projet Nuit de l'Info — Défi FläktGroup : cycle de vie des collaborateurs

Next.js (App Router), **JavaScript** (pas de TypeScript).

Référence du projet : docs/cahier-des-charges.md — toujours vérifier que le travail respecte EX-01 à EX-06.

## Périmètre du Membre 1 (Backend & Données)

- Le Membre 1 travaille **uniquement sur le backend** : `lib/`, `data/`, `app/api/`.
- **Ne pas modifier les pages ni les composants** (`app/**/page.js`, `layout.js`, composants UI).

## Stockage

- Tout accès passe par le module **`lib/db.js`** (lire / écrire). Aucun autre fichier ne lit ou n'écrit les données directement.
- **Vercel** (fichiers en lecture seule) : si `KV_REST_API_URL` / `KV_REST_API_TOKEN` ou `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` existent, toute la base est dans **Upstash Redis** (`@upstash/redis`), clé `flakt:db`. Une clé vide est initialisée avec `data/db.seed.json`. Un verrou Redis (`flakt:db:verrou`) sérialise les écritures entre instances.
- **Local** : sinon, fichier **`data/db.json`**.
- `POST /api/admin/reset` (ADMIN) remet les données de départ dans les deux modes (démo jury).

## Modules backend

- `lib/constantes.js` : rôles, statuts, transitions, droits par statut, durées de conservation
- `lib/db.js` : `lireDb`, `ecrireDb`, `modifierDb` (écritures une par une), `reinitialiserDb`, `modeStockage`
- `lib/auth.js` : `lireActeur(request)` (headers `x-role` / `x-user-id`), `exigerRole`
- `lib/demandes.js` : `creerDemande`, `listerDemandes`, `obtenirDemande`, `verifierMateriel`, `changerStatut`, `listerBoitesMail`, `traiterEcheances`, `simulerRappelJ7`
- `lib/guide.js` : `obtenirGuide`, `marquerEtapeGuide`
- `lib/presentation.js` : textes d'accessibilité (EX-05) `libelleStatut` et `annonce` (aria-live), calculés à chaque réponse et **jamais stockés**. Toute fonction qui renvoie une demande passe par `presenterDemande(demande, acteur)`.
- `lib/notifications.js`, `lib/utilisateurs.js`, `lib/erreurs.js` (`ErreurMetier`, `reponseErreur`)
- `lib/api.js` : `routeApi(handler, { roles })` enveloppe chaque route (vérifie l'acteur, attend `params`, renvoie `{ erreur }` en cas d'erreur, relance les signaux internes de Next.js avec `unstable_rethrow`) et `lireCorps(request)`
- `app/api/**/route.js` : routes fines qui appellent `lib/`. Toute nouvelle route passe par `routeApi`.
- **Mode Démo (Membre 4)** : `lib/store.jsx` (`useDemo()`) lit et écrit via les routes `/api` (client `lib/clientApi.js`, repris du Membre 2). La traduction format écran ↔ format API est dans `lib/adaptateurApi.js`. Si l'API ne répond pas (réseau ou 5xx), bascule en données locales (`lib/demoData.js`) avec les mêmes règles de transition et l'indicateur « Mode démo hors ligne ». Les écrans utilisent le format de `lib/constants.js` (statuts minuscules ; `validee` = VALIDEE ou ACTIF, voir `statutApi`). Ne pas changer l'interface de `useDemo()`. `npm run test:adaptateur` (serveur lancé) teste l'adaptateur.
- `API.md` : contrat des routes pour le front. À tenir à jour à chaque changement de route.
- `npm run test:api` (serveur lancé) : teste toutes les routes via `scripts/tester-api.mjs`.
- `cacheComponents` est activé : les routes GET restent dynamiques car elles lisent les headers. Ne jamais attraper une erreur dans une route sans `unstable_rethrow`.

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
- **Formulaire RH** (EX-01) : nom, prénom, email, poste, **pays**, manager, date d'arrivée, **besoinMateriel** (liste d'articles `ORDINATEUR`, `ECRAN`, `TELEPHONE`, `BADGE`…).
- **Matériel** : l'IT vérifie chaque article (`DISPONIBLE` / `INDISPONIBLE`). Pause `MATERIEL_INDISPONIBLE` seulement si un article est indisponible, avec `demandeInvestissement` booléen. `VALIDEE` impossible tant que tout le matériel n'est pas `DISPONIBLE`.
- **Récapitulatif** (EX-03) : objet `recapitulatif` dans la demande (identifiant, accès accordés, prochaines étapes), notifié au manager, aux RH et à l'employé.
- **Guide de prise en main** (EX-03) : étapes dans `ETAPES_GUIDE`, progression dans `demande.guide` (routes `GET`/`PATCH /api/guide`). La page est faite par le Membre 3.
- **Boîte mail au départ** (EX-04) : `suiviPar` (manager par défaut ou adresse de redirection), `dureeSuiviBoiteMail` (30 jours par défaut, au plus la conservation), `etatBoiteMail` `ACTIVE` → `SUIVIE` (à la fermeture) → `FERMEE` (fin du suivi). Visible par l'IT et le manager (`GET /api/boites-mail`).

## Conventions de code

- Code et commentaires **en français**.
