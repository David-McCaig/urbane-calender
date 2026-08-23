import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "crypto";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  cookies: vi.fn(),
  cookieSet: vi.fn(),
  redirect: vi.fn(),
  getLightspeedApiConfig: vi.fn(),
  getValidAccessToken: vi.fn(),
}));

vi.mock("@/lib/lightspeed/api", () => ({
  getLightspeedApiConfig: mocks.getLightspeedApiConfig,
  getValidAccessToken: mocks.getValidAccessToken,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import {
  getWorkOrderDetails,
  getWorkOrdersByIds,
  initiateLightspeedAuth,
} from "@/lib/actions/light-speed";

describe("initiateLightspeedAuth", () => {
  beforeEach(() => {
    vi.stubEnv("LIGHTSPEED_CLIENT_ID", "client-1");
    const maybeSingle = vi.fn().mockResolvedValue({ data: { role: "owner" } });
    const eqUser = vi.fn().mockReturnValue({ maybeSingle });
    const eqShop = vi.fn().mockReturnValue({ eq: eqUser });
    const select = vi.fn().mockReturnValue({ eq: eqShop });
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "user-1", user_metadata: { active_shop_id: "shop-1" } },
          },
        }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });
    mocks.cookies.mockResolvedValue({ set: mocks.cookieSet });
    mocks.redirect.mockReset();
    mocks.cookieSet.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    mocks.createClient.mockReset();
    mocks.cookies.mockReset();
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

  it("uses an S256 PKCE challenge derived from the stored verifier", async () => {
    await initiateLightspeedAuth();

    const verifierCookie = mocks.cookieSet.mock.calls.find(
      ([name]) => name === "lightspeed_oauth_code_verifier",
    );
    const verifier = verifierCookie?.[1];
    const redirectUrl = new URL(mocks.redirect.mock.calls[0][0]);

    expect(verifier).toMatch(/^[A-Za-z0-9_-]{64}$/);
    expect(verifierCookie?.[2]).toMatchObject({ path: "/auth/callback" });
    expect(redirectUrl.searchParams.get("code_challenge_method")).toBe("S256");
    expect(redirectUrl.searchParams.get("code_challenge")).toBe(
      createHash("sha256").update(verifier).digest("base64url"),
    );
  });

  it("keeps OAuth cookies alive through the Lightspeed login flow", async () => {
    await initiateLightspeedAuth();

    expect(mocks.cookieSet).toHaveBeenCalledTimes(4);
    for (const [, , options] of mocks.cookieSet.mock.calls) {
      expect(options).toMatchObject({ maxAge: 60 * 60 });
    }
  });

  it("stores the validated onboarding return path", async () => {
    await initiateLightspeedAuth("/onboarding/mechanics");

    expect(mocks.cookieSet).toHaveBeenCalledWith(
      "lightspeed_oauth_return_to",
      "/onboarding/mechanics",
      expect.objectContaining({ path: "/auth/callback" }),
    );
  });

  it("stores the integrations return path", async () => {
    await initiateLightspeedAuth("/protected/integrations");

    expect(mocks.cookieSet).toHaveBeenCalledWith(
      "lightspeed_oauth_return_to",
      "/protected/integrations",
      expect.objectContaining({ path: "/auth/callback" }),
    );
  });

  it("rejects non-owners before redirecting to Lightspeed", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: { role: "mechanic" } });
    const eqUser = vi.fn().mockReturnValue({ maybeSingle });
    const eqShop = vi.fn().mockReturnValue({ eq: eqUser });
    const select = vi.fn().mockReturnValue({ eq: eqShop });
    mocks.createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "user-1", user_metadata: { active_shop_id: "shop-1" } },
          },
        }),
      },
      from: vi.fn().mockReturnValue({ select }),
    });

    await expect(initiateLightspeedAuth()).rejects.toThrow(
      "Only shop owners can connect Lightspeed",
    );
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

