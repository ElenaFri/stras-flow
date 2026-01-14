import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const ONE_HOUR_MS = 60 * 60 * 1000;

const inOneHourWindow = (a: Date, b: Date) =>
  Math.abs(a.getTime() - b.getTime()) <= ONE_HOUR_MS;


const assertNoUserBookingConflict = async (teamId: number, userId: number) => {
  const targetActions = await prisma.action.findMany({
    where: { planning: { teamId } },
    select: { at: true },
  });

  if (targetActions.length === 0) return;

  const otherActions = await prisma.action.findMany({
    where: {
      planning: {
        team: {
          id: { not: teamId },
          users: { some: { id: userId } },
        },
      },
    },
    select: { at: true },
  });

  if (otherActions.length === 0) return;

  for (const a of targetActions) {
    for (const b of otherActions) {
      if (inOneHourWindow(a.at, b.at)) {
        throw new Error("User already booked within 1 hour in another team");
      }
    }
  }
};

export const getAllTeams = () =>
  prisma.team.findMany({
    include: {
      users: true,
      event: true,
      plannings: true,
    },
  });

export const getTeamById = (id: number) =>
  prisma.team.findUnique({
    where: { id },
    include: {
      users: true,
      event: true,
      plannings: true,
    },
  });

export const createTeam = async (data: { eventId: number; name: string }) => {
  const event = await prisma.event.findUnique({
    where: { id: data.eventId },
  });
  if (!event) throw new Error("Event not found");

  return prisma.team.create({
    data: {
      name: data.name,
      eventId: data.eventId,
    },
  });
};

export const updateTeam = (id: number, data: { name?: string }) =>
  prisma.team.update({
    where: { id },
    data,
  });

export const deleteTeam = async (id: number) => {
  const team = await prisma.team.findUnique({
    where: { id },
    include: { plannings: true },
  });

  if (!team) throw new Error("Team not found");
  if (team.plannings.length > 0) {
    throw new Error("Cannot delete team with existing planning");
  }

  return prisma.team.delete({
    where: { id },
  });
};

export const addMemberToTeam = async (teamId: number, userId: number) => {
  const team = await prisma.team.findUnique({ where: { id: teamId } });
  if (!team) throw new Error("Team not found");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error("User not found");

  await assertNoUserBookingConflict(teamId, userId);

  return prisma.team.update({
    where: { id: teamId },
    data: {
      users: {
        connect: { id: userId },
      },
    },
    include: { users: true },
  });
};

export const removeMemberFromTeam = async (teamId: number, userId: number) => {
  return prisma.team.update({
    where: { id: teamId },
    data: {
      users: {
        disconnect: { id: userId },
      },
    },
    include: { users: true },
  });
};

export const getAvailableUsersForTeam = async (teamId: number) => {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { users: true },
  });

  if (!team) throw new Error("Team not found");

  const allUsers = await prisma.user.findMany();
  const teamUserIds = team.users.map((u) => u.id);

  // Filtrer les utilisateurs disponibles
  const availableUsers = [];
  for (const user of allUsers) {
    // Ignorer si déjà dans l'équipe
    if (teamUserIds.includes(user.id)) continue;

    // Vérifier la disponibilité
    try {
      await assertNoUserBookingConflict(teamId, user.id);
      availableUsers.push(user);
    } catch (error) {
      // Utilisateur non disponible, on l'ignore
    }
  }

  return availableUsers;
};
