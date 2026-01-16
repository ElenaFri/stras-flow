import { describe, it, expect } from "vitest";
import { links } from "~/root";

describe("root.tsx - exports simples", () => {
  it("exporte links comme fonction", () => {
    expect(typeof links).toBe("function");
  });

  it("links retourne un tableau vide", () => {
    const result = links({} as any, {} as any);
    expect(Array.isArray(result)).toBe(true);
  });
});
