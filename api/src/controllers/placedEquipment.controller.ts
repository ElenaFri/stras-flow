import { Request, Response } from "express";
import {
  getAllEquip,
  createEquip,
  updateEquip,
  removeEquip,
} from "../services/placedEquipment.service";

export const getEquipements = async (req: Request, res: Response) => {
  const equips = await getAllEquip();
  return res.json(equips);
};

export const createEquipement = async (req: Request, res: Response) => {
  try {
    const equip = await createEquip(req.body);
    return res.status(201).json(equip);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create equipment",
    });
  }
};

export const updateEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid equipment ID" });
    }

    const equip = await updateEquip(id, req.body);
    return res.json(equip);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update equipment",
    });
  }
};

export const deleteEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid equipment ID" });
    }

    await removeEquip(id);
    return res.json({ message: "Equipment deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete equipment",
    });
  }
};
