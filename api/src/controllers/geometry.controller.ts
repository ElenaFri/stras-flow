import { Request, Response } from "express";
import {
  getGeometriesByProject,
  createNewGeometry,
  updateOneGeometry,
  deleteOneGeometry
} from "../services/geometry.service";

export const listGeometries = async (req: Request, res: Response) => {
  const projectId = Number(req.params.projectId);

  if (isNaN(projectId)) {
    return res.status(400).json({ error: "Invalid project ID" });
  }

  const geometries = await getGeometriesByProject(projectId);
  return res.json(geometries);
};

export const createGeometry = async (req: Request, res: Response) => {
  try {
    const geometry = await createNewGeometry(req.body);
    return res.status(201).json(geometry);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create geometry"
    });
  }
};

export const updateGeometry = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid geometry ID" });
    }

    const updated = await updateOneGeometry(id, req.body);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update geometry"
    });
  }
};

export const deleteGeometry = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid geometry ID" });
    }

    await deleteOneGeometry(id);
    return res.json({ message: "Geometry deleted" });
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete geometry"
    });
  }
};
