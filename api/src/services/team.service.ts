import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const getAllTeams = () => {
  return prisma.team.findMany({
    include: {
      members: true,
      projects: true,
    },
  });
};

export const getTeamById = (id: number) =>
  prisma.team.findUnique({
    where: { id },
    include: { members: true, projects: true },
  });

export const createTeam = (data: { number: number; name: string }) => {
  return prisma.team.create({
    data: {
      number: data.number,
      name: data.name,
    },
  });
};

export const updateTeam = (id: number, data: any) => {
  return prisma.team.update({
    where: { id },
    data,
  });
};

export const deleteTeam = (id: number) => {
  return prisma.team.delete({
    where: { id },
  });
};

export const addMemberToTeam = async (teamId: number, userId: number) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } });
  if (!team) throw new Error("Team not found");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  // Déjà membre ?
  const exists = await prisma.team.findFirst({
    where: {
      id: teamId,
      members: { some: { id: userId } },
    },
  });

  if (exists) throw new Error("User already in this team");

  return prisma.team.update({
    where: { id: teamId },
    data: { members: { connect: { id: userId } } },
    include: { members: true },
  });
};

export const removeMemberFromTeam = async (teamId: number, userId: number) => {
  return prisma.team.update({
    where: { id: teamId },
    data: {
      members: {
        disconnect: { id: userId },
      },
    },
    include: { members: true },
  });
};