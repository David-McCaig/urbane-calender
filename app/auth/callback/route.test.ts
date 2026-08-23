import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  createServiceClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/supabase/service", () => ({
  createServiceClient: mocks.createServiceClient,
}));

import { GET } from "@/app/auth/callback/route";

describe("Lightspeed OAuth callback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    mocks.createClient.mockReset();
    mocks.createServiceClient.mockReset();
  });

  it("rejects non-owners before storing Lightspeed tokens", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { role: "mechanic" },
    });
    const eqShop = vi.fn().mockReturnValue({ maybeSingle });
    const eqUser = vi.fn().mockReturnValue({ eq: eqShop });
    const select = vi.fn().mockReturnValue({ eq: eqUser });
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ access_token: "access", refresh_token: "refresh" }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const request = new NextRequest(
      "https://urbane.example/auth/callback?code=code-1&state=state-1",
      {
        headers: {
          cookie:
            "lightspeed_oauth_state=state-1; lightspeed_oauth_shop_id=shop-1; lightspeed_oauth_code_verifier=verifier-1",
        },
      },
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe(
      "https://urbane.example/protected?error=lightspeed_unauthorized_shop",
    );
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
    expect(
      JSON.parse(vi.mocked(fetch).mock.calls[0][1]?.body as string),
    ).toMatchObject({ code_verifier: "verifier-1" });
  });

  it("rejects a callback without a PKCE verifier before token exchange", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const request = new NextRequest(
      "https://urbane.example/auth/callback?code=code-1&state=state-1",
      {
        headers: {
          cookie: "lightspeed_oauth_state=state-1; lightspeed_oauth_shop_id=shop-1; lightspeed_oauth_return_to=/protected/integrations",
        },
      },
    );

    const response = await GET(request);

    expect(response.headers.get("location")).toBe(
      "https://urbane.example/protected/integrations?error=lightspeed_invalid_pkce",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.cookies.get("lightspeed_oauth_code_verifier")?.path).toBe(
      "/auth/callback",
    );
  });

  it("stores the account resolved from the token instead of realm_id", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { role: "owner" } });
    const eqShop = vi.fn().mockReturnValue({ maybeSingle });
    const eqUser = vi.fn().mockReturnValue({ eq: eqShop });
    const select = vi.fn().mockReturnValue({ eq: eqUser });
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });

    const rpc = vi.fn().mockResolvedValue({ error: null });
    const eq = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn().mockReturnValue({ eq });
    mocks.createServiceClient.mockReturnValue({
      rpc,
      from: vi.fn().mockReturnValue({ update }),
    });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ access_token: "access", refresh_token: "refresh" }),
        )
        .mockResolvedValueOnce(
          Response.json({ Account: { accountID: "account-from-token" } }),
        ),
    );

    const response = await GET(callbackRequest(
      "&realm_id=altered-account",
      "/protected/integrations",
    ));

    expect(response.headers.get("location")).toBe(
      "https://urbane.example/protected/integrations",
    );
    expect(rpc).toHaveBeenCalledWith(
      "upsert_lightspeed_integration",
      expect.objectContaining({ p_account_id: "account-from-token" }),
    );
  });

  it("does not store tokens when the account cannot be resolved", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { role: "owner" } });
    const eqShop = vi.fn().mockReturnValue({ maybeSingle });
    const eqUser = vi.fn().mockReturnValue({ eq: eqShop });
    const select = vi.fn().mockReturnValue({ eq: eqUser });
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "user-1" } } }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ access_token: "access" }))
        .mockResolvedValueOnce(new Response(null, { status: 401 })),
    );

    const response = await GET(callbackRequest("&realm_id=altered-account"));

    expect(response.headers.get("location")).toBe(
      "https://urbane.example/onboarding/lightspeed?error=lightspeed_account_lookup_failed",
    );
    expect(mocks.createServiceClient).not.toHaveBeenCalled();
  });
});

function callbackRequest(query = "", returnTo = "/onboarding/mechanics") {
  return new NextRequest(
    `https://urbane.example/auth/callback?code=code-1&state=state-1${query}`,
    {
      headers: {
        cookie:
          `lightspeed_oauth_state=state-1; lightspeed_oauth_shop_id=shop-1; lightspeed_oauth_code_verifier=verifier-1; lightspeed_oauth_return_to=${returnTo}`,
      },
    },
  );
}
