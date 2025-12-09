import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const getAllTeams = () => {
  return prisma.team.findMany({
    include: {
      users: true,       
      projects: true,    
    },
  });
};

export const getTeamById = (id: number) => {
  return prisma.team.findUnique({
    where: { id },
    include: {
      users: true,
      projects: true,
    },
  });
};

export const createTeam = (data: { number: number; name: string }) => {
  return prisma.team.create({
    data: {
      number: data.number,
      name: data.name,
    },
  });
};

export const updateTeam = (id: number, data: { number?: number; name?: string }) => {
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

  const exists = await prisma.team.findFirst({
    where: {
      id: teamId,
      users: { some: { id: userId } },
    },
  });

  if (exists) throw new Error("User already in this team");

  return prisma.team.update({
    where: { id: teamId },
    data: {
      users: { connect: { id: userId } },
    },
    include: { users: true },
  });
};

export const removeMemberFromTeam = async (teamId: number, userId: number) => {
  return prisma.team.update({
    where: { id: teamId },
    data: {
      users: { disconnect: { id: userId } },
    },
    include: { users: true },
  });
};
