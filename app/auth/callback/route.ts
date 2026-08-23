import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;

  // 1. Validate CSRF state
  const storedState = request.cookies.get("lightspeed_oauth_state")?.value;
  if (!code || !state || state !== storedState) {
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_invalid_state"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  const codeVerifier = request.cookies.get(
    "lightspeed_oauth_code_verifier",
  )?.value;
  if (!codeVerifier) {
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_invalid_pkce"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  // 2. Exchange authorization code for tokens
  const tokenResponse = await fetch(
    "https://cloud.lightspeedapp.com/auth/oauth/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.LIGHTSPEED_CLIENT_ID,
        client_secret: process.env.LIGHTSPEED_CLIENT_SECRET,
        code,
        code_verifier: codeVerifier,
        grant_type: "authorization_code",
      }),
    },
  );

  if (!tokenResponse.ok) {
    console.error(
      "Lightspeed token exchange failed:",
      tokenResponse.status,
    );
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_token_exchange_failed"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  let tokens: { access_token?: string; refresh_token?: string; expires_in?: number };
  try {
    tokens = await tokenResponse.json();
  } catch {
    console.error("[Lightspeed Callback] Failed to parse token response JSON");
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_token_parse_failed"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  // 3. Get current user and resolve shop
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    console.error("[Lightspeed Callback] No user in session");
    const errorResponse = NextResponse.redirect(new URL("/auth/login", baseUrl));
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  const shopId = request.cookies.get("lightspeed_oauth_shop_id")?.value;
  if (!shopId) {
    console.error("[Lightspeed Callback] No shop_id cookie found");
    const errorResponse = NextResponse.redirect(new URL("/onboarding", baseUrl));
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  const { data: membership } = await supabase
    .from("user_shop_memberships")
    .select("role")
    .eq("user_id", user.id)
    .eq("shop_id", shopId)
    .maybeSingle();

  if (membership?.role !== "owner") {
    console.error("[Lightspeed Callback] User is not an owner of shop");
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_unauthorized_shop"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  // 4. Resolve the account from the access token, never callback parameters
  let accountId: string | null = null;
  try {
    const accountResponse = await fetch(
      "https://api.lightspeedapp.com/API/V3/Account.json",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      },
    );
    if (accountResponse.ok) {
      const data = await accountResponse.json();
      accountId = data?.Account?.accountID ?? null;
    }
  } catch (err) {
    console.error("[Lightspeed Callback] Failed to fetch account ID:", err);
  }

  if (!accountId) {
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_account_lookup_failed"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  // 5. Store tokens via SECURITY DEFINER function (encrypts in DB)
  const expiresIn = tokens.expires_in ?? 3600;
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  const serviceClient = createServiceClient();
  const { error: dbError } = await serviceClient
    .rpc('upsert_lightspeed_integration', {
      p_shop_id: shopId,
      p_access_token: tokens.access_token,
      p_refresh_token: tokens.refresh_token ?? null,
      p_expires_at: expiresAt,
      p_account_id: accountId,
    });

  if (dbError) {
    console.error("[Lightspeed Callback] DB upsert failed:", dbError);
    const errorResponse = NextResponse.redirect(
      new URL(getErrorPath(request, "lightspeed_store_failed"), baseUrl),
    );
    clearOAuthCookies(errorResponse);
    return errorResponse;
  }

  // 6. Sync account ID to shops table (needs service client — shops UPDATE is owner-only)
  const { error: shopUpdateError } = await serviceClient
    .from("shops")
    .update({ lightspeed_account_id: accountId })
    .eq("id", shopId);
  if (shopUpdateError) {
    console.error(
      "[Lightspeed Callback] Failed to sync account ID to shop:",
      shopUpdateError,
    );
  }

  // 7. Return to the flow that initiated OAuth, clear transient cookies
  const oauthReturnTo = request.cookies.get("lightspeed_oauth_return_to")?.value;
  const returnTo = oauthReturnTo === "/onboarding/mechanics"
    ? "/onboarding/mechanics?lightspeed=connected"
    : oauthReturnTo === "/protected/integrations"
      ? "/protected/integrations"
      : "/protected";
  const response = NextResponse.redirect(
    new URL(returnTo, baseUrl),
  );
  clearOAuthCookies(response);
  // Also clear old cookie-based token storage for backward compat
  response.cookies.set("lightspeed_token", "", { maxAge: 0, path: "/" });
  response.cookies.set("lightspeed_account_id", "", { maxAge: 0, path: "/" });

  return response;
}

function getErrorPath(request: NextRequest, error: string) {
  const returnTo = request.cookies.get("lightspeed_oauth_return_to")?.value;
  const errorPath = returnTo === "/onboarding/mechanics"
    ? "/onboarding/lightspeed"
    : returnTo === "/protected/integrations"
      ? "/protected/integrations"
      : "/protected";
  return `${errorPath}?error=${error}`;
}

/** Clear transient OAuth cookies. */
function clearOAuthCookies(response: NextResponse) {
  response.cookies.set("lightspeed_oauth_state", "", { maxAge: 0, path: "/" });
  response.cookies.set("lightspeed_oauth_shop_id", "", { maxAge: 0, path: "/" });
  response.cookies.set("lightspeed_oauth_code_verifier", "", {
    maxAge: 0,
    path: "/auth/callback",
  });
  response.cookies.set("lightspeed_oauth_return_to", "", {
    maxAge: 0,
    path: "/auth/callback",
  });
}
