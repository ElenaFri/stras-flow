import { Router } from "express";
import {
  listAllPoints,
  listPointsByEvent,
  createPoint,
  updatePoint,
  deletePoint,
  getInstallList,
  getRemoveList,
} from "../controllers/pointOfInterest.controller";

import { validate } from "../middleware/validate";
import {
  poiCreateSchema,
  poiUpdateSchema,
} from "../schemas/pointOfInterest.schema";

const router = Router();

// GET
router.get("/", listAllPoints);
router.get("/event/:eventId", listPointsByEvent);
router.get("/event/:eventId/install-order", getInstallList);
router.get("/event/:eventId/remove-order", getRemoveList);

// POST
router.post("/", validate(poiCreateSchema), createPoint);

// PUT
router.put("/:id", validate(poiUpdateSchema), updatePoint);
router.patch("/:id", validate(poiUpdateSchema), updatePoint);


// DELETE
router.delete("/:id", deletePoint);

export default router;
