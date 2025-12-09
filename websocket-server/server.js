const WebSocket = require("ws");
const crypto = require("crypto");


//  Ggnérer un token sécurisé + expiration

const AUTH_TOKEN = crypto.randomBytes(16).toString("hex"); 
const TOKEN_EXPIRES_AT = Date.now() + 1000 * 60 * 120; 

console.log(" TOKEN POUR LA SYNCHRO :", AUTH_TOKEN);
console.log("Valide jusqu’à :", new Date(TOKEN_EXPIRES_AT).toLocaleString());


const HOST = "172.20.10.3"; 
const PORT = 8081;

// 3) fetch natif (Node 18) fallback pour Node 16

if (typeof fetch !== "function") {
  global.fetch = (...args) =>
    import("node-fetch").then(({ default: fetch }) => fetch(...args));
}

//  Lancement du WebSocket

const wss = new WebSocket.Server({ host: HOST, port: PORT }, () => {
  console.log(` WebSocket lancé sur ws://${HOST}:${PORT}`);
});


// cnnexion client via TOKEN

wss.on("connection", (socket, req) => {

  // recupérer token dans l’URL
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const token = url.searchParams.get("token");

  console.log("Tentative de connexion avec token :", token);

  // Token expiré ?
  if (Date.now() > TOKEN_EXPIRES_AT) {
    console.log(" Token expiré → connexion refusée");
    socket.close();
    return;
  }

  // Token invalide
  if (token !== AUTH_TOKEN) {
    console.log(" Token invalide → connexion refusée");
    socket.close();
    return;
  }

  console.log(" Connexion acceptée (token valide)");


  // 6) Réception d’un message du mobile

  socket.on("message", async (message) => {
    console.log(" Message reçu :", message.toString());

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
      console.error(" Erreur API Docker :", err);

      socket.send(JSON.stringify({
        status: "error",
        error: err.toString()
      }));
    }
  });
});
