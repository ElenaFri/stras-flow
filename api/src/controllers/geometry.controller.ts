import { Request, Response } from "express";
import * as service from "../services/geometry.service";

export const listGeometriesByEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.eventId);
  if (isNaN(eventId)) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const geometries = await service.getGeometriesByEvent(eventId);
  return res.json(geometries);
};

export const createGeometry = async (req: Request, res: Response) => {
  try {
    const geometry = await service.createGeometry(req.body);
    return res.status(201).json(geometry);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const updateGeometry = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid geometry ID" });
  }

  try {
    const updated = await service.updateGeometry(id, req.body);
    return res.json(updated);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const deleteGeometry = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid geometry ID" });
  }

  try {
    await service.deleteGeometry(id);
    return res.json({ message: "Geometry deleted" });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};
