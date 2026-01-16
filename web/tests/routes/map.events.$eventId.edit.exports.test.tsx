import { describe, it, expect, vi } from "vitest";

const mockNavigate = vi.fn();

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLoaderData: () => ({
      event: { id: "123", title: "Test Event" },
      eventId: "123",
      existingZones: [],
    }),
    useSearchParams: () => [new URLSearchParams(), vi.fn()],
  };
});

vi.mock("~/components/events/EventEditForm", () => ({
  EventEditForm: () => <div>Event Edit Form Mock</div>,
}));

describe("map.events.$eventId.edit - exports", () => {
  it("importe sans erreur", async () => {
    const module = await import("~/routes/map.events.$eventId.edit");
    expect(module).toBeDefined();
  });

  it("exporte une fonction loader", async () => {
    const { loader } = await import("~/routes/map.events.$eventId.edit");
    expect(typeof loader).toBe("function");
  });

  it("exporte une fonction clientLoader", async () => {
    const { clientLoader } = await import("~/routes/map.events.$eventId.edit");
    expect(typeof clientLoader).toBe("function");
  });

  it("exporte une fonction action", async () => {
    const { action } = await import("~/routes/map.events.$eventId.edit");
    expect(typeof action).toBe("function");
  });

  it("exporte un composant par défaut", async () => {
    const module = await import("~/routes/map.events.$eventId.edit");
    expect(module.default).toBeDefined();
  });
});
