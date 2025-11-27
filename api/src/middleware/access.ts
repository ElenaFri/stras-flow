import { PrismaClient } from "@prisma/client";
import { NextFunction, Response } from "express";
import { AuthRequest } from "./auth";

const prisma = new PrismaClient();

export async function userCanAccessProject(userId: number, projectId: number) {
  return !!await prisma.project.findFirst({
    where: {
      id: projectId,
      teams: { some: { members: { some: { id: userId } } } }
    }
  });
}

export async function userCanAccessGeometry(userId: number, geometryId: number) {
  return !!await prisma.geometry.findFirst({
    where: {
      id: geometryId,
      project: { teams: { some: { members: { some: { id: userId } } } } }
    }
  });
}

export async function userCanAccessPoi(userId: number, poiId: number) {
  return !!await prisma.pointOfInterest.findFirst({
    where: {
      id: poiId,
      geometry: {
        project: {
          teams: {
            some: { members: { some: { id: userId } } }
          }
        }
      }
    }
  });
}

export function canAccessGeometry(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.user!;

  
  if (user.isAdmin) return next();

  const geometryIdRaw =
    (req.body as any)?.geometryId ??
    req.params.geometryId ??
    req.params.id;

  const geometryId = Number(geometryIdRaw);
  if (Number.isNaN(geometryId)) {
    return res.status(400).json({ error: "Invalid geometry id" });
  }

  userCanAccessGeometry(user.id, geometryId).then(ok => {
    if (!ok) return res.status(403).json({ error: "Forbidden geometry" });
    next();
  });
}

export function canAccessPoi(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.user!;

  if (user.isAdmin) return next();

  const poiIdRaw =
    (req.body as any)?.poiId ??
    req.params.poiId ??
    req.params.id;

  const poiId = Number(poiIdRaw);
  if (Number.isNaN(poiId)) {
    return res.status(400).json({ error: "Invalid poi id" });
  }

  userCanAccessPoi(user.id, poiId).then(ok => {
    if (!ok) return res.status(403).json({ error: "Forbidden POI" });
    next();
  });
}

export function canAccessProject(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.user!;

  if (user.isAdmin) return next();

  const projectIdRaw =
    (req.body as any)?.projectId ??
    req.params.projectId ??
    req.params.id;

  const projectId = Number(projectIdRaw);
  if (Number.isNaN(projectId)) {
    return res.status(400).json({ error: "Invalid project id" });
  }

  userCanAccessProject(user.id, projectId).then(ok => {
    if (!ok) return res.status(403).json({ error: "Forbidden project" });
    next();
  });
}
