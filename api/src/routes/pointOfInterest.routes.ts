// src/routes/pointOfInterest.routes.ts
import { Router } from "express";
import {
  getPoints,
  createPoint,
  updatePoint,
  deletePoint,
} from "../controllers/pointOfInterest.controller";
import { validate } from "../middleware/validate";
import { poiCreateSchema, poiUpdateSchema } from "../schemas/pointOfInterest.schema";

const router = Router();

router.get("/", getPoints);
router.post("/", validate(poiCreateSchema), createPoint);
router.put("/:id", validate(poiUpdateSchema), updatePoint);
router.delete("/:id", deletePoint);

export default router;
