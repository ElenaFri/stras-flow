import { Request, Response } from "express";
import {
  getTypes,
  getTypeById,
  getTypeByName,
  createType,
  updateType,
  deleteType,
} from "../services/equipmentType.service";

export const getAllTypes = async (req: Request, res: Response) => {
  const types = await getTypes();
  return res.json(types);
};

export const getOneType = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  const type = await getTypeById(id);
  if (!type) {
    return res.status(404).json({ error: "Equipment type not found" });
  }
  return res.json(type);
};

export const getTypeByNameController = async (req: Request, res: Response) => {
  const name = req.params.name;

  const type = await getTypeByName(name);
  if (!type) {
    return res.status(404).json({ error: "Equipment type not found" });
  }
  return res.json(type);
};

export const createEquipmentType = async (req: Request, res: Response) => {
  try {
    const created = await createType(req.body);
    return res.status(201).json(created);
  } catch (e: any) {
    if (e.code === "P2002") {
      return res.status(400).json({ error: "Name already exists" });
    }
    return res.status(400).json({ error: "Could not create equipment type" });
  }
};


export const updateEquipmentType = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  try {
    const updated = await updateType(id, req.body);
    return res.json(updated);
  } catch (e) {
    return res.status(404).json({ error: "Equipment type not found" });
  }
};

export const deleteEquipmentType = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  try {
    await deleteType(id);
    return res.json({ message: "Equipment type deleted" });
  } catch (e) {
    return res.status(404).json({ error: "Equipment type not found" });
  }
};
