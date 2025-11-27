import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import { UserCreateInput, UserUpdateInput } from "../schemas/user.schema";

const prisma = new PrismaClient();

export const getAllUsers = () => {
  return prisma.user.findMany({
    include: {
      teams: true, 
    },
  });
};

export const createUser = async (data: UserCreateInput) => {
  const passwordHash = await bcrypt.hash(data.password, 10);

  return prisma.user.create({
    data: {
      username: data.username,
      password: passwordHash,
      firstName: data.firstName ?? null,
      lastName: data.lastName ?? null,
      isAdmin: data.isAdmin ?? false,
    },
  });
};

export const updateUser = async (id: number, data: UserUpdateInput) => {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new Error("User not found");

  const updateData: any = {};

  if (data.username !== undefined) updateData.username = data.username;
  if (data.firstName !== undefined) updateData.firstName = data.firstName;
  if (data.lastName !== undefined) updateData.lastName = data.lastName;
  if (data.isAdmin !== undefined) updateData.isAdmin = data.isAdmin;

  if (data.password) {
    updateData.password = await bcrypt.hash(data.password, 10);
  }

  return prisma.user.update({
    where: { id },
    data: updateData,
  });
};

export const deleteUser = async (id: number) => {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new Error("User not found");

  if (existing.username === "admin") {
    throw new Error("Admin account cannot be deleted");
  }

  return prisma.user.delete({
    where: { id },
  });
};
