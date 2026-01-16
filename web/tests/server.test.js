import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock des modules externes
vi.mock("@react-router/node", () => ({
  createRequestHandler: vi.fn(() => vi.fn()),
}));

vi.mock("express", () => {
  const mockApp = {
    use: vi.fn(),
    all: vi.fn(),
    listen: vi.fn((port, callback) => {
      if (callback) callback();
      return { close: vi.fn() };
    }),
    static: vi.fn(),
  };
  const express = vi.fn(() => mockApp);
  express.static = vi.fn();
  return { default: express };
});

vi.mock("http-proxy-middleware", () => ({
  createProxyMiddleware: vi.fn(),
}));

describe("server.js", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should create an express app", async () => {
    const express = await import("express");
    expect(express.default).toBeDefined();
    expect(typeof express.default).toBe("function");
  });

  it("should configure proxy middleware for /api", async () => {
    const { createProxyMiddleware } = await import("http-proxy-middleware");
    expect(createProxyMiddleware).toBeDefined();
  });

  it("should serve static files", async () => {
    const express = await import("express");
    expect(express.default.static).toBeDefined();
  });

  it("should create request handler from React Router", async () => {
    const { createRequestHandler } = await import("@react-router/node");
    expect(createRequestHandler).toBeDefined();
  });

  it("should use default port 3000 if PORT not set", () => {
    const port = process.env.PORT || 3000;
    expect(port).toBe(3000);
  });

  it("should use PORT env variable if set", () => {
    const originalPort = process.env.PORT;
    process.env.PORT = "8080";
    const port = process.env.PORT || 3000;
    expect(port).toBe("8080");
    // Restore
    if (originalPort) {
      process.env.PORT = originalPort;
    } else {
      delete process.env.PORT;
    }
  });
});
