import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  // 1) Types d'équipements
  const types = [
    {
      name: "Glissières béton armé",
      description: "60 cm de large – Longueur de 2 mètres ou 1 mètre",
      sizes: ["2m", "1m"]   
    },
    {
      name: "Blocs de béton",
      description: "0,6m x 0,6m x 1m ou 0,6m x 0,6m x 2,5m",
      sizes: ["0.6x0.6x1m", "0.6x0.6x2.5m"]
    },
    {
      name: "Barrières Vauban",
      description: "Barrières de 2 mètres",
      sizes: ["2m"]
    },
    {
      name: "Barrières Héras",
      description: "Barrières de 3,5 mètres — avec voile d'occultation",
      sizes: ["3.5m"]
    },
    {
      name: "Obstacles",
      description: "Largeur : 0,95m à 1,05m",
      sizes: ["0.95m", "1.05m"]
    },
    {
      name: "Engins de blocage",
      description: "Longueurs : 8m / 9,35m / 9,5m / 11m / 16m",
      sizes: ["8m", "9.35m", "9.5m", "11m", "16m"]
    }
  ];

  for (const t of types) {
    await prisma.equipmentType.upsert({
      where: { name: t.name },
      update: {},
      create: t
    });
  }

  // 2) Utilisateur admin
  const hashedPass = await bcrypt.hash("admin123", 10);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password: hashedPass,
      isAdmin: true
    }
  });

  // 3) Nettoyage et création des points d'intérêt du centre-ville de Strasbourg
  await prisma.placedEquipment.deleteMany({});
  await prisma.pointOfInterest.deleteMany({});
  
  const pois = [
    {
      name: "Place Kléber",
      address: "Place Kléber, 67000 Strasbourg",
      lat: 48.5839,
      lon: 7.7455,
      comment: "Place principale du centre-ville, marché de Noël",
      orderIndex: 1,
    },
    {
      name: "Cathédrale Notre-Dame",
      address: "Place de la Cathédrale, 67000 Strasbourg",
      lat: 48.5816,
      lon: 7.7507,
      comment: "Monument emblématique de Strasbourg",
      orderIndex: 2,
    },
    {
      name: "Place Broglie",
      address: "Place Broglie, 67000 Strasbourg",
      lat: 48.5847,
      lon: 7.7502,
      comment: "Place avec l'Opéra et l'Hôtel de Ville",
      orderIndex: 3,
    },
    {
      name: "Palais Rohan",
      address: "2 Place du Château, 67000 Strasbourg",
      lat: 48.5806,
      lon: 7.7525,
      comment: "Musée des Beaux-Arts, Arts décoratifs et Archéologie",
      orderIndex: 4,
    },
    {
      name: "Place Gutenberg",
      address: "Place Gutenberg, 67000 Strasbourg",
      lat: 48.5827,
      lon: 7.7481,
      comment: "Place avec statue de Gutenberg",
      orderIndex: 5,
    },
    {
      name: "Petite France",
      address: "Petite France, 67000 Strasbourg",
      lat: 48.5794,
      lon: 7.7398,
      comment: "Quartier historique pittoresque",
      orderIndex: 6,
    },
    {
      name: "Place de la République",
      address: "Place de la République, 67000 Strasbourg",
      lat: 48.5848,
      lon: 7.7571,
      comment: "Grande place avec le Palais du Rhin",
      orderIndex: 7,
    },
    {
      name: "Rue du Vieux-Marché-aux-Poissons",
      address: "Rue du Vieux-Marché-aux-Poissons, 67000 Strasbourg",
      lat: 48.5803,
      lon: 7.7447,
      comment: "Rue commerçante du centre historique",
      orderIndex: 8,
    },
    {
      name: "Place Saint-Étienne",
      address: "Place Saint-Étienne, 67000 Strasbourg",
      lat: 48.5823,
      lon: 7.7528,
      comment: "Place calme près de la Cathédrale",
      orderIndex: 9,
    },
    {
      name: "Ponts Couverts",
      address: "Ponts Couverts, 67000 Strasbourg",
      lat: 48.5792,
      lon: 7.7362,
      comment: "Anciens ponts fortifiés avec tours médiévales",
      orderIndex: 10,
    },
  ];

  const createdPois = [];
  for (const poiData of pois) {
    const poi = await prisma.pointOfInterest.create({
      data: {
        ...poiData,
        photos: [],
      },
    });
    createdPois.push(poi);
  }

  // 4) Création d'équipements pour certains POI
  // Parc de Pourtalès - Barrières pour sécuriser l'entrée
  await prisma.placedEquipment.create({
    data: {
      typeId: 3, // Barrières Vauban
      quantity: 8,
      lat: createdPois[0].lat,
      lon: createdPois[0].lon,
      poiId: createdPois[0].id,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: 2, // Blocs de béton
      quantity: 4,
      lat: createdPois[0].lat + 0.0001,
      lon: createdPois[0].lon + 0.0001,
      poiId: createdPois[0].id,
    },
  });

  // Centre commercial Auchan - Protection du parking
  await prisma.placedEquipment.create({
    data: {
      typeId: 1, // Glissières béton armé
      quantity: 12,
      lat: createdPois[3].lat,
      lon: createdPois[3].lon,
      poiId: createdPois[3].id,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: 4, // Barrières Héras
      quantity: 6,
      lat: createdPois[3].lat + 0.0002,
      lon: createdPois[3].lon - 0.0001,
      poiId: createdPois[3].id,
    },
  });

  // Arrêt de tram Boecklin - Sécurisation de la zone
  await prisma.placedEquipment.create({
    data: {
      typeId: 5, // Obstacles
      quantity: 10,
      lat: createdPois[4].lat,
      lon: createdPois[4].lon,
      poiId: createdPois[4].id,
    },
  });

  // Jardin des 2 Rives - Contrôle d'accès
  await prisma.placedEquipment.create({
    data: {
      typeId: 3, // Barrières Vauban
      quantity: 5,
      lat: createdPois[5].lat,
      lon: createdPois[5].lon,
      poiId: createdPois[5].id,
    },
  });

  // École élémentaire Rousseau - Protection des enfants
  await prisma.placedEquipment.create({
    data: {
      typeId: 4, // Barrières Héras
      quantity: 15,
      lat: createdPois[2].lat,
      lon: createdPois[2].lon,
      poiId: createdPois[2].id,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: 2, // Blocs de béton
      quantity: 6,
      lat: createdPois[2].lat + 0.0001,
      lon: createdPois[2].lon - 0.0001,
      poiId: createdPois[2].id,
    },
  });

  // Port Autonome - Zone industrielle sécurisée
  await prisma.placedEquipment.create({
    data: {
      typeId: 6, // Engins de blocage
      quantity: 2,
      lat: createdPois[9].lat,
      lon: createdPois[9].lon,
      poiId: createdPois[9].id,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: 1, // Glissières béton armé
      quantity: 20,
      lat: createdPois[9].lat + 0.0003,
      lon: createdPois[9].lon + 0.0002,
      poiId: createdPois[9].id,
    },
  });
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
