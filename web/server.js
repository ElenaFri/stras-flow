import { createRequestHandler } from "@react-router/node";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

// Proxy /api vers l'API backend (utilise la variable d'environnement ou fallback sur 4000)
const apiPort = process.env.API_PORT || 3001;
app.use('/api', createProxyMiddleware({
  target: `http://localhost:${apiPort}`,
  changeOrigin: true
}));

// Servir les fichiers statiques
app.use(express.static("build/client", { maxAge: "1h" }));

// Servir les tiles (silencieux pour les 404)
// Chercher d'abord dans TILES_PATH (si défini), puis tiles/ (production), puis public/tiles (dev)
if (process.env.TILES_PATH) {
  app.use("/tiles", express.static(process.env.TILES_PATH, { 
    maxAge: "30d",
    fallthrough: true 
  }));
}
app.use("/tiles", express.static("tiles", { 
  maxAge: "30d",
  fallthrough: true 
}));
app.use("/tiles", express.static("public/tiles", { 
  maxAge: "30d",
  fallthrough: true 
}));

// Gérer les tiles manquantes sans logger d'erreur
app.use("/tiles/*", (req, res) => {
  res.status(204).end(); // No Content au lieu de 404
});

// Servir map.osm (production ou dev)
app.use("/map.osm", express.static("map.osm"));
app.use("/map.osm", express.static("public/map.osm"));

// Handler React Router pour toutes les autres routes
const build = await import("./build/server/index.js");
app.all("*", createRequestHandler({ build }));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Web server listening on http://localhost:${port}`);
});
