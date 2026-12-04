# API — Cycle de vie des collaborateurs (pour les Membres 2 et 3)

Toutes les routes sont sous `/api`, en JSON. Référence fonctionnelle : `docs/cahier-des-charges.md` (EX-01 à EX-06).

## Conventions

### Headers obligatoires (pas de vrai login)

Chaque requête doit envoyer :

```
x-role: RH | IT | MANAGER | ADMIN | EMPLOYE
x-user-id: <id de l'utilisateur>
Content-Type: application/json   (pour POST / PATCH)
```

Le backend vérifie que l'utilisateur existe, qu'il est actif et que son rôle correspond à `x-role`.

### Stockage des données

| Où                     | Stockage                                                     | Revenir aux données de départ          |
| ---------------------- | ------------------------------------------------------------ | -------------------------------------- |
| **Vercel**             | Upstash Redis, clé `flakt:db`. Actif si `KV_REST_API_URL` / `KV_REST_API_TOKEN` ou `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` existent | `POST /api/admin/reset` (ADMIN)        |
| **Local** (`npm run dev`) | Fichier `data/db.json`, non versionné                      | `npm run db:reset` ou `POST /api/admin/reset` |

Dans les deux cas, les données de départ viennent de `data/db.seed.json` (versionné). Une clé Redis vide est remplie automatiquement avec ce fichier.

### Comptes de démo

| x-user-id    | x-role   | Personne                                                |
| ------------ | -------- | ------------------------------------------------------- |
| `u-rh`       | RH       | Sophie Martin                                           |
| `u-it`       | IT       | Karim Benali                                            |
| `u-manager`  | MANAGER  | Julie Durand (équipe : Emma, Nicolas, Léa, Lucas)       |
| `u-manager2` | MANAGER  | Thomas Leroy (équipe : Chloé)                           |
| `u-admin`    | ADMIN    | Alex Admin                                              |
| `u-employe`  | EMPLOYE  | Lucas Petit (ACTIF, récapitulatif, guide commencé 2/5)  |

