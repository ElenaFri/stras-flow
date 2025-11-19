// src/controllers/placedEquipment.controller.ts
import { Request, Response } from "express";
import {
  getAllEquip,
  createEquip,
  updateEquip,
  removeEquip,
} from "../services/placedEquipment.service";

export const getEquipements = async (req: Request, res: Response) => {
  try {
    res.json(await getAllEquip());
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch placed equipment" });
  }
};

export const createEquipement = async (req: Request, res: Response) => {
  try {
    res.json(await createEquip(req.body));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create equipment",
    });
  }
};

export const updateEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    res.json(await updateEquip(id, req.body));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update equipment",
    });
  }
};

export const deleteEquipement = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    res.json(await removeEquip(id));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete equipment",
    });
  }
};
