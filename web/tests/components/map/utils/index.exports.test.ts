import { describe, it, expect } from "vitest";
import { simpleMultiWordMatch } from "~/components/map/utils/index";

describe("map/utils/index exports", () => {
  it("should export simpleMultiWordMatch function", () => {
    expect(simpleMultiWordMatch).toBeDefined();
    expect(typeof simpleMultiWordMatch).toBe("function");
  });

  it("should execute simpleMultiWordMatch", () => {
    const result = simpleMultiWordMatch("test", ["this is a test"]);
    expect(result).toHaveProperty("match");
    expect(result).toHaveProperty("score");
    expect(typeof result.match).toBe("boolean");
    expect(typeof result.score).toBe("number");
  });
});
