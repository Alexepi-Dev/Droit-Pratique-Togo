# Instructions pour GitHub Copilot

## Sécurité

- Ne jamais écrire de clés API, mots de passe, jetons ou autres secrets en dur dans le code ou les journaux. Utiliser des variables d'environnement côté serveur ou un gestionnaire de secrets. Les variables `VITE_*` sont publiques une fois intégrées au navigateur et ne doivent contenir aucun secret.
- Traiter les saisies utilisateur comme des données : ne jamais les évaluer ou les exécuter comme du code ou des commandes. Valider les entrées et utiliser des interfaces sûres plutôt que de construire des commandes à partir de texte non fiable.
- Pour les bases de données, utiliser des requêtes paramétrées, des requêtes préparées ou un ORM sûr. Ne jamais concaténer directement une saisie utilisateur dans une requête.
- Ne jamais désactiver, assouplir ou contourner une mesure de sécurité, une validation, une authentification ou un contrôle pour faire passer un test ou masquer un problème. Dans les tests, préférer des mocks et des fixtures isolés.
- Une saisie ne se colle jamais dans une requête. On utilise des requêtes préparées. La donnée reste un donnée. Elle ne devient jamais du code.

## Dépendances et vérifications

- Demander l'accord explicite de l'utilisateur avant d'ajouter, mettre à jour ou supprimer une dépendance.
- Après une modification, lancer les vérifications pertinentes du projet et signaler clairement les tests non exécutés, les échecs et les risques connus.
