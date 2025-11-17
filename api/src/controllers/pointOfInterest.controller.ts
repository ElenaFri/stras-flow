// src/controllers/pointOfInterest.controller.ts
import { Request, Response } from "express";
import {
  getAllPoints,
  createPointInteret,
  updatePointInteret,
  removePointInteret,
} from "../services/pointOfInterest.service";

export const getPoints = async (req: Request, res: Response) => {
  try {
    res.json(await getAllPoints());
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch points of interest" });
  }
};

export const createPoint = async (req: Request, res: Response) => {
  try {
    const data = await createPointInteret(req.body);
    res.json(data);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create point of interest",
    });
  }
};

export const updatePoint = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const result = await updatePointInteret(id, req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update point of interest",
    });
  }
};

export const deletePoint = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const data = await removePointInteret(id);
    res.json(data);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete point of interest",
    });
  }
};
