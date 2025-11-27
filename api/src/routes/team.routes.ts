import { Router } from "express";
import {
  listTeams,
  getOneTeam,
  createNewTeam,
  updateOneTeam,
  deleteOneTeam,
  addTeamMember,
  removeTeamMember
} from "../controllers/team.controller";

import { validate } from "../middleware/validate";
import {
  teamCreateSchema,
  teamUpdateSchema,
  teamMemberAssignSchema
} from "../schemas/team.schema";

const router = Router();

// 👉 Plus d'auth, API ouverte
router.get("/", listTeams);

router.get("/:id", getOneTeam);

router.post(
  "/",
  validate(teamCreateSchema),
  createNewTeam
);

router.put(
  "/:id",
  validate(teamUpdateSchema),
  updateOneTeam
);

router.delete(
  "/:id",
  deleteOneTeam
);

router.post(
  "/:teamId/members",
  validate(teamMemberAssignSchema),
  addTeamMember
);

router.delete(
  "/:teamId/members/:userId",
  removeTeamMember
);

export default router;
