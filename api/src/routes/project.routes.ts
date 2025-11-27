import { Router } from "express";
import {
  listProjects,
  createNewProject,
  getOneProject,
  updateOneProject,
  deleteOneProject,
  addTeams,
  removeTeam
} from "../controllers/project.controller";

import { validate } from "../middleware/validate";
import { authGuard, adminGuard } from "../middleware/auth";
import { 
  projectCreateSchema, 
  projectUpdateSchema, 
  projectAssignTeamsSchema 
} from "../schemas/project.schema";

const router = Router();

router.get("/", authGuard, listProjects);

router.post("/", authGuard, adminGuard, validate(projectCreateSchema), createNewProject);

router.get("/:id", authGuard, getOneProject);

router.put("/:id", authGuard, adminGuard, validate(projectUpdateSchema), updateOneProject);

router.delete("/:id", authGuard, adminGuard, deleteOneProject);

router.post(
  "/:projectId/teams",
  authGuard,
  adminGuard,
  validate(projectAssignTeamsSchema),
  addTeams
);

router.delete(
  "/:projectId/teams/:teamId",
  authGuard,
  adminGuard,
  removeTeam
);

export default router;
