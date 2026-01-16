import { Request, Response } from "express";
import * as service from "../services/pointOfInterest.service";

export const listAllPoints = async (_: Request, res: Response) => {
  const points = await service.getAllPoints();
  res.json(points);
};

export const listPointsByEvent = async (req: Request, res: Response) => {
  const eventId = Number(req.params.eventId);
  if (isNaN(eventId)) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  const points = await service.getPointsByEvent(eventId);
  res.json(points);
};

export const getInstallList = async (req: Request, res: Response) => {
  const eventId = Number(req.params.eventId);
  if (isNaN(eventId)) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  res.json(await service.getInstallOrder(eventId));
};

export const getRemoveList = async (req: Request, res: Response) => {
  const eventId = Number(req.params.eventId);
  if (isNaN(eventId)) {
    return res.status(400).json({ error: "Invalid event ID" });
  }

  res.json(await service.getRemoveOrder(eventId));
};

export const createPoint = async (req: Request, res: Response) => {
  try {
    const point = await service.createPoint(req.body);
    res.status(201).json(point);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const updatePoint = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid POI ID" });
  }

  try {
    const point = await service.updatePoint(id, req.body);
    res.json(point);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const deletePoint = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid POI ID" });
  }

  try {
    await service.deletePoint(id);
    res.json({ message: "POI deleted" });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};
