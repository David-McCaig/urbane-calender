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
});
