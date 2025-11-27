// src/routes/placedEquipment.routes.ts
import { Router, Response } from "express";
import {
  getEquipements,
  createEquipement,
  updateEquipement,
  deleteEquipement
} from "../controllers/placedEquipment.controller";

import { authGuard, AuthRequest } from "../middleware/auth";
import { userCanAccessPoi } from "../middleware/access";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const router = Router();

router.get("/", authGuard, getEquipements);

router.post("/", authGuard, async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { poiId } = req.body;

  if (!user.isAdmin) {
    const allowed = await userCanAccessPoi(user.id, poiId);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  return createEquipement(req, res);
});


router.put("/:id", authGuard, async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const equipmentId = Number(req.params.id);

  if (!user.isAdmin) {
    const equip = await prisma.placedEquipment.findUnique({
      where: { id: equipmentId },
      select: { poiId: true },
    });

    if (!equip) {
      return res.status(404).json({ error: "Equipment not found" });
    }

    const allowed = await userCanAccessPoi(user.id, equip.poiId);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  return updateEquipement(req, res);
});


router.delete("/:id", authGuard, async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const equipmentId = Number(req.params.id);

  if (!user.isAdmin) {
    const equip = await prisma.placedEquipment.findUnique({
      where: { id: equipmentId },
      select: { poiId: true },
    });

    if (!equip) {
      return res.status(404).json({ error: "Equipment not found" });
    }

    const allowed = await userCanAccessPoi(user.id, equip.poiId);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  return deleteEquipement(req, res);
});

export default router;
