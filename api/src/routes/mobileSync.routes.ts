import { Router } from "express";
import {
  getProjectForMobile,
  syncMobile,
  getLocalIpForFront
} from "../controllers/mobileSync.controller";

const router = Router();

// donner l'IP locale au front
router.get("/ip", getLocalIpForFront);


// sens 1 : PC → mobile
router.get("/project/:projectId", getProjectForMobile);

// sens 2 : mobile → PC
router.post("/sync", syncMobile);

export default router;
