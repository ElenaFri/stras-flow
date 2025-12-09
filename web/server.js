import { createRequestHandler } from "@react-router/node";
import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

// Proxy /api vers l'API backend
app.use('/api', createProxyMiddleware({
  target: 'http://localhost:4000',
  changeOrigin: true
}));

// Servir les fichiers statiques
app.use(express.static("build/client", { maxAge: "1h" }));

// Servir les tiles et map.osm
app.use("/tiles", express.static("public/tiles"));
app.use("/map.osm", express.static("public/map.osm"));

// Handler React Router pour toutes les autres routes
const build = await import("./build/server/index.js");
app.all("*", createRequestHandler({ build }));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Web server listening on http://localhost:${port}`);
});
