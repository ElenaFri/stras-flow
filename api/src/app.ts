import express from "express";
import path from "path";
import router from "./routes";
import cors from "cors";
import { config } from "dotenv";
import qrRoutes from "./routes/qr.routes";
config();

const app = express();

app.use(express.json());
app.use(cors());
app.use(express.static("public"));



app.use("/api/qr", qrRoutes);

app.use("/photos", express.static(path.join(__dirname, "../public/photos")));

app.use("/api", router);

export default app;
