
import { Router } from "express";
import authRoutes from "./auth.routes";
import equipmentTypeRoutes from "./equipmentType.routes";
import placedEquipmentRoutes from "./placedEquipment.routes";
import pointOfInterestRoutes from "./pointOfInterest.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/types", equipmentTypeRoutes);
router.use("/equipments", placedEquipmentRoutes);
router.use("/points", pointOfInterestRoutes);

export default router;
