import express from "express";
import path from "path";
import router from "./routes";
import cors from "cors";
import { config } from "dotenv";
config();

const app = express();

// Désactiver X-Powered-By pour la sécurité
app.disable('x-powered-by');

// Augmenter la limite de taille du payload pour les photos base64 (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Configuration CORS optimisée
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['http://localhost:3000', 'http://127.0.0.1:3000']
    : true,
  credentials: true,
  maxAge: 86400, // Cache preflight 24h
}));

// Compression des réponses
import compression from 'compression';
app.use(compression({
  level: 6, // Niveau de compression (0-9, 6 = bon compromis)
  threshold: 1024, // Compresser seulement si > 1KB
}));

app.use(express.static("public", {
  maxAge: '1d', // Cache statique 1 jour
  etag: true,
}));

// Servir les photos depuis PHOTOS_PATH (AppImage) ou public/photos (dev)
const photosPath = process.env.PHOTOS_PATH || path.join(__dirname, "../public/photos");
app.use("/photos", express.static(photosPath, {
  maxAge: '7d', // Cache photos 7 jours
  etag: true,
}));

app.use("/api", router);

export default app;
