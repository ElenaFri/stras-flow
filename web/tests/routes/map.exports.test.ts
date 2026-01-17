import { describe, it, expect } from "vitest";

describe("map.tsx - utilités supplémentaires", () => {
  it("map.tsx exporte une fonction loader", async () => {
    const { loader } = await import("~/routes/map");
    expect(typeof loader).toBe("function");
  }, 10000);

  it("map.tsx exporte une fonction action", async () => {
    const { action } = await import("~/routes/map");
    expect(typeof action).toBe("function");
  }, 10000);

  it("map.tsx exporte un composant par défaut", async () => {
    const module = await import("~/routes/map");
    expect(module.default).toBeDefined();
  });

  it("importe sans erreur", async () => {
    const module = await import("~/routes/map");
    expect(module).toBeDefined();
  });

  it("handle de fonctions pour la carte", async () => {
    const module = await import("~/routes/map");
    expect(module.loader).toBeDefined();
    expect(module.action).toBeDefined();
  });
});
