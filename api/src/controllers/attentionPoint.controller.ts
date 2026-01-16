import { Request, Response } from "express";
import * as service from "../services/attentionPoint.service";

export const listAllAttentionPoints = async (_: Request, res: Response) => {
  const points = await service.getAllAttentionPoints();
  res.json(points);
};

export const listAttentionPointsByEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.eventId);
  if (isNaN(eventId)) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const points = await service.getAttentionPointsByEvent(eventId);
  res.json(points);
};

export const createAttentionPoint = async (req: Request, res: Response) => {
  try {
    const point = await service.createAttentionPoint(req.body);
    res.status(201).json(point);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const updateAttentionPoint = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid attention point ID" });
  }

  try {
    const point = await service.updateAttentionPoint(id, req.body);
    res.json(point);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteAttentionPoint = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid attention point ID" });
  }

  try {
    await service.deleteAttentionPoint(id);
    res.status(204).send();
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
};
