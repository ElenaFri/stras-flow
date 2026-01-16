import { Router } from "express";
import {
  listActionsByPlanning,
  getAction,
  createAction,
  updateAction,
  deleteAction,
} from "../controllers/action.controller";
import { validate } from "../middleware/validate";
import {
  actionCreateSchema,
  actionUpdateSchema,
} from "../schemas/action.schema";

const router = Router();

router.get("/planning/:planningId", listActionsByPlanning);
router.get("/:id", getAction);
router.post("/", validate(actionCreateSchema), createAction);
router.put("/:id", validate(actionUpdateSchema), updateAction);
router.delete("/:id", deleteAction);

export default router;
