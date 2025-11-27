import { Request, Response } from "express";
import {
  getAllPoints,
  createPointInteret,
  updatePointInteret,
  removePointInteret,
  getInstallOrder,
  getRemoveOrder,
} from "../services/pointOfInterest.service";

import { PrismaClient } from "@prisma/client";
import { userCanAccessPoi, userCanAccessGeometry } from "../middleware/access";

const prisma = new PrismaClient();

export const getPoints = async (req: any, res: Response) => {
  const user = req.user;

  if (user.isAdmin) {
    return res.json(await getAllPoints());
  }

  const points = await prisma.pointOfInterest.findMany({
    where: {
      geometry: {
        project: {
          teams: { some: { members: { some: { id: user.id } } } }
        }
      }
    },
    include: {
      equipments: { include: { type: true }},
      geometry: { include: { project: true }}
    }
  });

  res.json(points);
};


export const getInstallList = async (req: Request, res: Response) => {
  try {
    res.json(await getInstallOrder());
  } catch {
    res.status(500).json({ error: "Failed to fetch install order" });
  }
};

export const getRemoveList = async (req: Request, res: Response) => {
  try {
    res.json(await getRemoveOrder());
  } catch {
    res.status(500).json({ error: "Failed to fetch remove order" });
  }
};


export const createPoint = async (req: any, res: Response) => {
  const user = req.user;
  const geometryId = req.body.geometryId;

  if (!user.isAdmin) {
    const allowed = await userCanAccessGeometry(user.id, geometryId);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  res.status(201).json(await createPointInteret(req.body));
};


export const updatePoint = async (req: any, res: Response) => {
  const user = req.user;
  const id = Number(req.params.id);

  if (!user.isAdmin) {
    const allowed = await userCanAccessPoi(user.id, id);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  res.json(await updatePointInteret(id, req.body));
};


export const deletePoint = async (req: Request, res: Response) => {
  try {
    await removePointInteret(Number(req.params.id));
    res.json({ message: "Point of interest deleted" });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete point of interest",
    });
  }
};
