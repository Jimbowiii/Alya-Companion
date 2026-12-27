## [1.0.0-rc.16.2] - 2026-12-27

- Sur PC, le salon et la table de poker occupent tout l’espace disponible, même quand la barre latérale change de taille.
- Le retour à la table après un changement d’onglet conserve la partie en cours.
- Android garde sa table en portrait. Cette mise à jour ne modifie ni les règles ni les comptes.

## [1.0.0-rc.16.1] - 2026-12-26

- Correction de la compilation Windows du lecteur de version XML.
- ALYA Theme sur PC et Android vérifie les mises à jour au démarrage et installe le fichier .mod. Les sauvegardes restent hors des mods actifs.
- Sur Android, les liens des mods peuvent s’ouvrir dans le navigateur. Les installations directes utilisent le dossier autorisé.
- Le poker propose une table en portrait, les invitations et le mode spectateur. Les joueurs PC et Android partagent les mêmes salons.
- Shiny War propose le suivi de plusieurs cibles dans Target. L’objet interdit a été retiré.
- Le Companion regroupe les outils de guilde, World, les saisons et la gestion des accès.

Les services de guilde et de poker ont été mis à jour sur Supabase.

## [1.0.0-rc.16] - 2026-12-26

- ALYA Theme sur PC et Android vérifie les mises à jour au démarrage et installe le fichier .mod. Les sauvegardes restent hors des mods actifs.
- Sur Android, les liens des mods peuvent s’ouvrir dans le navigateur. Les installations directes utilisent le dossier autorisé.
- Le poker propose une table en portrait, les invitations et le mode spectateur. Les joueurs PC et Android partagent les mêmes salons.
- Shiny War propose le suivi de plusieurs cibles dans Target. L’objet interdit a été retiré.
- Le Companion regroupe les outils de guilde, World, les saisons et la gestion des accès.

Les changements serveur sont documentés dans serveur/NOTES-TECHNIQUES.md et nécessitent une validation avant déploiement.

## [1.0.0-rc.15] - 2026-12-24

### Poker Express sur PC

- Les dos des cartes arborent le logo ALYA et un motif tribal rouge et bleu nuit.
- Les mises rejoignent le pot en pièces animées. Les cartes déjà distribuées restent en place.
- À l’abattage, les cartes de la combinaison gagnante s’illuminent. Les autres sont grisées.
- Après une victoire par abandon, cliquez sur « Voir la suite » pour découvrir les cartes communes restantes. Cette vue est personnelle et ne change aucun gain.
- Vous disposez de 7 secondes entre deux mains pour examiner le résultat.

## [1.0.0-rc.14] - 2026-12-24

### Poker Express sur PC

- Ouvrez Web → Poker pour créer une table privée ou rejoindre le salon ALYA.
- Texas Hold’em de 2 à 10 joueurs avec 500 jetons chacun, sans argent réel ni roulette.
- Blinds progressives, suivi des victoires et revanche.
- Le mode Poker est disponible sur PC. La version Android conserve ses fonctionnalités actuelles.

## [1.0.0-rc.13] - 2026-10-30 ÔÇö Shiny-Wars Update

Cette release améliore principalement l'expérience mobile et finalise l'intégration de la page ROMs sur Android.

### Nouveautés

- Ajout et finalisation de la page ROMs sur mobile.
- Ajout de ROMs dans la catégorie Utilities de la navigation mobile.
- Ajout du fond visuel dédié à la page ROMs.
- Intégration de la page ROMs dans le shell mobile standard d'ALYA Companion.
- Conservation du système d'installation de ROM embarquée directement depuis l'application.

### Corrections

- Correction du bouton hamburger sur la page ROMs.
- Correction de l'ouverture de la sidebar depuis la page ROMs.
- Correction du fond ROMs qui pouvait rester noir sur Android.
- Harmonisation du header ROMs avec les autres pages de l'application.
- Amélioration de la cohérence visuelle entre ROMs, Surf Manager, Rotations et les autres outils mobiles.

### Améliorations techniques

- La page ROMs utilise désormais le même système de rendu, de navigation et de background que les autres pages mobiles.
- Nettoyage de plusieurs contournements devenus inutiles dans l'interface mobile.
- Conservation de la compatibilité avec le système actuel d'installation de mods et de ressources embarquées.

### Mobile

- Amélioration générale de la stabilité de l'interface.
- Meilleure cohérence de navigation entre les différents outils ALYA.
- Corrections ciblées sur l'affichage et les interactions Android.

# Changelog

## [1.0.0-rc.12] - 2026-10-30 ÔÇö Shiny-Wars Update

