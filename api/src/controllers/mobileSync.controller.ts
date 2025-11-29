import { Request, Response } from "express";
import {
  getProjectDataForMobile,
  syncFromMobile
} from "../services/mobileSync.service";

export const getProjectForMobile = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.projectId);
    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid project ID" });
    }

    const project = await getProjectDataForMobile(id);
    return res.json(project);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};

export const syncMobile = async (req: Request, res: Response) => {
  try {
    const result = await syncFromMobile(req.body);
    return res.json(result);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};
