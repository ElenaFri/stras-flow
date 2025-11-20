import WebSocket, { WebSocketServer } from "ws";
import crypto from "crypto";

// ------------------------------------------------------
// 1) Générer un token sécurisé + expiration
// ------------------------------------------------------
const AUTH_TOKEN = crypto.randomBytes(16).toString("hex"); // token aléatoire
const TOKEN_EXPIRES_AT = Date.now() + 1000 * 60 * 120; // expire dans 2 heures

console.log("🔑 TOKEN POUR LA SYNCHRO :", AUTH_TOKEN);
console.log("⏳ Valide jusqu’à :", new Date(TOKEN_EXPIRES_AT).toLocaleString());

// ------------------------------------------------------
// 2) IP du PC (serveur local hors ligne)
// ------------------------------------------------------
const HOST = "192.168.1.87";
const PORT = 8081;

// ------------------------------------------------------
// 3) fetch natif (Node >= 18)
// ------------------------------------------------------
if (typeof fetch !== "function") {
  global.fetch = (...args) =>
    import("node-fetch").then(({ default: f }) => f(...args));
}

// ------------------------------------------------------
// 4) Lancement du WebSocket
// ------------------------------------------------------
const wss = new WebSocketServer({ host: HOST, port: PORT }, () => {
  console.log(`🚀 WebSocket lancé sur ws://${HOST}:${PORT}`);
});

// ------------------------------------------------------
// 5) Connexion client via TOKEN
// ------------------------------------------------------
wss.on("connection", (socket, req) => {

  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const token = url.searchParams.get("token");

  console.log("Tentative de connexion avec token :", token);

  if (Date.now() > TOKEN_EXPIRES_AT) {
    console.log("⛔ Token expiré → connexion refusée");
    socket.close();
    return;
  }

  if (token !== AUTH_TOKEN) {
    console.log("⛔ Token invalide → connexion refusée");
    socket.close();
    return;
  }

  console.log("✅ Connexion acceptée (token valide)");

  // ------------------------------------------------------
  // 6) Réception d’un message du mobile
  // ------------------------------------------------------
  socket.on("message", async (message) => {
    console.log("📩 Message reçu :", message.toString());

    try {
      const response = await fetch("http://127.0.0.1:4000/api/mobile-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: message
      });

      const result = await response.json();

      socket.send(JSON.stringify({
        status: "ok",
        backendResponse: result
      }));

    } catch (err) {
      console.error("❌ Erreur API Docker :", err);

      socket.send(JSON.stringify({
        status: "error",
        error: err.toString()
      }));
    }
  });
});