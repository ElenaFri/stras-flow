import { Router } from "express";
import {
  getEquipements,
  createEquipement,
  updateEquipement,
  deleteEquipement
} from "../controllers/placedEquipment.controller";
const router = Router();

router.get("/", getEquipements);

router.post("/", createEquipement);

router.put("/:id", updateEquipement);

router.delete("/:id", deleteEquipement);

export default router;