### Shiny-Wars
- Ajout de la feuille **GTL** avec lignes dynamiques, prix unitaire, quantit├®, total par ligne et total g├®n├®ral ├á r├®cup├®rer.
- Ajout de la feuille **Items** avec suivi des ressources, ic├┤nes d├®di├®es et quantit├®s synchronis├®es.
- D├®tail des **9 fossiles** des cinq premi├¿res g├®n├®rations : Nautile, D├┤me, Vieil Ambre, Racine, Griffe, Cr├óne, Armure, Plaque et Plume.
- Ajout de la feuille **Alphas** avec s├®lection visuelle des Pok├®mon des g├®n├®rations 1 ├á 5, sprites, quantit├® et total.
- Ajout de la feuille **Breeder** avec choix Alpha / Non Alpha, groupes d'┼ôufs PokeMMO, quantit├® et total.
- Ajout de la feuille **Synth├¿se** regroupant automatiquement Ditto, GTL, Items, Alphas et Breeder.
- Ajout des totaux et d├®tails utiles directement dans la Synth├¿se.
- Am├®lioration de l'affichage et des ic├┤nes de la feuille Items.

### Pr├®pa Alya
- Toutes les feuilles Shiny-Wars d'un joueur sont d├®sormais consultables en **lecture seule** depuis Pr├®pa Alya.
- Ajout d'un champ de **r├®ponse ├á la Synth├¿se** pour DEV / GOUROU / ADMIN.
- La r├®ponse du staff est synchronis├®e et visible par le joueur dans sa propre Synth├¿se.

### Windows & Android
- Synchronisation Alya Cloud des nouvelles feuilles entre PC et Android.
- Adaptation responsive des feuilles Alphas et Breeder sur mobile.
- Distribution Android ajout├®e ├á la m├¬me release GitHub que la version Windows.
- Version Android port├®e au `versionCode` **12** pour cette RC.

### Corrections
- Corrections d'affichage des items et fossiles.
- Corrections de compatibilit├® WebView/mobile sur les nouvelles feuilles.
- Pr├®flight de publication rendu compatible avec Windows PowerShell et les accents UTF-8.

## [1.0.0-rc.11] - 2026-10-28

RC11 agrandit fortement ALYA Companion avec de nouveaux modules de jeu, des outils communautaires, une meilleure organisation de la sidebar et plusieurs automatisations utiles au quotidien.

### ­ƒææ Nouveau r├┤le GOUROU

- Ajout du r├┤le `GOUROU` dans la hi├®rarchie des comptes : `DEV > GOUROU > ADMIN > user`.
- Le r├┤le GOUROU dispose des outils avanc├®s de gestion et de pr├®paration accessibles aux DEV.
- Un GOUROU peut attribuer uniquement les r├┤les `ADMIN` et `user`.
- Un GOUROU ne peut pas attribuer `DEV` ou `GOUROU` et ne peut pas modifier les comptes prot├®g├®s de ces deux niveaux.
- Les restrictions sont appliqu├®es c├┤t├® Supabase et pas uniquement dans l'interface.
- Nouveau style de r├┤le : GOUROU rouge vif et ADMIN vert fluo.
- La liste des utilisateurs respecte d├®sormais la hi├®rarchie des r├┤les.

### ­ƒÅà Gestion des badges am├®lior├®e

- Remplacement des longues listes de badges par un volet d├®roulant compact pour chaque joueur.
- Le volet permet d'attribuer, retirer et r├®ordonner les badges sans faire d├®border les lignes utilisateurs.
- Correction du niveau d'empilement afin que le volet ouvert reste toujours au premier plan.

### ­ƒôú ├ëv├®nements globaux sur le Dashboard

- Ajout d'un ├®diteur d'├®v├®nement accessible aux DEV et GOUROU.
- Un ├®v├®nement peut contenir un titre, un texte libre, une couleur de titre, une image de fond et une date/heure de fin.
- Le Dashboard de tous les utilisateurs affiche automatiquement l'├®v├®nement actif.
- Ajout d'un compte ├á rebours en temps r├®el au format `3j 5h 43min 39sec`.
- L'├®v├®nement dispara├«t automatiquement lorsqu'il expire.
- Synchronisation via Supabase Realtime avec rafra├«chissement de secours.
- Les liens HTTP/HTTPS pr├®sents dans le texte de l'├®v├®nement sont automatiquement cliquables et s'ouvrent dans le navigateur externe.

### ­ƒî▒ Nouvel onglet Baies

- Ajout d'un module d├®di├® ├á l'autonomie M├®po avec six emplacements de personnages : 2 M├®po, 2 Ceriz, 1 P├®cha et 1 Fraive.
- Les noms des personnages sont personnalisables et sauvegard├®s localement.
- Affichage des besoins en graines par personnage et du stock global n├®cessaire pour une tourn├®e compl├¿te.
- Total global affich├® : 2 496 graines.
- Ajout d'un fond d├®di├® ├á la culture de baies.
- Refonte responsive et augmentation g├®n├®rale de la taille des textes pour une meilleure lisibilit├®.

