import { Router } from "express";

import authRoutes from "./auth.routes";
import equipmentTypeRoutes from "./equipmentType.routes";
import placedEquipmentRoutes from "./placedEquipment.routes";
import pointOfInterestRoutes from "./pointOfInterest.routes";
import mobileSyncRoutes from "./mobileSync.routes";
import projectRoutes from "./project.routes";
import userRoutes from "./user.routes";
import teamRoutes from "./team.routes";

import geometryRoutes from "./geometry.routes";
import { canAccessProject, canAccessGeometry } from "../middleware/access";

const router = Router();

//   Documentation HTML
router.get("/", (req, res) => {
    res.sendFile("api-doc.html", { root: "public" });
});

router.use("/auth", authRoutes);

router.use("/types", equipmentTypeRoutes);
router.use("/equipments", placedEquipmentRoutes);
router.use("/points", pointOfInterestRoutes);
router.use("/mobile-sync", mobileSyncRoutes);
router.use("/projects", projectRoutes);
router.use("/users", userRoutes);
router.use("/teams", teamRoutes);


router.use("/geometries", geometryRoutes);

export default router;
