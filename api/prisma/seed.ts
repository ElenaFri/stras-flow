import { PrismaClient, PointOfInterest } from "@prisma/client";

import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database (Robertsau)...");

  await prisma.placedEquipment.deleteMany({});
  await prisma.pointOfInterest.deleteMany({});
  await prisma.geometry.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.team.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.equipmentType.deleteMany({});
  await prisma.$executeRawUnsafe(`DELETE FROM sqlite_sequence;`);


  const equipmentTypesData = [
    {
      name: "Glissières béton armé",
      description: "60 cm de large – Longueur de 2 mètres ou 1 mètre",
      sizes: ["2m", "1m"],
    },
    {
      name: "Blocs de béton",
      description: "0,6m x 0,6m x 1m ou 0,6m x 0,6m x 2,5m",
      sizes: ["0.6x0.6x1m", "0.6x0.6x2.5m"],
    },
    {
      name: "Barrières Vauban",
      description: "Barrières de 2 mètres",
      sizes: ["2m"],
    },
    {
      name: "Barrières Héras",
      description: "Barrières de 3,5 mètres — avec voile d'occultation",
      sizes: ["3.5m"],
    },
    {
      name: "Obstacles",
      description: "Largeur : 0,95m à 1,05m",
      sizes: ["0.95m", "1.05m"],
    },
    {
      name: "Engins de blocage",
      description: "Longueurs : 8m / 9,35m / 9,5m / 11m / 16m",
      sizes: ["8m", "9.35m", "9.5m", "11m", "16m"],
    },
  ];

  await prisma.equipmentType.createMany({ data: equipmentTypesData });

  const equipmentTypes = await prisma.equipmentType.findMany();
  const getTypeId = (name: string) => {
    const t = equipmentTypes.find((et) => et.name === name);
    if (!t) {
      throw new Error(`EquipmentType not found: ${name}`);
    }
    return t.id;
  };

  const adminPwd = await bcrypt.hash("admin123", 10);
  const userPwd = await bcrypt.hash("user123", 10);

  const admin = await prisma.user.create({
    data: {
      username: "admin",
      password: adminPwd,
      isAdmin: true,
      firstName: "Super",
      lastName: "Admin",
    },
  });

  const alice = await prisma.user.create({
    data: {
      username: "alice",
      password: userPwd,
      firstName: "Alice",
      lastName: "Leroy",
    },
  });

  const bob = await prisma.user.create({
    data: {
      username: "bob",
      password: userPwd,
      firstName: "Bob",
      lastName: "Martin",
    },
  });

  const charlie = await prisma.user.create({
    data: {
      username: "charlie",
      password: userPwd,
      firstName: "Charlie",
      lastName: "Dupont",
    },
  });

  const dave = await prisma.user.create({
    data: {
      username: "dave",
      password: userPwd,
      firstName: "Dave",
      lastName: "Vide",
    },
  });

  const teamNord = await prisma.team.create({
    data: {
      number: 101,
      name: "Sécurité Nord",
      members: { connect: [{ id: alice.id }, { id: bob.id }] },
    },
  });

  const teamSud = await prisma.team.create({
    data: {
      number: 102,
      name: "Sécurité Sud",
      members: { connect: [{ id: charlie.id }] },
    },
  });

  const teamLogistique = await prisma.team.create({
    data: {
      number: 103,
      name: "Logistique",
      members: { connect: [{ id: dave.id }] },
    },
  });


  const robertsauProject = await prisma.project.create({
    data: {
      name: "Sécurisation Robertsau",
      date: new Date("2025-09-01"),
      teams: {
        connect: [{ id: teamNord.id }, { id: teamSud.id }, { id: teamLogistique.id }],
      },
    },
  });

  const geoNord = await prisma.geometry.create({
    data: {
      projectId: robertsauProject.id,
      type: "polygon",
      data: {
        label: "Secteur Nord (Parc / Forêt)",
        coords: [
          [48.6205, 7.79],
          [48.623, 7.79],
          [48.623, 7.805],
          [48.6205, 7.805],
        ],
      },
    },
  });

  const geoCentre = await prisma.geometry.create({
    data: {
      projectId: robertsauProject.id,
      type: "polygon",
      data: {
        label: "Centre Robertsau",
        coords: [
          [48.596, 7.787],
          [48.605, 7.787],
          [48.605, 7.797],
          [48.596, 7.797],
        ],
      },
    },
  });

  const geoSud = await prisma.geometry.create({
    data: {
      projectId: robertsauProject.id,
      type: "polygon",
      data: {
        label: "Zone Sud / Port / Rhin",
        coords: [
          [48.599, 7.798],
          [48.611, 7.798],
          [48.611, 7.815],
          [48.599, 7.815],
        ],
      },
    },
  });

  type PoiSeed = {
    name: string;
    address: string;
    lat: number;
    lon: number;
    comment: string;
    orderIndex: number;
  };

  const poisData: PoiSeed[] = [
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

  // petite fonction pour décider dans quelle géométrie tombe le POI
  function getGeometryForPoi(poi: PoiSeed) {
    if (
      poi.name === "Parc de Pourtalès" ||
      poi.name === "Forêt de la Robertsau"
    ) {
      return geoNord;
    }

    if (
      poi.name === "Port Autonome de Strasbourg" ||
      poi.name === "Jardin des 2 Rives" ||
      poi.name === "Piscine de la Kibitzenau"
    ) {
      return geoSud;
    }

    // tout le reste au centre
    return geoCentre;
  }

  const createdPois: PointOfInterest[] = [];
  const now = new Date();

  for (const poiData of poisData) {
    const geometry = getGeometryForPoi(poiData);

    const poi = await prisma.pointOfInterest.create({
      data: {
        name: poiData.name,
        address: poiData.address,
        lat: poiData.lat,
        lon: poiData.lon,
        comment: poiData.comment,
        orderIndex: poiData.orderIndex,
        photos: [],
        geometryId: geometry.id,
        expectedInstall: new Date(now.getTime() + poiData.orderIndex * 15 * 60 * 1000), // +15min par ordre
        expectedRemove: new Date(
          now.getTime() + (poiData.orderIndex * 15 + 120) * 60 * 1000
        ), // +2h après install
      },
    });

    createdPois.push(poi);
  }

  // helper pour retrouver un POI par son nom
  const getPoi = (name: string) => {
    const poi = createdPois.find((p) => p.name === name);
    if (!poi) throw new Error(`POI not found: ${name}`);
    return poi;
  };
  

  // Parc de Pourtalès - Barrières Vauban + Blocs de béton
  {
    const poi = getPoi("Parc de Pourtalès");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Barrières Vauban"),
        quantity: 8,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Blocs de béton"),
        quantity: 4,
        lat: poi.lat + 0.0001,
        lon: poi.lon + 0.0001,
        poiId: poi.id,
      },
    });
  }

  // Centre commercial Auchan - Glissières + Barrières Héras
  {
    const poi = getPoi("Centre commercial Auchan Robertsau");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Glissières béton armé"),
        quantity: 12,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Barrières Héras"),
        quantity: 6,
        lat: poi.lat + 0.0002,
        lon: poi.lon - 0.0001,
        poiId: poi.id,
      },
    });
  }

  // Arrêt de tram Boecklin - Obstacles
  {
    const poi = getPoi("Arrêt de tram Boecklin");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Obstacles"),
        quantity: 10,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });
  }

  // Jardin des 2 Rives - Barrières Vauban
  {
    const poi = getPoi("Jardin des 2 Rives");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Barrières Vauban"),
        quantity: 5,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });
  }

  // École élémentaire Rousseau - Barrières Héras + Blocs de béton
  {
    const poi = getPoi("École élémentaire Rousseau");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Barrières Héras"),
        quantity: 15,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Blocs de béton"),
        quantity: 6,
        lat: poi.lat + 0.0001,
        lon: poi.lon - 0.0001,
        poiId: poi.id,
      },
    });
  }

  // Port Autonome - Engins de blocage + Glissières béton armé
  {
    const poi = getPoi("Port Autonome de Strasbourg");

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Engins de blocage"),
        quantity: 2,
        lat: poi.lat,
        lon: poi.lon,
        poiId: poi.id,
      },
    });

    await prisma.placedEquipment.create({
      data: {
        typeId: getTypeId("Glissières béton armé"),
        quantity: 20,
        lat: poi.lat + 0.0003,
        lon: poi.lon + 0.0002,
        poiId: poi.id,
      },
    });
  }

  console.log("✅ Seed Robertsau DONE!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
