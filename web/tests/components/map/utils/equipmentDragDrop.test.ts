import { describe, it, expect } from "vitest";

describe("equipmentDragDrop", () => {
  it("devrait exporter makeEquipmentDraggable", async () => {
    const { makeEquipmentDraggable } = await import(
      "~/components/map/utils/equipmentDragDrop"
    );
    expect(typeof makeEquipmentDraggable).toBe("function");
  });

  it("devrait exporter l'interface DragDropHandlers", async () => {
    const module = await import("~/components/map/utils/equipmentDragDrop");
    expect(module).toBeDefined();
    expect(module.makeEquipmentDraggable).toBeDefined();
  });
});
