import { Request, Response } from "express";
import { syncPoiFromMobile, getProjectDataForMobile } from "../services/mobileSync.service";
import { userCanAccessProject } from "../middleware/access";

export const getProjectForMobile = async (req: any, res: Response) => {
  const user = req.user;
  const id = Number(req.params.projectId);

  // Admin = accès total
  if (!user.isAdmin) {
    const allowed = await userCanAccessProject(user.id, id);
    if (!allowed) return res.status(403).json({ error: "Forbidden" });
  }

  res.json(await getProjectDataForMobile(id));
};

export const syncMobilePoi = async (req: Request, res: Response) => {
  try {
    res.json(await syncPoiFromMobile(req.body));
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : "Unknown error"
    });
  }
};
