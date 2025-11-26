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

  // 3) Nettoyage et création des points d'intérêt de la Robertsau
  await prisma.placedEquipment.deleteMany({});
  await prisma.pointOfInterest.deleteMany({});
  
  const pois = [
    {
      name: "Parc de Pourtalès",
      address: "161 Rue Mélanie, 67000 Strasbourg",
      lat: 48.6217,
      lon: 7.7939,
      comment: "Grand parc historique avec château",
      orderIndex: 1,
    },
    {
      name: "Église Saint-Louis de la Robertsau",
      address: "2 Rue de la Carpe Haute, 67000 Strasbourg",
      lat: 48.5988,
      lon: 7.7901,
      comment: "Église néo-gothique construite en 1900",
      orderIndex: 2,
    },
    {
      name: "École élémentaire Rousseau",
      address: "162 Route de la Wantzenau, 67000 Strasbourg",
      lat: 48.6034,
      lon: 7.7856,
      comment: "Établissement scolaire du quartier",
      orderIndex: 3,
    },
    {
      name: "Centre commercial Auchan Robertsau",
      address: "5 Rue Boecklin, 67000 Strasbourg",
      lat: 48.5975,
      lon: 7.7935,
      comment: "Centre commercial principal du quartier",
      orderIndex: 4,
    },
    {
      name: "Arrêt de tram Boecklin",
      address: "Avenue Boecklin, 67000 Strasbourg",
      lat: 48.5982,
      lon: 7.7920,
      comment: "Terminus de la ligne E",
      orderIndex: 5,
    },
    {
      name: "Jardin des 2 Rives",
      address: "Rue du Rhin Napoléon, 67100 Strasbourg",
      lat: 48.6045,
      lon: 7.8021,
      comment: "Parc transfrontalier France-Allemagne",
      orderIndex: 6,
    },
    {
      name: "Piscine de la Kibitzenau",
      address: "7 Rue de la Plaine des Bouchers, 67000 Strasbourg",
      lat: 48.6011,
      lon: 7.7992,
      comment: "Complexe aquatique du quartier",
      orderIndex: 7,
    },
    {
      name: "Maison de la Robertsau",
      address: "1 Rue de la Carpe Haute, 67000 Strasbourg",
      lat: 48.5990,
      lon: 7.7898,
      comment: "Centre socioculturel du quartier",
      orderIndex: 8,
    },
    {
      name: "Forêt de la Robertsau",
      address: "Rue Mélanie, 67000 Strasbourg",
      lat: 48.6195,
      lon: 7.8021,
      comment: "Forêt urbaine le long du Rhin",
      orderIndex: 9,
    },
    {
      name: "Port Autonome de Strasbourg",
      address: "Rue du Havre, 67100 Strasbourg",
      lat: 48.6089,
      lon: 7.8102,
      comment: "Zone portuaire et industrielle",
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