### ÔÅ│ Timers de culture et notifications Windows

- Chaque personnage dispose d'un chrono de culture individuel persistant.
- Mode `8h` :
  - M├®po : arrosage ├á 8h, arrosage ├á 16h, r├®colte ├á 20h.
  - Ceriz / P├®cha / Fraive : arrosage ├á 8h, r├®colte ├á 16h.
- Mode `10h` : un seul arrosage ├á 10h pour toutes les baies, puis r├®colte ├á 20h pour M├®po et 16h pour les autres.
- Le mode 8h/10h est global et sauvegard├® localement.
- Les timers continuent d'├¬tre surveill├®s m├¬me lorsque l'utilisateur quitte l'onglet Baies.
- Ajout des notifications Windows natives aux checkpoints.
- Notifications d'arrosage : `Arrose tes baies <baie> toi !`.
- Notifications de r├®colte : `R├®colte tes baies <baie> toi !`.
- Si ALYA ├®tait ferm├® lors d'un checkpoint, l'├®tape d├®pass├®e est d├®tect├®e au prochain lancement.

### ÔÜö´©Å Nouvel onglet Raids

- Ajout d'un module Raids natif avec six boss : Heatran, Cresselia, Meloetta, Cobaltium, Terrakium et Viridium.
- Chaque raid dispose d'une fiche d'escouades d├®taillant les quatre joueurs, Pok├®mon, objets, talents, natures, IV, EV et attaques.
- Ajout d'un plan de combat tour par tour avec les actions des quatre joueurs affich├®es c├┤te ├á c├┤te.
- Les tours peuvent ├¬tre coch├®s et la progression est conserv├®e localement.
- Ajout d'un fond d├®di├® ├á l'onglet Raids avec rendu plein ├®cran, centr├® et sans r├®p├®tition.

### ­ƒº░ Nouvelle biblioth├¿que Mods

- Ajout d'un onglet Mods natif pour g├®rer les mods PokeMMO directement depuis ALYA.
- T├®l├®chargement et installation directement dans `PokeMMO/data/mods` sans passage manuel par le dossier T├®l├®chargements.
- Gestion des fichiers `.mod` et `.zip`.
- T├®l├®chargement s├®curis├® via fichier temporaire `.part` avant installation finale.
- Barre de progression et ├®tat `Install├® / Non install├® / Partiel`.
- Gestion des packs multi-fichiers, dont les packs n├®cessitant plusieurs parties.
- Support des t├®l├®chargements publics MediaFire, Google Drive, MEGA et HTTPS direct lorsque la ressource est publiquement accessible.
- Ajout d'un bouton d'import de mod local.
- Ajout d'un bouton pour ouvrir directement le dossier Mods.
- Les modifications du dossier Mods sont bloqu├®es lorsque PokeMMO est ouvert.
- Ajout de six mods ALYA embarqu├®s et installables hors ligne, avec v├®rification SHA-256 avant copie.
- Ajout d'un fond d├®di├® ├á la biblioth├¿que Mods.
- Refonte des boutons de l'en-t├¬te Mods pour respecter la direction artistique ALYA.

### ­ƒîÉ Nouveaux onglets Web

- Ajout de Pok├®p├®dia et Pok├®bip dans des WebViews Tauri int├®gr├®es.
- Correction du cycle de cr├®ation et d'affichage des WebViews enfants.
- Correction des redirections internes afin que les pages puissent naviguer sans ├¬tre renvoy├®es continuellement ├á leur URL initiale.
- Ajout d'un User-Agent compatible WebView2 pour am├®liorer la compatibilit├® des sites.
- Ajout des contr├┤les de rechargement et du syst├¿me de fond personnalisable.

### ­ƒô║ Nouvel onglet Stream configurable

- Ajout d'un onglet Stream bas├® sur une URL configurable dans `src/config/stream.ts`.
- L'URL peut ├¬tre chang├®e sans modifier le backend Rust.
- Ajout des boutons Recharger et Ouvrir dans le navigateur.
- Ajout d'une mini-fen├¬tre WebView s├®par├®e, redimensionnable et toujours au premier plan.
- Refonte de la page Stream afin que la WebView utilise toute la largeur et toute la hauteur disponibles.
- Validation des URL HTTP/HTTPS c├┤t├® backend.

### ­ƒùé´©Å Sidebar par cat├®gories

