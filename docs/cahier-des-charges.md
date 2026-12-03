# Cahier des charges — Défi FläktGroup « Jour 1 → Dernier jour »

Version courte, en français. Source : `docs/guid cahier de charge.html`. Thème : ergonomie / accessibilité.

## Le problème

FläktGroup est une entreprise internationale. À l'arrivée ou au départ d'un employé, plusieurs personnes doivent agir : **RH**, **IT** et **Manager** (parfois dans un autre pays). Sans outil clair, des étapes sont oubliées : matériel pas prêt, compte créé en retard, boîte mail non fermée après le départ.

## L'objectif

Pas un simple formulaire « Créer un compte », mais un **système complet de gestion du cycle de vie d'un compte**, du Jour 1 (arrivée) au Dernier jour (départ et suppression RGPD). Le défi est **transversal** : il s'intègre au projet principal de la Nuit de l'Info.

## Les 4 acteurs

| Acteur                  | Rôle                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| **RH** (demandeur)      | Crée la demande d'accès pour le nouvel employé et suit l'avancement en direct.             |
| **IT / Administrateur** | Vérifie le matériel ; accepte, refuse ou met en pause la demande ; gère la fermeture technique. |
| **Manager** (international) | Reçoit le récapitulatif à la création du compte, puis des rappels avant la fermeture lors d'un départ. |
| **Nouvel employé**      | Reçoit ses accès et suit un guide de prise en main.                                        |

## Exigences

### EX-01 — Arrivée (onboarding) : création en plusieurs étapes, avec validation et pause
- Le RH remplit une demande : **nom, poste, pays, manager, besoin matériel**.
- Un autre rôle (IT / Admin) examine et décide : **Accepté**, **Refusé** ou **En attente**.
- **Obligatoire** : mettre la demande **en pause** (ex. matériel indisponible, demande d'achat lancée), puis la reprendre plus tard.

### EX-02 — Visibilité : suivi en temps réel
- Le demandeur voit à tout moment où en est sa demande : **Envoyée → En cours → En pause → Validée (ou Refusée)**.
- Chaque changement d'étape est visible immédiatement (barre de progression / historique).

### EX-03 — Activation : récapitulatif et guide de prise en main
- Une fois le compte validé et créé, un **récapitulatif** est envoyé aux personnes concernées (**Manager, RH, Utilisateur**) : **identifiant, accès accordés, prochaines étapes**.
- Le nouvel utilisateur a un **guide de prise en main** (étapes d'accueil, explication de son espace).

### EX-04 — Départ et RGPD (offboarding) : fermeture programmée, conservation, rappels
- Fermeture du compte **programmée** avec une date d'échéance (dernier jour).
- **Suivi de la boîte mail** pendant une durée définie après le départ.
- Choix de la **durée de conservation** des données (ex. **Standard** ou **Longue**), dans le respect du RGPD.
- **Rappel automatique** à l'IT et au Manager avant la fermeture définitive.

### EX-05 — Ergonomie et accessibilité
- **100 % clavier** (Tab, Entrée, Échap) avec un contour de focus bien visible.
- **Lecteur d'écran** : HTML sémantique (`<main>`, `<nav>`, `<button>`), `aria-label`, `aria-live` pour annoncer les changements.
- **Contrastes** suffisants (WCAG) ; ne jamais montrer un état par la couleur seule (toujours icône + mot).

### EX-06 — Justification des choix
- Quelques lignes (dans l'application ou le README) expliquant les choix : pourquoi ces statuts, comment l'accessibilité a été pensée, comment fonctionnent les rappels RGPD.

## Checklist finale

1. Le RH peut demander la création d'un compte ; l'IT peut accepter, refuser ou mettre en pause.
2. Le suivi en temps réel affiche clairement l'état actuel (Envoyée, En cours, En pause, Validée).
3. À l'activation, un récapitulatif clair et un guide d'accueil sont affichés.
4. On peut programmer le départ avec une date, choisir la conservation RGPD (standard / longue) et voir un rappel avant la fermeture.
5. Tout le site fonctionne au clavier seul (Tab, Entrée), avec de bons contrastes et des balises ARIA.
6. Une courte explication des choix de conception est visible.
