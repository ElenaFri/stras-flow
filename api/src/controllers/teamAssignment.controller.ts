import { Request, Response } from "express";
import * as service from "../services/teamAssignment.service";

/**
 * Affecter plusieurs équipements à une équipe avec leurs actions (pose/dépose)
 */
export const assignEquipmentsToTeam = async (req: Request, res: Response) => {
  const teamId = Number(req.params.teamId);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: "Invalid team ID" });
  }

  try {
    const result = await service.assignEquipmentsToTeam(teamId, req.body);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

/**
 * Récupérer toutes les affectations d'une équipe
 */
export const getTeamAssignments = async (req: Request, res: Response) => {
  const teamId = Number(req.params.teamId);
  if (isNaN(teamId)) {
    return res.status(400).json({ error: "Invalid team ID" });
  }

  try {
    const assignments = await service.getTeamAssignments(teamId);
    res.json(assignments);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

/**
 * Supprimer une affectation (supprimer le planning et ses actions)
 */
export const removeTeamAssignment = async (req: Request, res: Response) => {
  const planningId = Number(req.params.planningId);
  if (isNaN(planningId)) {
    return res.status(400).json({ error: "Invalid planning ID" });
  }

  try {
    await service.removeTeamAssignment(planningId);
    res.json({ message: "Assignment removed successfully" });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};
