import { Router } from "express";
import { validate } from "../middleware/validate";
import {
  listEvents,
  createEvent,
  getEvent,
  updateEvent,
  deleteEvent,
} from "../controllers/event.controller";
import { eventCreateSchema, eventUpdateSchema } from "../schemas/event.schema";

const router = Router();

router.get("/", listEvents);
router.post("/", validate(eventCreateSchema), createEvent);
router.get("/:id", getEvent);
router.put("/:id", validate(eventUpdateSchema), updateEvent);
router.delete("/:id", deleteEvent);

export default router;
