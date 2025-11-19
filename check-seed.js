const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkSeed() {
    try {
        const count = await prisma.equipmentType.count();
        console.log(`Nombre d'EquipmentTypes: ${count}`);

        if (count > 0) {
            const types = await prisma.equipmentType.findMany();
            console.log('\nTypes d\'équipements:');
            types.forEach(t => console.log(`- ${t.name}`));
        }
    } catch (error) {
        console.error('Erreur:', error.message);
    } finally {
        await prisma.$disconnect();
    }
}

checkSeed();
