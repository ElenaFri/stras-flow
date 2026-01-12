import { PrismaClient, ActionType } from "@prisma/client";

const prisma = new PrismaClient();

async function seedTeamAssignments() {
  console.log("🌱 Seeding team assignments...");

  // Récupérer ou créer un événement
  let event = await prisma.event.findFirst();
  if (!event) {
    event = await prisma.event.create({
      data: {
        title: "Marathon de Strasbourg 2026",
        startDate: new Date("2026-06-15T06:00:00Z"),
        endDate: new Date("2026-06-15T18:00:00Z"),
        description: "Course annuelle dans le centre-ville",
      },
    });
    console.log(`✅ Event created: ${event.title}`);
  }

  // Créer des équipes
  const teamAlpha = await prisma.team.create({
    data: {
      name: "Équipe Alpha - Installation",
      eventId: event.id,
    },
  });

  const teamBeta = await prisma.team.create({
    data: {
      name: "Équipe Beta - Dépose",
      eventId: event.id,
    },
  });

  console.log(`✅ Teams created: ${teamAlpha.name}, ${teamBeta.name}`);

  // Créer des types d'équipements
  const barrierType = await prisma.equipmentType.create({
    data: {
      name: "Barrière Nadar",
      description: "Barrière de sécurité standard",
    },
  });

  const signType = await prisma.equipmentType.create({
    data: {
      name: "Panneau de signalisation",
      description: "Panneau d'information et de direction",
    },
  });

  console.log(`✅ Equipment types created`);

  // Créer des points d'intérêt
  const poi1 = await prisma.pointOfInterest.create({
    data: {
      name: "Place Kléber",
      address: "Place Kléber, Strasbourg",
      eventId: event.id,
      lat: 48.5839,
      lon: 7.7455,
    },
  });

  const poi2 = await prisma.pointOfInterest.create({
    data: {
      name: "Cathédrale Notre-Dame",
      address: "Place de la Cathédrale, Strasbourg",
      eventId: event.id,
      lat: 48.5818,
      lon: 7.7509,
    },
  });

  const poi3 = await prisma.pointOfInterest.create({
    data: {
      name: "Pont du Corbeau",
      address: "Quai des Bateliers, Strasbourg",
      eventId: event.id,
      lat: 48.5795,
      lon: 7.7489,
    },
  });

  console.log(`✅ POIs created`);

  // Créer des équipements placés
  const equipment1 = await prisma.placedEquipment.create({
    data: {
      typeId: barrierType.id,
      eventId: event.id,
      poiId: poi1.id,
      elements: 20,
      elementLength: 2.5,
      lat: poi1.lat,
      lon: poi1.lon,
      comment: "Sécurisation de la place principale",
    },
  });

  const equipment2 = await prisma.placedEquipment.create({
    data: {
      typeId: barrierType.id,
      eventId: event.id,
      poiId: poi2.id,
      elements: 15,
      elementLength: 2.5,
      lat: poi2.lat,
      lon: poi2.lon,
      comment: "Protection accès cathédrale",
    },
  });

  const equipment3 = await prisma.placedEquipment.create({
    data: {
      typeId: signType.id,
      eventId: event.id,
      poiId: poi3.id,
      elements: 5,
      lat: poi3.lat,
      lon: poi3.lon,
      comment: "Signalisation itinéraire",
    },
  });

  console.log(`✅ Equipments created`);

  // Créer un planning pour l'équipe Alpha (installation)
  const planningAlpha = await prisma.planning.create({
    data: {
      teamId: teamAlpha.id,
      route: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: [
                [7.7455, 48.5839],
                [7.7509, 48.5818],
                [7.7489, 48.5795],
              ],
            },
            properties: {
              name: "Itinéraire installation",
            },
          },
        ],
      },
    },
  });

  // Actions d'installation pour l'équipe Alpha
  await prisma.action.create({
    data: {
      planningId: planningAlpha.id,
      equipmentId: equipment1.id,
      type: ActionType.INSTALL,
      at: new Date("2026-06-15T06:00:00Z"),
    },
  });

  await prisma.action.create({
    data: {
      planningId: planningAlpha.id,
      equipmentId: equipment2.id,
      type: ActionType.INSTALL,
      at: new Date("2026-06-15T06:30:00Z"),
    },
  });

  await prisma.action.create({
    data: {
      planningId: planningAlpha.id,
      equipmentId: equipment3.id,
      type: ActionType.INSTALL,
      at: new Date("2026-06-15T07:00:00Z"),
    },
  });

  console.log(`✅ Planning Alpha created with 3 INSTALL actions`);

  // Créer un planning pour l'équipe Beta (dépose)
  const planningBeta = await prisma.planning.create({
    data: {
      teamId: teamBeta.id,
    },
  });

  // Actions de dépose pour l'équipe Beta
  await prisma.action.create({
    data: {
      planningId: planningBeta.id,
      equipmentId: equipment1.id,
      type: ActionType.REMOVE,
      at: new Date("2026-06-15T16:00:00Z"),
    },
  });

  await prisma.action.create({
    data: {
      planningId: planningBeta.id,
      equipmentId: equipment2.id,
      type: ActionType.REMOVE,
      at: new Date("2026-06-15T16:30:00Z"),
    },
  });

  await prisma.action.create({
    data: {
      planningId: planningBeta.id,
      equipmentId: equipment3.id,
      type: ActionType.REMOVE,
      at: new Date("2026-06-15T17:00:00Z"),
    },
  });

  console.log(`✅ Planning Beta created with 3 REMOVE actions`);

  console.log("\n✨ Team assignments seeded successfully!");
  console.log(`\n📊 Summary:`);
  console.log(`   - Event: ${event.title}`);
  console.log(`   - Teams: 2`);
  console.log(`   - Equipment types: 2`);
  console.log(`   - POIs: 3`);
  console.log(`   - Equipments: 3`);
  console.log(`   - Plannings: 2`);
  console.log(`   - Actions: 6 (3 INSTALL + 3 REMOVE)`);
}

seedTeamAssignments()
  .catch((e) => {
    console.error("❌ Error seeding team assignments:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
