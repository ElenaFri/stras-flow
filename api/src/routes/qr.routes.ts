import { Router } from "express";
import { getProjectQR } from "../controllers/qr.controller";

const router = Router();

//  un QR avec url
router.get("/project/:id", getProjectQR);

export default router;
