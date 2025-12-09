import { Router } from "express";
import {
  getPoints,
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

router.get("/", getPoints);
router.get("/install-order", getInstallList);
router.get("/remove-order", getRemoveList);

router.post(
  "/",
  validate(poiCreateSchema),
  createPoint
);

router.put(
  "/:id",
  validate(poiUpdateSchema),
  updatePoint
);

router.delete("/:id", deletePoint);

export default router;
