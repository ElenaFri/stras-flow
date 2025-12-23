import { Router } from "express";
import {
  getEventForMobile,
  syncMobile,
  getLocalIpForFront,
} from "../controllers/mobileSync.controller";

const router = Router();

// IP locale pour le front
router.get("/ip", getLocalIpForFront);

// PC → mobile (UNIQUEMENT les géométries)
router.get("/event/:eventId", getEventForMobile);

// mobile → PC (création POI)
router.post("/sync", syncMobile);

export default router;
