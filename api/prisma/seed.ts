import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  

 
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
    description: "Barrières de 3,5 mètres — avec voile d’occultation",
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





  // 2) ADMIN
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



  // 3) UN EQUIPEMENT PLACÉ (pour tests)
  const placed = await prisma.placedEquipment.create({
    data: {
      typeId: 1,   
      quantity: 3,
      lat: 48.6120,
      lon: 7.7880
    }
  });



  // 4) POINT D'INTERET
  await prisma.pointOfInterest.create({
    data: {
      name: "Zone test Robertsau",
      lat: 48.6217,
      lon: 7.7939,
      comment: "Point de test — Parc de Pourtalès",
      orderIndex: 1,
      photos: ["image1.jpg"],
      equipments: { connect: [{ id: placed.id }] }
    }
  });


}

// exécution
main()
  .catch((e) => {
    console.error(" Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
