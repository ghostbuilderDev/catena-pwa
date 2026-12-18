# PEC — Protection électrique caténaire

Version 0.5.0 • Atelier de conception et de coordination fictive • 18 décembre 2026

**Exercice uniquement.** Ne pas saisir de documents de chantier, identités, photos ou consignes réels. PEC ne valide ni une protection, ni une habilitation, ni un ordre. Les mentions « lu », « déclaré » et « relu » concernent des saisies dans une simulation.

## Essayer en local

Avec Node.js 24 installé, extraire tout le dossier et lancer `demarrer.cmd` sous Windows ou `sh demarrer.sh` sous Linux, macOS ou Termux. Aucune dépendance npm à installer. Lancer ensuite [PEC sur cet appareil](http://127.0.0.1:8787). Le menu permet d’installer la PWA si le navigateur le propose. Garder le serveur ouvert pour les essais synchronisés.

1. Le plan fictif « Faisceau Nord » contient les six symboles d’origine. Sélectionner une étiquette ou un symbole, les déplacer séparément et ajuster les deux extrémités de la connexion volante. Choisir **Organiser** pour comparer les rangs de pose, de retrait et les agents.
2. Pour repartir de zéro, exporter le brouillon JSON puis choisir **Nouveau**. Les outils Trait et Texte créent le fond du dessin. Un trait utilise deux points. Les tracés peuvent être retirés individuellement. Image ou PDF remplace le fond et retire les anciens repères après confirmation. Chaque page PDF sélectionnée est rasterisée. Contrôler le rendu et conserver le document original.
3. Le crayon du titre ouvre les métadonnées et les noms fictifs. Compléter le lieu, l’agent et les deux rangs de chaque repère. Les rangs initiaux sont de simples valeurs d’édition, à réviser individuellement. Exporter le plan en JSON pour le reprendre, en PNG pour le dessin, ou par impression PDF pour le tableau des deux ordres.
4. **Figer le plan** crée la copie de coordination. Inscrire une référence fictive. Dans le sélecteur de simulation, choisir Agent A puis Agent B, confirmer chaque lecture, puis revenir au responsable. Les modifications ultérieures du brouillon restent distinctes.
5. Le responsable documente chaque changement de phase. Sélectionner un repère de la phase courante depuis la liste ou le plan. Le profil affecté déclare avec une image fictive. Le profil responsable relit la déclaration ou la refuse. Le refus suspend l’exercice. La liste Suivi des repères présente le détail par groupe.
6. Pour tester la communication, écrire depuis un repère. Le profil destinataire reformule dans Échanges. L’émetteur compare le retour et le confirme. Un désaccord peut être consigné comme écart. Ni la lecture ni ce retour ne constituent un collationnement réglementaire.
7. Le responsable consigne chaque réponse aux écarts, puis les agents relisent la révision. Pour changer le plan pendant l’exercice, interrompre celui-ci avec motif et figer une autre révision. Exporter le journal avant tout nouvel exercice. Seule la révision courante reste accessible par l’interface.

## Registre de dépêches fictives

En conception, **Dépêches** présente les quatre cadres. Pour les essayer, figer une nouvelle révision, faire lire le plan à chaque profil et passer à la phase de pose. Une ancienne révision reste dans son format initial. Exporter son journal avant de créer un nouvel exercice.

Dans **Coordination → Dépêches**, le scénario simule le chargé de consignation avec le profil responsable et le responsable de perchage avec le profil affecté. Une fiche regroupe les repères du même rang et du même profil dans la phase. Les rôles, le regroupement, les contrôles de saisie et la séquence sont des choix de simulation sans valeur réglementaire.

| Cadre | Émetteur simulé | Série suggérée |
|---|---|---|
| Autorisation de pose | Chargé de consignation | 1 à 20 |
| Confirmation de pose | Responsable de perchage | 21 à 40 |
| Autorisation de dépose | Chargé de consignation | 41 à 60 |
| Confirmation de dépose | Responsable de perchage | 61 à 80 |

L’émetteur saisit le texte et le numéro donné. Le destinataire ressaisit ce numéro, propose son numéro de retour et reformule. L’émetteur compare les textes et ressaisit le numéro reçu. PEC vérifie les chiffres. La comparaison du sens reste humaine. Les numéros donnés sont uniques par révision et les retours par destinataire, de 1 à 999999. Après épuisement d’une série, choisir un numéro fictif encore disponible. Un désaccord annule l’échange en cours et suspend la simulation. Les traces restent au registre.

Toucher un numéro jaune dans la dépêche pour ouvrir la fiche. Pour chaque déclaration de pose, documenter une observation fictive de VAT dans le scénario. Après relecture de toutes les fiches du lot, une dépêche de confirmation devient disponible. Le rang suivant reste en attente des retours vérifiés. Les messages ordinaires ne complètent aucune dépêche. Le PDF de la révision et l’export JSON contiennent le registre. Les horodatages utilisent l’horloge de l’appareil local ou du serveur de test.

## Tester à plusieurs

Le bouton **Local** ouvre la connexion. Sans clé, toutes les actions restent dans le navigateur, même si le serveur fonctionne. Pour un essai à deux ou trois fenêtres, utiliser des profils de navigateur distincts.

- Au premier démarrage, le serveur crée dans son dossier privé `var` une base SQLite et un fichier `acces.json`. Le responsable de l’essai fournit à chacun uniquement sa propre valeur via un moyen privé. Les clés correspondent à chef puis a à h. Ne jamais déposer ce dossier, le certificat privé ou les exports sur GitHub.
- Connecter le responsable **avant de figer**. Le serveur ne reçoit pas les brouillons. Les agents se connectent ensuite avec la clé de la lettre affectée. Une clé désigne un rôle de test, sans contrôle de l’identité de son détenteur. Fermer ou recharger la page termine la session du navigateur. Les clés restent valides sur le serveur. Pour les renouveler, arrêter le serveur, déplacer le fichier de clés hors du dossier et redémarrer.
- Pour plusieurs appareils, faire installer l’essai sur un réseau de test privé, avec un nom DNS et un certificat HTTPS reconnu par les appareils. Le serveur refuse une écoute réseau en clair. Définir PEC_HOST sur l’adresse privée de la machine, PEC_CERT et PEC_KEY sur les chemins des fichiers PEM, puis lancer `node server.cjs`. PORT vaut 8787 par défaut. Utiliser sur tous les appareils la même origine HTTPS à la racine du serveur. Aucun serveur distant n’est fourni ou déjà déployé.
- Le serveur sérialise chaque modification dans une transaction. Il refuse les versions dépassées et renvoie un conflit. Actualisation périodique toutes les 2,6 secondes en premier plan. Pas de garantie de délai ni de notification en arrière-plan. Après une coupure, consulter le journal avant de renouveler une saisie. Aucune retransmission automatique. Pour un essai d’alerte, vérifier sa réception indépendamment.
- Un seul exercice partagé à la fois. Tous les profils affectés ont accès au contenu de l’exercice, y compris les échanges adressés, les photos et le journal. Le dossier local du serveur conserve les anciennes révisions et les événements. Aucun chiffrement applicatif au repos, aucune politique de purge intégrée. Réserver ce serveur à une maquette isolée avec des données synthétiques.

## Reprise et composants

Le format PEC 0.4 contient le fond. Les anciens exports du concepteur 0.2.x produits par la V0.3 peuvent être ouverts avec leur fond image d’origine de même format. Vérifier tout le positionnement. Les sessions, fichiers locaux et photos de la V0.3 ne migrent pas automatiquement. Les anciennes clés de stockage ne sont pas effacées.

Le dossier site contient la PWA statique, utilisable hors ligne après chargement du cache. GitHub Pages ne peut exécuter le serveur Node. Le workflow inclus publie uniquement site sur un futur push de main si Pages est configuré. Le serveur d’exercice se lance séparément et sert lui-même cette même interface.

- `site/drawing.js` conserve le rendu SVG des symboles et les mouvements de la V0.3.
- `site/model.js` regroupe les contrôles métier de simulation utilisés des deux côtés.
- `site/app.js` gère les vues, le stockage local, les exports et la synchronisation.
- `server.cjs` gère les profils, les conflits et les transactions SQLite.
- PDF.js 5.4.624 est embarqué localement avec sa licence Apache 2.0 dans site/pdfjs. Le rendu de certaines polices, PDF complexes ou chiffrés peut échouer. Limite d’entrée de 20 Mo, fond converti à 3 200 pixels au maximum. Aucun étalonnage.
- Lancer `npm test` pour les contrôles du modèle, du serveur et des ressources. Pour la recette graphique, installer Playwright Python avec Chromium et lancer `python tests/browser.py`. La variable CHROME peut indiquer un exécutable de test.

Voir [l’analyse des règles et des écarts](docs/Analyse-PEC.md) et [l’architecture cible](docs/ARCHITECTURE_PRODUCTION_SECURITÉ.md).

## Installation Android par Termux
 
[Ouvrir PEC pour l’installer depuis Chrome](https://ghostbuilderdev.github.io/catena-pwa/index.html?installer=050). Termux reste facultatif.

L’[application en ligne](https://ghostbuilderdev.github.io/catena-pwa/) utilise le stockage du navigateur. Le script installer-pec.sh télécharge [l’archive 0.5.0](PEC-0.5.0.zip), vérifie son SHA-256, conserve chaque installation dans un dossier distinct et ouvre la PWA publiée après détection de sa version. Le script ne déploie pas de service distant, ne transmet aucun plan et ne modifie aucun clone de travail. Les anciens raccourcis concepteur et coordination ouvrent la nouvelle interface. Fermer les anciennes fenêtres de la PWA après sauvegarde du travail pour activer le nouveau cache.
