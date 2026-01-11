import { Router } from "express";
import {
  listAllAttentionPoints,
  listAttentionPointsByEvent,
  createAttentionPoint,
  updateAttentionPoint,
  deleteAttentionPoint,
} from "../controllers/attentionPoint.controller";

import { validate } from "../middleware/validate";
import {
  attentionPointCreateSchema,
  attentionPointUpdateSchema,
} from "../schemas/attentionPoint.schema";

const router = Router();

// GET
router.get("/", listAllAttentionPoints);
router.get("/event/:eventId", listAttentionPointsByEvent);

// POST
router.post("/", validate(attentionPointCreateSchema), createAttentionPoint);

// PUT
router.put("/:id", validate(attentionPointUpdateSchema), updateAttentionPoint);

// DELETE
router.delete("/:id", deleteAttentionPoint);

export default router;
