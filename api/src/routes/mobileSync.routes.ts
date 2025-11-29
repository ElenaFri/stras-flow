import { Router } from "express";
import { getProjectForMobile, syncMobile } from "../controllers/mobileSync.controller";

const router = Router();

// sens 1 : pc → phone
router.get("/project/:projectId", getProjectForMobile);

// sens 2 
router.post("/sync", syncMobile);

export default router;
