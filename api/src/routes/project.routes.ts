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
import { 
  projectCreateSchema, 
  projectUpdateSchema, 
  projectAssignTeamsSchema 
} from "../schemas/project.schema";

const router = Router();

router.get("/", listProjects);

router.post("/", validate(projectCreateSchema), createNewProject);

router.get("/:id", getOneProject);

router.put("/:id", validate(projectUpdateSchema), updateOneProject);

router.delete("/:id", deleteOneProject);

router.post(
  "/:projectId/teams",
  validate(projectAssignTeamsSchema),
  addTeams
);

router.delete(
  "/:projectId/teams/:teamId",
  removeTeam
);

export default router;
