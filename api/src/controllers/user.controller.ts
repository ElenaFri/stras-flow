import { Request, Response } from "express";
import {
  getAllUsers,
  createUser,
  updateUser,
  deleteUser
} from "../services/user.service";

export const listUsers = async (req: Request, res: Response) => {
  try {
    const users = await getAllUsers();
    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch users" });
  }
};

export const createNewUser = async (req: Request, res: Response) => {
  try {
    const user = await createUser(req.body);
    return res.status(201).json(user);
  } catch (err: any) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to create user"
    });
  }
};

export const updateOneUser = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid user ID" });

    const updated = await updateUser(id, req.body);
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to update user"
    });
  }
};

export const deleteOneUser = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid user ID" });

    await deleteUser(id);
    return res.json({ message: "User deleted" });
  } catch (err: any) {
    return res.status(400).json({
      error: err instanceof Error ? err.message : "Failed to delete user"
    });
  }
};
