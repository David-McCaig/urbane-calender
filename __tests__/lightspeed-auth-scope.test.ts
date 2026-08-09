import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  cookies: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { initiateLightspeedAuth } from "@/lib/actions/light-speed";

describe("initiateLightspeedAuth", () => {
  beforeEach(() => {
    vi.stubEnv("LIGHTSPEED_CLIENT_ID", "client-1");
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { user_metadata: { active_shop_id: "shop-1" } },
          },
        }),
      },
    });
    mocks.cookies.mockResolvedValue({ set: vi.fn() });
    mocks.redirect.mockReset();
  });

  it("requests supported read access for work orders and inventory", async () => {
    await initiateLightspeedAuth();

    const redirectUrl = new URL(mocks.redirect.mock.calls[0][0]);
    expect(redirectUrl.searchParams.get("scope")?.split(" ")).toEqual([
      "employee:workbench",
      "employee:inventory_read",
    ]);
  });
});
