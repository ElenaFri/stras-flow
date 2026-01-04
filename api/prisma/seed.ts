import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Désactiver temporairement les contraintes FK pour SQLite
  await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = OFF;`);

  // Supprimer dans l'ordre correct (dépendances d'abord)
  await prisma.placedEquipment.deleteMany();
  await prisma.pointOfInterest.deleteMany();
  await prisma.geometry.deleteMany();

  await prisma.$executeRawUnsafe(`DELETE FROM _TeamMembers;`);

  await prisma.team.deleteMany();
  await prisma.user.deleteMany();
  await prisma.event.deleteMany();
  await prisma.equipmentType.deleteMany();

  await prisma.$executeRawUnsafe(`DELETE FROM sqlite_sequence;`);

  // Réactiver les contraintes FK
  await prisma.$executeRawUnsafe(`PRAGMA foreign_keys = ON;`);

  await prisma.equipmentType.createMany({
    data: [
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
      {
        name: "Véhicules",
        description: "Engins routiers et matériels pour bloquer les rues - Longueurs : 8m / 9,35m / 9,5m / 11m / 16m",
        sizes: ["8m", "9.35m", "9.5m", "11m", "16m"],
      },
    ],
  });

  const types = await prisma.equipmentType.findMany();
  const typeId = (name: string) => types.find(t => t.name === name)!.id;

  const event = await prisma.event.create({
    data: {
      title: "La Blaesheimoise 2026",
      description: "Course à pied organisée à Blaesheim - Parcours 5km et mini-course. Départ de la course 5km le 03/10/2026 à 18h30, mini-course à 16h.",
      startDate: new Date("2026-10-02T14:00:00Z"),
      endDate: new Date("2026-10-04T08:00:00Z"),
    },
  });

  const teamParcours = await prisma.team.create({
    data: { name: "Sécurité Parcours", event: { connect: { id: event.id } } },
  });

  const teamDepart = await prisma.team.create({
    data: { name: "Sécurité Départ/Arrivée", event: { connect: { id: event.id } } },
  });

  await prisma.user.create({
    data: {
      firstName: "Cédric",
      lastName: "Wemmert",
      email: "cedric.wemmert@blaesheim.fr",
      phone: "0612345678",
      address: "12 Rue de la Mairie, 67113 Blaesheim",
      teams: { connect: [{ id: teamParcours.id }] },
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Sophie",
      lastName: "Bernard",
      email: "sophie.bernard@blaesheim.fr",
      phone: "0623456789",
      address: "5 Route de Geispolsheim, 67113 Blaesheim",
      teams: { connect: [{ id: teamParcours.id }] },
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Marc",
      lastName: "Schneider",
      email: "marc.schneider@blaesheim.fr",
      phone: "0634567890",
      address: "8 Rue du Stade, 67113 Blaesheim",
      teams: { connect: [{ id: teamDepart.id }] },
    },
  });

  // Utilisateurs supplémentaires (avec 4 autres dans les équipes)
  await prisma.user.create({
    data: {
      firstName: "Julie",
      lastName: "Martin",
      email: "julie.martin@blaesheim.fr",
      phone: "0645678901",
      address: "3 Rue des Fleurs, 67113 Blaesheim",
      teams: { connect: [{ id: teamParcours.id }] },
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Thomas",
      lastName: "Muller",
      email: "thomas.muller@blaesheim.fr",
      phone: "0656789012",
      address: "15 Route de Strasbourg, 67113 Blaesheim",
      teams: { connect: [{ id: teamParcours.id }] },
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Claire",
      lastName: "Dupont",
      email: "claire.dupont@blaesheim.fr",
      phone: "0667890123",
      address: "7 Rue de l'Église, 67113 Blaesheim",
      teams: { connect: [{ id: teamDepart.id }] },
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Antoine",
      lastName: "Fischer",
      email: "antoine.fischer@blaesheim.fr",
      phone: "0678901234",
      address: "22 Rue du Moulin, 67113 Blaesheim",
      teams: { connect: [{ id: teamDepart.id }] },
    },
  });

  // Utilisateurs sans équipe (13 personnes)
  await prisma.user.create({
    data: {
      firstName: "Émilie",
      lastName: "Rousseau",
      email: "emilie.rousseau@gmail.com",
      phone: "0689012345",
      address: "10 Avenue de la Paix, 67000 Strasbourg",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Nicolas",
      lastName: "Weber",
      email: "nicolas.weber@gmail.com",
      phone: "0690123456",
      address: "18 Rue du Verger, 67120 Molsheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Marie",
      lastName: "Schmitt",
      email: "marie.schmitt@gmail.com",
      phone: "0601234567",
      address: "25 Rue des Vignes, 67400 Illkirch-Graffenstaden",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Julien",
      lastName: "Roux",
      email: "julien.roux@gmail.com",
      phone: "0612345098",
      address: "14 Rue du Château, 67540 Ostwald",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Laura",
      lastName: "Blanc",
      email: "laura.blanc@gmail.com",
      phone: "0623456109",
      address: "6 Rue de la Fontaine, 67115 Plobsheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Maxime",
      lastName: "Girard",
      email: "maxime.girard@gmail.com",
      phone: "0634567210",
      address: "9 Rue des Jardins, 67118 Geispolsheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Camille",
      lastName: "Moreau",
      email: "camille.moreau@gmail.com",
      phone: "0645678321",
      address: "11 Route du Rhin, 67150 Erstein",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Lucas",
      lastName: "Zimmermann",
      email: "lucas.zimmermann@gmail.com",
      phone: "0656789432",
      address: "20 Rue du Pont, 67201 Eckbolsheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Sarah",
      lastName: "Leroy",
      email: "sarah.leroy@gmail.com",
      phone: "0667890543",
      address: "4 Rue des Lilas, 67116 Reichstett",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Pierre",
      lastName: "Klein",
      email: "pierre.klein@gmail.com",
      phone: "0678901654",
      address: "17 Rue de la Forêt, 67117 Furdenheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Léa",
      lastName: "Simon",
      email: "lea.simon@gmail.com",
      phone: "0689012765",
      address: "13 Rue du Soleil, 67410 Drusenheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Olivier",
      lastName: "Meyer",
      email: "olivier.meyer@gmail.com",
      phone: "0690123876",
      address: "21 Rue de la Liberté, 67560 Rosheim",
    },
  });

  await prisma.user.create({
    data: {
      firstName: "Chloé",
      lastName: "André",
      email: "chloe.andre@gmail.com",
      phone: "0601234987",
      address: "16 Rue des Roses, 67205 Oberhausbergen",
    },
  });

  // GEOMETRIES - Parcours
  const parcours5km = await prisma.geometry.create({
    data: {
      event: { connect: { id: event.id } },
      type: "PARCOURS",
      name: "Course 5km",
      color: "#E65100",
      startTime: new Date("2026-10-03T18:30:00Z"),
      speedMin: 2.0,
      speedMax: 16.0,
      coordinates: {
        type: "LineString",
        coordinates: [
          [7.609274, 48.5057038], [7.6098158, 48.505814], [7.610363, 48.5054266],
          [7.6112964, 48.5054266], [7.6116612, 48.5048792], [7.6117578, 48.5045203],
          [7.6117296, 48.5041342], [7.6119548, 48.503833], [7.612282, 48.5035971],
          [7.6126253, 48.5033755], [7.6132744, 48.5037523], [7.6136553, 48.5038482],
          [7.6145082, 48.5041432], [7.613607, 48.5052237], [7.6124697, 48.5065281],
          [7.611657, 48.5074575], [7.6108242, 48.5083185], [7.6113841, 48.5086957],
          [7.6117177, 48.5089091], [7.6117893, 48.5091116], [7.6117537, 48.5094989],
          [7.6117362, 48.5099964], [7.6118513, 48.5103657], [7.6121005, 48.5108453],
          [7.6123068, 48.5111614], [7.6125211, 48.5114401], [7.6127677, 48.5117189],
          [7.6132929, 48.5121058], [7.6138232, 48.5127144], [7.614289, 48.513323],
          [7.6150761, 48.513767], [7.6152193, 48.5139018], [7.6151411, 48.5140649],
          [7.6149311, 48.5143341], [7.6147255, 48.5146949], [7.6141138, 48.5145823],
          [7.6134055, 48.5144697], [7.6129223, 48.5144364], [7.6124312, 48.5145085],
          [7.6121226, 48.5145096], [7.6114945, 48.5144337], [7.6098514, 48.5139592],
          [7.6090772, 48.513595], [7.6084747, 48.5132984], [7.6081174, 48.5130179],
          [7.606716, 48.5121867], [7.6063057, 48.5118747], [7.6059681, 48.5114996],
          [7.6056362, 48.5110407], [7.6052621, 48.5106631], [7.6048143, 48.510249],
          [7.6046268, 48.5100771], [7.6052225, 48.509962], [7.6057166, 48.5098455],
          [7.6057927, 48.5097617], [7.6057947, 48.509644], [7.6057452, 48.5093304],
          [7.6059547, 48.5083756], [7.6059066, 48.5080464], [7.6056979, 48.5076508],
          [7.6055723, 48.5074295], [7.6055539, 48.5072365], [7.6057587, 48.5069679],
          [7.6059957, 48.5067277], [7.605935, 48.5064992], [7.605717, 48.506298],
          [7.6050425, 48.5061025], [7.6043036, 48.5059497], [7.6030511, 48.5057436],
          [7.6019838, 48.5054807], [7.6017481, 48.5054667], [7.6002362, 48.5054314],
          [7.6003398, 48.504947], [7.600497, 48.5043737], [7.6008705, 48.5043574],
          [7.6009928, 48.5032918], [7.6010379, 48.5027732], [7.6011474, 48.5021835],
          [7.6031123, 48.502465], [7.6030327, 48.5029825], [7.6038416, 48.5031048],
          [7.6046505, 48.5032057], [7.604854, 48.5031554], [7.6052078, 48.5026075],
          [7.606838, 48.5027415], [7.606968, 48.5030655], [7.6071301, 48.5033683],
          [7.6074973, 48.5037889], [7.6078687, 48.5042534], [7.6083146, 48.5045638],
          [7.6086478, 48.5048067], [7.6086858, 48.5051222], [7.6086702, 48.5054448],
          [7.6088214, 48.5054396], [7.6089521, 48.5054328], [7.6090257, 48.5055587]
        ]
      },
    },
  });

  const miniCourse = await prisma.geometry.create({
    data: {
      event: { connect: { id: event.id } },
      type: "PARCOURS",
      name: "La mini-course",
      color: "#558B2F",
      startTime: new Date("2026-10-03T16:00:00Z"),
      speedMin: 3.0,
      speedMax: 12.0,
      coordinates: {
        type: "LineString",
        coordinates: [
          [7.6092781, 48.5056983], [7.6098145, 48.5058078], [7.6103644, 48.5054007],
          [7.6105307, 48.504928], [7.6105696, 48.5048027], [7.6106138, 48.504609],
          [7.6107681, 48.5044331], [7.6104871, 48.504334], [7.6104405, 48.5042942],
          [7.6103738, 48.5042838], [7.6093183, 48.5039861], [7.6092057, 48.5040323],
          [7.6089643, 48.5044091], [7.6086679, 48.5048018], [7.6087028, 48.5051186],
          [7.6086948, 48.5054282], [7.6088242, 48.5054251], [7.6089657, 48.5054246],
          [7.6090407, 48.5055553]
        ]
      },
    },
  });

  // GEOMETRIES - Zones
  const zoneDepartArrivee = await prisma.geometry.create({
    data: {
      event: { connect: { id: event.id } },
      type: "ZONE",
      name: "Zone de départ et arrivée",
      color: "#F48FB1",
      coordinates: {
        type: "Polygon",
        coordinates: [[
          [7.6086987, 48.5055917], [7.6087256, 48.505374], [7.6090756, 48.5053784],
          [7.6090541, 48.5055481], [7.6094752, 48.5056148], [7.6094283, 48.5057241],
          [7.6097153, 48.5057792], [7.6096603, 48.5058849], [7.6094873, 48.5058458],
          [7.6094605, 48.5058867], [7.6086987, 48.5055917]
        ]]
      },
    },
  });

  const zoneRavitaillement = await prisma.geometry.create({
    data: {
      event: { connect: { id: event.id } },
      type: "ZONE",
      name: "Zone de ravitaillement",
      color: "#F48FB1",
      coordinates: {
        type: "Polygon",
        coordinates: [[
          [7.6056939, 48.5099577], [7.6058333, 48.5097978], [7.605828, 48.509613],
          [7.6062142, 48.5095916], [7.6062303, 48.5098262], [7.6060425, 48.510043],
          [7.6056939, 48.5099577]
        ]]
      },
    },
  });

  const zoneStandsDossards = await prisma.geometry.create({
    data: {
      event: { connect: { id: event.id } },
      type: "ZONE",
      name: "Stands retrait des dossards",
      color: "#7CB342",
      coordinates: {
        type: "Polygon",
        coordinates: [[
          [7.6094999, 48.505843], [7.609514, 48.5058215], [7.6096541, 48.505853],
          [7.6096414, 48.5058768], [7.6094999, 48.505843]
        ]]
      },
    },
  });

  // POINTS À SÉCURISER (27 points du KML - sans Point 7 qui est manquant)
  await prisma.pointOfInterest.createMany({
    data: [
      { name: "Point 1", lat: 48.5083158, lon: 7.6107901, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z"), comment: "Point à sécuriser sur le parcours" },
      { name: "Point 2", lat: 48.5089733, lon: 7.6118576, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z"), comment: "Point à sécuriser sur le parcours" },
      { name: "Point 3", lat: 48.513906, lon: 7.6153156, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 4", lat: 48.5147284, lon: 7.6147145, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 5", lat: 48.5100681, lon: 7.6045397, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 6", lat: 48.5067272, lon: 7.6060329, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 8", lat: 48.5043296, lon: 7.6006224, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 9", lat: 48.5047938, lon: 7.6086594, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 10", lat: 48.505457, lon: 7.6086511, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 11", lat: 48.5059902, lon: 7.6096733, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 12", lat: 48.5054452, lon: 7.6113215, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 13", lat: 48.5042795, lon: 7.6104582, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 14", lat: 48.5041035, lon: 7.6098547, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 15", lat: 48.5033554, lon: 7.6126747, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 16", lat: 48.5041664, lon: 7.6145113, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 17", lat: 48.5074575, lon: 7.611657, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 18", lat: 48.5065246, lon: 7.6124891, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 19", lat: 48.5096893, lon: 7.6116696, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 20", lat: 48.5104463, lon: 7.6118332, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 21", lat: 48.5112198, lon: 7.6122592, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 22", lat: 48.5030014, lon: 7.6029821, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 23", lat: 48.503093, lon: 7.6036247, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 24", lat: 48.502796, lon: 7.6049844, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 25", lat: 48.5027877, lon: 7.6068141, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 26", lat: 48.5034166, lon: 7.6070669, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 27", lat: 48.503951, lon: 7.6077706, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
      { name: "Point 28", lat: 48.5042902, lon: 7.6079673, eventId: event.id, status: "PENDING", expectedInstall: new Date("2026-10-03T14:00:00Z"), expectedRemove: new Date("2026-10-03T23:30:00Z") },
    ],
  });

  // Récupérer les POIs créés pour associer les équipements
  const allPois = await prisma.pointOfInterest.findMany({ where: { eventId: event.id } });
  const getPoi = (name: string) => allPois.find(p => p.name === name)!;

  // ÉQUIPEMENTS DE SÉCURITÉ

  // Véhicules (3)
  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Véhicules") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 11").id } },
      elements: 1,
      comment: "Camionnette communale - accès bloqué dès le 03/10/2026 à 14h jusqu'à 23h30",
      lat: 48.5060261,
      lon: 7.60962,
      installAt: new Date("2026-10-03T14:00:00Z"),
      removeAt: new Date("2026-10-03T23:30:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Véhicules") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 2").id } },
      elements: 1,
      comment: "Tracteur de Robert - accès ouvert pendant mini-course, libérer après dernier coureur 5km",
      lat: 48.5091439,
      lon: 7.6119208,
      installAt: new Date("2026-10-03T14:00:00Z"),
      removeAt: new Date("2026-10-03T23:30:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Véhicules") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 3").id } },
      elements: 1,
      comment: "Voiture du maire",
      lat: 48.5139166,
      lon: 7.6152571,
      installAt: new Date("2026-10-03T14:00:00Z"),
      removeAt: new Date("2026-10-03T23:30:00Z"),
    },
  });

  // Blocs béton (2)
  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Blocs de béton") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 8").id } },
      elements: 1,
      elementLength: 1.0,
      comment: "Libérer l'accès au village après le passage du dernier coureur",
      lat: 48.5044376,
      lon: 7.6004056,
      installAt: new Date("2026-10-03T14:00:00Z"),
      removeAt: new Date("2026-10-03T23:30:00Z"),
    },
  });

  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Blocs de béton") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 25").id } },
      elements: 1,
      elementLength: 2.0,
      comment: "Largeur 2m - libérer l'accès au village après passage du dernier coureur",
      lat: 48.50272,
      lon: 7.6067951,
      installAt: new Date("2026-10-03T14:00:00Z"),
      removeAt: new Date("2026-10-03T23:30:00Z"),
    },
  });

  // Barrières Vauban (principale partie des équipements - 24 ensembles)
  // Fonction helper pour calculer les coordonnées d'une polyligne
  const createPolyline = (startLat: number, startLon: number, elements: number, elementLength: number, angle: number) => {
    // angle en degrés : 0 = Est, 90 = Nord, 180 = Ouest, 270 = Sud
    const totalLength = elements * elementLength; // en mètres
    const angleRad = angle * Math.PI / 180;
    
    // Conversion mètre -> degré
    const deltaLat = totalLength * Math.sin(angleRad) / 111000; // 1° lat ≈ 111km
    const deltaLon = totalLength * Math.cos(angleRad) / (111000 * Math.cos(startLat * Math.PI / 180));
    
    const coordinates: [number, number][] = [];
    for (let i = 0; i <= elements; i++) {
      const fraction = i / elements;
      coordinates.push([
        startLon + deltaLon * fraction,
        startLat + deltaLat * fraction
      ]);
    }
    
    return { type: "LineString" as const, coordinates };
  };

  const barrieres = [
    { 
      poi: "Point 11", 
      elements: 3, 
      lat: 48.5057011, 
      lon: 7.6090228, 
      comment: "Doivent être présentes la veille (retrait dossards) à partir de 16h le 02/10/2026",
      geometry: createPolyline(48.5057011, 7.6090228, 3, 2.0, 90) // Nord (3×2m = 6m)
    },
    { poi: "Point 10", elements: 1, lat: 48.505519, lon: 7.6085783, comment: "Accès bloqué dès 14h jusqu'à 23h30" },
    { poi: "Point 22", elements: 1, lat: 48.5029792, lon: 7.6029666, comment: "Barrières Vauban" },
    { poi: "Point 23", elements: 1, lat: 48.5030396, lon: 7.6035929, comment: "Barrières Vauban" },
    { poi: "Point 24", elements: 1, lat: 48.5028249, lon: 7.6050087, comment: "Barrières Vauban" },
    { poi: "Point 26", elements: 1, lat: 48.5033732, lon: 7.6070636, comment: "Libérer après dernier coureur" },
    { 
      poi: "Point 28", 
      elements: 2, 
      lat: 48.5043106, 
      lon: 7.6078745, 
      comment: "Libérer après dernier coureur",
      geometry: createPolyline(48.5043106, 7.6078745, 2, 2.0, 0) // Est (2×2m = 4m)
    },
    { poi: "Point 9", elements: 1, lat: 48.5047437, lon: 7.6086676, comment: "À poser entre mini-course et course 5km" },
    { poi: "Point 16", elements: 1, lat: 48.5041831, lon: 7.6145388, comment: "Barrières Vauban" },
    { poi: "Point 18", elements: 1, lat: 48.5065498, lon: 7.6125021, comment: "Barrières Vauban" },
    { poi: "Point 17", elements: 1, lat: 48.5074909, lon: 7.6116914, comment: "Barrières Vauban" },
    { poi: "Point 2", elements: 1, lat: 48.5089938, lon: 7.6120477, comment: "Accès ouvert pendant mini-course, libérer après dernier coureur 5km" },
    { 
      poi: "Point 1", 
      elements: 2, 
      lat: 48.5084109, 
      lon: 7.6108076, 
      comment: "Accès ouvert pendant mini-course, libérer après dernier coureur 5km",
      geometry: createPolyline(48.5084109, 7.6108076, 2, 2.0, 270) // Sud (2×2m = 4m)
    },
    { poi: "Point 19", elements: 1, lat: 48.5097207, lon: 7.6116909, comment: "Barrières Vauban" },
    { 
      poi: "Point 20", 
      elements: 2, 
      lat: 48.5105076, 
      lon: 7.6118885, 
      comment: "Barrières Vauban",
      geometry: createPolyline(48.5105076, 7.6118885, 2, 2.0, 315) // Nord-Ouest (2×2m = 4m)
    },
    { poi: "Point 21", elements: 1, lat: 48.5111606, lon: 7.6122538, comment: "Barrières Vauban" },
    { 
      poi: "Point 4", 
      elements: 2, 
      lat: 48.5147105, 
      lon: 7.6146822, 
      comment: "Barrières Vauban",
      geometry: createPolyline(48.5147105, 7.6146822, 2, 2.0, 0) // Est (2×2m = 4m)
    },
    { poi: "Point 5", elements: 1, lat: 48.5101048, lon: 7.6046043, comment: "Barrières Vauban" },
    { poi: "Point 6", elements: 1, lat: 48.5067442, lon: 7.606025, comment: "Barrières Vauban" },
    { poi: "Point 8", elements: 1, lat: 48.5043073, lon: 7.6009426, comment: "Libérer après dernier coureur" },
    { poi: "Point 15", elements: 1, lat: 48.5033546, lon: 7.6126171, comment: "Barrières Vauban" },
    { poi: "Point 14", elements: 1, lat: 48.5040827, lon: 7.6098334, comment: "Barrières Vauban" },
    { poi: "Point 13", elements: 1, lat: 48.5042648, lon: 7.6104262, comment: "Barrières Vauban" },
    { poi: "Point 12", elements: 1, lat: 48.5054551, lon: 7.6112741, comment: "Barrières Vauban" },
  ];

  for (const b of barrieres) {
    await prisma.placedEquipment.create({
      data: {
        type: { connect: { id: typeId("Barrières Vauban") } },
        event: { connect: { id: event.id } },
        poi: { connect: { id: getPoi(b.poi).id } },
        elements: b.elements,
        elementLength: 2.0,
        comment: b.comment,
        lat: b.lat,
        lon: b.lon,
        geometry: b.geometry ?? undefined,
        installAt: new Date("2026-10-02T16:00:00Z"),
        removeAt: new Date("2026-10-04T08:00:00Z"),
      },
    });
  }

  // Barrières Héras (zone stockage)
  await prisma.placedEquipment.create({
    data: {
      type: { connect: { id: typeId("Barrières Héras") } },
      event: { connect: { id: event.id } },
      poi: { connect: { id: getPoi("Point 11").id } },
      elements: 4,
      elementLength: 3.5,
      comment: "Zone de stockage - à mettre en place dès le 02/10/2026 à 15h, à démonter le 04/10/2026 à 8h",
      lat: 48.5056148,
      lon: 7.6094752,
      geometry: createPolyline(48.5056148, 7.6094752, 4, 3.5, 0), // Est (4×3.5m = 14m)
      installAt: new Date("2026-10-02T15:00:00Z"),
      removeAt: new Date("2026-10-04T08:00:00Z"),
    },
  });

  // POINTS D'ATTENTION (7 points du KML)
  await prisma.pointOfInterest.createMany({
    data: [
      { name: "Point attention 1", address: "Intersection parcours", lat: 48.514404, lon: 7.6128854, eventId: event.id, status: "PENDING", comment: "Penser à mettre une personne ici pendant la course pour guider les coureurs sur le bon chemin" },
      { name: "Point attention 2 - Croix Rouge", address: "Zone ravitaillement", lat: 48.5096405, lon: 7.605932, eventId: event.id, status: "PENDING", comment: "Croix rouge" },
      { name: "Point attention 3 - Croix Rouge", address: "Zone départ", lat: 48.5056226, lon: 7.6092243, eventId: event.id, status: "PENDING", comment: "Croix-rouge" },
      { name: "Point attention 4", address: "Sortie village", lat: 48.5054613, lon: 7.600194, eventId: event.id, status: "PENDING", comment: "Placer une personne ici pour guider les coureurs" },
      { name: "Point attention 5", address: "Entrée village", lat: 48.5021453, lon: 7.601139, eventId: event.id, status: "PENDING", comment: "Placer une personne ici pour guider les coureurs" },
      { name: "Point attention 6", address: "Zone résidentielle", lat: 48.5024403, lon: 7.6031399, eventId: event.id, status: "PENDING", comment: "Placer une personne ici pour guider les coureurs" },
      { name: "Point attention 7", address: "Bifurcation parcours", lat: 48.5054094, lon: 7.6103931, eventId: event.id, status: "PENDING", comment: "Prévoir du personnel pour guider les coureurs (course 5km et mini-course)" },
    ],
  });

  console.log("✅ Seed COMPLET de La Blaesheimoise 2026");
  console.log(`   - Event: ${event.title}`);
  console.log(`   - 2 Teams créées`);
  console.log(`   - 3 Utilisateurs créés`);
  console.log(`   - 5 Geometries: 2 parcours (5km, mini-course) + 3 zones`);
  console.log(`   - 27 Points à sécuriser + 7 Points d'attention`);
  console.log(`   - ${3 + 2 + 24 + 1} Équipements: 3 véhicules, 2 blocs béton, 24 barrières Vauban, 1 barrières Héras`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
