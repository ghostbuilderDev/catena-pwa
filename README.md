# PEC — Protection électrique caténaire

Version 0.6.0 • Atelier de conception et de coordination fictive • 19 décembre 2026

**Exercice uniquement.** Ne pas saisir de documents de chantier, identités, photos ou consignes réels. PEC ne valide ni une protection, ni une habilitation, ni un ordre. Les mentions « lu », « déclaré » et « relu » concernent des saisies dans une simulation.

## Essayer en local

Avec Node.js 24 installé, extraire tout le dossier et lancer `demarrer.cmd` sous Windows ou `sh demarrer.sh` sous Linux, macOS ou Termux. Aucune dépendance npm à installer. Lancer ensuite [PEC sur cet appareil](http://127.0.0.1:8787). Le menu permet d’installer la PWA si le navigateur le propose. Garder le serveur ouvert pour les essais synchronisés.

## Préparer puis essayer un parcours

La [matrice de recette](PEC-Recette-0.6.0.md) précise les références, les limites et les questions à poser à un responsable métier.

1. Partir du scénario **Faisceau Nord** ou charger un plan fictif. **Préparer** regroupe le dossier, l’étude, les titres déclarés et les fiches. Chaque numéro conserve ses propriétés, son symbole, son emplacement et son agent. Le bouton **Aperçu** montre l’ordre de pose et de dépose. Le changement de régime réinitialise les champs spécifiques du brouillon.
2. En saisie libre, indiquer les arrivées séparées par un point-virgule et reprendre chaque libellé dans les éléments de VAT d’au moins une fiche d’encadrement. **Organiser** permet d’inverser les rangs de pose avant enregistrement. Relire les groupes de tâches simultanées.
3. **Figer le plan** crée une révision. Simuler la lecture de chaque agent dans le sélecteur d’équipe, puis revenir au chargé de travaux. **Pilotage** donne accès aux revues du dossier et de la notification. Les références A, B et C restent des saisies d’exercice.
4. Dans **Coordination → Dépêches**, enregistrer les échanges fictifs. L’émetteur choisit un numéro donné et un texte. Le destinataire ressaisit ce numéro, affecte son numéro de retour et reformule. L’émetteur contrôle le texte et ressaisit le numéro reçu. Les séries indicatives vont de 1 à 20, 21 à 40, 41 à 60 et 61 à 80 pour les deux échanges de pose puis de dépose. Les numéros donnés sont uniques dans la révision, les retours par destinataire. La messagerie libre reste indépendante.
5. Le profil de l’exécutant ouvre **Mes tâches** et sa fiche. L’ensemble des contrôles est consultable à l’avance. Les confirmations portent sur des gestes simulés, à distance de toute manipulation. Une reprise motivée de la VAT est possible avant les prises. Un doute suspend la simulation. Après traitement, les agents doivent relire le plan et les fiches sans compte rendu sont à reprendre. Une photo fictive accompagne chaque compte rendu de pose et de dépose. Le chargé de travaux relit ou refuse la déclaration avant la dépêche de confirmation.
6. Simuler le briefing, consigner une revue à chaque poste et déplacement, rassembler les retours de fin, puis documenter les retraits et le bilan. L’application n’adresse aucun ordre à l’exploitant.
7. Exporter le journal JSON sans photos et la fiche imprimable avant tout changement de révision. Les anciennes simulations 0.4 et 0.5 sont accessibles en consultation. Exporter puis interrompre la précédente si elle est encore ouverte. Un ancien brouillon peut être complété dans **Préparer**. Pour essayer l’exemple neuf, sauvegarder le brouillon puis ouvrir **Menu → Charger le scénario école**.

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
- `site/field.js` contient les trames de simulation et `site/workbench.js` les écrans de suivi.\n- `site/model.js` regroupe les contrôles métier de simulation utilisés des deux côtés.
- `site/app.js` gère les vues, le stockage local, les exports et la synchronisation.
- `server.cjs` gère les profils, les conflits et les transactions SQLite.
- PDF.js 5.4.624 est embarqué localement avec sa licence Apache 2.0 dans site/pdfjs. Le rendu de certaines polices, PDF complexes ou chiffrés peut échouer. Limite d’entrée de 20 Mo, fond converti à 3 200 pixels au maximum. Aucun étalonnage.
- Lancer `npm test` pour les contrôles du modèle, du serveur et des ressources. Pour la recette graphique, installer Playwright Python avec Chromium et lancer `python tests/browser.py` puis `python tests/mobile.py`. La variable CHROME peut indiquer un exécutable de test.

Voir [l’analyse des règles et des écarts](docs/Analyse-PEC.md) et [l’architecture cible](docs/ARCHITECTURE_PRODUCTION_SECURITÉ.md).

## Installation Android par Termux
 
[Ouvrir PEC pour l’installer depuis Chrome](https://ghostbuilderdev.github.io/catena-pwa/index.html?installer=060). Termux reste facultatif.

L’[application en ligne](https://ghostbuilderdev.github.io/catena-pwa/) utilise le stockage du navigateur. Le script installer-pec.sh télécharge [l’archive 0.6.0](PEC-0.6.0.zip), vérifie son SHA-256, conserve chaque installation dans un dossier distinct et ouvre la PWA publiée après détection de sa version. Le script ne déploie pas de service distant, ne transmet aucun plan et ne modifie aucun clone de travail. Les anciens raccourcis concepteur et coordination ouvrent la nouvelle interface. Fermer les anciennes fenêtres de la PWA après sauvegarde du travail pour activer le nouveau cache.
