import { Request, Response } from "express";
import QRCode from "qrcode";
import qrcodeTerminal from "qrcode-terminal";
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

export const getProjectQR = async (req: Request, res: Response) => {
  try {
    const projectId = Number(req.params.id);
    const ip = getLocalIp();

    const port = process.env.API_PORT || process.env.PORT || 4000;
    const url = `http://${ip}:${port}/api/mobile-sync/project/${projectId}`;

    //  affiche le QR dans le terminal a faire coté front 
    console.log("\n📱 Scan ce QR (terminal) :\n");
    qrcodeTerminal.generate(url, { small: true });

    //  renvoyer le QR en base64 pour le front 
    const qrImage = await QRCode.toDataURL(url);

    return res.json({
      projectId,
      url,
      qr: qrImage
    });

  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
};
