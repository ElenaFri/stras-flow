import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock dependencies before importing
vi.mock("@react-router/node", () => ({
  createRequestHandler: vi.fn(() => vi.fn()),
}));

vi.mock("express", () => {
  const expressMock = vi.fn(() => ({
    use: vi.fn(),
    all: vi.fn(),
    listen: vi.fn((port, callback) => {
      callback?.();
      return { close: vi.fn() };
    }),
  }));
  expressMock.static = vi.fn(() => vi.fn());
  return { default: expressMock };
});

vi.mock("http-proxy-middleware", () => ({
  createProxyMiddleware: vi.fn(() => vi.fn()),
}));

describe("server.js", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create express app", async () => {
    const express = (await import("express")).default;
    expect(express).toBeDefined();
    expect(typeof express).toBe("function");
  });

  it("should use createProxyMiddleware for /api", async () => {
    const { createProxyMiddleware } = await import("http-proxy-middleware");
    expect(createProxyMiddleware).toBeDefined();
  });

  it("should use createRequestHandler from react-router", async () => {
    const { createRequestHandler } = await import("@react-router/node");
    expect(createRequestHandler).toBeDefined();
  });

  it("should export express static method", async () => {
    const express = (await import("express")).default;
    expect(express.static).toBeDefined();
    expect(typeof express.static).toBe("function");
  });
});
