import { describe, it, expect } from "vitest";

describe("home.tsx - exports", () => {
  it("home.tsx exporte un composant par défaut", async () => {
    const module = await import("~/routes/home");
    expect(module.default).toBeDefined();
  });

  it("importe sans erreur", async () => {
    const module = await import("~/routes/home");
    expect(module).toBeDefined();
  });
});
