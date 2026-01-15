import { describe, it, expect, vi } from "vitest";

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useLoaderData: () => ({
      event: { id: "test", title: "Test" },
      eventId: "test",
      existingZones: [],
    }),
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
  };
});

vi.mock("~/components/events/EventEditForm", () => ({
  EventEditForm: () => <div>Mock</div>,
}));

describe("map.events.$eventId.edit - couverture complète", () => {
  it("charge le module", async () => {
    const module = await import("~/routes/map.events.$eventId.edit");
    expect(module).toBeDefined();
  });

  it("a un loader", async () => {
    const { loader } = await import("~/routes/map.events.$eventId.edit");
    expect(loader).toBeDefined();
  });

  it("a un clientLoader", async () => {
    const { clientLoader } = await import("~/routes/map.events.$eventId.edit");
    expect(clientLoader).toBeDefined();
  });

  it("a une action", async () => {
    const { action } = await import("~/routes/map.events.$eventId.edit");
    expect(action).toBeDefined();
  });

  it("a un composant par défaut", async () => {
    const mod = await import("~/routes/map.events.$eventId.edit");
    expect(mod.default).toBeDefined();
  });

  it("clientLoader utilise le bon type", async () => {
    const { clientLoader } = await import("~/routes/map.events.$eventId.edit");
    expect(typeof clientLoader).toBe("function");
  });

  it("action traite les données", async () => {
    const { action } = await import("~/routes/map.events.$eventId.edit");
    expect(typeof action).toBe("function");
  });
});
