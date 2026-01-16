import { Router } from "express";
import {
  assignEquipmentsToTeam,
  getTeamAssignments,
  removeTeamAssignment,
} from "../controllers/teamAssignment.controller";
import { validate } from "../middleware/validate";
import { teamAssignmentCreateSchema } from "../schemas/teamAssignment.schema";

const router = Router();

// Affecter des équipements à une équipe
router.post(
  "/team/:teamId",
  validate(teamAssignmentCreateSchema),
  assignEquipmentsToTeam
);

// Récupérer toutes les affectations d'une équipe
router.get("/team/:teamId", getTeamAssignments);

// Supprimer une affectation
router.delete("/planning/:planningId", removeTeamAssignment);

export default router;
