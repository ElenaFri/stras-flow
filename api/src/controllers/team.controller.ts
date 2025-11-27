import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import {
  getAllTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addMemberToTeam,
  removeMemberFromTeam
} from "../services/team.service";

const prisma = new PrismaClient();

export const listTeams = async (req: Request, res: Response) => {
  const user = req.user!;

  if (user.isAdmin) {
    const teams = await prisma.team.findMany({
      include: { members: true }
    });
    return res.json(teams);
  }

  const teams = await prisma.team.findMany({
    where: {
      members: { some: { id: user.id } }
    },
    include: { members: true }
  });

  return res.json(teams);
};

export const getOneTeam = async (req: Request, res: Response) => {
  const team = await getTeamById(Number(req.params.id));
  if (!team) return res.status(404).json({ error: "Team not found" });
  res.json(team);
};

export const createNewTeam = async (req: Request, res: Response) => {
  try {
    const team = await createTeam(req.body);
    res.status(201).json(team);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const updateOneTeam = async (req: Request, res: Response) => {
  try {
    const team = await updateTeam(Number(req.params.id), req.body);
    res.json(team);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const deleteOneTeam = async (req: Request, res: Response) => {
  try {
    await deleteTeam(Number(req.params.id));
    res.json({ message: "Team deleted" });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const addTeamMember = async (req: Request, res: Response) => {
  try {
    const result = await addMemberToTeam(
      Number(req.params.teamId),
      Number(req.body.userId)
    );
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};

export const removeTeamMember = async (req: Request, res: Response) => {
  try {
    const result = await removeMemberFromTeam(
      Number(req.params.teamId),
      Number(req.params.userId)
    );
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
};
