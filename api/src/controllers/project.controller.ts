import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

import {
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  assignTeamsToProject,
  removeTeamFromProject
} from "../services/project.service";

import { userCanAccessProject } from "../middleware/access";

export const listProjects = async (req: Request, res: Response) => {
  const user = req.user!;

  if (user.isAdmin) {
    return res.json(
      await prisma.project.findMany({
        include: { teams: true },
      })
    );
  }

  const projects = await prisma.project.findMany({
    where: {
      teams: {
        some: {
          members: { some: { id: user.id } },
        },
      },
    },
    include: { teams: true },
  });

  return res.json(projects);
};

export const createNewProject = async (req: Request, res: Response) => {
  try {
    const project = await createProject(req.body);
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create project",
    });
  }
};

export const getOneProject = async (req: Request, res: Response) => {
  const user = req.user!;
  const id = Number(req.params.id);


  if (!user.isAdmin) {
    const allowed = await userCanAccessProject(user.id, id);
    if (!allowed) {
      return res.status(403).json({ error: "Forbidden" });
    }
  }

  const project = await getProjectById(id);
  if (!project) {
    return res.status(404).json({ error: "Project not found" });
  }

  res.json(project);
};

export const updateOneProject = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateProject(id, req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update project",
    });
  }
};

export const deleteOneProject = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await deleteProject(id);
    res.json({ message: "Project deleted" });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete project",
    });
  }
};

export const addTeams = async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.projectId);
    const teamIds = req.body.teams;

    const updated = await assignTeamsToProject(projectId, teamIds);
    res.json(updated);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to assign teams",
    });
  }
};

export const removeTeam = async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.projectId);
    const teamId = Number(req.params.teamId);

    const updated = await removeTeamFromProject(projectId, teamId);
    res.json(updated);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to remove team",
    });
  }
};
