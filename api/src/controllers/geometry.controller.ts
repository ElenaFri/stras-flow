// src/controllers/geometry.controller.ts
import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

import {
  getGeometriesByProject,
  createNewGeometry,
  updateOneGeometry,
  deleteOneGeometry
} from "../services/geometry.service";

import { AuthRequest } from "../middleware/auth";
import {
  userCanAccessProject,
  userCanAccessGeometry
} from "../middleware/access";

const prisma = new PrismaClient();

export const listGeometries = async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const projectId = Number(req.params.projectId);

  if (user.isAdmin) {
    const all = await prisma.geometry.findMany({
      where: { projectId },
      include: { project: true }
    });
    return res.json(all);
  }

  const allowed = await userCanAccessProject(user.id, projectId);
  if (!allowed) return res.status(403).json({ error: "Forbidden project" });

  const geometries = await prisma.geometry.findMany({
    where: { projectId },
    include: { project: true }
  });

  return res.json(geometries);
};

export const createGeometry = async (req: AuthRequest, res: Response) => {
  try {
    const geometry = await createNewGeometry(req.body);
    return res.status(201).json(geometry);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create geometry"
    });
  }
};

export const updateGeometry = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const updated = await updateOneGeometry(id, req.body);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update geometry"
    });
  }
};

export const deleteGeometry = async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await deleteOneGeometry(id);
    return res.json({ message: "Geometry deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete geometry"
    });
  }
};
