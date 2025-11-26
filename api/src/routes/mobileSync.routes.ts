import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

router.post("/", async (req, res) => {
    try {
        const data = req.body;

        // Vérifier l'opération
        if (data.operation !== "create_poi") {
            return res.status(400).json({ error: "Operation inconnue" });
        }

        // 1 Créer le point d’intérêt
        const poi = await prisma.pointOfInterest.create({
            data: {
                name: data.poi.name,
                address: data.poi.address,
                lat: data.poi.lat,
                lon: data.poi.lon,
                comment: data.poi.comment,
                photos: data.poi.photos ?? [],
                orderIndex: data.poi.orderIndex ?? null
            }
        });

        // Créer l'équipement lié
        const equipment = await prisma.placedEquipment.create({
            data: {
                typeId: data.equipmentTypeId,
                poiId: poi.id,
                quantity: 1,                   // constant
                lat: poi.lat,                  // même position que le POI
                lon: poi.lon
            }
        });

        return res.json({
            success: true,
            poiId: poi.id,
            equipmentId: equipment.id,
            message: "Point d’intérêt synchronisé avec son équipement"
        });

    } catch (error) {
        console.error("Erreur sync mobile:", error);
        res.status(500).json({ error: "Erreur interne", details: error });
    }
});

export default router;
