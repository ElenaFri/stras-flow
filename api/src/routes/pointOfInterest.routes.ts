import { Router } from "express";
import {
  getPoints,
  createPoint,
  updatePoint,
  deletePoint,
  getInstallList,
  getRemoveList,
} from "../controllers/pointOfInterest.controller";

import {
  canAccessGeometry,
  canAccessPoi,
} from "../middleware/access";

import { validate } from "../middleware/validate";
import { authGuard } from "../middleware/auth";

import {
  poiCreateSchema,
  poiUpdateSchema,
} from "../schemas/pointOfInterest.schema";

const router = Router();

router.get("/", authGuard, getPoints);
router.get("/install-order", authGuard, getInstallList);
router.get("/remove-order", authGuard, getRemoveList);

router.post(
  "/",
  authGuard,
  canAccessGeometry,
  validate(poiCreateSchema),
  createPoint
);

router.put(
  "/:id",
  authGuard,
  canAccessPoi,
  validate(poiUpdateSchema),
  updatePoint
);

router.delete(
  "/:id",
  authGuard,
  canAccessPoi,
  deletePoint
);

export default router;
