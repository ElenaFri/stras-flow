import { Router } from "express";















































































































































































































});  });    });      expect(planning).toBeNull();      });        where: { id: planningId },      const planning = await prisma.planning.findUnique({      // Vérifier que le planning n'existe plus      expect(deleteResponse.status).toBe(200);      );        `/api/assignments/planning/${planningId}`      const deleteResponse = await request(app).delete(      // Supprimer l'affectation      const planningId = createResponse.body.id;        });          ],            },              installAt: "2026-01-12T10:00:00Z",              equipmentId: equipmentId1,            {          equipments: [        .send({        .post(`/api/assignments/team/${teamId}`)      const createResponse = await request(app)      // Créer une affectation    it("should remove an assignment", async () => {  describe("DELETE /api/assignments/planning/:planningId", () => {  });    });      expect(planning.team.id).toBe(teamId);      expect(planning).toHaveProperty("team");      expect(planning).toHaveProperty("actions");      const planning = response.body[0];            expect(response.body.length).toBeGreaterThan(0);      expect(Array.isArray(response.body)).toBe(true);      expect(response.status).toBe(200);      );        `/api/assignments/team/${teamId}`      const response = await request(app).get(    it("should get all assignments for a team", async () => {  describe("GET /api/assignments/team/:teamId", () => {  });    });      expect(response.body.error).toContain("not found");      expect(response.status).toBe(400);        });          ],            },              installAt: "2026-01-10T08:00:00Z",              equipmentId: 99999,            {          equipments: [        .send({        .post(`/api/assignments/team/${teamId}`)      const response = await request(app)    it("should return 400 for non-existent equipment", async () => {    });      expect(response.status).toBe(400);        });          ],            },              installAt: "2026-01-10T08:00:00Z",              equipmentId: equipmentId1,            {          equipments: [        .send({        .post("/api/assignments/team/invalid")      const response = await request(app)    it("should return 400 for invalid team ID", async () => {    });      expect(removeActions).toHaveLength(1);      expect(installActions).toHaveLength(2);            );        (a: any) => a.type === "REMOVE"      const removeActions = response.body.actions.filter(      );        (a: any) => a.type === "INSTALL"      const installActions = response.body.actions.filter(            expect(response.body.actions).toHaveLength(3); // 2 INSTALL + 1 REMOVE      expect(response.body.teamId).toBe(teamId);      expect(response.body).toHaveProperty("id");      expect(response.status).toBe(201);        });          ],            },              installAt: "2026-01-10T09:00:00Z",              equipmentId: equipmentId2,            {            },              removeAt: "2026-01-15T18:00:00Z",              installAt: "2026-01-10T08:00:00Z",              equipmentId: equipmentId1,            {          equipments: [        .send({        .post(`/api/assignments/team/${teamId}`)      const response = await request(app)    it("should assign equipments to a team with install and remove actions", async () => {  describe("POST /api/assignments/team/:teamId", () => {  });    await prisma.$disconnect();    await prisma.event.deleteMany({});    await prisma.team.deleteMany({});    await prisma.equipmentType.deleteMany({});    await prisma.pointOfInterest.deleteMany({});    await prisma.placedEquipment.deleteMany({});    await prisma.planning.deleteMany({});    await prisma.action.deleteMany({});    // Nettoyer la base de données  afterAll(async () => {  });    equipmentId2 = equipment2.id;    });      },        lon: 7.51,        lat: 48.51,        elements: 5,        poiId,        eventId,        typeId,      data: {    const equipment2 = await prisma.placedEquipment.create({    equipmentId1 = equipment1.id;    });      },        lon: 7.5,        lat: 48.5,        elements: 10,        poiId,        eventId,        typeId,      data: {    const equipment1 = await prisma.placedEquipment.create({    // Créer des équipements    poiId = poi.id;    });      },        lon: 7.5,        lat: 48.5,        eventId,        name: "Point A",      data: {    const poi = await prisma.pointOfInterest.create({    // Créer un point d'intérêt    typeId = type.id;    });      },        description: "Barrière de sécurité",        name: "Barrière",      data: {    const type = await prisma.equipmentType.create({    // Créer un type d'équipement    teamId = team.id;    });      },        eventId,        name: "Équipe Alpha",      data: {    const team = await prisma.team.create({    // Créer une équipe    eventId = event.id;    });      },        description: "Event for testing assignments",        endDate: new Date("2026-01-15"),        startDate: new Date("2026-01-10"),        title: "Test Event",      data: {    const event = await prisma.event.create({    // Créer un événement de test  beforeAll(async () => {  let poiId: number;  let typeId: number;  let equipmentId2: number;  let equipmentId1: number;  let teamId: number;  let eventId: number;describe("Team Assignment API", () => {const prisma = new PrismaClient();import { PrismaClient } from "@prisma/client";import equipmentTypeRoutes from "./equipmentType.routes";
import placedEquipmentRoutes from "./placedEquipment.routes";
import pointOfInterestRoutes from "./pointOfInterest.routes";
import attentionPointRoutes from "./attentionPoint.routes";
import mobileSyncRoutes from "./mobileSync.routes";
import userRoutes from "./user.routes";
import teamRoutes from "./team.routes";
import geometryRoutes from "./geometry.routes";
import actionRoutes from "./action.routes";
import planningRoutes from "./planning.routes";
import teamAssignmentRoutes from "./teamAssignment.routes";
import eventRoutes from "./event.routes";

const router = Router();

// Documentation HTML
router.get("/", (req, res) => {
    res.sendFile("api-doc.html", { root: "public" });
});



router.use("/types", equipmentTypeRoutes);
router.use("/equipments", placedEquipmentRoutes);
router.use("/points", pointOfInterestRoutes);
router.use("/attention-points", attentionPointRoutes);
router.use("/mobile-sync", mobileSyncRoutes);
router.use("/events", eventRoutes);
router.use("/users", userRoutes);
router.use("/teams", teamRoutes);
router.use("/geometries", geometryRoutes);
router.use("/actions", actionRoutes);
router.use("/plannings", planningRoutes);
router.use("/assignments", teamAssignmentRoutes);

export default router;
