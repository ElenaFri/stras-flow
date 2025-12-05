import { Request, Response } from "express";
import {
  getProjectDataForMobile,
  syncFromMobile
} from "../services/mobileSync.service";
import os from "os";


function getLocalIp() {
  const ifaces = os.networkInterfaces();
  for (const iface of Object.values(ifaces)) {
    if (!iface) continue;
    for (const info of iface) {
      if (info.family === "IPv4" && !info.internal) return info.address;
    }
  }
  return "127.0.0.1";
}

export const getLocalIpForFront = (req: Request, res: Response) => {
  const ip = getLocalIp();
  const port = process.env.API_PORT || process.env.PORT || 4000;

  return res.json({ ip, port });
};


//sens1
export const getProjectForMobile = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.projectId);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid project ID" });

    const project = await getProjectDataForMobile(id);
    return res.json(project);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};

//sens2
export const syncMobile = async (req: Request, res: Response) => {
  try {
    const result = await syncFromMobile(req.body);
    return res.json(result);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};