- R├®organisation de la sidebar pour mieux supporter le nombre croissant de modules.
- Dashboard reste accessible s├®par├®ment en haut.
- Cat├®gorie `Web` : Shinyboard, Forum, Vanity, Pok├®p├®dia, Pok├®bip, Stream.
- Cat├®gorie `Utilities` : Mods, Surf Manager, AlyArchetype, Rotations, Raids.
- Cat├®gorie `Make Big Money` : Gym Rerun, Baies.
- Cat├®gorie `Shiny-Wars` : Shiny-War.
- Les cat├®gories peuvent ├¬tre ouvertes ou repli├®es et leur ├®tat est m├®moris├® localement.
- L'ouverture d'un module depuis le Dashboard ouvre automatiquement sa cat├®gorie.
- Ajout d'une personnalisation de l'ordre vertical des cat├®gories par glisser-d├®poser ou fl├¿ches.
- Dashboard reste verrouill├® tout en haut.
- Les r├®glages de visibilit├® et les modules Dashboard existants restent compatibles.

### ­ƒÄ¿ Interface et fonds

- Ajout de nouveaux fonds d├®di├®s pour Baies, Raids et Mods.
- Correction de plusieurs probl├¿mes de r├®p├®tition, largeur maximale et cadrage des backgrounds.
- Harmonisation de plusieurs contr├┤les avec la direction artistique sombre et dor├®e d'ALYA.
- Am├®lioration g├®n├®rale de la lisibilit├® sur les nouveaux modules.

### ­ƒöº Stabilit├® et publication

- Conservation des correctifs d'authentification, Supabase, CSP, updater et avatars Discord des RC pr├®c├®dentes.
- Conservation du syst├¿me de notifications Tauri ajout├® pour les cultures.
- Conservation des syst├¿mes de r├┤les, badges image, ├®v├®nements Dashboard et WebViews int├®gr├®es.
- Nettoyage des anciens overlays et backups de d├®veloppement avant publication.
- Pr├®paration d'une nouvelle release `1.0.0-rc.11` afin de ne pas r├®utiliser la version RC10 d├®j├á publi├®e.

## [1.0.0-rc.10] - 2026-10-27

RC10 est une mise ├á jour majeure d'**ALYA Companion** centr├®e sur l'identit├® visuelle, les profils joueurs et l'arriv├®e du nouveau module **Gym Rerun**.

### ­ƒÅï´©Å Gym Rerun

- Ajout d'un nouvel onglet natif **Gym Rerun** dans la sidebar.
- Ajout de six strat├®gies :
  - 6 Pillars
  - 7 Hells
  - Double Typhlosion
  - Prehistoric 5
  - Starry Dance
  - Tempest Explosion
- Chaque strat├®gie poss├¿de une vue d├®taill├®e de l'├®quipe avec les Pok├®mon n├®cessaires, leurs r├┤les, objets, talents, natures, IV, EV et attaques.
- Localisation fran├ºaise des informations de combat et des routes afin de rendre les guides directement exploitables depuis ALYA Companion.
- Ajout d'un mode **Path** distinct de la fiche d'├®quipe.
- Les routes sont pr├®sent├®es sous forme de timeline/checklist avec :
  - ordre des ar├¿nes ;
  - lead ├á utiliser ;
  - attaques recommand├®es ;
  - variantes selon les Pok├®mon adverses ;
  - points de soin ;
  - changements d'objets.
- Ajout de filtres de route par r├®gion.
- La progression du Path est sauvegard├®e localement entre les sessions.
- Refonte compl├¿te de la pr├®sentation afin de conserver une interface propre ├á ALYA Companion et de ne pas int├®grer le site communautaire source.
- Am├®lioration g├®n├®rale de la taille des textes et de la lisibilit├® du module.
- Ajout d'un b├®n├®fice potentiel directement sur les cartes des strat├®gies.
- Suppression des encarts techniques destin├®s au d├®veloppement afin de ne conserver que les informations utiles aux joueurs.

### ­ƒÄ×´©Å Illustrations et fonds anim├®s Gym Rerun

- Ajout d'un fond vid├®o anim├® d├®di├® ├á la page principale Gym Rerun.
- Ajout d'une illustration vid├®o d├®di├®e ├á chacune des six strat├®gies.
- Lorsqu'une strat├®gie est ouverte, son illustration devient automatiquement le fond anim├® de l'onglet.
- Le retour ├á la liste restaure automatiquement le fond principal Gym Rerun.
- Les cartes utilisent des posters statiques l├®gers au repos.
- Le poster d'une strat├®gie devient son animation lorsque la souris le survole.
- Les vid├®os des six cartes ne tournent jamais toutes simultan├®ment afin de limiter l'utilisation GPU et m├®moire.
- Les m├®dias ont ├®t├® pr├®par├®s pour une meilleure compatibilit├® avec WebView2.
- Suppression du grand poster dans la vue d├®taill├®e d'une strat├®gie afin de laisser le fond anim├® pleinement visible derri├¿re les fiches Pok├®mon.

### ­ƒÅà Badges joueurs

