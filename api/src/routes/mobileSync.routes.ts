import { Router } from "express";
import { getProjectForMobile, syncMobilePoi } from "../controllers/mobileSync.controller";
import { authGuard } from "../middleware/auth";

const router = Router();

router.get("/:projectId", authGuard, getProjectForMobile);
router.post("/sync", authGuard, syncMobilePoi);

export default router;
