import { Request, Response } from "express";
import {
  getEventDataForMobile,
  syncFromMobile,
} from "../services/mobileSync.service";
import os from "os";

function getLocalIp() {
  const ifaces = os.networkInterfaces();
  for (const iface of Object.values(ifaces)) {
    if (!iface) continue;
    for (const info of iface) {
      if (info.family === "IPv4" && !info.internal) {
        return info.address;
      }
    }
  }
  return "127.0.0.1";
}

export const getLocalIpForFront = (req: Request, res: Response) => {
  const ip = getLocalIp();
  const port = process.env.API_PORT || process.env.PORT || 4000;
  return res.json({ ip, port });
};

// sens 1 : PC → mobile
export const getEventForMobile = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.eventId);
    if (isNaN(eventId)) {
      return res.status(400).json({ error: "Invalid event ID" });
    }

    const event = await getEventDataForMobile(eventId);
    return res.json(event);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};

// sens 2 : mobile → PC
export const syncMobile = async (req: Request, res: Response) => {
  try {
    const result = await syncFromMobile(req.body);
    return res.json(result);
  } catch (err: any) {
    console.error(err);
    return res.status(400).json({ error: err.message });
  }
};
