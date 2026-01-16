import { Request, Response } from "express";
import * as service from "../services/event.service";

export const listEvents = async (_: Request, res: Response) =>
  res.json(await service.listEvents());

export const createEvent = async (req: Request, res: Response) =>
  res.status(201).json(await service.createEvent(req.body));

export const getEvent = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

  const event = await service.getEventById(id);
  if (!event) return res.status(404).json({ error: "Event not found" });

  res.json(event);
};

export const updateEvent = async (req: Request, res: Response) =>
  res.json(await service.updateEvent(Number(req.params.id), req.body));

export const deleteEvent = async (req: Request, res: Response) =>
  res.json(await service.deleteEvent(Number(req.params.id)));