function response(
  status: number,
  headers: Record<string, string> = {},
  body: unknown = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("getWorkOrdersByIds rate limiting", () => {
  beforeEach(() => {
    mocks.getLightspeedApiConfig.mockResolvedValue({
      token: "access-token",
      accountId: "account-1",
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    mocks.getLightspeedApiConfig.mockReset();
  });

  it("returns Retry-After metadata for a 429 response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response(429, {
          "retry-after": "45",
          "x-ls-api-bucket-level": "90/100",
        }),
      ),
    );

    await expect(getWorkOrdersByIds("shop-429", ["101"])).resolves.toEqual({
      status: "rate_limited",
      orders: [],
      retryAfter: "45",
      retryable: true,
    });
  });

  it("classifies server errors as retryable and client errors as permanent", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response(503))
      .mockResolvedValueOnce(response(404));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getWorkOrdersByIds("shop-503", ["102"])).resolves.toMatchObject({
      status: "unavailable",
      retryable: true,
    });
    await expect(getWorkOrdersByIds("shop-404", ["103"])).resolves.toMatchObject({
      status: "unavailable",
      retryable: false,
    });
  });

  it("treats thrown fetch errors, including timeouts, as retryable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(
        new DOMException("The operation was aborted", "TimeoutError"),
      ),
    );

    await expect(
      getWorkOrdersByIds("shop-timeout", ["104"]),
    ).resolves.toMatchObject({
      status: "unavailable",
      retryable: true,
    });
  });

  it("passes an eight-second timeout signal to fetch", async () => {
    const timeoutSignal = new AbortController().signal;
    const timeoutSpy = vi
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(timeoutSignal);
    const fetchMock = vi.fn().mockResolvedValue(response(200, {}, {}));
    vi.stubGlobal("fetch", fetchMock);

    await getWorkOrdersByIds("shop-signal", ["105"]);

    expect(timeoutSpy).toHaveBeenCalledWith(8_000);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: timeoutSignal }),
    );
  });

  it("deduplicates equivalent ID requests while the cache is warm", async () => {
    let resolveFetch!: (value: Response) => void;
    const pendingResponse = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn().mockReturnValue(pendingResponse);
    vi.stubGlobal("fetch", fetchMock);

    const first = getWorkOrdersByIds("shop-dedupe", ["202", "201", "201"]);
    const second = getWorkOrdersByIds("shop-dedupe", ["201", "202"]);
    resolveFetch(response(200, {}, {}));

    await Promise.all([first, second]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(mocks.getLightspeedApiConfig).toHaveBeenCalledTimes(2);
  });

  it("authorizes every caller before returning a warm cached result", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(200, {}, {}));
    vi.stubGlobal("fetch", fetchMock);
    mocks.getLightspeedApiConfig
      .mockResolvedValueOnce({
        token: "access-token",
        accountId: "account-1",
      })
      .mockResolvedValueOnce(null);

    await getWorkOrdersByIds("shop-auth", ["301"]);
    const unauthorizedResult = await getWorkOrdersByIds("shop-auth", ["301"]);

    expect(unauthorizedResult).toEqual({
      status: "unavailable",
      orders: [],
      retryAfter: null,
      retryable: false,
    });
    expect(mocks.getLightspeedApiConfig).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("warns when the Lightspeed bucket reaches 80 percent capacity", async () => {
    const warnSpy = vi.spyOn(console, "warn");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response(
          200,
          {
            "x-ls-api-bucket-level": "80/100",
            "x-ls-api-drip-rate": "1",
            "x-ls-api-request-cost": "2",
          },
          {},
        ),
      ),
    );

    await getWorkOrdersByIds("shop-warning", ["401"]);

    expect(warnSpy).toHaveBeenCalledWith(
      "[Lightspeed] API bucket nearing capacity",
      {
        bucketLevel: "80/100",
        dripRate: "1",
        requestCost: "2",
      },
    );
  });
});

function detailsResponse(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function successfulBody(url: string): unknown {
  if (url.includes("/Workorder/101.json")) {
    return {
      Workorder: {
        workorderID: "101",
        shopID: "shop-1",
        saleID: "sale-1",
        taxCategoryID: "tax-1",
      },
    };
  }
  if (url.includes("/WorkorderItem.json")) {
    return {
      WorkorderItem: {
        workorderItemID: "item-1",
        saleLineID: "sale-line-1",
        unitQuantity: "1",
      },
    };
  }
  if (url.includes("/WorkorderLine.json")) {
    return { WorkorderLine: [] };
  }
  if (url.includes("/Shop/")) {
    return {
      Shop: {
        serviceRate: "120",
        taxCategoryID: "tax-1",
        taxLabor: "true",
      },
    };
  }
  if (url.includes("/Sale/sale-1/SaleLine.json")) {
    return {
      SaleLine: {
        saleLineID: "sale-line-1",
        unitQuantity: "1",
        unitPrice: "100",
      },
    };
  }
  if (url.includes("/Sale/")) {
    return { Sale: { saleID: "sale-1" } };
  }
  if (url.includes("/TaxCategory/")) {
    return { TaxCategory: { tax1Rate: "0.13" } };
  }
  return {};
}

describe("getWorkOrderDetails dependency failures", () => {
  beforeEach(() => {
    mocks.getLightspeedApiConfig.mockResolvedValue({
      token: "access-token",
      accountId: "account-1",
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    mocks.getLightspeedApiConfig.mockReset();
  });

  it.each([
    "/WorkorderItem.json",
    "/WorkorderLine.json",
    "/Shop/",
    "/SaleLine.json",
    "/Sale/",
    "/TaxCategory/",
  ])("does not return authoritative totals when %s fails", async (failedPath) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: string | URL | Request) => {
        const url = String(input);
        return Promise.resolve(
          url.includes(failedPath)
            ? detailsResponse(503)
            : detailsResponse(200, successfulBody(url)),
        );
      }),
    );

    await expect(getWorkOrderDetails("shop-1", "101")).resolves.toEqual({
      status: "unavailable",
      workOrder: null,
    });
  });

  it("loads sale lines through their parent sale", async () => {
    const fetchMock = vi.fn().mockImplementation(
      (input: string | URL | Request) =>
        Promise.resolve(detailsResponse(200, successfulBody(String(input)))),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      getWorkOrderDetails("shop-1", "101"),
    ).resolves.toMatchObject({ status: "ok" });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/Sale/sale-1/SaleLine.json?"),
      expect.anything(),
    );
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining("/Account/account-1/SaleLine.json"),
      expect.anything(),
    );
  });
});
