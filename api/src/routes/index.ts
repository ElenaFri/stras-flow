import { Router } from "express";
import equipmentTypeRoutes from "./equipmentType.routes";
import placedEquipmentRoutes from "./placedEquipment.routes";
import pointOfInterestRoutes from "./pointOfInterest.routes";
import attentionPointRoutes from "./attentionPoint.routes";
import mobileSyncRoutes from "./mobileSync.routes";
import userRoutes from "./user.routes";
import teamRoutes from "./team.routes";
import geometryRoutes from "./geometry.routes";
import actionRoutes from "./action.routes";
import planningRoutes from "./planning.routes";
import teamAssignmentRoutes from "./teamAssignment.routes";
import eventRoutes from "./event.routes";

const router = Router();

// Documentation HTML
router.get("/", (req, res) => {
    res.sendFile("api-doc.html", { root: "public" });
});

router.use("/types", equipmentTypeRoutes);
router.use("/equipments", placedEquipmentRoutes);
router.use("/points", pointOfInterestRoutes);
router.use("/attention-points", attentionPointRoutes);
router.use("/mobile-sync", mobileSyncRoutes);
router.use("/events", eventRoutes);
router.use("/users", userRoutes);
router.use("/teams", teamRoutes);
router.use("/geometries", geometryRoutes);
router.use("/actions", actionRoutes);
router.use("/plannings", planningRoutes);
router.use("/assignments", teamAssignmentRoutes);

export default router;
