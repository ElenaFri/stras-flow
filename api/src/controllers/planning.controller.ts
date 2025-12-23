import { Request, Response } from "express";
import * as service from "../services/planning.service";

export const listPlanningsByTeam = async (req: Request, res: Response) => {
  const teamId = Number(req.params.teamId);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: "Invalid team ID" });
  }

  res.json(await service.getPlanningsByTeam(teamId));
};

export const getPlanning = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid planning ID" });
  }

  const planning = await service.getPlanningById(id);
  if (!planning) {
    return res.status(404).json({ error: "Planning not found" });
  }

  res.json(planning);
};

export const createPlanning = async (req: Request, res: Response) => {
  try {
    const planning = await service.createPlanning(req.body);
    res.status(201).json(planning);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const updatePlanning = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid planning ID" });
  }

  try {
    const planning = await service.updatePlanning(id, req.body);
    res.json(planning);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const deletePlanning = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: "Invalid planning ID" });
  }

  try {
    await service.deletePlanning(id);
    res.json({ message: "Planning deleted" });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};
