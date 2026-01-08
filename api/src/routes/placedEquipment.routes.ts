import { Router } from "express";
import {
  getEquipements,
  createEquipement,
  updateEquipement,
  deleteEquipement,
  generateMissingGeometries,
} from "../controllers/placedEquipment.controller";

import { calculateEquipment } from "../controllers/equipmentCalculation.controller";

import { validate } from "../middleware/validate";
import {
  placedEquipmentCreateSchema,
  placedEquipmentUpdateSchema,
} from "../schemas/placedEquipment.schema";

import { equipmentCalculationSchema } from "../schemas/equipmentCalculation.schema";

const router = Router();

router.get("/", getEquipements);

router.post("/", validate(placedEquipmentCreateSchema), createEquipement);
router.post("/calculate", validate(equipmentCalculationSchema), calculateEquipment);
router.post("/generate-geometries", generateMissingGeometries);

router.put("/:id", validate(placedEquipmentUpdateSchema), updateEquipement);
router.patch("/:id", validate(placedEquipmentUpdateSchema), updateEquipement);

router.delete("/:id", deleteEquipement);

export default router;
