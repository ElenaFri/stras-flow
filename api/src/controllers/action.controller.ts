import { Request, Response } from "express";
import * as service from "../services/action.service";

export const listActionsByPlanning = async (req: Request, res: Response) => {
  const planningId = Number(req.params.planningId);
  if (isNaN(planningId)) {
    return res.status(400).json({ error: "Invalid planning ID" });
  }

  res.json(await service.getActionsByPlanning(planningId));
};

export const getAction = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid action ID" });

  const action = await service.getActionById(id);
  if (!action) return res.status(404).json({ error: "Action not found" });

  res.json(action);
};

export const createAction = async (req: Request, res: Response) => {
  try {
    const action = await service.createAction(req.body);
    res.status(201).json(action);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const updateAction = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid action ID" });

  try {
    const action = await service.updateAction(id, req.body);
    res.json(action);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteAction = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: "Invalid action ID" });

  try {
    await service.deleteAction(id);
    res.json({ message: "Action deleted" });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};
