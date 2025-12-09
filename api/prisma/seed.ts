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

  const emma = await prisma.user.create({
    data: {
      firstName: "Emma",
      lastName: "Bernard",
      phone: "0678901234",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  const françois = await prisma.user.create({
    data: {
      firstName: "François",
      lastName: "Petit",
      phone: "0623456789",
      address: "Schiltigheim",
      teams: {
        connect: [{ id: teamSud.id }],
      },
    },
  });

  const gabrielle = await prisma.user.create({
    data: {
      firstName: "Gabrielle",
      lastName: "Rousseau",
      phone: "0634567890",
      address: "Illkirch",
      teams: {
        connect: [{ id: teamLogistique.id }],
      },
    },
  });

  const hugo = await prisma.user.create({
    data: {
      firstName: "Hugo",
      lastName: "Laurent",
      phone: "0645678901",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamNord.id }, { id: teamLogistique.id }],
      },
    },
  });

  const isabelle = await prisma.user.create({
    data: {
      firstName: "Isabelle",
      lastName: "Simon",
      phone: "0656789012",
      address: "Lingolsheim",
      teams: {
        connect: [{ id: teamSud.id }],
      },
    },
  });

  const julien = await prisma.user.create({
    data: {
      firstName: "Julien",
      lastName: "Moreau",
      phone: "0667890123",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  const karine = await prisma.user.create({
    data: {
      firstName: "Karine",
      lastName: "Garnier",
      phone: "0698765432",
      address: "Eckbolsheim",
      teams: {
        connect: [{ id: teamLogistique.id }],
      },
    },
  });

  const lucas = await prisma.user.create({
    data: {
      firstName: "Lucas",
      lastName: "Fabre",
      phone: "0687654321",
      address: "Strasbourg",
      teams: {
        connect: [{ id: teamSud.id }, { id: teamNord.id }],
      },
    },
  });

  console.log("✅ 12 utilisateurs créés!");

  
  const robertsauProject = await prisma.project.create({
    data: {
      name: "Sécurisation Robertsau",
      date: new Date("2025-09-01"),
      startDate: new Date("2025-09-01"),
      endDate: new Date("2025-09-15"),
      description: "Sécurisation du quartier Robertsau pendant les travaux.",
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

  // POIs pour Robertsau
  const poiRobertsau1 = await prisma.pointOfInterest.create({
    data: {
      name: "Entrée Nord Robertsau",
      address: "Route de la Wantzenau",
      lat: 48.604,
      lon: 7.790,
      comment: "Point d'accès principal nord",
      geometryId: geoRobertsau.id,
      orderIndex: 1,
      expectedInstall: new Date("2025-08-28T08:00:00Z"),
      expectedRemove: new Date("2025-09-16T14:00:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Blocs de béton"),
      quantity: 6,
      lat: poiRobertsau1.lat + 0.0001,
      lon: poiRobertsau1.lon + 0.0001,
      poiId: poiRobertsau1.id,
    },
  });

  const poiRobertsau2 = await prisma.pointOfInterest.create({
    data: {
      name: "Entrée Sud Robertsau",
      address: "Rue Boecklin",
      lat: 48.598,
      lon: 7.793,
      comment: "Point d'accès principal sud",
      geometryId: geoRobertsau.id,
      orderIndex: 2,
      expectedInstall: new Date("2025-08-28T09:30:00Z"),
      expectedRemove: new Date("2025-09-16T15:00:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 10,
      lat: poiRobertsau2.lat + 0.0002,
      lon: poiRobertsau2.lon + 0.0003,
      poiId: poiRobertsau2.id,
    },
  });

  const poiRobertsau3 = await prisma.pointOfInterest.create({
    data: {
      name: "Axe Est Robertsau",
      address: "Rue Mélanie",
      lat: 48.608,
      lon: 7.802,
      comment: "Sécurisation axe est",
      geometryId: geoRobertsau.id,
      orderIndex: 3,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Glissières béton armé"),
      quantity: 15,
      lat: poiRobertsau3.lat + 0.00008,
      lon: poiRobertsau3.lon + 0.00008,
      poiId: poiRobertsau3.id,
    },
  });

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

  const geoMarcheNoel = await prisma.geometry.create({
    data: {
      projectId: marcheNoelProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.744, 48.582],
          [7.757, 48.582],
          [7.757, 48.589],
          [7.744, 48.589],
          [7.744, 48.582]
        ]]
      },
    },
  });

  // POIs Marché de Noël
  const poiNoel1 = await prisma.pointOfInterest.create({
    data: {
      name: "Place Broglie",
      address: "Place Broglie, Strasbourg",
      lat: 48.585,
      lon: 7.747,
      comment: "Chalets marché de Noël",
      geometryId: geoMarcheNoel.id,
      orderIndex: 1,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 25,
      lat: poiNoel1.lat + 0.00005,
      lon: poiNoel1.lon + 0.00005,
      poiId: poiNoel1.id,
    },
  });

  const poiNoel2 = await prisma.pointOfInterest.create({
    data: {
      name: "Rue Mercière",
      address: "Rue Mercière",
      lat: 48.585,
      lon: 7.751,
      comment: "Zone marché centre-ville",
      geometryId: geoMarcheNoel.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Blocs de béton"),
      quantity: 12,
      lat: poiNoel2.lat + 0.00005,
      lon: poiNoel2.lon + 0.00005,
      poiId: poiNoel2.id,
    },
  });

  const poiNoel3 = await prisma.pointOfInterest.create({
    data: {
      name: "Petite France - Accès",
      address: "Rue du Bain aux Plantes",
      lat: 48.584,
      lon: 7.750,
      comment: "Contrôle accès Petite France",
      geometryId: geoMarcheNoel.id,
      orderIndex: 3,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Obstacles"),
      quantity: 8,
      lat: poiNoel3.lat + 0.00008,
      lon: poiNoel3.lon + 0.00008,
      poiId: poiNoel3.id,
    },
  });

  const poiNoel4 = await prisma.pointOfInterest.create({
    data: {
      name: "Place de la République",
      address: "Place de la République",
      lat: 48.584,
      lon: 7.746,
      comment: "Sécurisation place",
      geometryId: geoMarcheNoel.id,
      orderIndex: 4,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 12,
      lat: poiNoel4.lat + 0.00006,
      lon: poiNoel4.lon + 0.00006,
      poiId: poiNoel4.id,
    },
  });

  const poiNoel5 = await prisma.pointOfInterest.create({
    data: {
      name: "Rue du Vieux Marché aux Poissons",
      address: "Rue du Vieux Marché aux Poissons",
      lat: 48.586,
      lon: 7.752,
      comment: "Zone animations",
      geometryId: geoMarcheNoel.id,
      orderIndex: 5,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 18,
      lat: poiNoel5.lat + 0.00007,
      lon: poiNoel5.lon + 0.00007,
      poiId: poiNoel5.id,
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

  // Projet 5 : Concert Centre-Ville (urgent, dans 5 jours)
  const concertKleberProject = await prisma.project.create({
    data: {
      name: "Concert Centre-Ville",
      date: new Date("2025-12-08"),
      startDate: new Date("2025-12-08"),
      endDate: new Date("2025-12-08"),
      teams: {
        connect: [{ id: teamNord.id }],
      },
    },
  });

  const geoKleber = await prisma.geometry.create({
    data: {
      projectId: concertKleberProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.743, 48.583],
          [7.748, 48.583],
          [7.748, 48.587],
          [7.743, 48.587],
          [7.743, 48.583]
        ]]
      },
    },
  });

  // POIs Concert Kléber
  const poiKleber1 = await prisma.pointOfInterest.create({
    data: {
      name: "Place du Temple Neuf",
      address: "Place du Temple Neuf",
      lat: 48.585,
      lon: 7.745,
      comment: "Emplacement scène principale",
      geometryId: geoKleber.id,
      orderIndex: 1,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 30,
      lat: poiKleber1.lat + 0.00005,
      lon: poiKleber1.lon + 0.00005,
      poiId: poiKleber1.id,
    },
  });

  const poiKleber2 = await prisma.pointOfInterest.create({
    data: {
      name: "Quai Saint-Nicolas",
      address: "Quai Saint-Nicolas",
      lat: 48.5842,
      lon: 7.7443,
      comment: "Contrôle d'accès ouest",
      geometryId: geoKleber.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Blocs de béton"),
      quantity: 8,
      lat: poiKleber2.lat + 0.00008,
      lon: poiKleber2.lon + 0.00003,
      poiId: poiKleber2.id,
    },
  });

  const poiKleber3 = await prisma.pointOfInterest.create({
    data: {
      name: "Place du Marché aux Cochons de Lait",
      address: "Place du Marché aux Cochons de Lait",
      lat: 48.5853,
      lon: 7.7458,
      comment: "Contrôle d'accès est",
      geometryId: geoKleber.id,
      orderIndex: 3,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Obstacles"),
      quantity: 15,
      lat: poiKleber3.lat + 0.00006,
      lon: poiKleber3.lon + 0.00004,
      poiId: poiKleber3.id,
    },
  });

  console.log("✅ Seed Concert Centre-Ville DONE!");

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

  const geoNouvelAn = await prisma.geometry.create({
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

  // POIs Nouvel An
  const poiNouvelAn1 = await prisma.pointOfInterest.create({
    data: {
      name: "Place de la République",
      address: "Place de la République",
      lat: 48.584,
      lon: 7.745,
      comment: "Zone principale feux d'artifice",
      geometryId: geoNouvelAn.id,
      orderIndex: 1,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Engins de blocage"),
      quantity: 3,
      lat: poiNouvelAn1.lat + 0.00009,
      lon: poiNouvelAn1.lon + 0.00009,
      poiId: poiNouvelAn1.id,
    },
  });

  const poiNouvelAn2 = await prisma.pointOfInterest.create({
    data: {
      name: "Avenue de la Liberté",
      address: "Avenue de la Liberté",
      lat: 48.582,
      lon: 7.742,
      comment: "Périmètre sécurisé sud",
      geometryId: geoNouvelAn.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Glissières béton armé"),
      quantity: 25,
      lat: poiNouvelAn2.lat - 0.0001,
      lon: poiNouvelAn2.lon + 0.0002,
      poiId: poiNouvelAn2.id,
    },
  });

  const poiNouvelAn3 = await prisma.pointOfInterest.create({
    data: {
      name: "Pont de Kehl",
      address: "Pont de Kehl",
      lat: 48.587,
      lon: 7.748,
      comment: "Accès transfrontalier",
      geometryId: geoNouvelAn.id,
      orderIndex: 3,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Blocs de béton"),
      quantity: 20,
      lat: poiNouvelAn3.lat + 0.0001,
      lon: poiNouvelAn3.lon - 0.0002,
      poiId: poiNouvelAn3.id,
    },
  });

  const poiNouvelAn4 = await prisma.pointOfInterest.create({
    data: {
      name: "Quai des Alpes",
      address: "Quai des Alpes",
      lat: 48.585,
      lon: 7.744,
      comment: "Zone spectateurs",
      geometryId: geoNouvelAn.id,
      orderIndex: 4,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 35,
      lat: poiNouvelAn4.lat + 0.0003,
      lon: poiNouvelAn4.lon + 0.0001,
      poiId: poiNouvelAn4.id,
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

  const geoCarnaval = await prisma.geometry.create({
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

  // POIs Carnaval
  const poiCarnaval1 = await prisma.pointOfInterest.create({
    data: {
      name: "Départ Défilé",
      address: "Place de l'Étoile",
      lat: 48.582,
      lon: 7.745,
      comment: "Point de départ du défilé",
      geometryId: geoCarnaval.id,
      orderIndex: 1,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 40,
      lat: poiCarnaval1.lat + 0.0001,
      lon: poiCarnaval1.lon + 0.0001,
      poiId: poiCarnaval1.id,
    },
  });

  const poiCarnaval2 = await prisma.pointOfInterest.create({
    data: {
      name: "Parcours Central",
      address: "Grand'Rue",
      lat: 48.584,
      lon: 7.750,
      comment: "Tracé principal",
      geometryId: geoCarnaval.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 50,
      lat: poiCarnaval2.lat + 0.00008,
      lon: poiCarnaval2.lon + 0.00008,
      poiId: poiCarnaval2.id,
    },
  });

  const poiCarnaval3 = await prisma.pointOfInterest.create({
    data: {
      name: "Zone Tribune",
      address: "Rue du Vieux-Marché-aux-Poissons",
      lat: 48.586,
      lon: 7.755,
      comment: "Emplacement tribunes spectateurs",
      geometryId: geoCarnaval.id,
      orderIndex: 3,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Obstacles"),
      quantity: 20,
      lat: poiCarnaval3.lat + 0.00007,
      lon: poiCarnaval3.lon + 0.00007,
      poiId: poiCarnaval3.id,
    },
  });

  const poiCarnaval4 = await prisma.pointOfInterest.create({
    data: {
      name: "Arrivée Défilé",
      address: "Place du Marché Gayot",
      lat: 48.588,
      lon: 7.760,
      comment: "Point d'arrivée et dispersion",
      geometryId: geoCarnaval.id,
      orderIndex: 4,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 30,
      lat: poiCarnaval4.lat + 0.00008,
      lon: poiCarnaval4.lon + 0.00008,
      poiId: poiCarnaval4.id,
    },
  });

  console.log("✅ Seed Carnaval DONE!");

  // Projet 8 : Festival d'été (dans 200 jours)
  const festivalEteProject = await prisma.project.create({
    data: {
      name: "Festival d'Été Strasbourg",
      date: new Date("2026-06-20"),
      startDate: new Date("2026-06-20"),
      endDate: new Date("2026-06-22"),
      teams: {
        connect: [{ id: teamNord.id }, { id: teamSud.id }],
      },
    },
  });

  const geoFestivalEte = await prisma.geometry.create({
    data: {
      projectId: festivalEteProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.755, 48.580],
          [7.765, 48.580],
          [7.765, 48.590],
          [7.755, 48.590],
          [7.755, 48.580]
        ]]
      },
    },
  });

  const poiFestival1 = await prisma.pointOfInterest.create({
    data: {
      name: "Scène Principale",
      address: "Parc de la Citadelle",
      lat: 48.585,
      lon: 7.760,
      comment: "Grande scène principale",
      geometryId: geoFestivalEte.id,
      orderIndex: 1,
      expectedInstall: new Date("2026-06-18T10:00:00Z"),
      expectedRemove: new Date("2026-06-23T16:00:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 60,
      lat: poiFestival1.lat + 0.0001,
      lon: poiFestival1.lon + 0.0001,
      poiId: poiFestival1.id,
    },
  });

  const poiFestival2 = await prisma.pointOfInterest.create({
    data: {
      name: "Zone VIP",
      address: "Parc de la Citadelle - Accès Est",
      lat: 48.583,
      lon: 7.762,
      comment: "Accès réservé VIP",
      geometryId: geoFestivalEte.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 25,
      lat: poiFestival2.lat + 0.00008,
      lon: poiFestival2.lon + 0.00008,
      poiId: poiFestival2.id,
    },
  });

  console.log("✅ Seed Festival d'Été DONE!");

  // Projet 9 : Course cycliste (dans 90 jours)
  const courseCyclisteProject = await prisma.project.create({
    data: {
      name: "Grand Prix Cycliste de Strasbourg",
      date: new Date("2026-03-05"),
      startDate: new Date("2026-03-05"),
      endDate: new Date("2026-03-05"),
      teams: {
        connect: [{ id: teamLogistique.id }, { id: teamNord.id }],
      },
    },
  });

  const geoCourse = await prisma.geometry.create({
    data: {
      projectId: courseCyclisteProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.748, 48.576],
          [7.758, 48.576],
          [7.758, 48.586],
          [7.748, 48.586],
          [7.748, 48.576]
        ]]
      },
    },
  });

  const poiCourse1 = await prisma.pointOfInterest.create({
    data: {
      name: "Ligne de Départ",
      address: "Place de la République",
      lat: 48.583,
      lon: 7.753,
      comment: "Départ de la course",
      geometryId: geoCourse.id,
      orderIndex: 1,
      expectedInstall: new Date("2026-03-04T14:00:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Vauban"),
      quantity: 40,
      lat: poiCourse1.lat + 0.00009,
      lon: poiCourse1.lon + 0.00009,
      poiId: poiCourse1.id,
    },
  });

  const poiCourse2 = await prisma.pointOfInterest.create({
    data: {
      name: "Virage Central",
      address: "Rue de la Mésange",
      lat: 48.580,
      lon: 7.750,
      comment: "Sécurisation virage",
      geometryId: geoCourse.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Obstacles"),
      quantity: 30,
      lat: poiCourse2.lat + 0.00007,
      lon: poiCourse2.lon + 0.00007,
      poiId: poiCourse2.id,
    },
  });

  console.log("✅ Seed Course Cycliste DONE!");

  // Projet 10 : Concert Electronica (dans 45 jours)
  const concertElectroProject = await prisma.project.create({
    data: {
      name: "Nuit Electronica",
      date: new Date("2026-01-19"),
      startDate: new Date("2026-01-19"),
      endDate: new Date("2026-01-20"),
      teams: {
        connect: [{ id: teamSud.id }],
      },
    },
  });

  const geoElectro = await prisma.geometry.create({
    data: {
      projectId: concertElectroProject.id,
      type: "polygon",
      data: {
        type: "Polygon",
        coordinates: [[
          [7.742, 48.588],
          [7.752, 48.588],
          [7.752, 48.596],
          [7.742, 48.596],
          [7.742, 48.588]
        ]]
      },
    },
  });

  const poiElectro1 = await prisma.pointOfInterest.create({
    data: {
      name: "Entrée Principale",
      address: "Place de Haguenau",
      lat: 48.592,
      lon: 7.747,
      comment: "Contrôle d'accès billetterie",
      geometryId: geoElectro.id,
      orderIndex: 1,
      expectedInstall: new Date("2026-01-19T08:00:00Z"),
      expectedRemove: new Date("2026-01-20T12:00:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Engins de blocage"),
      quantity: 2,
      lat: poiElectro1.lat + 0.0001,
      lon: poiElectro1.lon + 0.0001,
      poiId: poiElectro1.id,
    },
  });

  const poiElectro2 = await prisma.pointOfInterest.create({
    data: {
      name: "Zone Dancefloor",
      address: "Esplanade Nord",
      lat: 48.590,
      lon: 7.745,
      comment: "Périmètre scène et public",
      geometryId: geoElectro.id,
      orderIndex: 2,
    },
  });

  await prisma.placedEquipment.create({
    data: {
      typeId: getTypeId("Barrières Héras"),
      quantity: 50,
      lat: poiElectro2.lat + 0.00008,
      lon: poiElectro2.lon + 0.00008,
      poiId: poiElectro2.id,
    },
  });

  console.log("✅ Seed Concert Electronica DONE!");

  console.log("✅ Seed complet : 12 utilisateurs, 10 projets, 29 POIs");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
