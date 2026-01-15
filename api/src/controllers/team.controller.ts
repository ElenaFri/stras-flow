import { Request, Response } from "express";
import {
  getAllTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addMemberToTeam,
  removeMemberFromTeam,
  getAvailableUsersForTeam,
} from "../services/team.service";

export const listTeams = async (req: Request, res: Response) => {
  try {
    const teams = await getAllTeams();
    return res.json(teams);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch teams" });
  }
};

export const getOneTeam = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid team ID" });

    const team = await getTeamById(id);
    if (!team) return res.status(404).json({ error: "Team not found" });

    return res.json(team);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch team" });
  }
};

export const createNewTeam = async (req: Request, res: Response) => {
  try {
    const team = await createTeam(req.body);
    return res.status(201).json(team);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const updateOneTeam = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid team ID" });

    const updated = await updateTeam(id, req.body);
    return res.json(updated);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const deleteOneTeam = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid team ID" });

    await deleteTeam(id);
    return res.json({ message: "Team deleted" });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const addTeamMember = async (req: Request, res: Response) => {
  try {
    const teamId = Number(req.params.teamId);
    const userId = Number(req.body.userId);

    if (isNaN(teamId) || isNaN(userId)) {
      return res.status(400).json({ error: "Invalid teamId or userId" });
    }

    const result = await addMemberToTeam(teamId, userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const removeTeamMember = async (req: Request, res: Response) => {
  try {
    const teamId = Number(req.params.teamId);
    const userId = Number(req.params.userId);

    if (isNaN(teamId) || isNaN(userId)) {
      return res.status(400).json({ error: "Invalid teamId or userId" });
    }

    const result = await removeMemberFromTeam(teamId, userId);
    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};

export const getAvailableUsers = async (req: Request, res: Response) => {
  try {
    const teamId = Number(req.params.teamId);

    if (isNaN(teamId)) {
      return res.status(400).json({ error: "Invalid teamId" });
    }

    const users = await getAvailableUsersForTeam(teamId);
    return res.json(users);
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};
