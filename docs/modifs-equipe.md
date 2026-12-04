# Modifications à faire dans les écrans (suite au branchement du Mode Démo sur l'API)

Contrat de référence : `API.md`. Constantes partagées : `lib/constantes.js` (backend) et `lib/constants.js` (format des écrans).

## Pour le Membre 2

### À corriger dès maintenant : avec le backend actuel, ces écrans échouent

1. **`HRWorkflow.jsx`** : ajouter `collaborateur.pays` et `besoinMateriel` (cases à cocher à partir de `MATERIELS` dans `lib/constants.js`). Sans eux, créer une demande donne une **erreur 400**.
2. **`ITWorkflow.jsx`** : ajouter une étape de vérification du matériel (`PATCH /api/demandes/[id]/materiel`, voir API.md) avant le bouton Valider. Sans elle, la validation donne une **erreur 409**.
3. **`ReasonDialog.jsx`** : pour une pause « matériel indisponible », envoyer `demandeInvestissement: true` au lieu de l'objet `{ materiel, quantite, … }`. L'article doit avoir été marqué `INDISPONIBLE` juste avant. Sinon, **erreur 400**.

### À améliorer

4. **`DepartureWorkflow.jsx`** : envoyer l'adresse de délégation comme `suiviPar` (aujourd'hui elle reste sur l'appareil) et ajouter `dureeSuiviBoiteMail` (30 jours par défaut, au plus la durée de conservation).
5. **`client-api.js`** : `reinitialiser()` peut maintenant appeler `POST /api/admin/reset` en ADMIN.
6. **`contrat.js`** : remplacer la copie des règles par `import … from "@/lib/constantes"`, maintenant que le backend est dans `main`.
7. **`passerelle.js`** : passer `NEXT_PUBLIC_FLOW_SOURCE=api` par défaut. Ou, plus simple, réutiliser `lib/clientApi.js`, qui reprend ce même client, déjà dans `lib/`.

### Pour les écrans qui utiliseront `useDemo()` (aujourd'hui seul `DemoPanel` l'utilise)

8. Le formulaire RH doit envoyer `email` (obligatoire), `materielCodes` (cases cochées) et, si possible, `managerId` (liste `managers` fournie par `useDemo()`) et `dateArrivee`. Sans date, l'arrivée est fixée à aujourd'hui + 14 jours.
9. L'écran IT peut afficher `demande.besoinMateriel` et appeler `verifierMateriel(id, [{ id: "a1", disponibilite: "DISPONIBLE" }])` avant `changerStatut(id, "validee")`.
10. Pour distinguer « validée » de « compte créé », utiliser `demande.statutApi` (`VALIDEE` ou `ACTIF`). Pour les annonces `aria-live`, utiliser `demande.annonce`.

## Pour le Membre 4

- `useDemo()` garde exactement la même interface, mais lit et écrit maintenant via les routes `/api`. Si l'API ne répond pas, il bascule sur les données locales (`lib/demoData.js`), avec les mêmes règles de transition que le backend.
- Champs ajoutés (facultatifs pour les écrans) : `source` (`"api"`, `"local"` ou `"chargement"`), `managers`, `verifierMateriel`, `rafraichir`.
- Le `DemoPanel` peut afficher `source` à côté du titre s'il veut indiquer le mode. Ce n'est pas obligatoire : le badge « Mode démo hors ligne » s'affiche déjà tout seul quand l'API ne répond pas.
- Les durées de conservation de `lib/constants.js` sont passées à 30 / 90 jours, comme le backend.
