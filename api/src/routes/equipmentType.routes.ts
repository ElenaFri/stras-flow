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
import { authGuard, adminGuard } from "../middleware/auth";
import {
  equipmentTypeCreateSchema,
  equipmentTypeUpdateSchema,
} from "../schemas/equipmentType.schema";

const router = Router();

router.get("/", authGuard, getAllTypes);
router.get("/:id", authGuard, getOneType);
router.get("/name/:name", authGuard, getTypeByNameController);

router.post("/", authGuard, adminGuard, validate(equipmentTypeCreateSchema), createEquipmentType);
router.put("/:id", authGuard, adminGuard, validate(equipmentTypeUpdateSchema), updateEquipmentType);
router.delete("/:id", authGuard, adminGuard, deleteEquipmentType);


export default router;
