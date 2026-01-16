import { describe, it, expect } from "vitest";
import { API_BASE_URL } from "../../../app/components/map/constants";

describe("constants", () => {
  it("API_BASE_URL est défini", () => {
    expect(API_BASE_URL).toBeDefined();
    expect(typeof API_BASE_URL).toBe("string");
  });

  it("API_BASE_URL pointe vers localhost en développement", () => {
    expect(API_BASE_URL).toContain("localhost");
  });

  it("API_BASE_URL contient le port 4000", () => {
    expect(API_BASE_URL).toContain("4000");
  });

  it("API_BASE_URL se termine par /api", () => {
    expect(API_BASE_URL).toMatch(/\/api$/);
  });
});