Demandes de démo : Emma (ENVOYEE), Nicolas (EN_PAUSE, ordinateur indisponible, demande d'achat), Chloé (REFUSEE), Léa (DEPART_PROGRAMME, boîte mail suivie par le manager), Lucas (ACTIF).

### Erreurs

Toujours `{ "erreur": "message lisible en français" }`, avec :

| Code | Signification                                                        |
| ---- | -------------------------------------------------------------------- |
| 400  | Donnée manquante ou invalide (ex. motif absent, pays manquant)        |
| 401  | Headers absents, rôle inconnu ou utilisateur inconnu                 |
| 403  | Rôle non autorisé pour cette action, ou compte désactivé             |
| 404  | Introuvable (ou non visible pour ce rôle)                            |
| 409  | Action impossible dans l'état actuel (transition interdite, matériel non prêt, guide pas encore disponible…) |

```json
{ "erreur": "Impossible de valider : matériel non prêt — Ordinateur portable (INDISPONIBLE)" }
```

### Qui voit quelles demandes

| Rôle            | Demandes visibles                                         |
| --------------- | --------------------------------------------------------- |
| RH, IT, ADMIN   | Toutes                                                    |
| MANAGER         | Celles de son équipe (`managerId` = son id)               |
| EMPLOYE         | Uniquement la sienne (visible une fois son compte activé) |

### Accessibilité : libellés et annonces (pour le Membre 3, EX-05)

Ces champs sont **calculés à chaque réponse et jamais stockés**. Ils suivent donc toujours le vrai statut.

| Où                                   | Champ                    | Exemple                                                                 |
| ------------------------------------ | ------------------------ | ----------------------------------------------------------------------- |
| Chaque **Demande**                   | `libelleStatut`          | `"En pause"`, `"Validée"`, `"Compte actif"`                              |
| Chaque **Demande**                   | `annonce`                | `"Votre demande est en pause : matériel indisponible, une demande d'achat est lancée."` |
| Chaque entrée d'**historique**       | `libelleAncienStatut`, `libelleNouveauStatut` | `null` → `"Envoyée"`, `"En cours"` → `"En pause"`        |
| Chaque **boîte mail** (`/api/boites-mail`) | `libelleStatut`, `libelleEtatBoiteMail`, `annonce` | `"Suivie"`, `"La boîte mail de Léa Fontaine est suivie par Julie Durand jusqu'au 6 février 2027."` |
| Chaque **étape du guide**            | `libelle`                | `"Étape 2 sur 5 : Accéder à son profil"`                                 |
| Chaque **étape du guide**            | `annonce`                | `"Étape terminée : Sécuriser son compte."` (`null` si pas terminée)      |
| Le **guide**                         | `annonce`, `progression.texte` | `"Étape « Accéder à son profil » terminée. 3 étapes terminées sur 5."` |

**L'annonce s'adapte à la personne qui lit :**
- l'employé lit « Votre compte… » et « Votre demande… » ;
- le RH qui a créé la demande lit « Votre demande… » ;
- les autres (IT, manager, admin) lisent « La demande de Léa Fontaine… ».

Les dates sont écrites en toutes lettres (« 8 décembre 2026 »), pour être bien lues par les lecteurs d'écran.

| Statut             | `libelleStatut`    | `annonce` (vue par l'IT)                                                        |
| ------------------ | ------------------ | ------------------------------------------------------------------------------- |
| `ENVOYEE`          | Envoyée            | La demande de X a été envoyée et attend sa prise en charge par l'IT.            |
| `EN_COURS`         | En cours           | La demande de X est en cours de traitement par l'IT.                            |
| `EN_PAUSE`         | En pause           | La demande de X est en pause : matériel indisponible, une demande d'achat est lancée. |
| `VALIDEE`          | Validée            | La demande de X est validée : le compte va être activé.                         |
| `REFUSEE`          | Refusée            | La demande de X est refusée : Poste non budgété.                                |
| `ACTIF`            | Compte actif       | Le compte de X est actif. Identifiant : x.y.                                    |
| `DEPART_PROGRAMME` | Départ programmé   | Le compte de X sera fermé le 8 décembre 2026.                                   |
| `FERME`            | Compte fermé       | Le compte de X est fermé. (+ « Les données personnelles ont été supprimées. » après anonymisation) |

**Conseils d'usage :**
- Mettre `annonce` dans une zone `<p aria-live="polite">` après chaque action ou rafraîchissement.
- Afficher `libelleStatut` avec une icône, jamais la couleur seule (EX-05).

---

## Récapitulatif des routes

| Méthode | Route                            | Rôles autorisés                          | Exigence |
| ------- | -------------------------------- | ---------------------------------------- | -------- |
| GET     | `/api/moi`                       | Tous                                     | —        |
| GET     | `/api/utilisateurs`              | RH, IT, ADMIN                            | EX-01    |
| GET     | `/api/demandes`                  | Tous (filtré selon le rôle)              | EX-02    |
| POST    | `/api/demandes`                  | RH, ADMIN                                | EX-01    |
| GET     | `/api/demandes/[id]`             | Tous (si la demande est visible)         | EX-02    |
| PATCH   | `/api/demandes/[id]/materiel`    | IT, ADMIN                                | EX-01    |
| POST    | `/api/demandes/[id]/statut`      | Selon la transition (voir tableau)       | EX-01…04 |
| GET     | `/api/guide`                     | EMPLOYE (le sien) ; autres avec `?demandeId=` | EX-03 |
| PATCH   | `/api/guide`                     | EMPLOYE (le sien), ADMIN avec `?demandeId=` | EX-03 |
| GET     | `/api/boites-mail`               | IT, MANAGER (son équipe), ADMIN          | EX-04    |
| GET     | `/api/notifications`             | Tous                                     | EX-03/04 |
| PATCH   | `/api/notifications/[id]`        | Tous (destinataire de la notification)   | —        |
| GET     | `/api/historique`                | ADMIN                                    | EX-02    |
| POST    | `/api/taches/echeances`          | ADMIN                                    | EX-04    |
| POST    | `/api/simuler/rappel-j7`         | ADMIN (démo jury)                        | EX-04    |
| POST    | `/api/admin/reset`               | ADMIN (démo jury)                        | —        |

---

## Statuts et transitions

```
ENVOYEE → EN_COURS ⇄ EN_PAUSE
             ├→ VALIDEE → ACTIF → DEPART_PROGRAMME → FERME
             └→ REFUSEE
```

| Transition                   | Rôles autorisés                        | Corps / conditions                                  |
| ---------------------------- | -------------------------------------- | --------------------------------------------------- |
| ENVOYEE → EN_COURS           | IT, ADMIN                              | —                                                   |
| EN_COURS → EN_PAUSE          | IT, ADMIN                              | `motif` obligatoire. Si `MATERIEL_INDISPONIBLE` : au moins un article vérifié INDISPONIBLE, `demandeInvestissement` (booléen, `true` par défaut) |
| EN_PAUSE → EN_COURS          | IT, ADMIN                              | —                                                   |
| EN_COURS → VALIDEE           | IT, ADMIN                              | **Tout le matériel doit être vérifié DISPONIBLE**   |
| EN_COURS → REFUSEE           | IT, ADMIN                              | `motif` obligatoire                                 |
| VALIDEE → ACTIF              | IT, ADMIN                              | `accesAccordes` facultatif (crée le compte, le récapitulatif et le guide) |
| ACTIF → DEPART_PROGRAMME     | RH, MANAGER (son équipe), ADMIN        | `dateFermeture` ; facultatifs : `conservation`, `suiviPar`, `dureeSuiviBoiteMail` |
| DEPART_PROGRAMME → FERME     | IT, ADMIN, ou automatique à la date    | —                                                   |

---

## L'objet Demande

```json
{
  "id": "1b7c…",
  "collaborateur": {
    "nom": "Garcia",
    "prenom": "Nicolas",
    "email": "nicolas.garcia@flakt.example",
    "poste": "Technicien CVC",
    "service": "Maintenance",
    "pays": "France"
  },
  "besoinMateriel": [
    { "id": "a1", "type": "ORDINATEUR", "libelle": "Ordinateur portable", "precision": "", "quantite": 1, "disponibilite": "INDISPONIBLE", "verifiePar": "u-it", "verifieLe": "2026-12-03T10:10:00.000Z" },
    { "id": "a2", "type": "TELEPHONE", "libelle": "Téléphone", "precision": "", "quantite": 1, "disponibilite": "DISPONIBLE", "verifiePar": "u-it", "verifieLe": "2026-12-03T10:10:00.000Z" },
    { "id": "a3", "type": "BADGE", "libelle": "Badge d'accès", "precision": "", "quantite": 1, "disponibilite": "A_VERIFIER", "verifiePar": null, "verifieLe": null }
  ],
  "utilisateurId": null,
  "demandeurId": "u-rh",
  "managerId": "u-manager",
  "dateArrivee": "2026-12-10",
  "statut": "EN_PAUSE",
  "libelleStatut": "En pause",
  "annonce": "La demande de Nicolas Garcia est en pause : matériel indisponible, une demande d'achat est lancée.",
  "pause": {
    "motif": "MATERIEL_INDISPONIBLE",
    "depuis": "2026-12-03T10:15:00.000Z",
    "demandeInvestissement": true,
    "articlesIndisponibles": [{ "id": "a1", "type": "ORDINATEUR", "libelle": "Ordinateur portable", "quantite": 1 }]
  },
  "motifRefus": null,
  "recapitulatif": null,
  "guide": null,
  "depart": null,
  "anonymise": false,
  "creeLe": "2026-12-03T10:00:00.000Z",
  "modifieLe": "2026-12-03T10:15:00.000Z"
}
```

- **`besoinMateriel[].disponibilite`** : `A_VERIFIER` (à la création), puis `DISPONIBLE` ou `INDISPONIBLE` (vérifié par l'IT).
- **Types de matériel** : `ORDINATEUR`, `ECRAN`, `TELEPHONE`, `BADGE`, `CLAVIER_SOURIS`, `CASQUE`, `AUTRE` (avec `precision`).

Après l'activation, **`recapitulatif`** (EX-03) :

```json
"recapitulatif": {
  "genereLe": "2026-12-03T11:00:00.000Z",
  "identifiant": "lucas.petit",
  "email": "lucas.petit@flakt.example",
  "poste": "Développeur",
  "service": "Informatique",
  "pays": "Maroc",
  "dateArrivee": "2026-12-03",
  "manager": { "id": "u-manager", "prenom": "Julie", "nom": "Durand" },
  "accesAccordes": ["Session Windows", "Messagerie Outlook", "Microsoft Teams", "Intranet FläktGroup"],
  "materielRemis": ["1 × Ordinateur portable", "1 × Écran", "1 × Casque"],
  "prochainesEtapes": [
    "Première connexion le 2026-12-03 avec l'identifiant lucas.petit",
    "Changer le mot de passe temporaire dès la première connexion",
    "Récupérer le matériel auprès de l'IT : 1 × Ordinateur portable, 1 × Écran, 1 × Casque",
    "Rencontrer son manager : Julie Durand",
    "Suivre le guide de prise en main dans son espace"
  ],
  "envoyeA": ["MANAGER", "RH", "EMPLOYE"]
}
```

Après la programmation du départ, **`depart`** (EX-04) :

```json
"depart": {
  "dateFermeture": "2026-12-08",
  "conservation": "LONGUE",
  "dureeConservationJours": 90,
  "dateSuppressionPrevue": "2027-03-08",
  "programmePar": "u-manager",
  "rappelEnvoye": false,
  "compteDesactiveLe": null,
  "suiviPar": { "type": "MANAGER", "utilisateurId": "u-manager", "libelle": "Julie Durand" },
  "dureeSuiviBoiteMail": 60,
  "suiviBoiteMailJusquau": "2027-02-06",
  "etatBoiteMail": "ACTIVE"
}
```

- **`suiviPar`** : `{ "type": "MANAGER", "utilisateurId", "libelle" }` ou `{ "type": "REDIRECTION", "adresse", "libelle" }`.
- **`etatBoiteMail`** : `ACTIVE` (avant la fermeture) → `SUIVIE` (compte désactivé, mails suivis) → `FERMEE` (fin du suivi).

---

## Détail des routes

### `GET /api/moi`

Renvoie l'utilisateur courant.

```json
{ "id": "u-manager", "nom": "Durand", "prenom": "Julie", "email": "julie.durand@flakt.example", "identifiant": "julie.durand", "role": "MANAGER", "managerId": null, "actif": true }
```

### `GET /api/utilisateurs?role=MANAGER`

**Rôles :** RH, IT, ADMIN. Paramètre `role` facultatif (liste déroulante des managers dans le formulaire RH).

```json
[
  { "id": "u-manager", "nom": "Durand", "prenom": "Julie", "email": "julie.durand@flakt.example", "identifiant": "julie.durand", "role": "MANAGER", "managerId": null, "actif": true },
  { "id": "u-manager2", "nom": "Leroy", "prenom": "Thomas", "email": "thomas.leroy@flakt.example", "identifiant": "thomas.leroy", "role": "MANAGER", "managerId": null, "actif": true }
]
```

### `GET /api/demandes?statut=EN_COURS`

**Rôles :** tous (chacun ne reçoit que ce qu'il peut voir). Triées de la plus récente à la plus ancienne. Renvoie un tableau d'objets **Demande**.

| Paramètre          | Effet                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------- |
| `statut`           | Facultatif : ne garde que ce statut.                                                     |
| `avecHistorique=1` | Facultatif : ajoute `historique` à chaque demande, au même format que `GET /api/demandes/[id]`. Évite un appel par demande (utilisé par le Mode Démo). |

### `POST /api/demandes` — formulaire RH (EX-01)

**Rôles :** RH, ADMIN. Crée une demande au statut `ENVOYEE`.

```json
{
  "collaborateur": {
    "nom": "Moreau",
    "prenom": "Emma",
    "email": "emma.moreau@flakt.example",
    "poste": "Ingénieure R&D",
    "service": "Recherche",
    "pays": "Suède"
  },
  "managerId": "u-manager",
  "dateArrivee": "2026-12-17",
  "besoinMateriel": [
    "ORDINATEUR",
    { "type": "ECRAN", "quantite": 2 },
    { "type": "AUTRE", "precision": "Station d'accueil" }
  ]
}
```

- **Obligatoires** : `nom`, `prenom`, `email`, `poste`, `pays`, `managerId` (MANAGER actif), `dateArrivee` (`AAAA-MM-JJ`), `besoinMateriel` (liste, éventuellement vide `[]`).
- **Un article** est soit une chaîne (`"BADGE"`), soit `{ "type", "quantite" (1 par défaut), "precision" (obligatoire pour AUTRE) }`.
- **`service`** est facultatif.

Réponse `201` : la **Demande** créée. Les articles ont les ids `a1`, `a2`… et sont `A_VERIFIER`.

### `GET /api/demandes/[id]`

**Rôles :** tous, si la demande est visible (sinon `404`). Renvoie la demande **avec son historique** (du plus ancien au plus récent), pour la frise de suivi (EX-02).

```json
{
  "id": "1b7c…",
  "statut": "EN_PAUSE",
  "…": "autres champs de la Demande",
  "historique": [
    { "id": "h1", "demandeId": "1b7c…", "acteurId": "u-rh", "date": "2026-12-03T10:00:00.000Z", "ancienStatut": null, "nouveauStatut": "ENVOYEE", "motif": null, "demandeInvestissement": null, "articlesIndisponibles": null },
    { "id": "h2", "demandeId": "1b7c…", "acteurId": "u-it", "date": "2026-12-03T10:05:00.000Z", "ancienStatut": "ENVOYEE", "nouveauStatut": "EN_COURS", "motif": null, "demandeInvestissement": null, "articlesIndisponibles": null },
    { "id": "h3", "demandeId": "1b7c…", "acteurId": "u-it", "date": "2026-12-03T10:15:00.000Z", "ancienStatut": "EN_COURS", "nouveauStatut": "EN_PAUSE", "motif": "MATERIEL_INDISPONIBLE", "demandeInvestissement": true,
      "articlesIndisponibles": [{ "id": "a1", "type": "ORDINATEUR", "libelle": "Ordinateur portable", "quantite": 1 }] }
  ]
}
```

`acteurId` vaut `"systeme"` pour les fermetures automatiques.

### `PATCH /api/demandes/[id]/materiel` — vérification du matériel (EX-01)

**Rôles :** IT, ADMIN. Possible quand la demande est `EN_COURS` ou `EN_PAUSE` (par exemple quand le matériel commandé arrive). Sinon `409`.

```json
{
  "articles": [
    { "id": "a1", "disponibilite": "INDISPONIBLE" },
    { "id": "a2", "disponibilite": "DISPONIBLE" }
  ]
}
```

Réponse : la **Demande** mise à jour. `404` si un id d'article n'existe pas.

**Parcours type :**
1. L'IT prend en charge la demande (`EN_COURS`).
2. Il vérifie chaque article.
3. Si un article manque : pause `MATERIEL_INDISPONIBLE` avec `demandeInvestissement: true`.
4. Quand le matériel arrive : l'article passe `DISPONIBLE`, puis reprise (`EN_COURS`), puis `VALIDEE`.

### `POST /api/demandes/[id]/statut`

Change le statut. Les droits dépendent de la transition (voir le tableau plus haut).

**Prise en charge / reprise / validation / fermeture** (IT) :

```json
{ "nouveauStatut": "EN_COURS" }
```

**Pause avec un motif libre** (IT) :

```json
{ "nouveauStatut": "EN_PAUSE", "motif": "En attente du contrat signé" }
```

**Pause pour matériel indisponible** (IT). Il faut au moins un article vérifié `INDISPONIBLE`. Les articles concernés sont recopiés dans `pause.articlesIndisponibles`. Avec `demandeInvestissement: true` (valeur par défaut), les ADMIN reçoivent une notification `DEMANDE_INVESTISSEMENT` :

```json
{ "nouveauStatut": "EN_PAUSE", "motif": "MATERIEL_INDISPONIBLE", "demandeInvestissement": true }
```

**Refus** (IT) :

```json
{ "nouveauStatut": "REFUSEE", "motif": "Poste non budgété" }
```

**Activation** (IT). `accesAccordes` est facultatif ; sans lui, on prend les accès par défaut (Session Windows, Messagerie Outlook, Microsoft Teams, Intranet FläktGroup) :

```json
{ "nouveauStatut": "ACTIF", "accesAccordes": ["Session Windows", "Messagerie Outlook", "VPN"] }
```

Effets de l'activation :
- le compte EMPLOYE est créé (identifiant `prenom.nom`) ;
- l'objet `recapitulatif` est rempli ;
- le guide est créé ;
- une notification `RECAPITULATIF` est envoyée **au manager, aux RH (tout le rôle) et à l'employé**.

**Programmer un départ** (RH, MANAGER de l'équipe, ADMIN) :

```json
{
  "nouveauStatut": "DEPART_PROGRAMME",
  "dateFermeture": "2026-12-31",
  "conservation": "STANDARD",
  "suiviPar": "MANAGER",
  "dureeSuiviBoiteMail": 30
}
```

| Champ                 | Obligatoire | Valeurs                                                                 |
| --------------------- | ----------- | ----------------------------------------------------------------------- |
| `dateFermeture`       | oui         | `AAAA-MM-JJ`, aujourd'hui ou plus tard                                  |
| `conservation`        | non         | `STANDARD` (30 j, par défaut) ou `LONGUE` (90 j)                        |
| `suiviPar`            | non         | `"MANAGER"` (par défaut) ou une adresse email de redirection            |
| `dureeSuiviBoiteMail` | non         | nombre de jours après la fermeture, 30 par défaut, au plus la durée de conservation |

Réponse `200` : la demande mise à jour et l'entrée d'historique créée :

```json
{
  "demande": { "id": "1b7c…", "statut": "DEPART_PROGRAMME", "depart": { "…": "…" } },
  "historique": { "id": "h9", "demandeId": "1b7c…", "acteurId": "u-manager", "date": "…", "ancienStatut": "ACTIF", "nouveauStatut": "DEPART_PROGRAMME", "motif": null, "demandeInvestissement": null, "articlesIndisponibles": null }
}
```

À la fermeture (FERME) :
- le compte est désactivé et `etatBoiteMail` passe à `SUIVIE` ;
- si le manager suit la boîte, il reçoit une notification `SUIVI_BOITE_MAIL` ;
- s'il y a une redirection, c'est l'IT qui la reçoit.

### `GET /api/guide` — guide de prise en main (EX-03, page du Membre 3)

**Rôles :**
- **EMPLOYE** : reçoit son propre guide, sans paramètre.
- **Autres rôles** : ajouter `?demandeId=…`, si la demande est visible. Le manager peut ainsi suivre la progression d'un membre de son équipe.

`409` si le compte n'est pas encore activé.

```json
{
  "demandeId": "1b7c…",
  "etapes": [
    { "id": "dashboard", "titre": "Utiliser le tableau de bord", "description": "Le tableau de bord, en haut de votre espace, résume votre situation…", "ordre": 1,
      "libelle": "Étape 1 sur 5 : Utiliser le tableau de bord", "terminee": true, "termineeLe": "2026-12-03T11:05:00.000Z", "annonce": "Étape terminée : Utiliser le tableau de bord." },
    { "id": "profil", "titre": "Accéder à son profil", "description": "La zone « Mon profil » rassemble vos informations…", "ordre": 2,
      "libelle": "Étape 2 sur 5 : Accéder à son profil", "terminee": false, "termineeLe": null, "annonce": null }
  ],
  "progression": { "terminees": 1, "total": 5, "pourcentage": 20, "texte": "1 étape terminée sur 5" },
  "termine": false,
  "termineLe": null,
  "annonce": "Guide de prise en main : 1 étape terminée sur 5."
}
```

Valeurs de l'**`annonce` du guide** :

| Situation                          | `annonce`                                                         |
| ---------------------------------- | ----------------------------------------------------------------- |
| `GET`                              | « Guide de prise en main : 2 étapes terminées sur 5. »            |
| `PATCH`, étape terminée            | « Étape « Accéder à son profil » terminée. 3 étapes terminées sur 5. » |
| `PATCH`, étape décochée            | « Étape « Accéder à son profil » marquée comme non terminée. 2 étapes terminées sur 5. » |
| Toutes les étapes terminées        | « Bravo, vous avez terminé votre guide de prise en main ! »       |

Les **5 étapes**, dans cet ordre (`ETAPES_GUIDE` dans `lib/constantes.js`, mêmes ids que la page du Membre 3) :

| `ordre` | `id`              | `titre`                                    |
| ------- | ----------------- | ------------------------------------------ |
| 1       | `dashboard`       | Utiliser le tableau de bord                |
| 2       | `profil`          | Accéder à son profil                       |
| 3       | `demandes`        | Consulter ses demandes                     |
| 4       | `notifications`   | Consulter les notifications                |
| 5       | `fonctionnalites` | Découvrir les principales fonctionnalités  |

Chaque étape terminée compte pour 20 % : la progression va de 0/5 (0 %) à 5/5 (100 %). Les anciens ids (`premiere-connexion`, `securite`…) sont refusés (`400`).

### `PATCH /api/guide`

**Rôles :** EMPLOYE (son guide). ADMIN avec `?demandeId=…`. Les autres rôles reçoivent `403`.

```json
{ "etapeId": "profil", "terminee": true }
```

- `terminee` vaut `true` par défaut ; `false` décoche l'étape.
- Réponse : le guide mis à jour, au même format que `GET`.
- Quand les 5 étapes sont terminées (5/5, 100 %), `termine` passe à `true` et le manager reçoit une notification `GUIDE_TERMINE` (une seule fois, même si l'employé décoche puis recoche une étape).

### `GET /api/boites-mail` — suivi des boîtes mail (EX-04)

**Rôles :** IT et ADMIN (tous les départs), MANAGER (son équipe). Triées par date de fermeture.

```json
[
  {
    "demandeId": "1b7c…",
    "collaborateur": { "nom": "Fontaine", "prenom": "Léa", "email": "lea.fontaine@flakt.example" },
    "statut": "DEPART_PROGRAMME",
    "libelleStatut": "Départ programmé",
    "dateFermeture": "2026-12-08",
    "suiviPar": { "type": "MANAGER", "utilisateurId": "u-manager", "libelle": "Julie Durand" },
    "dureeSuiviBoiteMail": 60,
    "suiviBoiteMailJusquau": "2027-02-06",
    "etatBoiteMail": "ACTIVE",
    "libelleEtatBoiteMail": "Active",
    "annonce": "La boîte mail de Léa Fontaine reste active jusqu'à la fermeture du 8 décembre 2026, puis sera suivie par Julie Durand."
  }
]
```

### `GET /api/notifications`

**Rôles :** tous. Notifications adressées à l'utilisateur, ou à tout son rôle. Les plus récentes d'abord.

```json
[
  {
    "id": "n1",
    "destinataireId": null,
    "destinataireRole": "IT",
    "demandeId": "1b7c…",
    "type": "RAPPEL_FERMETURE",
    "message": "Rappel : fermeture du compte de Léa Fontaine le 2026-12-08",
    "creeLe": "2026-12-03T12:00:00.000Z",
    "lue": false
  }
]
```

| `type`                   | Quand                                             | Destinataires                       |
| ------------------------ | ------------------------------------------------- | ----------------------------------- |
| `NOUVELLE_DEMANDE`       | Création d'une demande                            | IT, manager                         |
| `CHANGEMENT_STATUT`      | Chaque changement de statut                       | Demandeur, manager, employé         |
| `DEMANDE_INVESTISSEMENT` | Pause matériel avec demande d'achat               | ADMIN                               |
| `RECAPITULATIF`          | Activation du compte                              | Manager, RH, employé                |
| `RAPPEL_FERMETURE`       | 7 jours avant la fermeture                        | IT, manager                         |
| `SUIVI_BOITE_MAIL`       | Fermeture du compte                               | Manager (suivi) ou IT (redirection) |
| `BOITE_MAIL_FERMEE`      | Fin du suivi de la boîte mail                     | IT, manager                         |
| `GUIDE_TERMINE`          | L'employé a terminé son guide                     | Manager                             |

### `PATCH /api/notifications/[id]`

**Rôles :** tous (il faut être le destinataire). Marque la notification comme lue **pour l'utilisateur courant**.

```json
{ "lue": true }
```

### `GET /api/historique`

**Rôles :** ADMIN. Journal global de tous les changements de statut, du plus récent au plus ancien.

### `POST /api/taches/echeances`

**Rôles :** ADMIN. Traite les échéances :

- **rappel** à l'IT et au manager 7 jours avant la fermeture ;
- **fermeture** des comptes à la date prévue (boîte mail → `SUIVIE`) ;
- **fin du suivi** de la boîte mail à `suiviBoiteMailJusquau` (→ `FERMEE`) ;
- **anonymisation** à `dateSuppressionPrevue` : nom, email et identifiant (récapitulatif compris) deviennent `"Utilisateur supprimé"`, l'historique des statuts est conservé.

Le traitement est aussi lancé **automatiquement** à chaque `GET /api/demandes`, `GET /api/notifications` et `GET /api/boites-mail`.

Corps facultatif, pour la démo : `date` simule une autre date du jour.

```json
{ "date": "2027-03-10" }
```

Réponse :

```json
{ "rappels": 0, "fermetures": 1, "boitesMailFermees": 1, "anonymisations": 1 }
```

### `POST /api/simuler/rappel-j7` (démo jury)

**Rôles :** ADMIN. Déclenche **tout de suite** le rappel « fermeture dans 7 jours » pour une demande au statut `DEPART_PROGRAMME`, sans attendre la date et même si le rappel a déjà été envoyé. L'IT (tout le rôle) et le manager reçoivent une notification `RAPPEL_FERMETURE`.

Corps facultatif. Sans `demandeId`, la route prend la demande en départ programmé dont la fermeture est la plus proche.

```json
{ "demandeId": "1b7c…" }
```

Réponse :

```json
{
  "demandeId": "1b7c…",
  "dateFermeture": "2026-12-08",
  "dateRappelNormale": "2026-12-01",
  "notifications": [
    { "id": "n7", "destinataireId": null, "destinataireRole": "IT", "demandeId": "1b7c…", "type": "RAPPEL_FERMETURE", "message": "Rappel : fermeture du compte de Léa Fontaine le 2026-12-08", "creeLe": "2026-12-03T14:00:00.000Z", "lue": false },
    { "id": "n8", "destinataireId": "u-manager", "destinataireRole": null, "demandeId": "1b7c…", "type": "RAPPEL_FERMETURE", "message": "Rappel : fermeture du compte de Léa Fontaine le 2026-12-08", "creeLe": "2026-12-03T14:00:00.000Z", "lue": false }
  ]
}
```

Erreurs : `404` si aucune demande en départ programmé, `409` si la demande donnée n'est pas au statut `DEPART_PROGRAMME`.

**Scénario pour le jury :** se connecter en ADMIN → appeler cette route → basculer en IT ou en MANAGER (`u-manager`) → le rappel apparaît dans les notifications.

### `POST /api/admin/reset` (démo jury)

**Rôles :** ADMIN. Remet toutes les données de départ (`data/db.seed.json`) : comptes de démo, 5 demandes, historique et notifications d'origine. Tout ce qui a été créé ou modifié depuis est effacé. Fonctionne sur Vercel (Redis) comme en local (fichier). Pas de corps.

Réponse :

```json
{ "message": "Données de départ restaurées", "stockage": "redis", "utilisateurs": 7, "demandes": 5 }
```

`stockage` indique où sont les données : `"redis"` sur Vercel, `"fichier"` en local. C'est utile pour vérifier que Redis est bien branché.

**Avant le passage devant le jury**, sur le site déployé :

```powershell
Invoke-RestMethod https://<site>.vercel.app/api/admin/reset -Method Post -Headers @{ "x-role"="ADMIN"; "x-user-id"="u-admin" }
```

---

## Tester l'API

Serveur lancé (`npm run dev`), puis dans un autre terminal : `npm run test:api` (121 vérifications). Le test commence et finit par `POST /api/admin/reset` : les données de départ sont restaurées à la fin.

Pour tester le site déployé : `$env:BASE_URL="https://<site>.vercel.app"; npm run test:api`. Attention, cela réinitialise aussi les données du site.

---

## Exemple d'appel côté front

```js
const reponse = await fetch(`/api/demandes/${id}/statut`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-role": "IT",
    "x-user-id": "u-it",
  },
  body: JSON.stringify({ nouveauStatut: "EN_PAUSE", motif: "En attente du contrat signé" }),
});
const donnees = await reponse.json();
if (!reponse.ok) alert(donnees.erreur);
```
