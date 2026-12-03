# API — Cycle de vie des collaborateurs (pour le Membre 2)

Toutes les routes sont sous `/api`, en JSON.

## Conventions

### Headers obligatoires (pas de vrai login)

Chaque requête doit envoyer :

```
x-role: RH | IT | MANAGER | ADMIN | EMPLOYE
x-user-id: <id de l'utilisateur>
Content-Type: application/json   (pour POST / PATCH)
```

Le backend vérifie que l'utilisateur existe, qu'il est actif et que son rôle correspond à `x-role`.

### Comptes de démo

Les données de départ sont dans `data/db.seed.json` (versionné). Les modifications faites en utilisant l'appli vont dans `data/db.json`, qui n'est pas versionné. Pour revenir à l'état de départ : `npm run db:reset`.

| x-user-id    | x-role   | Personne                                   |
| ------------ | -------- | ------------------------------------------ |
| `u-rh`       | RH       | Sophie Martin                              |
| `u-it`       | IT       | Karim Benali                               |
| `u-manager`  | MANAGER  | Julie Durand (équipe : Emma, Nicolas, Léa, Lucas) |
| `u-manager2` | MANAGER  | Thomas Leroy (équipe : Chloé)              |
| `u-admin`    | ADMIN    | Alex Admin                                 |
| `u-employe`  | EMPLOYE  | Lucas Petit (demande au statut ACTIF)      |

### Erreurs

Toujours `{ "erreur": "message lisible en français" }`, avec :

| Code | Signification                                             |
| ---- | --------------------------------------------------------- |
| 400  | Donnée manquante ou invalide (ex. motif absent)           |
| 401  | Headers absents, rôle inconnu ou utilisateur inconnu      |
| 403  | Rôle non autorisé pour cette action                       |
| 404  | Introuvable (ou non visible pour ce rôle)                 |
| 409  | Transition de statut interdite, email déjà utilisé        |

```json
{ "erreur": "Transition interdite : ENVOYEE → VALIDEE" }
```

### Qui voit quelles demandes

| Rôle            | Demandes visibles                                         |
| --------------- | --------------------------------------------------------- |
| RH, IT, ADMIN   | Toutes                                                    |
| MANAGER         | Celles de son équipe (`managerId` = son id)               |
| EMPLOYE         | Uniquement la sienne (visible une fois son compte activé) |

---

## Récapitulatif des routes

| Méthode | Route                          | Rôles autorisés                          |
| ------- | ------------------------------ | ---------------------------------------- |
| GET     | `/api/moi`                     | Tous                                     |
| GET     | `/api/utilisateurs`            | RH, IT, ADMIN                            |
| GET     | `/api/demandes`                | Tous (filtré selon le rôle)              |
| POST    | `/api/demandes`                | RH, ADMIN                                |
| GET     | `/api/demandes/[id]`           | Tous (si la demande est visible)         |
| POST    | `/api/demandes/[id]/statut`    | Selon la transition (voir tableau)       |
| GET     | `/api/notifications`           | Tous                                     |
| PATCH   | `/api/notifications/[id]`      | Tous (destinataire de la notification)   |
| GET     | `/api/historique`              | ADMIN                                    |
| POST    | `/api/taches/echeances`        | ADMIN                                    |
| POST    | `/api/simuler/rappel-j7`       | ADMIN (démo jury)                        |

---

## Statuts et transitions

```
ENVOYEE → EN_COURS ⇄ EN_PAUSE
             ├→ VALIDEE → ACTIF → DEPART_PROGRAMME → FERME
             └→ REFUSEE
```

| Transition                   | Rôles autorisés                        | Corps requis                                        |
| ---------------------------- | -------------------------------------- | --------------------------------------------------- |
| ENVOYEE → EN_COURS           | IT, ADMIN                              | —                                                   |
| EN_COURS → EN_PAUSE          | IT, ADMIN                              | `motif` (+ `demandeInvestissement` si `MATERIEL_INDISPONIBLE`) |
| EN_PAUSE → EN_COURS          | IT, ADMIN                              | —                                                   |
| EN_COURS → VALIDEE           | IT, ADMIN                              | —                                                   |
| EN_COURS → REFUSEE           | IT, ADMIN                              | `motif`                                             |
| VALIDEE → ACTIF              | IT, ADMIN                              | — (crée le compte EMPLOYE)                          |
| ACTIF → DEPART_PROGRAMME     | RH, MANAGER (son équipe), ADMIN        | `dateFermeture`, `conservation` (facultatif)        |
| DEPART_PROGRAMME → FERME     | IT, ADMIN, ou automatique à la date    | —                                                   |

