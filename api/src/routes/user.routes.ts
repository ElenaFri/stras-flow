import { Router } from "express";
import {
  listUsers,
  createNewUser,
  updateOneUser,
  deleteOneUser
} from "../controllers/user.controller";

import { validate } from "../middleware/validate";
import { userCreateSchema, userUpdateSchema } from "../schemas/user.schema";

const router = Router();

router.get("/", listUsers);

router.post(
  "/",
  validate(userCreateSchema),
  createNewUser
);

router.put(
  "/:id",
  validate(userUpdateSchema),
  updateOneUser
);

router.delete(
  "/:id",
  deleteOneUser
);

export default router;