- Ajout d'un syst├¿me complet de badges attribuables aux profils Alya.
- Les DEV peuvent cr├®er, supprimer, attribuer et retirer des badges depuis la gestion des utilisateurs.
- Ajout de badges texte / emoji personnalisables avec couleur.
- Ajout de badges bas├®s sur une image.
- Les images de badges sont stock├®es dans le bucket Supabase public `alya-badges` avec r├¿gles RLS d├®di├®es.
- Les badges image apparaissent dans le profil uniquement sous forme d'image, sans texte permanent.
- Le nom du badge est affich├® au survol via un tooltip Alya.
- La sidebar affiche les premiers badges du joueur, puis un indicateur `+N` lorsque le profil en poss├¿de davantage.
- Ajout d'un ordre manuel des badges par joueur.
- L'ordre choisi est enregistr├® dans Supabase et utilis├® pour d├®terminer les badges prioritaires affich├®s dans la sidebar.
- Les modifications sensibles de badges passent par des fonctions PostgreSQL s├®curis├®es r├®serv├®es aux DEV.
- La mention **ALYA CLOUD** a ├®t├® retir├®e du bloc profil afin d'all├®ger sa pr├®sentation.
- Le r├┤le du joueur et ses badges sont regroup├®s sous son pseudo.

### ­ƒæÑ Gestion des joueurs

- Dans **Pr├®pa Alya** et **Gestion utilisateurs DEV**, les joueurs sont d├®sormais regroup├®s par r├┤le dans l'ordre :
  1. DEV
  2. Admin
  3. user
- Le tri alphab├®tique reste appliqu├® ├á l'int├®rieur de chaque groupe de r├┤le.

### ­ƒû╝´©Å Avatar Discord

- Am├®lioration de la r├®cup├®ration de l'avatar depuis les m├®tadonn├®es OAuth Discord.
- R├®paration automatique du profil lorsqu'une URL d'avatar Discord peut ├¬tre reconstruite depuis les donn├®es du compte.
- Ajout des domaines CDN Discord n├®cessaires dans la politique CSP Tauri.
- Ajout d'un fallback visuel si le chargement d'un avatar distant ├®choue.

### ­ƒî║ Nouvelle identit├® ALYA

- Remplacement du logo principal de l'application par le nouveau logo ALYA.
- Mise ├á jour du logo visible dans la sidebar.
- G├®n├®ration et remplacement du jeu d'ic├┤nes Windows / Tauri utilis├® par l'ex├®cutable et l'installateur.
- Le nom visible de l'application devient d├®sormais **ALYA Companion**.
- Conservation de l'identifiant technique `alya-companion` afin de ne pas casser les chemins, deep-links et m├®canismes existants.

### ­ƒöº Publication et compatibilit├®

- Conservation du pipeline GitHub Actions stabilis├® dans les RC pr├®c├®dentes.
- Conservation de l'injection s├®curis├®e des variables Supabase lors du build de production.
- Conservation du CSP Supabase HTTPS / WebSocket corrig├® en RC9.
- Le workflow de publication utilise le changelog UTF-8 pour g├®n├®rer automatiquement la GitHub Release et l'annonce Discord.
- Le module Gym Rerun embarque plusieurs m├®dias anim├®s ; la taille du paquet Windows est donc sup├®rieure ├á celle des RC pr├®c├®dentes.

## [1.0.0-rc.9] - 2026-10-26

### ­ƒÉø Correctif Supabase / r├®seau

- Correction de la politique CSP Tauri qui bloquait les requ├¬tes r├®seau de `supabase-js` dans la version Windows distribu├®e.
- Ajout de `https://*.supabase.co` dans `connect-src` pour l'authentification et les appels API Supabase.
- Ajout de `wss://*.supabase.co` dans `connect-src` pour la compatibilit├® Supabase Realtime.
- Correction de l'erreur `AuthRetryableFetchError: Failed to fetch` affich├®e sur l'├®cran de connexion Alya Cloud.
- Aucun ├®largissement global du CSP : seules les origines Supabase sont ajout├®es.
- R├®├®criture compl├¿te du changelog en UTF-8 propre afin de supprimer d├®finitivement les caract├¿res corrompus dans GitHub et Discord.

## [1.0.0-rc.8] - 2026-10-26

### ­ƒÉø Correctifs du pipeline de publication

- Correction de la syntaxe YAML du workflow GitHub Actions.
- Le bloc `with:` de `tauri-action` est de nouveau correctement indent├®.
- Conservation d'une seule lecture UTF-8 du changelog avec `-Encoding utf8`.
- Injection de `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` pendant le build de production.
- Correction des textes du webhook Discord qui contenaient encore des caract├¿res mal encod├®s.
- Envoi du payload Discord explicitement en UTF-8.

## [1.0.0-rc.7] - 2026-10-26

### ­ƒÉø Correctif de publication

- Correction du job GitHub Actions `Read changelog` qui ├®chouait ├á cause du param├¿tre `-Encoding utf8` pr├®sent deux fois.
- Lecture du `CHANGELOG.md` explicitement en UTF-8.
- V├®rification de l'injection des variables Supabase au moment du build.

