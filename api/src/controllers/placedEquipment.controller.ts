

import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import {
  getAllEquip,
  createEquip,
  updateEquip,
  removeEquip,
} from "../services/placedEquipment.service";
import { AuthRequest } from "../middleware/auth";
import { userCanAccessPoi } from "../middleware/access";

const prisma = new PrismaClient();


export const getEquipements = async (req: AuthRequest, res: Response) => {
  const user = req.user!;

  if (user.isAdmin) {
    return res.json(await getAllEquip());
  }

  const equips = await prisma.placedEquipment.findMany({
    where: {
      poi: {
        geometry: {
          project: {
            teams: {
              some: { members: { some: { id: user.id } } }
            }
          }
        }
      }
    },
    include: {
      type: true,
      poi: {
        include: {
          geometry: { include: { project: true } }
        }
      }
    }
  });

  return res.json(equips);
};


export const createEquipement = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const poiId = req.body.poiId;

  if (!user.isAdmin) {
    const allowed = await userCanAccessPoi(user.id, poiId);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  const result = await createEquip(req.body);
  return res.status(201).json(result);
};

export const updateEquipement = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const equip = await updateEquip(id, req.body);
    res.json(equip);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update equipment",
    });
  }
};


export const deleteEquipement = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await removeEquip(id);
    res.json({ message: "Equipment deleted" });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete equipment",
    });
  }
};
