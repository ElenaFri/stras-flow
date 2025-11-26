
import { Router } from "express";
import authRoutes from "./auth.routes";
import equipmentTypeRoutes from "./equipmentType.routes";
import placedEquipmentRoutes from "./placedEquipment.routes";
import pointOfInterestRoutes from "./pointOfInterest.routes";
import mobileSyncRoutes from "./mobileSync.routes";
const router = Router();

// Page d'accueil de l'API
router.get("/", (req, res) => {
    res.json({
        name: "StrasFlow API",
        version: "1.0.0",
        endpoints: {
            points: "/api/points",
            equipments: "/api/equipments",
            types: "/api/types",
            auth: "/api/auth"
        },
        documentation: {
            "GET /api/points": "Liste tous les points d'intérêt avec leurs équipements",
            "POST /api/points": "Créer un nouveau point d'intérêt",
            "GET /api/equipments": "Liste tous les équipements placés",
            "POST /api/equipments": "Créer un nouvel équipement",
            "GET /api/types": "Liste tous les types d'équipements disponibles"
        }
    });
});

router.use("/auth", authRoutes);
router.use("/types", equipmentTypeRoutes);
router.use("/equipments", placedEquipmentRoutes);
router.use("/points", pointOfInterestRoutes);
router.use("/mobile-sync", mobileSyncRoutes);
export default router;
