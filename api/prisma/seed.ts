import { PrismaClient } from "@prisma/client";
import type { PointOfInterest } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {


  // Reset DB
  await prisma.placedEquipment.deleteMany({});
  await prisma.pointOfInterest.deleteMany({});
  await prisma.geometry.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.team.deleteMany({});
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
  const getTypeId = (name: string) =>
    equipmentTypes.find((et) => et.name === name)!.id;

  const teamNord = await prisma.team.create({
    data: {
      number: 101,
      name: "Sécurité Nord",
    },
  });

  const teamSud = await prisma.team.create({
    data: {
      number: 102,
      name: "Sécurité Sud",
    },
  });

  const teamLogistique = await prisma.team.create({
    data: {
      number: 103,
      name: "Logistique",
    },
  });


  const alice = await prisma.user.create({
    data: {
      firstName: "Alice",
      lastName: "Leroy",
      phone: "0601020304",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  const bob = await prisma.user.create({
    data: {
      firstName: "Bob",
      lastName: "Martin",
      phone: "0605060708",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  const charlie = await prisma.user.create({
    data: {
      firstName: "Charlie",
      lastName: "Dupont",
      phone: "0611223344",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamSud.id }],
      },
    },
  });

  const dave = await prisma.user.create({
    data: {
      firstName: "Dave",
      lastName: "Vide",
      phone: "0655443322",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamLogistique.id }],
      },
    },
  });

  
  const robertsauProject = await prisma.project.create({
    data: {
      name: "Sécurisation Robertsau",
      date: new Date("2025-09-01"),
      startDate: new Date("2025-09-01"),
      endDate: new Date("2025-09-15"),
      teams: {
        connect: [
          { id: teamNord.id },
          { id: teamSud.id },
          { id: teamLogistique.id },
        ],
      },
    },
  });

  // Géométrie octogonale pour Robertsau (zone autour de la Robertsau)
  const geoRobertsau = await prisma.geometry.create({
    data: {
      projectId: robertsauProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.787, 48.598],  // Point 1 (Sud)
          [7.795, 48.596],  // Point 2 (Sud-Est)
          [7.802, 48.600],  // Point 3 (Est)
          [7.805, 48.608],  // Point 4 (Nord-Est)
          [7.802, 48.616],  // Point 5 (Nord)
          [7.795, 48.620],  // Point 6 (Nord-Ouest)
          [7.787, 48.618],  // Point 7 (Ouest)
          [7.783, 48.608],  // Point 8 (Sud-Ouest)
          [7.787, 48.598]   // Fermeture
        ]]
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
    { name: "Parc de Pourtalès", address: "161 Rue Mélanie, 67000 Strasbourg", lat: 48.6217, lon: 7.7939, comment: "Grand parc historique avec château", orderIndex: 1 },
    { name: "Église Saint-Louis de la Robertsau", address: "2 Rue de la Carpe Haute, 67000 Strasbourg", lat: 48.5988, lon: 7.7901, comment: "Église néo-gothique construite en 1900", orderIndex: 2 },
    { name: "École élémentaire Rousseau", address: "162 Route de la Wantzenau, 67000 Strasbourg", lat: 48.6034, lon: 7.7856, comment: "Établissement scolaire du quartier", orderIndex: 3 },
    { name: "Centre commercial Auchan Robertsau", address: "5 Rue Boecklin, 67000 Strasbourg", lat: 48.5975, lon: 7.7935, comment: "Centre commercial du quartier", orderIndex: 4 },
    { name: "Arrêt de tram Boecklin", address: "Avenue Boecklin, 67000 Strasbourg", lat: 48.5982, lon: 7.792, comment: "Terminus de la ligne E", orderIndex: 5 },
    { name: "Jardin des 2 Rives", address: "Rue du Rhin Napoléon", lat: 48.6045, lon: 7.8021, comment: "Parc transfrontalier", orderIndex: 6 },
    { name: "Piscine de la Kibitzenau", address: "7 Rue Plaine des Bouchers", lat: 48.6011, lon: 7.7992, comment: "Piscine du quartier", orderIndex: 7 },
    { name: "Maison de la Robertsau", address: "1 Rue de la Carpe Haute", lat: 48.599, lon: 7.7898, comment: "Centre socioculturel", orderIndex: 8 },
    { name: "Forêt de la Robertsau", address: "Rue Mélanie", lat: 48.6195, lon: 7.8021, comment: "Forêt urbaine", orderIndex: 9 },
    { name: "Port Autonome de Strasbourg", address: "Rue du Havre", lat: 48.6089, lon: 7.8102, comment: "Zone portuaire", orderIndex: 10 },
  ];

  function getGeometryForPoi(poi: PoiSeed) {
    // Tous les POI du projet Robertsau sont dans la même géométrie octogonale
    return geoRobertsau;
  }

  const createdPois: PointOfInterest[] = [];
  const now = new Date();

  for (const poiData of poisData) {
    const geometry = getGeometryForPoi(poiData);

    const poi = await prisma.pointOfInterest.create({
      data: {
        ...poiData,
        photos: [],
        geometryId: geometry.id,
        expectedInstall: new Date(now.getTime() + poiData.orderIndex * 15 * 60 * 1000),
        expectedRemove: new Date(now.getTime() + (poiData.orderIndex * 15 + 120) * 60 * 1000),
      },
    });

    createdPois.push(poi);
  }

  const getPoi = (name: string) =>
    createdPois.find((p) => p.name === name)!;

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

  // Projet 2 : Marché de Noël (en cours, se termine dans 27 jours)
  const marcheNoelProject = await prisma.project.create({
    data: {
      name: "Marché de Noël 2025",
      date: new Date("2025-11-25"),
      startDate: new Date("2025-11-25"),
      endDate: new Date("2025-12-30"),
      teams: {
        connect: [{ id: teamNord.id }, { id: teamSud.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: marcheNoelProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.745, 48.583],
          [7.755, 48.583],
          [7.755, 48.588],
          [7.745, 48.588],
          [7.745, 48.583]
        ]]
      },
    },
  });

  console.log("✅ Seed Marché de Noël DONE!");

  // Projet 3 : Marathon Strasbourg-Europe (terminé depuis 49 jours)
  const marathonProject = await prisma.project.create({
    data: {
      name: "Marathon Strasbourg-Europe",
      date: new Date("2025-10-15"),
      startDate: new Date("2025-10-15"),
      endDate: new Date("2025-10-15"),
      teams: {
        connect: [{ id: teamLogistique.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: marathonProject.id,
      type: "polygon",
      data: {
        type: "LineString",
        coordinates: [
          [7.750, 48.580],
          [7.760, 48.585],
          [7.770, 48.590],
          [7.780, 48.595]
        ]
      },
    },
  });

  console.log("✅ Seed Marathon DONE!");

  // Projet 4 : Fête de la Musique (terminé depuis 165 jours)
  const feteMusiqueProject = await prisma.project.create({
    data: {
      name: "Fête de la Musique 2025",
      date: new Date("2025-06-21"),
      startDate: new Date("2025-06-21"),
      endDate: new Date("2025-06-21"),
      teams: {
        connect: [{ id: teamSud.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: feteMusiqueProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.746, 48.575],  // Point 1 (Sud)
          [7.752, 48.577],  // Point 2 (Sud-Est)
          [7.750, 48.582],  // Point 3 (Nord-Est)
          [7.742, 48.582],  // Point 4 (Nord-Ouest)
          [7.740, 48.577],  // Point 5 (Sud-Ouest)
          [7.746, 48.575]   // Fermeture
        ]]
      },
    },
  });

  console.log("✅ Seed Fête de la Musique DONE!");

  // Projet 5 : Concert Place Kléber (urgent, dans 5 jours)
  const concertKleberProject = await prisma.project.create({
    data: {
      name: "Concert Place Kléber",
      date: new Date("2025-12-08"),
      startDate: new Date("2025-12-08"),
      endDate: new Date("2025-12-08"),
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: concertKleberProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.744, 48.584],
          [7.746, 48.584],
          [7.746, 48.586],
          [7.744, 48.586],
          [7.744, 48.584]
        ]]
      },
    },
  });

  console.log("✅ Seed Concert Kléber DONE!");

  // Projet 6 : Nouvel An Strasbourg (dans 29 jours)
  const nouvelAnProject = await prisma.project.create({
    data: {
      name: "Réveillon du Nouvel An",
      date: new Date("2025-12-31"),
      startDate: new Date("2025-12-31"),
      endDate: new Date("2026-01-01"),
      teams: {
        connect: [{ id: teamNord.id }, { id: teamSud.id }, { id: teamLogistique.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: nouvelAnProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.740, 48.580],
          [7.750, 48.580],
          [7.750, 48.590],
          [7.740, 48.590],
          [7.740, 48.580]
        ]]
      },
    },
  });

  console.log("✅ Seed Nouvel An DONE!");

  // Projet 7 : Défilé Carnaval (dans 2 mois)
  const carnavalProject = await prisma.project.create({
    data: {
      name: "Défilé de Carnaval",
      date: new Date("2026-02-15"),
      startDate: new Date("2026-02-15"),
      endDate: new Date("2026-02-15"),
      teams: {
        connect: [{ id: teamSud.id }, { id: teamLogistique.id }],
      },
    },
  });

  await prisma.geometry.create({
    data: {
      projectId: carnavalProject.id,
      type: "polygon",
      data: {
        type: "LineString",
        coordinates: [
          [7.745, 48.582],
          [7.750, 48.584],
          [7.755, 48.586],
          [7.760, 48.588]
        ]
      },
    },
  });

  console.log("✅ Seed Carnaval DONE!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
