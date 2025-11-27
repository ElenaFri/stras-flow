import { PrismaClient } from "@prisma/client";
import { UserCreateInput, UserUpdateInput } from "../schemas/user.schema";

const prisma = new PrismaClient();

export const getAllUsers = () =>
  prisma.user.findMany({
    include: { teams: true },
  });

export const createUser = (data: UserCreateInput) =>
  prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone ?? null,
      address: data.address ?? null,
    },
    include: { teams: true },
  });

export const updateUser = async (id: number, data: UserUpdateInput) => {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new Error("User not found");

  return prisma.user.update({
    where: { id },
    data,
    include: { teams: true },
  });
};

export const deleteUser = async (id: number) => {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw new Error("User not found");

  return prisma.user.delete({
    where: { id },
  });
};
