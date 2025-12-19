import { Router } from "express";
import {
  listGeometriesByEvent,
  createGeometry,
  updateGeometry,
  deleteGeometry,
} from "../controllers/geometry.controller";

import { validate } from "../middleware/validate";
import {
  geometryCreateSchema,
  geometryUpdateSchema,
} from "../schemas/geometry.schema";

const router = Router();

router.get("/event/:eventId", listGeometriesByEvent);
router.post("/", validate(geometryCreateSchema), createGeometry);

router.put("/:id", validate(geometryUpdateSchema), updateGeometry);

router.delete("/:id", deleteGeometry);

export default router;