## [1.0.0-rc.6] - 2026-10-26

### ­ƒÉø Hotfix Alya Cloud

- Correction de la configuration Supabase dans les builds GitHub Actions.
- `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont inject├®es pendant la compilation Vite/Tauri.
- Correction de l'├®cran **Configuration Supabase requise** dans la version distribu├®e.
- Premi├¿re correction de l'encodage du changelog utilis├® par les GitHub Releases et les annonces Discord.

## [1.0.0-rc.5] - 2026-10-26

Cette RC5 introduit **Alya Cloud**, le nouveau syst├¿me de comptes d'Alya Companion, ainsi qu'une importante ├®volution de la gestion des utilisateurs, de la s├®curit├®, de la sidebar et de la personnalisation visuelle.

### Ôÿü´©Å Alya Cloud

- Ajout d'un syst├¿me de comptes Alya bas├® sur **Supabase**.
- Connexion et inscription par email.
- Ajout de la confirmation d'adresse email.
- La confirmation email fonctionne d├®sormais aussi depuis un t├®l├®phone et ne d├®pend plus directement du lancement d'Alya via deep-link.
- Ajout de la connexion avec **Discord**.
- Ajout du callback OAuth `alya-companion://auth/callback`.
- Int├®gration robuste des deep-links Tauri, y compris lorsque Alya est d├®j├á ouvert.
- Le traitement des deep-links combine l'├®coute des ├®v├®nements et la r├®cup├®ration de l'URL courante afin de rendre la connexion Discord plus fiable.
- Ajout de la gestion single-instance afin qu'un callback d'authentification puisse ├¬tre transmis ├á l'instance Alya d├®j├á ouverte.
- Ajout d'une carte de profil **ALYA CLOUD** dans la partie basse de la sidebar.
- Affichage du nom de l'utilisateur connect├®.
- Affichage du r├┤le Alya directement dans la carte profil.

### ­ƒøí´©Å R├┤les et permissions

Ajout de trois niveaux de permissions :

- `user`
- `Admin`
- `DEV`

Les r├┤les sont stock├®s dans `public.profiles.role` et contr├┤l├®s c├┤t├® serveur.

Badges visuels :

- `user` : violet
- `Admin` : rouge
- `DEV` : dor├®

#### Utilisateur

Un utilisateur standard peut :

- utiliser Alya Companion normalement ;
- g├®rer sa propre feuille Shiny-War.

Il ne peut pas :

- acc├®der ├á Pr├®pa Alya ;
- acc├®der ├á la gestion DEV ;
- consulter les feuilles Shiny-War des autres utilisateurs.

#### Admin

Les administrateurs disposent de l'outil **Pr├®pa Alya**.

Pr├®pa Alya permet :

- d'afficher la liste des utilisateurs Alya ;
- de s├®lectionner un utilisateur ;
- de consulter sa feuille Shiny-War ;
- d'acc├®der ├á ces informations uniquement en lecture.

Un Admin ne peut pas modifier la feuille Shiny-War d'un autre utilisateur.

#### DEV

Les utilisateurs DEV disposent de :

- Pr├®pa Alya ;
- la gestion des utilisateurs.

Le panneau DEV permet :

- d'afficher les utilisateurs Alya ;
- de consulter leur r├┤le actuel ;
- d'attribuer les r├┤les `user`, `Admin` ou `DEV`.

Les changements de r├┤le passent par une fonction PostgreSQL s├®curis├®e et ne reposent pas uniquement sur les contr├┤les du frontend.

### ­ƒöÉ S├®curit├® et sessions

- Ajout de politiques de s├®curit├® Supabase / RLS pour prot├®ger les donn├®es Alya Cloud.
- Les permissions utilisateur, Admin et DEV sont contr├┤l├®es c├┤t├® base de donn├®es.
- Renforcement de la validation de session Supabase.
- Alya v├®rifie d├®sormais que le compte authentifi├® existe toujours r├®ellement c├┤t├® Supabase.
- Alya v├®rifie ├®galement que le profil associ├® ├á la session existe toujours.
- Correction d'un probl├¿me de **session fant├┤me** pouvant conserver une session locale valide apr├¿s la suppression du compte Supabase correspondant.
- Une session invalide ou associ├®e ├á un compte supprim├® ne permet plus d'acc├®der au Dashboard.
- La cl├® d'authentification locale Alya est isol├®e sous `alya-companion-auth`.

### ­ƒÄ¿ Personnalisation des fonds

