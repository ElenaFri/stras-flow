import { Router } from "express";
import {
  listPlanningsByTeam,
  getPlanning,
  createPlanning,
  updatePlanning,
  deletePlanning,
} from "../controllers/planning.controller";
import { validate } from "../middleware/validate";
import {
  planningCreateSchema,
  planningUpdateSchema,
} from "../schemas/planning.schema";

const router = Router();

router.get("/team/:teamId", listPlanningsByTeam);
router.get("/:id", getPlanning);
router.post("/", validate(planningCreateSchema), createPlanning);
router.put("/:id", validate(planningUpdateSchema), updatePlanning);
router.delete("/:id", deletePlanning);

export default router;
