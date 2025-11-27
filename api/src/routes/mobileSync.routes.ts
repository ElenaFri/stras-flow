import { Router } from "express";
import { getProjectForMobile, syncMobilePoi } from "../controllers/mobileSync.controller";

const router = Router();

router.get("/:projectId", getProjectForMobile);
router.post("/sync", syncMobilePoi);

export default router;