---

## Détail des routes

### `GET /api/moi`

Renvoie l'utilisateur courant.

```json
{
  "id": "u-manager",
  "nom": "Durand",
  "prenom": "Julie",
  "email": "julie.durand@flakt.example",
  "identifiant": "julie.durand",
  "role": "MANAGER",
  "managerId": null,
  "actif": true
}
```

### `GET /api/utilisateurs?role=MANAGER`

**Rôles :** RH, IT, ADMIN. Paramètre `role` facultatif (utile pour la liste déroulante des managers dans le formulaire RH).

```json
[
  { "id": "u-manager", "nom": "Durand", "prenom": "Julie", "email": "julie.durand@flakt.example", "identifiant": "julie.durand", "role": "MANAGER", "managerId": null, "actif": true },
  { "id": "u-manager2", "nom": "Leroy", "prenom": "Thomas", "email": "thomas.leroy@flakt.example", "identifiant": "thomas.leroy", "role": "MANAGER", "managerId": null, "actif": true }
]
```

### `GET /api/demandes?statut=EN_COURS`

**Rôles :** tous (chacun ne reçoit que ce qu'il peut voir). Paramètre `statut` facultatif. Triées de la plus récente à la plus ancienne.

Réponse : un tableau d'objets **Demande** :

```json
[
  {
    "id": "1b7c…",
    "collaborateur": {
      "nom": "Garcia",
      "prenom": "Nicolas",
      "email": "nicolas.garcia@flakt.example",
      "poste": "Technicien CVC",
      "service": "Maintenance"
    },
    "utilisateurId": null,
    "demandeurId": "u-rh",
    "managerId": "u-manager",
    "dateArrivee": "2026-12-10",
    "statut": "EN_PAUSE",
    "pause": {
      "motif": "MATERIEL_INDISPONIBLE",
      "depuis": "2026-12-03T10:15:00.000Z",
      "demandeInvestissement": {
        "materiel": "Ordinateur portable",
        "quantite": 1,
        "montantEstime": 1200,
        "justification": "Plus de portable en stock"
      }
    },
    "motifRefus": null,
    "depart": null,
    "anonymise": false,
    "creeLe": "2026-12-03T10:00:00.000Z",
    "modifieLe": "2026-12-03T10:15:00.000Z"
  }
]
```

Une demande avec un départ programmé contient :

```json
"depart": {
  "dateFermeture": "2026-12-08",
  "conservation": "LONGUE",
  "dureeConservationJours": 90,
  "dateSuppressionPrevue": "2027-03-08",
  "programmePar": "u-manager",
  "rappelEnvoye": false,
  "compteDesactiveLe": null,
  "boiteMailSuivieJusquau": "2027-03-08"
}
```

### `POST /api/demandes`

**Rôles :** RH, ADMIN. Crée une demande d'arrivée au statut `ENVOYEE`.

Corps :

```json
{
  "collaborateur": {
    "nom": "Moreau",
    "prenom": "Emma",
    "email": "emma.moreau@flakt.example",
    "poste": "Ingénieure R&D",
    "service": "Recherche"
  },
  "managerId": "u-manager",
  "dateArrivee": "2026-12-17"
}
```

- `nom`, `prenom`, `email`, `poste`, `dateArrivee` (format `AAAA-MM-JJ`) et `managerId` (un MANAGER actif) sont obligatoires. `service` est facultatif.

Réponse `201` : l'objet **Demande** créé.

### `GET /api/demandes/[id]`

**Rôles :** tous, si la demande est visible (sinon `404`). Renvoie la demande **avec son historique** (du plus ancien au plus récent), ce qui permet d'afficher la frise de suivi.

```json
{
  "id": "1b7c…",
  "collaborateur": { "nom": "Garcia", "prenom": "Nicolas", "email": "nicolas.garcia@flakt.example", "poste": "Technicien CVC", "service": "Maintenance" },
  "statut": "EN_PAUSE",
  "…": "autres champs de la Demande",
  "historique": [
    { "id": "h1", "demandeId": "1b7c…", "acteurId": "u-rh", "date": "2026-12-03T10:00:00.000Z", "ancienStatut": null, "nouveauStatut": "ENVOYEE", "motif": null, "demandeInvestissement": null },
    { "id": "h2", "demandeId": "1b7c…", "acteurId": "u-it", "date": "2026-12-03T10:05:00.000Z", "ancienStatut": "ENVOYEE", "nouveauStatut": "EN_COURS", "motif": null, "demandeInvestissement": null },
    { "id": "h3", "demandeId": "1b7c…", "acteurId": "u-it", "date": "2026-12-03T10:15:00.000Z", "ancienStatut": "EN_COURS", "nouveauStatut": "EN_PAUSE", "motif": "MATERIEL_INDISPONIBLE",
      "demandeInvestissement": { "materiel": "Ordinateur portable", "quantite": 1, "montantEstime": 1200, "justification": "Plus de portable en stock" } }
  ]
}
```

`acteurId` vaut `"systeme"` pour les fermetures automatiques.

### `POST /api/demandes/[id]/statut`

Change le statut. Les droits dépendent de la transition (voir le tableau plus haut).

**Prise en charge / reprise / validation / activation / fermeture** (IT) :

```json
{ "nouveauStatut": "EN_COURS" }
```

**Pause avec un motif libre** (IT) :

```json
{ "nouveauStatut": "EN_PAUSE", "motif": "En attente du contrat signé" }
```

**Pause pour matériel indisponible** (IT). `demandeInvestissement.materiel` est obligatoire, `quantite` vaut 1 par défaut, `montantEstime` et `justification` sont facultatifs :

```json
{
  "nouveauStatut": "EN_PAUSE",
  "motif": "MATERIEL_INDISPONIBLE",
  "demandeInvestissement": {
    "materiel": "Ordinateur portable",
    "quantite": 1,
    "montantEstime": 1200,
    "justification": "Plus de portable en stock"
  }
}
```

**Refus** (IT) :

```json
{ "nouveauStatut": "REFUSEE", "motif": "Poste non budgété" }
```

**Programmer un départ** (RH, MANAGER de l'équipe, ADMIN). `dateFermeture` au format `AAAA-MM-JJ`, aujourd'hui ou plus tard. `conservation` vaut `STANDARD` (30 jours, par défaut) ou `LONGUE` (90 jours) :

```json
{ "nouveauStatut": "DEPART_PROGRAMME", "dateFermeture": "2026-12-31", "conservation": "STANDARD" }
```

Réponse `200` : la demande mise à jour et l'entrée d'historique créée :

```json
{
  "demande": { "id": "1b7c…", "statut": "REFUSEE", "motifRefus": "Poste non budgété", "…": "…" },
  "historique": { "id": "h4", "demandeId": "1b7c…", "acteurId": "u-it", "date": "2026-12-03T11:00:00.000Z", "ancienStatut": "EN_COURS", "nouveauStatut": "REFUSEE", "motif": "Poste non budgété", "demandeInvestissement": null }
}
```

Effets automatiques :

- **ACTIF** : crée le compte EMPLOYE (identifiant `prenom.nom`), remplit `utilisateurId` et envoie un **récapitulatif** au manager.
- **DEPART_PROGRAMME** : calcule `dateSuppressionPrevue = dateFermeture + 30 ou 90 jours`.
- **FERME** : désactive le compte ; la boîte mail reste suivie jusqu'à `dateSuppressionPrevue`.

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

Valeurs possibles de `type` : `NOUVELLE_DEMANDE`, `CHANGEMENT_STATUT`, `DEMANDE_INVESTISSEMENT`, `RECAPITULATIF`, `RAPPEL_FERMETURE`.

### `PATCH /api/notifications/[id]`

**Rôles :** tous (il faut être le destinataire). Marque la notification comme lue **pour l'utilisateur courant**.

Corps :

```json
{ "lue": true }
```

Réponse : la notification avec `"lue": true`.

### `GET /api/historique`

**Rôles :** ADMIN. Renvoie le journal global de tous les changements de statut, du plus récent au plus ancien. Chaque élément a le même format que dans `GET /api/demandes/[id]`.

### `POST /api/taches/echeances`

**Rôles :** ADMIN. Traite les échéances :

- envoie un **rappel** à l'IT et au manager 7 jours avant la fermeture ;
- **ferme** les comptes dont la date de fermeture est arrivée ;
- **anonymise** les demandes dont la `dateSuppressionPrevue` est passée : nom, email et identifiant deviennent `"Utilisateur supprimé"`, l'historique des statuts est conservé.

Ce traitement est aussi lancé **automatiquement** à chaque `GET /api/demandes` et `GET /api/notifications` : le front n'a rien à faire en temps normal.

Corps facultatif, pour la démo : `date` simule une autre date du jour.

```json
{ "date": "2027-03-10" }
```

Réponse :

```json
{ "rappels": 0, "fermetures": 1, "anonymisations": 1 }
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

---

## Tester l'API

Serveur lancé (`npm run dev`), puis dans un autre terminal : `npm run test:api` (57 vérifications). Le test modifie `data/db.json` : `npm run db:reset` ensuite pour revenir à l'état de départ.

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
