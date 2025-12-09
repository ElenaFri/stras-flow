#  StrasFlow – Backend API

Backend **Express + TypeScript + Prisma + SQLite**
avec **JWT Auth**, gestion des **équipements** et des **points d’intérêt**.

---

##  Installation (sans Docker)

### 1️⃣ Installer les dépendances

```bash
npm install
```

### 2️⃣ Lancer Prisma

```bash
npx prisma generate
npx prisma migrate dev
```

### 3️⃣ Lancer le serveur

```bash
npm run dev
```

Le serveur tourne sur : **[http://localhost:4000](http://localhost:4000)**

---

##  Exécution avec Docker

### 1️⃣ Build & run

```bash
docker-compose up --build
```

---

##  Structure du projet

```
backend/
 ├── src/
 │   ├── app.ts
 │   ├── server.ts
 │   ├── routes/
 │   ├── controllers/
 │   ├── services/
 │   ├── middleware/
 │   └── schemas/
 │   └── utils/
 ├── prisma/
 │   ├── dev.db
 │   ├── schema.prisma
 │   └── migrations/
 ├── public/photos/
 ├── tester.html
 ├── docker-compose.yml
 ├── Dockerfile
 ├── package.json
 └── README.md
```

---

##  AUTH

### **POST** `/api/auth/login`

Authentification via JWT.

---

##  Equipment Types

| Méthode | Endpoint                | Description     |
| ------- | ----------------------- | --------------- |
| GET     | `/api/types`            | Liste des types |
| GET     | `/api/types/:id`        | Type par ID     |
| GET     | `/api/types/name/:name` | Type par nom    |
| POST    | `/api/types`            | Création        |
| PUT     | `/api/types/:id`        | Mise à jour     |
| DELETE  | `/api/types/:id`        | Suppression     |

---

##  Equipments Placed

| Méthode | Endpoint              | Description                  |
| ------- | --------------------- | ---------------------------- |
| GET     | `/api/equipments`     | Liste des équipements placés |
| POST    | `/api/equipments`     | Création                     |
| PUT     | `/api/equipments/:id` | Mise à jour                  |
| DELETE  | `/api/equipments/:id` | Suppression                  |

---

##  Points of Interest

| Méthode | Endpoint          | Description                |
| ------- | ----------------- | -------------------------- |
| GET     | `/api/points`     | Liste des points d’intérêt |
| POST    | `/api/points`     | Création                   |
| PUT     | `/api/points/:id` | Mise à jour                |
| DELETE  | `/api/points/:id` | Suppression                |

---

##  Fichier de test

Un fichier **tester.html** est fourni dans le projet pour tester tous les endpoints sans utiliser Postman.
