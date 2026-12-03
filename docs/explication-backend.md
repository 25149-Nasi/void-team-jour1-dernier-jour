# Explication du backend — à présenter au jury

1. **Création :** le RH remplit le formulaire (nom, poste, pays, manager, matériel) et la demande part au statut **Envoyée**.
2. **Prise en charge :** l'IT passe la demande **En cours** et vérifie chaque article : disponible ou indisponible.
3. **Pause :** s'il manque du matériel, l'IT met la demande **En pause** avec un motif obligatoire, et l'admin reçoit une demande d'achat. Quand le matériel arrive, la demande reprend.
4. **Décision :** l'IT **valide** (seulement si tout le matériel est prêt) ou **refuse** (avec un motif obligatoire).
5. **Activation :** le compte est créé et la demande passe **Actif**. Un récapitulatif (identifiant, accès, prochaines étapes) part au manager, aux RH et à l'employé, qui suit un guide de prise en main.
6. **Traçabilité :** les transitions sont verrouillées (impossible de sauter une étape), et chaque changement est écrit dans un historique : qui, quand, ancien et nouveau statut, motif.
7. **Départ :** le RH ou le manager programme la date de fermeture et l'IT est prévenu. Une semaine avant, un rappel automatique part à l'IT et au manager.
8. **Boîte mail :** à la fermeture, le compte est désactivé et la boîte mail passe en **suivi**, par le manager ou par une redirection, pendant la durée choisie (30 jours par défaut). Ensuite elle est **fermée**.
9. **RGPD :** au départ, on choisit la durée de conservation des données, **Standard (30 jours) ou Longue (90 jours)**. À la fin, nom, email et identifiant sont **anonymisés** ; on ne garde que l'historique des statuts.
10. **Démo :** une route permet de déclencher le rappel J-7 tout de suite devant le jury, et 97 tests automatiques vérifient l'ensemble.
