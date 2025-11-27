import { Router } from "express";
import {
  listGeometries,
  createGeometry,
  updateGeometry,
  deleteGeometry
} from "../controllers/geometry.controller";

import { validate } from "../middleware/validate";
import {
  geometryCreateSchema,
  geometryUpdateSchema
} from "../schemas/geometry.schema";

import { authGuard, adminGuard } from "../middleware/auth";
import { canAccessProject } from "../middleware/access";

const router = Router();


router.get(
  "/:projectId",
  authGuard,
  canAccessProject,
  listGeometries
);


router.post(
  "/",
  authGuard,
  adminGuard,
  validate(geometryCreateSchema),
  createGeometry
);


router.put(
  "/:id",
  authGuard,
  adminGuard,
  validate(geometryUpdateSchema),
  updateGeometry
);


router.delete(
  "/:id",
  authGuard,
  adminGuard,
  deleteGeometry
);

export default router;
