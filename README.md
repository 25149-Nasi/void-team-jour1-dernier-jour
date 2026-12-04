Void Team — Jour 1 → Dernier jour (Défi FläktGroup)

Application qui suit le compte d'un employé de son arrivée (Jour 1) jusqu'à son départ (Dernier jour), sans qu'aucune étape ne soit oubliée entre RH, IT, Manager et nouvel employé.

Nos choix de conception
1. Un parcours, pas un formulaire

Le problème de FläktGroup, ce sont les étapes oubliées entre plusieurs équipes. Nous avons donc conçu un parcours où chaque acteur a son écran et sa responsabilité : RH fait la demande → IT décide → le compte est activé avec un récapitulatif et un guide → le départ est planifié avec un rappel avant la fermeture.

2. Des statuts simples et visibles à tout moment

Envoyée → En cours → En pause → Validée (ou Refusée), puis Départ planifié → Compte fermé.

Chaque changement est ajouté à un historique (qui, quand, pourquoi) : on sait toujours où en est la demande.
La pause est obligatoire avec un motif (ex. « matériel en commande ») : le dossier n'est pas perdu, il reprend plus tard.
3. Départ et RGPD
La fermeture est programmée à une date (le dernier jour).
On choisit la durée de conservation des données : Standard ou Longue, et la durée de suivi de la boîte mail.
Un rappel automatique à J-7 prévient l'IT et le Manager avant la fermeture, pour ne perdre aucun fichier important.
4. Accessibilité (thème du défi)
100 % clavier : Tab, Entrée, Échap, avec un contour de focus orange bien visible et un lien « Aller au contenu principal ».
Lecteur d'écran : balises sémantiques (main, aside, section, button), aria-pressed sur les boutons de choix, et une zone aria-live qui annonce les changements de statut et les rappels.
Jamais la couleur seule : chaque statut a une icône + un mot (ex. ⏸️ En pause).
Contrastes vérifiés avec Lighthouse et Axe DevTools.
Deux langues, FR / EN, car les managers de FläktGroup sont internationaux.
5. Mode Démo pour le jury

Un panneau en haut de l'application permet de :

changer de rôle en 1 clic (RH, IT, Manager, Nouvel employé) sans se reconnecter ;
simuler le rappel J-7 tout de suite, au lieu d'attendre 7 jours ;
réinitialiser les données de démo (7 employés de 7 pays, avec tous les statuts).
6. Choix techniques
Next.js + Tailwind CSS, déployé sur Vercel.
Données gardées dans le navigateur (localStorage) : pas de serveur à configurer, l'application fonctionne immédiatement pour le jury.
Un format de données commun (lib/constants.js) et un état partagé (lib/store.jsx) utilisés par tous les écrans, pour que le travail des 4 membres s'assemble sans conflit.
Lancer le projet
bash
npm install
npm run dev

Puis ouvrir http://localhost:3000

Équipe

Void Team — Nuit de l'Info 2026