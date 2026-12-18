# PEC • Analyse des règles et des communications

**Revue documentaire du 18 décembre 2026.** Ce document explique les choix du prototype. Il ne prescrit aucun geste, aucune position de perche, aucune distance, aucune séquence de sécurité et aucun libellé de dépêche. Le ZIP d’origine contient une grille de correspondance datée, sans consigne locale approuvée ni exemplaire intégral du guide. Son contenu ne suffit pas pour paramétrer une intervention.

## 1. Portée des références

| Source et périmètre | Conséquence pour PEC |
|---|---|
| [Décret 2017-694, art. 50, version en vigueur depuis le 19 décembre 2024](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000054422158) | L’identification de l’installation et la prévention du risque électrique relèvent de la procédure applicable. Les objectifs couvrent l’isolement des sources, la prévention d’un retour de tension, la vérification d’absence de tension et la gestion des énergies résiduelles. L’ordre de certaines mesures dépend de l’installation. Une saisie ou une photographie ne démontre aucun de ces états. |
| [Même article, parties II et suivantes](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000054422158) | L’employeur, l’exploitant et les intervenants habilités ont des responsabilités distinctes. PEC ne vérifie ni la désignation du chargé de consignation ni les habilitations. Un logiciel ordinaire de suivi ne remplit pas, à lui seul, les conditions d’un système informatique asservi. |
| [Guide SERCE, SNCF et OPPBTP, édition d’avril 2023, v2](https://www.preventionbtp.fr/ressources/documentation/ouvrage/consignation-pour-travaux-catenaires-mode-operatoire_H8gge6zDyWbtVswkfR9PpV) | Le sommaire public distingue préparation, demande, première étape et remise de son attestation, deuxième étape, période de travail, fin, levée des mesures, avis de cessation et déconsignation. Le prototype enregistre des références fictives et des retours sur des repères. Il n’exécute pas la procédure. |
| [Règlement d’exécution 2019/773, appendice C](https://eur-lex.europa.eu/eli/reg_impl/2019/773/oj/fra) | Le cadre cité traite notamment des échanges entre personnel de bord et aiguilleur. L’identification, la localisation, la clarté du message, sa répétition et la correction des incompréhensions ont inspiré le dialogue de test. Cette référence ne fixe pas le protocole de perchage. |
| [Décret 2026-629 du 10 juillet 2026](https://www.legifrance.gouv.fr/eli/decret/2026/7/10/2026-629/jo/texte) | Son entrée en vigueur est fixée au 1er janvier 2028. Prévoir une nouvelle revue de la réglementation et des textes d’application avant tout projet industriel. |

## 2. Modèle documentaire proposé

Le premier objet commun est la **révision du plan**. Le brouillon reste modifiable par le concepteur. La coordination fige séparément le fond, les traits, les numéros, les localisations, les deux classements, les profils et le canal déclaré. Une modification ultérieure du brouillon ne change pas la révision en cours.

| Question posée pendant l’exercice | Trace attendue | Limite à traiter avant tout usage réel |
|---|---|---|
| De quelle zone parle-t-on ? | Dossier, ligne, voie, limites, régime, référence, indice, localisation et numéro | Vérification indépendante du document approuvé, de sa validité et de sa correspondance terrain. |
| Qui a reçu quoi ? | Profil affecté, lecture de la révision, horodatage de la saisie | Annuaire, identité forte, habilitations, périmètres, relève et révocation. |
| Sur quel groupe porte la saisie ? | Un rang de pose et un rang de retrait distincts du numéro. Plusieurs repères peuvent partager un rang dans l’exercice. | Valider chaque dépendance, chaque possibilité de simultanéité et la règle de levée applicable. Le logiciel ne garantit ni l’ordre inverse ni un ordre conforme. |
| Que dit l’agent ? | Phase, profil, repère, commentaire et photo fictive | Preuve de provenance, contrôle externe, conditions d’usage du téléphone, protection des données. |
| Le message a-t-il été compris ? | Auteur, destinataire, révision, contexte, texte, retour lié et confirmation de l’émetteur | Procédure de communication locale, contrôle de l’interlocuteur, canal prescrit, délais, gestion des erreurs et indisponibilités. La confirmation est manuelle. |
| Un doute existe-t-il ? | Écart horodaté, suspension de la progression, réponse motivée par écart puis relecture | Une alerte sans connexion n’est pas acheminée. La voie d’alerte reconnue par l’exploitant reste indispensable. Les écarts ne remplacent pas le traitement terrain. |
| Que signifie une fin de suivi ? | Référence fictive et journal de l’exercice | Aucune autorisation de travail, restitution de zone, déconsignation ou décision de réalimentation. |

## 3. Points à décider avec l’exploitant

- **Documents** — Identifier les référentiels en vigueur pour chaque régime, la source des fonds, la gestion d’indice, les limites, les éventuelles zones mixtes et les règles de changement de plan. Les six symboles d’origine ont été conservés à la demande du concepteur. Leur conformité graphique n’a pas été attestée.
- **Responsabilités** — Établir la matrice des rôles et délégations, les incompatibilités, les contrôles physiques et la conduite à tenir en cas de relève. Le responsable et les agents de la maquette sont des profils génériques.
- **Échanges** — Valider les mentions obligatoires, appellations, formule de retour, cas d’erreur, communication interrompue, indisponibilité du destinataire ou du support numérique, escalade, moyens de secours et conservation des preuves. Aucun modèle de dépêche officielle n’est fourni.
- **Sûreté et cybersécurité** — Faire analyser les risques et les défaillances, vérifier le cadre réglementaire et l’acceptation du changement, organiser une revue indépendante du logiciel, protéger les données, tester les sauvegardes et prévoir le retrait d’une version défectueuse. Un essai concluant ne vaut pas autorisation de mise en service.

## 4. Recette sur données fictives

Essayer un mauvais profil, un numéro dupliqué, une déclaration sur un groupe ultérieur, une photo manquante, un retour non confirmé, deux écarts simultanés, un changement de plan, deux écritures concurrentes, une interruption réseau et un redémarrage du serveur. Vérifier les traces et les refus. En cas d’écart entre le journal et l’écran, conserver les résultats de l’essai et interrompre la recette.

La V0.4 n’a pas été évaluée sur un réseau ferroviaire, en situation de travail, sur deux appareils physiques, ni par une autorité de sécurité. Les prototypes de messagerie et de synchronisation sont destinés à éprouver les besoins utilisateurs.
