import { Request, Response } from "express";
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser
} from "../services/user.service";

export const listUsers = async (req: Request, res: Response) => {
  res.json(await getAllUsers());
};

export const createNewUser = async (req: Request, res: Response) => {
  try {
    const user = await createUser(req.body);
    res.status(201).json(user);
  } catch (e: any) {
    if (e.code === "P2002") return res.status(400).json({ error: "Username already exists" });
    res.status(400).json({ error: "Failed to create user" });
  }
};

export const updateOneUser = async (req: Request, res: Response) => {
  try {
    const user = await updateUser(Number(req.params.id), req.body);
    res.json(user);
  } catch (e) {
    res.status(400).json({ error: "Failed to update user" });
  }
};

export const deleteOneUser = async (req: Request, res: Response) => {
  try {
    await deleteUser(Number(req.params.id));
    res.json({ message: "User deleted" });
  } catch (e: any) {
    res.status(400).json({ error: e.message ?? "Failed to delete user" });
  }
};
