# StrasFlow - Version 1 "Frigg"

![Status](https://img.shields.io/badge/status-wip-violet)
[![Coverage](https://git.unistra.fr/fenrir/stras-flow/badges/feature/12-amends/coverage.svg)](https://git.unistra.fr/fenrir/stras-flow/-/pipelines)
![Runner](https://img.shields.io/badge/runner-docker%20node:24--alpine-blue?logo=docker)

## Équipe de développement

- **_Backend :_** [Yasmine CHETTATI](https://git.unistra.fr/ychettati) + [Elena FRISON](https://git.unistra.fr/e.frison)
- **_Frontend web :_** [Anatole VOLTZ](https://git.unistra.fr/anatole.voltz) + [Yuri SMOLIAK](https://git.unistra.fr/ysmoliak)
- **_Frontend mobile :_** [Amine BENOMAR](https://git.unistra.fr/abenomar) + [Matthias SAMI](https://git.unistra.fr/msami)
- **_Cheffe de projet :_** Elena FRISON

## Screenshots

![Client lourd - Lancement](visuals/screenshots/web_launch.png)

![Client lourd - Écran principal](visuals/screenshots/web_main.png)

<p>
  <img src="visuals/screenshots/web_add_poi.png" alt="Client lourd - Ajout d'un point d'intérêt" width="30%" />
  <img src="visuals/screenshots/web_add_equipment.png" alt="Client lourd - Ajout d'un équipement" width="30%" />
  <img src="visuals/screenshots/web_select_to_print.png" alt="Client lourd - Sélection des points à imprimer" width="30%" />  
</p>

## Règles de collaboration Git

### Branches protégées

- `main` : Production - Push direct interdit - Merge requests uniquement
- `develop` : Intégration - Réservé aux mainteneurs
- `feature/<ticket_n>-<feature_name>` : Fonctionnalités - Push autorisé par le créateur uniquement
- `git push --force` est interdit (sur GitLab)
- Les _Git hooks_ sont recommandés
- Les branches `feature/*` sont backupées tous les jours sur un autre dépôt, privé

### Workflow recommandé

1. Créer sa branche (elle peut dériver d'une autre) : `feature/<ticket_number>-<feature_name>`
2. Développer et tester localement
3. Pusher sur sa branche
4. Créer une _Merge Request_ vers `develop`, ou vers la branche forkée
5. _Review_ et _merge_ par un mainteneur sur `develop`, par l'auteur de la branche si branche forkée

## Architecture du projet

```
.
├── README.md
├── .gitignore
├── .gitlab-ci.yml
├── docker-compose.yml
│
├── api/                            # API
├── docs/                           # Documentation
├── mobile/                         # Client mobile
│   └── tests                       # Tests
├── scripts/                        # Scripts (notamment pour la CI/CD)
├── visuals/                        # Maquettes, design, screenshoot
├── web/                            # Client lourd
│   ├── public/                     # Données (carte)
│   ├── tests/                      # Tests
│   └── Dockerfile
└── websocket-server/               # Mini-serveur de synchronisation
```

## Cahier des charges

### User Story (besoins exprimés)

Lors de manifestations dans l’espace public de la ville de Strasbourg, de nombreuses opérations de logistique sont nécessaires pour assurer le bon déroulement et la sécurisation de l’événement. Les services de la ville sont amenés à poser des barrières pour sécuriser ou gérer les flux de spectateurs, mettre en place des blocs de béton ou des engins pour éviter la pénétration de véhicules dans les zones de spectacle, poser des tribunes, proposer des auges pour la prise d’eau, installer des prises électriques, …

Cette logistique permettant d’assurer la tenue d’événements sur le territoire de Strasbourg, nécessite d’être analysée en amont et d’être intelligemment construite pour assurer sa mise en œuvre de manière efficace en toute sécurité pour les personnes et les biens.

Aussi, afin de faciliter les différentes étapes de ce travail, il est proposé de développer un outil d'aide à la planification d'événements.

### Product Backlog (fonctionnalités attendues et contraintes)

#### Technologies à utiliser

- L'outil de planification doit être utilisable localement sur poste de travail sans accès réseau ou internet.
- Le développement doit être clairement structuré et documenté, afin de permettre la maintenance et l'évolution de l'application.
- L'accès à l'application doit être sécurisé.

#### Périmètre de l'activité

- Opérations de logistique sur les voies publiques de la ville de Strasbourg (zone pouvant être étendue à l'Eurométropole).
- Liste des équipements nécessaires pour la logistique (barrières, etc.) : voir le document [ici](https://docs.google.com/document/d/1egM0YkQwXpFQsU0ZBYZg0PJSASqp9LlioGetXlEXbEg/edit).

## Sprint Backlog (du 24 novembre au 5 décembre)

Cette version vient compléter le prototype précédent en ajoutant les fonctionnalités nécessaires pour obtenir une première version exploitable de l'outil. Pour cela, il convient d'ajouter la possibilité de s'authentifier de manière sécurisée, de sauvegarder différents projets d'événements et d'enregistrer les informations chronologiques de pose et dépose des équipements liés aux points à sécuriser.

#### Fonctionnalités attendues (application lourde)

- [ ] Authentification via login/mot de passe sécurisé pour accéder à l'application compte admin créé à l'installation (le mot de passe est demandé lors de l'installation)
    
**Gestion des personnels**

- [ ] création, modification, suppression d'une personne (nom, prénom)
- [ ] création, modification, suppression d'une équipe (numéro, nom, liste des membres)
    
**Gestion des projets d'événement**

- [ ] création, modification, suppression d'un projet d'événement, identifié par un nom, une date et un ensemble de géométries permettant de le décrire (zone de couverture, tracé de la course, etc.)
- [ ] sauvegarde des projets dans un format sécurisé non lisible hors de l'application
- [ ] sélection et visualisation d'un projet existant
- [ ] modification du projet sélectionné (ajout de point d'intérêt, modification, déplacement, suppression, récupération de nouveaux points via mobile, etc.)
    
**Gestion des points à sécuriser**

- [ ] ajout d'indications temporelles liée à un point (dates et heures prévues de pose et de dépose)
- [ ] affichage chronologique (listes) des points à sécuriser (une liste de pose et une liste de dépose)

#### Fonctionnalités attendues (application mobile)

- [ ] Affectation du mobile à un projet d'événement via QRCode sur l'application lourde (transfert des informations globales sur le projet)
- [ ] Visualisation des géométries liés au projet courant
- [x] Fonctionnalités de la v0 : saisie de points, géolocalistation, transfert vers l'application lourde

## Sprint Backlog (du 12 au 21 novembre 2025)

Cette version constituera un prototype permettant de valider les choix technologiques (notamment sur les outils de cartographie et d'export des fichiers Excel).

Attention : les applications ne doivent pas dépendre d'une connexion internet, toutes les ressources doivent être disponibles localement

#### Fonctionnalités attendues (application lourde)

- [x] affichage d'une carte offline de Strasbourg
- [x] navigation
- [x] recherche d'une adresse ou d'un lieu
- [x] placement sur la carte d'un type équipement sélectionné dans une liste de choix (barrière, bloc béton, etc.) en indiquant le nombre d'éléments de ce type placés
- [x] export possible des informations au format Excel (à définir avec le client)
- [x] génération d'un fichier PDF pour impression de la carte avec les informations pertinentes

#### Fonctionnalités attendues (application mobile)

- [x] affichage de sa position actuelle
- [x] enregistrement d'un point d'intérêt (coordonnées GPS + commentaire textuel + photos)
- [ ] affichage et ordonnancement de la liste des points d'intérêt
- [x] simulation d'un déplacement ordonné dans la liste des points d'intérêt (détection automatique de l'arrivée à un point puis guidage vers le suivant)

#### Qualité de développement

- [x] Un pipeline d'intégration continue doit être mis en place pour l'application web avec GitLab CI permettant de la builder, de la tester et d'analyser la qualité du code.
  - Un commit n'est validé que si son nom est conforme à [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/).
  - Le code TS/JS est vérifié à chaque push, mais l'échec est toléré.
  - Les tests unitaires sont réalisés à chaque push, et il est exigé qu'ils passent.
  - Les tests (linting et tests unitaires) ne sont réalisés que si un fichier de code a changé.
  - La couverture de code est affichée dans le readme.
  - Un backup des branches des features (non protégées contre les pushs directs) est réalisé tous les soirs et envoyé vers un dépôt privé distant.
- [x] Concevoir une image docker conteneurisant votre application web et qui puisse être déployée rapidement et facilement :

## Déploiement

1. Installer les dépendances (au premier run) :

```bash
./docker.sh install
```

2. Configurer l'environnement de l'API :

```bash
cp api/.env.example api/.env
```

> Modifier `api/.env` pour changer `JWT_SECRET` ultérieurement.

3. Construire l'image Docker :

```
./docker.sh build
```

3. Tester (optionnel) :

```
./docker.sh test
```

4. Déployer :

```
./docker.sh deploy
```

5. Vérifier :

```
./docker.sh status
```

6. Accéder à l'application :

- Client : <http://localhost:3000>s
- API : <http://localhost:4000>

7. Gestion de l'application :

```
./docker.sh logs
./docker.sh stop
./docker.sh clean
```

### Image Docker

Description de l'image Docker obtenue :

- Build multi-stage (Node.js 24-alpine)
- Utilisateur non-root pour la sécurité
- Taille (API + client lourd) : 822MB
- Données OSM incluses (fonctionnement offline)
- `tini` pour gérer les signaux

### Fonctionnalités d'export

#### Export Excel

Bouton en bas à droite de la carte. Exporte tous les points d'intérêt et équipements au format `.xlsx` avec :

- Tableau formaté avec filtres automatiques
- En-tête aux couleurs de la charte graphique
- Ligne de total avec formule `SUBTOTAL()` dynamique
- Bordures et mise en page professionnelle
- **Bibliothèque utilisée :** `xlsx-js-style` (support complet des styles Excel)

#### Export PDF

Bouton PDF en bas à droite (à gauche du bouton Excel). Génère un PDF A4 paysage contenant :

- Page 1 : Capture d'écran de la carte centrée sur le POI sélectionné
- Page 2+ : Tableau de tous les points d'intérêt avec leurs équipements, commentaires et nombre de photos
- En-tête avec titre, dates de l'événement et date de génération
- Numérotation des pages et total général des équipements
- Bibliothèques utilisées :
  - `jspdf` : Génération du PDF
  - `modern-screenshot` : Capture de la carte (support natif des couleurs `oklch()` de Tailwind CSS v4)