- Ajout d'un bouton **crayon** dans l'en-t├¬te des diff├®rents onglets.
- Le Dashboard conserve son fonctionnement actuel et ne poss├¿de pas ce bouton.
- Le crayon permet de modifier individuellement le fond de chaque onglet.
- Le s├®lecteur propose les diff├®rents fonds embarqu├®s dans Alya Companion.
- Les images de fond peuvent ├¬tre r├®utilis├®es librement entre les diff├®rents onglets.
- Le fond anim├® du Dashboard peut ├®galement ├¬tre utilis├® comme fond sur les autres pages.
- Le choix est sauvegard├® ind├®pendamment pour chaque onglet et conserv├® apr├¿s red├®marrage.
- Ajout d'une option permettant de r├®initialiser un onglet sur son fond d'origine.
- Gestion sp├®cifique des WebViews Vanity, Shinyboard et Forum afin que leur contenu ne passe pas devant le s├®lecteur de fonds.

Les onglets personnalisables sont :

- AlyArchetype
- Surf Manager
- Shiny-War
- Shinyboard
- Rotations
- Forum
- Vanity

### ­ƒû╝´©Å Interface et backgrounds

- Ajout et am├®lioration des backgrounds personnalis├®s sur plusieurs pages Alya.
- Nouveau background rouge/noir pour la sidebar.
- Harmonisation visuelle des diff├®rentes pages avec le nouveau style Alya.
- Conservation de la couleur d'accentuation personnalis├®e dans les nouveaux ├®l├®ments d'interface.

### ­ƒº¡ Sidebar

La sidebar a ├®t├® largement retravaill├®e.

- Nouvelle structure s├®parant clairement :
  - le logo et l'en-t├¬te ;
  - la liste des onglets ;
  - le bloc utilisateur inf├®rieur.
- Le logo Alya reste d├®sormais fixe en haut.
- Seule la liste des onglets peut d├®filer.
- Le bloc inf├®rieur de la sidebar reste fixe.
- Le footer ne se d├®place plus lorsque les onglets sont scroll├®s.
- Settings n'est plus affich├® comme un onglet classique dans la navigation principale.
- Les fonctions secondaires sont regroup├®es dans une rang├®e d'ic├┤nes en bas de la sidebar.

Pour un utilisateur DEV, cette rang├®e contient :

- Personnalisation
- Settings
- Pr├®pa Alya
- Gestion utilisateurs DEV

- Les quatre ic├┤nes tiennent correctement sur une seule ligne.
- Pr├®pa Alya et Gestion DEV ne sont jamais ajout├®s ├á la liste principale des onglets.
- Conservation du bouton externe permettant de replier la sidebar.

### Ôåò´©Å Scroll de la sidebar

- Refonte du comportement de scroll de la liste des onglets.
- Ajout d'une scrollbar fine reprenant automatiquement la couleur d'accentuation Alya.
- Ajout d'un effet lumineux / n├®on sur le thumb.
- Suppression du fond noir pr├®c├®demment visible derri├¿re la scrollbar.
- Le track de la scrollbar est d├®sormais transparent.
- Correction de plusieurs probl├¿mes de positionnement vertical de la scrollbar.
- La scrollbar utilise correctement toute la hauteur disponible de la zone des onglets.

### ­ƒî½´©Å Fondu des onglets

- Refonte compl├¿te de la zone de fondu situ├®e au-dessus du footer.
- Les onglets restent visibles plus longtemps avant d'atteindre le bloc inf├®rieur.
- La hauteur de la zone de disparition a ├®t├® r├®duite ├á environ la hauteur d'un onglet.
- Les onglets disparaissent progressivement avant d'atteindre le footer.
- Un onglet devenu suffisamment bas est totalement invisible au lieu de rester visible derri├¿re le footer.
- La largeur du fondu correspond quasiment ├á celle d'un encart d'onglet.
- Le fondu d├®passe l'encart d'environ un pixel pour conserver une transition propre.
- La zone de scrollbar est exclue du masque de fondu.
- La scrollbar peut donc descendre sous la zone de disparition sans devenir transparente.
- Le comportement a ├®galement ├®t├® adapt├® lorsque la sidebar est repli├®e.

### ÔÜÖ´©Å Navigation et outils

- D├®placement de Settings vers la rang├®e d'outils fixe de la sidebar.
- Ajout conditionnel de Pr├®pa Alya pour les Admin et DEV.
- Ajout conditionnel de la gestion utilisateurs pour les DEV.
- La navigation principale reste d├®di├®e aux modules Alya :
  - Dashboard
  - AlyArchetype
  - Surf Manager
  - Shiny-War
  - Shinyboard
  - Rotations
  - Forum
  - Vanity

### ­ƒÉø Corrections

