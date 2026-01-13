import { Request, Response } from "express";
import {
  getEventDataForMobile,
  syncFromMobile,
  getLastSyncTimestamp,
} from "../services/mobileSync.service";
import os from "os";

function getLocalIp() {
  const ifaces = os.networkInterfaces();
  
  // Chercher d'abord dans les interfaces WiFi communes
  const wifiNames = ['wlan', 'wifi', 'wlp', 'en0', 'en1'];
  for (const [name, addresses] of Object.entries(ifaces)) {
    if (!addresses) continue;
    
    const isWifi = wifiNames.some(prefix => name.toLowerCase().includes(prefix));
    if (isWifi) {
      for (const info of addresses) {
        if (info.family === "IPv4" && !info.internal && !info.address.startsWith("172.")) {
          return info.address;
        }
      }
    }
  }
  
  // Sinon, retourner la première IPv4 non-interne trouvée (sauf Docker)
  for (const iface of Object.values(ifaces)) {
    if (!iface) continue;
    for (const info of iface) {
      if (info.family === "IPv4" && !info.internal && !info.address.startsWith("172.")) {
        return info.address;
      }
    }
  }
  
  return "127.0.0.1";
}

export const getLocalIpForFront = (req: Request, res: Response) => {
  // Utiliser l'IP/hostname avec lequel le client a accédé à l'API
  const host = req.headers.host || req.hostname;
  
  // Extraire juste l'IP/hostname (sans le port)
  let ip = host.split(':')[0];
  
  // Si c'est localhost, utiliser HOST_IP de l'environnement ou détecter l'IP
  if (ip === 'localhost' || ip === '127.0.0.1') {
    // Priorité à la variable d'environnement HOST_IP (passée par Docker)
    ip = process.env.HOST_IP || getLocalIp();
  }
  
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
    console.error("Error in getEventForMobile:", err.message);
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

// Endpoint pour vérifier les nouvelles données
export const checkSync = (req: Request, res: Response) => {
  return res.json({ lastSync: getLastSyncTimestamp() });
};
