import { Request, Response } from "express";
import {
  getEventDataForMobile,
  syncFromMobile,
  getLastSyncTimestamp,
} from "../services/mobileSync.service";
import os from "os";

function isDockerIp(ip: string): boolean {
  // Docker utilise 172.16.0.0/12 à 172.31.255.255
  const parts = ip.split('.').map(Number);
  if (parts[0] === 172) {
    const secondOctet = parts[1];
    return secondOctet >= 16 && secondOctet <= 31;
  }
  return false;
}

function isVpnIp(ip: string): boolean {
  // VPN communs : 10.x.x.x (sauf 10.0.x.x qui peut être WiFi sur certains routeurs)
  // Aussi : interfaces tun, tap, vpn
  if (ip.startsWith('10.')) {
    // 10.0.x.x et 10.1.x.x sont parfois utilisés par les box internet
    const parts = ip.split('.').map(Number);
    if (parts[1] <= 1) return false; // Probablement WiFi local
    return true; // Probablement VPN
  }
  return false;
}

function isLocalWifiIp(ip: string): boolean {
  // 192.168.x.x est le plus courant pour WiFi domestique
  return ip.startsWith('192.168.');
}

function getLocalIp() {
  const ifaces = os.networkInterfaces();
  
  // Interfaces à exclure (VPN, Docker, VM)
  const excludePatterns = ['docker', 'veth', 'br-', 'tun', 'tap', 'vpn', 'vmnet', 'vboxnet'];
  
  // Noms d'interfaces WiFi/Ethernet physiques
  const physicalNames = ['wlan', 'wlo', 'wifi', 'wlp', 'en0', 'en1', 'eth', 'enp'];
  
  const validIps: { ip: string; priority: number; name: string }[] = [];
  
  for (const [name, addresses] of Object.entries(ifaces)) {
    if (!addresses) continue;
    
    // Exclure les interfaces virtuelles
    const nameLower = name.toLowerCase();
    if (excludePatterns.some(pattern => nameLower.includes(pattern))) {
      continue;
    }
    
    const isPhysical = physicalNames.some(prefix => nameLower.startsWith(prefix));
    
    for (const info of addresses) {
      if (info.family !== "IPv4" || info.internal) continue;
      
      const ip = info.address;
      
      // Exclure Docker et VPN
      if (isDockerIp(ip) || isVpnIp(ip)) continue;
      
      // Calculer la priorité
      let priority = 0;
      if (isLocalWifiIp(ip)) priority += 100; // Forte préférence pour 192.168.x.x
      if (isPhysical) priority += 50; // Interface physique
      if (nameLower.includes('wlan') || nameLower.includes('wifi')) priority += 30; // WiFi explicite
      
      validIps.push({ ip, priority, name });
    }
  }
  
  // Trier par priorité décroissante
  validIps.sort((a, b) => b.priority - a.priority);
  
  if (validIps.length > 0) {
    console.log(`[Mobile Sync] IP détectée: ${validIps[0].ip} (interface: ${validIps[0].name}, priorité: ${validIps[0].priority})`);
    return validIps[0].ip;
  }
  
  console.warn('[Mobile Sync] Aucune IP réseau valide détectée, utilisation de localhost');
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
