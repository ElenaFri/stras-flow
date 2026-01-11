import { Router } from "express";
import {
  getEventForMobile,
  syncMobile,
  getLocalIpForFront,
  checkSync,
} from "../controllers/mobileSync.controller";

const router = Router();

// IP locale pour le front
router.get("/ip", getLocalIpForFront);

// PC → mobile (UNIQUEMENT les géométries)
router.get("/event/:eventId", getEventForMobile);

// mobile → PC (création POI)
router.post("/sync", syncMobile);

// Vérifier les mises à jour
router.get("/check", checkSync);

export default router;
