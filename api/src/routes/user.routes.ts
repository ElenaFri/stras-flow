import { Router, Request, Response } from "express";
import {
  listUsers,
  createNewUser,
  updateOneUser,
  deleteOneUser
} from "../controllers/user.controller";
import { validate } from "../middleware/validate";
import { authGuard, adminGuard } from "../middleware/auth";
import { userCreateSchema, userUpdateSchema } from "../schemas/user.schema";
import { PrismaClient } from "@prisma/client";
import { AuthRequest } from "../middleware/auth";

const prisma = new PrismaClient();
const router = Router();

router.get("/", authGuard, async (req: AuthRequest, res: Response) => {
  if (req.user!.isAdmin) {
    return listUsers(req, res);
  }

  const coworkers = await prisma.user.findMany({
    where: {
      teams: {
        some: {
          members: {
            some: { id: req.user!.id }
          }
        }
      }
    },
    include: {
      teams: true
    }
  });

  return res.json(coworkers);
});

router.post(
  "/",
  authGuard,
  adminGuard,
  validate(userCreateSchema),
  createNewUser
);


router.put(
  "/:id",
  authGuard,
  adminGuard,
  validate(userUpdateSchema),
  updateOneUser
);

router.delete(
  "/:id",
  authGuard,
  adminGuard,
  deleteOneUser
);

export default router;
