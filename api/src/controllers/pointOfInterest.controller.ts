import { Request, Response } from "express";
import {
  getAllPoints,
  createPointInteret,
  updatePointInteret,
  removePointInteret,
  getInstallOrder,
  getRemoveOrder,
} from "../services/pointOfInterest.service";

export const getPoints = async (req: Request, res: Response) => {
  try {
    const points = await getAllPoints();
    return res.json(points);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch points" });
  }
};

export const getInstallList = async (req: Request, res: Response) => {
  try {
    const list = await getInstallOrder();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch install order" });
  }
};

export const getRemoveList = async (req: Request, res: Response) => {
  try {
    const list = await getRemoveOrder();
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch remove order" });
  }
};

export const createPoint = async (req: Request, res: Response) => {
  try {
    const created = await createPointInteret(req.body);
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create point of interest",
    });
  }
};

export const updatePoint = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid point ID" });
    }

    const updated = await updatePointInteret(id, req.body);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update point of interest",
    });
  }
};

export const deletePoint = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await removePointInteret(id);
    return res.json({ message: "Point of interest deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete point of interest",
    });
  }
};
