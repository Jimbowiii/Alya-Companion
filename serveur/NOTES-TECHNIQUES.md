# RC16 • Notes techniques

Les sources sont déjà mises à jour. Aucun correctif à appliquer. Les informations suivantes concernent uniquement la préparation du serveur de validation.

En environnement de validation uniquement, exécuter server/access.sql, server/community.sql, server/seasons.sql puis server/guild.sql dans la même transaction sur une copie du schéma ALYA RC15. Déployer ensuite la fonction fournie avec les contrôles d’accès et le mode spectateur, puis tester les clients. Aucune clé serveur ne doit être intégrée aux clients. Une migration déjà installée ne doit pas être rejouée. Les tests isolés se lancent depuis ce dossier avec Node 24 et @electric-sql/pglite 0.6.4 via node tests/access.mjs et node tests/watch.mjs.

### Repères

- PC et mobile disposent de la cloche Équipe. Les membres modifient leur fiche, les shinys déclarés et le statut de préparation dans Membres. L’avatar se modifie dans Compte. Les victoires débloquent les badges à 1 et 10 victoires.
- Les DEV et Gourous peuvent consulter Prépa et publier des événements. Le stock, l’objectif facultatif et le manque sont calculés par ligne. Les excédents des autres membres ne réduisent pas automatiquement les besoins. Les annonces restent sept jours dans l’agenda.
- L’entraide rapproche offres et demandes sur le nom normalisé, avec une équivalence Ditto et Métamorph. Les transferts restent manuels. Les disponibilités sont déclarées par les membres.
- Sur PC, le mini-compagnon réutilise la fenêtre principale et ses bords redimensionnables. Les minuteurs des champions partent des étapes cochées dans Gym Rerun. Le délai proposé de 18 h est réglable. Les estimations ne sont pas lues dans le jeu.
- Les alertes système sont facultatives, sur autorisation et Companion ouvert. Le centre se rafraîchit toutes les 30 secondes. Le rappel personnel est local et les inscrits ont un rappel dans les 15 minutes précédant le début.
- Le poker est partagé entre PC et Android. Le mini-compagnon reste sur PC. Pour inviter, créer un salon puis ouvrir Équipe et Membres. Pour regarder sans jouer, saisir le code de table dans Poker. Les cartes des joueurs restent masquées aux spectateurs. Se reconnecter ne suspend pas le chronomètre.
- Le serveur archive les résultats par main à partir de la migration. Les 60 dernières mains personnelles sont consultables, avec les cartes du joueur, le tableau et son solde. Les classements portent sur les victoires depuis activation, par semaine ou mois civil de Paris ou au total. Les anciennes mains ne sont pas reconstituées.

### Vérifications avant publication

Les tests Chromium utilisent des données simulées. Vérifier sur Windows le retour au format initial, la transparence et le premier plan au-dessus de PokeMMO. Tester les notifications natives et la navigation Android, puis connecter deux joueurs et un spectateur sur le projet de validation. Contrôler une coupure réseau, un changement d’onglet, un bannissement en cours de session et la réception des invitations avant de préparer la publication.

## RC16 • Chasses et progression

Cette archive cumulative remplace également ALYA-RC16-Equipe-Dev.zip. Les quatre scripts SQL sont interdépendants. Les tests les appliquent dans l’ordre indiqué sur PGlite. Ne déployer aucun fichier isolément.

Les raccourcis Chasses, Breeding et Rentabilité sont dans Shiny-Wars, Utilities et Make Big Money sur les deux plateformes. La cloche Équipe donne accès au sélecteur de catégories, y compris Progression.

