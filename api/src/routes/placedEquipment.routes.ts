import { Router } from "express";
import {
  getEquipements,
  createEquipement,
  updateEquipement,
  deleteEquipement,
} from "../controllers/placedEquipment.controller";

import { validate } from "../middleware/validate";
import {
  placedEquipmentCreateSchema,
  placedEquipmentUpdateSchema,
} from "../schemas/placedEquipment.schema";

const router = Router();

router.get("/", getEquipements);

router.post("/", validate(placedEquipmentCreateSchema), createEquipement);
router.put("/:id", validate(placedEquipmentUpdateSchema), updateEquipement);
router.patch("/:id", validate(placedEquipmentUpdateSchema), updateEquipement);

router.delete("/:id", deleteEquipement);

export default router;
