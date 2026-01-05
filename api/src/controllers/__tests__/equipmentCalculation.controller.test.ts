import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import express from "express";
import equipmentRoutes from "../../routes/placedEquipment.routes";

const app = express();
app.use(express.json());
app.use("/api/equipments", equipmentRoutes);

describe("POST /api/equipments/calculate", () => {
  it("should calculate equipment count for a simple geometry", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("totalLength");
    expect(response.body.data).toHaveProperty("equipmentSizeMeters", 2);
    expect(response.body.data).toHaveProperty("longitudinalCount");
    expect(response.body.data).toHaveProperty("lateralCount", 0);
    expect(response.body.data).toHaveProperty("totalCount");
    expect(response.body.data.totalCount).toBeGreaterThan(0);
  });

  it("should calculate equipment count with width", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 4,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.width).toBe(4);
    expect(response.body.data.lateralCount).toBeGreaterThan(0);
    expect(response.body.data.totalCount).toBe(
      response.body.data.longitudinalCount + response.body.data.lateralCount
    );
  });

  it("should handle multi-segment polyline", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
            [7.7510, 48.5737],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 4,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.numberOfSegments).toBe(2);
    expect(response.body.data.lateralCount).toBeGreaterThan(0);
  });

  it("should handle different equipment size formats", async () => {
    // Test avec "9.35m"
    const response1 = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 2,
        equipmentSize: "9.35m",
      });

    expect(response1.status).toBe(200);
    expect(response1.body.data.equipmentSizeMeters).toBe(9.35);

    // Test avec format 3D "0.6x0.6x1m"
    const response2 = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 3,
        equipmentSize: "0.6x0.6x1m",
      });

    expect(response2.status).toBe(200);
    expect(response2.body.data.equipmentSizeMeters).toBe(1);
  });

  it("should return 400 for invalid geometry", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [[7.7507, 48.5734]], // Seulement 1 point (invalide)
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

    expect(response.status).toBe(400);
  });

  it("should return 400 for missing required fields", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        // equipmentTypeId manquant
        equipmentSize: "2m",
      });

    expect(response.status).toBe(400);
  });

  it("should return 400 for invalid equipment type ID", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: "invalid", // Non numérique
        equipmentSize: "2m",
      });

    expect(response.status).toBe(400);
  });

  it("should handle negative width gracefully", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: -4, // Largeur négative (invalide)
      });

    expect(response.status).toBe(400);
  });

  it("should handle very long polylines", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7520, 48.5734], // ~100m
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.longitudinalCount).toBeGreaterThan(40); // Au moins 40 équipements de 2m
  });

  it("should include width in response when specified", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
        width: 3.5,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.width).toBe(3.5);
  });

  it("should not include width in response when not specified", async () => {
    const response = await request(app)
      .post("/api/equipments/calculate")
      .send({
        geometry: {
          type: "LineString",
          coordinates: [
            [7.7507, 48.5734],
            [7.7510, 48.5734],
          ],
        },
        equipmentTypeId: 1,
        equipmentSize: "2m",
      });

    expect(response.status).toBe(200);
    expect(response.body.data.width).toBeUndefined();
  });
});