- Correction de la connexion Discord via deep-link.
- Correction des callbacks OAuth pouvant ├¬tre re├ºus avant que le frontend soit pr├¬t.
- Correction de l'authentification Discord lorsque Alya est d├®j├á ouvert.
- Correction du retour d'authentification avec une deuxi├¿me instance Windows.
- Correction de la confirmation email depuis mobile.
- Correction des sessions Supabase locales devenues invalides.
- Correction de l'acc├¿s au Dashboard apr├¿s suppression d'un utilisateur c├┤t├® Supabase.
- Correction de plusieurs probl├¿mes d'affichage de la sidebar ├á faible hauteur de fen├¬tre.
- Correction du footer pouvant ├¬tre recouvert par les onglets.
- Correction d'onglets restant visibles derri├¿re le footer.
- Correction du fond noir de la scrollbar.
- Correction de la largeur et de la position du masque de fondu.
- Correction de la scrollbar affect├®e par le masque de disparition.
- Correction de l'alignement des quatre outils DEV dans la partie basse de la sidebar.

### ­ƒöº Technique

- Ajout de `tauri-plugin-deep-link`.
- Ajout de `tauri-plugin-opener`.
- Ajout de `tauri-plugin-single-instance`.
- Activation du support `deep-link` de `tauri-plugin-single-instance`.
- Int├®gration de Supabase Auth.
- Int├®gration des profils et r├┤les via Supabase Database.
- Mise en place des politiques RLS n├®cessaires aux permissions Alya Cloud.
- Mise en place d'une fonction PostgreSQL s├®curis├®e pour les changements de r├┤le.
- Am├®lioration de la gestion des WebViews natives lors de l'ouverture d'interfaces superpos├®es.
- Persistance locale des fonds personnalis├®s par onglet.

## [1.0.0-rc.4] - 2026-10-25

### Ajout├®

- Nouvel onglet **Shinyboard**, int├®gr├® directement dans Alya Companion.
- Nouvel onglet **Rotations** pour suivre les l├®gendaires fuyards de Kanto et Johto.
- Affichage de la rotation actuelle, de la prochaine rotation et de la rotation suivante en cache.
- Compte ├á rebours jusqu'au prochain reset mensuel des l├®gendaires.
- Bouton **Ô£¿ Shiny** dans l'onglet Rotations permettant de basculer les sprites anim├®s entre leur version normale et shiny.
- Nouvel onglet **Forum** int├®grant le forum officiel PokeMMO.
- Nouveau panneau de personnalisation accessible depuis l'ic├┤ne cl├® ├á molette.
- Possibilit├® d'afficher ou masquer les onglets de la barre lat├®rale.
- Possibilit├® de r├®organiser librement les onglets.
- Possibilit├® de modifier la couleur d'accentuation de l'application.
- Nouveau bouton crayon sur le Dashboard permettant de choisir les modules affich├®s.
- Nouveau logo Alya Companion utilis├® dans l'interface.
- Nouveau syst├¿me de mise ├á jour sign├® bas├® sur l'updater officiel Tauri.
- Nouveau syst├¿me de changelog utilis├® automatiquement par les GitHub Releases et les annonces Discord.

### Surf Manager

- Ajout du patch **Demanta**.
- Ajout du patch **Lugia Shiny**.
- Ajout du patch **Lugia**.
- Ajout du patch **Latias Shiny**.
- Conservation des patchs **Togekiss Shiny**, **Kyogre Shiny** et **Primal Kyogre Shiny**.
- Ajout de previews visuelles pour les Pok├®mon disponibles dans le Surf Manager.
- Les futurs patchs sans preview utilisent automatiquement l'ic├┤ne Surf par d├®faut.

### Am├®lior├®

- Le Dashboard est d├®sormais personnalisable.
- L'ordre des onglets est sauvegard├® entre les sessions.
- Les modules affich├®s sur le Dashboard sont sauvegard├®s entre les sessions.
- La couleur d'accentuation personnalis├®e est conserv├®e apr├¿s red├®marrage.
- Les anciens fichiers de configuration restent compatibles avec les nouveaux param├¿tres.
- Les rotations l├®gendaires sont calcul├®es localement sans d├®pendre d'une API externe.
- Le reset des rotations utilise l'heure UTC.
- Les futures mises ├á jour Windows peuvent ├¬tre install├®es par-dessus la version existante sans d├®sinstallation manuelle.
- Les mises ├á jour Alya Companion sont v├®rifi├®es par signature cryptographique avant installation.
- Les GitHub Releases utilisent automatiquement le changelog correspondant ├á la version publi├®e.
- Les annonces Discord incluent automatiquement le changelog de la nouvelle version.

### Corrig├®

- Correction de la persistance des nouveaux param├¿tres de personnalisation.
- Correction du syst├¿me de r├®organisation des onglets dans Tauri/WebView2.
- Correction du centrage des previews Pok├®mon dans le Surf Manager.
- Correction de plusieurs probl├¿mes de configuration li├®s ├á l'int├®gration du nouvel updater Tauri.
- Correction de la compatibilit├® entre les nouveaux param├¿tres frontend et leur sauvegarde c├┤t├® Rust.