- Chasses conserve le compteur et le chronomètre sur l’appareil. Les sessions enregistrées sont datées côté serveur. Les décomptes sont déclaratifs. Cocher la publication rend la chasse et sa capture visibles aux membres. Vérifier les informations personnelles sur l’image avant envoi. Le serveur stocke la preuve compressée avec la chasse. Les images se chargent à la demande. Le mur et le palmarès reposent sur les déclarations partagées. Le palmarès 2026 provient des indications de l’équipe. Les anciens membres sans profil actif apparaissent sous un libellé générique.
- Une édition War Live se configure par année. Le calendrier, le score de référence 2026 et le barème restent à renseigner par la direction. La saisie d’une même année remplace ses paramètres. L’heure de soumission détermine l’éligibilité. La preuve est requise et un autre responsable attribue rareté et points. Le classement se recharge toutes les huit secondes. Supprimer une chasse retire également ses points.
- Le Pass se renouvelle par année ISO avec un niveau tous les 500 XP. Les missions suivent les semaines de Paris. Les rencontres sont déclarées, les raids comptent les inscriptions à l’heure de début et les félicitations comptent les commentaires chez des membres différents. Ce dispositif ne prouve pas une présence en jeu. Le solde cosmétique persiste. Les achats sont internes et dépourvus de valeur monétaire. Les thèmes poker sont sur PC.
- Wrapped utilise les sessions de l’année choisie. Le partage PNG ou texte reste manuel. Rentabilité, arbre de breeding et cartes annotées sont locaux. Les estimations de breeding supposent des parents compatibles et des tarifs saisis par le membre. L’encyclopédie répertorie les attaques à risque sélectionnées par montée de niveau et les zones documentées. Ce sont des pistes à vérifier en jeu, pas des taux garantis. Importer une carte personnelle pour positionner des repères manuellement.
- Données des espèces et des zones extraites de https://github.com/PokeMMO-Tools/pokemmo-hub/tree/main/src/data/pokemmo et traductions des lieux de https://github.com/PokeMMO-Tools/pokemmo-hub/blob/main/src/locales/fr-FR/locations.json . Noms FR et EN de PokéAPI. Vérifier les conditions de redistribution des données avant diffusion.
- Vérification locale avec des comptes fictifs, des rendus Chromium et des compilations Web. Valider sur appareils les permissions natives, les notifications, l’enregistrement PNG, le sélecteur de fichiers, l’affichage du mini-compagnon et les mises à jour multi-utilisateurs. Contrôler la charge de la requête d’historique avant généralisation à une grande équipe.

## RC16 • Guilde et ALYA World

Ce paquet remplace les précédentes préparations RC16.  Le double lanceur a été retiré. Aucun déploiement, envoi Discord ni écriture de production ne fait partie de cette préparation. Le dossier discord est entièrement facultatif.

### Navigation

La cloche ouvre le QG hors alerte. Si une alerte est en attente, utiliser le bouton QG en haut de la fenêtre. La liste de catégories donne accès à Guilde, Équipe, Shiny-Wars, Progression et Outils sans nouvelle rangée dans la barre latérale.

- Guilde contient le message du jour, les dernières captures partagées et les événements. La présence est désactivée initialement, s’actualise toutes les 23 secondes et expire visuellement après 65 secondes. La dernière présence reste accessible aux responsables tant que le partage est activé. Les activités et positions sont déclaratives. Les repères se placent sur une carte importée localement par région.
- Dans World, toucher le sol ou cliquer dans la pièce puis utiliser les flèches. Approcher un comptoir et choisir Ouvrir. Les autres personnages et le chat sont actualisés environ toutes les 2,5 secondes. La présence partagée rend visible son avatar. Les messages restent visibles 24 h, dans la limite des 50 derniers, et sont nettoyés à l’envoi suivant. Poker ouvre la salle sur PC et mobile.
- Raids propose les membres disponibles d’après leurs fiches et les rôles nécessaires. Les stratégies sont saisies par les joueurs. Le wiki exige une validation par un autre membre habilité.
- Direction est réservée aux DEV et Gourous. Les notes sont internes, les délégations portent sur les contrats et la modération du wiki. Le journal débute à l’activation et suit les accès au Companion, sans observer les connexions au jeu. Les statistiques d’événements mesurent les inscriptions.
- Progression regroupe contrats et duels. Un responsable saisit le total validé par participant puis confirme la remise manuelle de la récompense. Les adversaires déclarent leurs scores avant échéance. Un tiers DEV ou Gourou attribue la victoire une seule fois après contrôle. Elo initial 1 000, coefficient 32, sans match nul.
- Outils contient le simulateur de chance indépendante et l’atelier. Le fond anime l’espace ALYA, les styles touchent notamment les boutons de navigation. Les sons accompagnent les alertes activées sous réserve des permissions de lecture. Les presets JSON, image incluse, se partagent manuellement.
- Les listes du QG sont prévues pour une guilde, avec une limite de 800 entrées récentes. Avant ouverture générale valider la charge, la rétention des données, les accès entre comptes de test et les performances de la salle.

### Contrôles effectués

Compilation TypeScript et Vite PC et mobile, tests SQL locaux PGlite sur données fictives, test du masquage poker, vérification Chromium des écrans à 375 et 1 100 pixels et de l’aperçu autonome. Les tests de navigation utilisent une interface serveur simulée. La compilation native Rust et Android, l’essai sur deux appareils, la présence locale Discord et l’envoi externe restent à vérifier.
