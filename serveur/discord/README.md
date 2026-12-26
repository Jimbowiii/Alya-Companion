# Relais Discord facultatif

Aucun secret inclus. Aucune action automatique lors de l’installation du Companion. Ne placer ni jeton de bot ni mot de passe de base dans le client, le dépôt ou une discussion. Valider sur une guilde Discord de test. Vérifier les choix de diffusion des membres avant activation.

## Présence personnelle Windows

Dans Guilde puis Discord, saisir l’identifiant public de l’application Discord de la guilde. Choisir l’activité puis Afficher. La commande native ouvre le canal local Discord sur demande, sans accéder au jeu. Retirer ferme la connexion. La visibilité dépend des réglages Discord. L’activité est mise à jour manuellement. Cette partie n’a pas été compilée ni testée sur Windows.

## Annonces et rôles

1. Sur une copie de validation disposant déjà des quatre migrations, appliquer optional.sql une seule fois avec les droits nécessaires à la création d’un rôle. Le rôle alya_relay est sans connexion. Créer un utilisateur dédié à privilèges minimaux, lui attribuer alya_relay et vérifier ses droits effectifs. Utiliser une connexion PostgreSQL directe ou en mode session, avec TLS validé.
2. Sur un serveur de confiance avec Node 24, installer pg 8 dans ce dossier. Définir les variables d’environnement DATABASE_URL, DISCORD_TOKEN, DISCORD_CHANNEL, DISCORD_GUILD et éventuellement CA_PATH. Le jeton est celui du bot autorisé à voir et écrire dans le salon. Aucun message privé ni mention automatique. L’envoi reste bloqué sans ALLOW_SEND=yes.
3. ROLE_MAP est facultatif et vide par défaut. Exemple de forme JSON avec un identifiant à remplacer, `{"user":"123456789012345678"}`. Utiliser uniquement des rôles décoratifs dédiés sans aucune permission ni dérogation de salon et sous le rôle du bot. Activer Gérer les rôles uniquement pour cet usage. Les DEV et Gourous associent les identifiants Discord après vérification. La synchronisation va d’ALYA vers Discord. Vérifier ou supprimer les anciens rôles avant de retirer ou changer une association. Seuls les comptes liés sont réévalués.
4. Après autorisation, lancer une seule instance de node relay.mjs. Les nouvelles captures War validées, victoires de poker et duels arbitrés sont mis en file. Les événements déclenchent un rappel dans les 15 dernières minutes. Fréquence indicative de 30 secondes et de cinq minutes pour les rôles. Arrêter le processus coupe les envois. Le relais ignore les annonces vieilles de plus de 24 h. Une interruption entre envoi et confirmation peut produire un doublon. Contrôler et purger périodiquement la file.
