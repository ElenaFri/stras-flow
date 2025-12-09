import { Request, Response } from "express";
import {
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  assignTeamsToProject,
  removeTeamFromProject
} from "../services/project.service";

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const listProjects = async (req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      include: { 
        teams: true,
        geometries: {
          include: {
            points: true
          }
        }
      },
    });
    return res.json(projects);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch projects" });
  }
};

export const createNewProject = async (req: Request, res: Response) => {
  try {
    const project = await createProject(req.body);
    return res.status(201).json(project);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create project",
    });
  }
};

export const getOneProject = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const project = await getProjectById(id);
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    return res.json(project);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch project" });
  }
};

export const updateOneProject = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const updated = await updateProject(id, req.body);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update project",
    });
  }
};

export const deleteOneProject = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    await deleteProject(id);
    return res.json({ message: "Project deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete project",
    });
  }
};

export const addTeams = async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.projectId);
    const teamIds = req.body.teams;

    const updated = await assignTeamsToProject(projectId, teamIds);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to assign teams",
    });
  }
};

export const removeTeam = async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.projectId);
    const teamId = Number(req.params.teamId);

    const updated = await removeTeamFromProject(projectId, teamId);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to remove team",
    });
  }
};
