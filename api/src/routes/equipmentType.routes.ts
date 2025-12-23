import { Router } from "express";
import {
  getAllTypes,
  getOneType,
  getTypeByNameController,
  createEquipmentType,
  updateEquipmentType,
  deleteEquipmentType,
} from "../controllers/equipmentType.controller";

import { validate } from "../middleware/validate";
import {
  equipmentTypeCreateSchema,
  equipmentTypeUpdateSchema,
} from "../schemas/equipmentType.schema";

const router = Router();

router.get("/", getAllTypes);
router.get("/name/:name", getTypeByNameController);
router.get("/:id", getOneType);

router.post("/", validate(equipmentTypeCreateSchema), createEquipmentType);
router.put("/:id", validate(equipmentTypeUpdateSchema), updateEquipmentType);
router.delete("/:id", deleteEquipmentType);

export default router;
