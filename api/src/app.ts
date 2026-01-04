import express from "express";
import path from "path";
import router from "./routes";
import cors from "cors";
import { config } from "dotenv";
config();

const app = express();

// Augmenter la limite de taille du payload pour les photos base64 (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());
app.use(express.static("public"));




app.use("/photos", express.static(path.join(__dirname, "../public/photos")));

app.use("/api", router);

export default app;
