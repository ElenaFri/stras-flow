import { Router, Request, Response } from "express";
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

import { authGuard, adminGuard, AuthRequest } from "../middleware/auth";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();


router.get("/", authGuard, async (req: AuthRequest, res: Response) => {
  if (req.user!.isAdmin) {
    return listTeams(req, res);
  }

  const teams = await prisma.team.findMany({
    where: {
      members: {
        some: { id: req.user!.id }
      }
    },
    include: { members: true, projects: true }
  });

  return res.json(teams);
});


router.get("/:id", authGuard, adminGuard, getOneTeam);

router.post(
  "/",
  authGuard,
  adminGuard,
  validate(teamCreateSchema),
  createNewTeam
);


router.put(
  "/:id",
  authGuard,
  adminGuard,
  validate(teamUpdateSchema),
  updateOneTeam
);


router.delete(
  "/:id",
  authGuard,
  adminGuard,
  deleteOneTeam
);

router.post(
  "/:teamId/members",
  authGuard,
  adminGuard,
  validate(teamMemberAssignSchema),
  addTeamMember
);


router.delete(
  "/:teamId/members/:userId",
  authGuard,
  adminGuard,
  removeTeamMember
);

export default router;
