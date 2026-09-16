import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("priorityLists", () => {
  it.each([
    ["development", true],
    ["preview", true],
    ["production", false],
  ])("defaults to %s in %s", async (environment, expected) => {
    vi.stubEnv("VERCEL_ENV", environment);

    const { priorityLists } = await import("@/flags");

    expect(priorityLists.defaultValue).toBe(expected);
  });

  it("defaults unknown production environments to disabled", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NODE_ENV", "production");

    const { priorityLists } = await import("@/flags");

    expect(priorityLists.defaultValue).toBe(false);
  });

  it("defaults local development to enabled", async () => {
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NODE_ENV", "development");

    const { priorityLists } = await import("@/flags");

    expect(priorityLists.defaultValue).toBe(true);
  });
});
