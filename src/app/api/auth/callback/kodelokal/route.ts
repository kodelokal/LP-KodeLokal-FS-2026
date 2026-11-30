import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { consumeOAuthTransactionCookie, createSsoSession } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import {
  exchangeCodeForTokens,
  fetchUserInfo,
  getOidcEndpoints,
  getSsoConfig,
  mapAppRoleToUserRole,
  verifyIdToken,
} from "@/lib/sso";

export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const searchParams = request.nextUrl.searchParams;

  const oauthError = searchParams.get("error");
  if (oauthError) {
    await consumeOAuthTransactionCookie();
    const errorUrl = new URL("/login", origin);
    errorUrl.searchParams.set("error", oauthError);
    const desc = searchParams.get("error_description");
    if (desc) {
      errorUrl.searchParams.set("message", desc);
    }
    return NextResponse.redirect(errorUrl);
  }

  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const tx = await consumeOAuthTransactionCookie();

  if (!code || !state || !tx || !safeEqual(tx.state, state)) {
    const errorUrl = new URL("/login", origin);
    errorUrl.searchParams.set("error", "invalid_state");
    return NextResponse.redirect(errorUrl);
  }

  try {
    const config = getSsoConfig(origin);
    const endpoints = await getOidcEndpoints(config);

    // 1. Exchange authorization code + PKCE code_verifier for tokens
    const tokens = await exchangeCodeForTokens({
      code,
      codeVerifier: tx.codeVerifier,
      config,
      endpoints,
    });

    // 2. Verify id_token via JWKS (supports EdDSA dynamically, never hardcodes RS256)
    let idTokenClaims: Record<string, unknown> | undefined;
    if (tokens.id_token) {
      idTokenClaims = await verifyIdToken({
        idToken: tokens.id_token,
        issuer: endpoints.issuer,
        clientId: config.clientId,
        jwksUri: endpoints.jwks_uri,
      });
    }

    // 3. Always fetch full profile + app_role + app_profile + global_role from UserInfo endpoint
    const claims = await fetchUserInfo(
      tokens.access_token,
      endpoints.userinfo_endpoint,
      idTokenClaims
    );

    // 4. Persist secure HttpOnly session cookie (+ sync local DB user if configured)
    await createSsoSession(claims, tokens.id_token);

    // 5. Redirect based on app_role permissions
    const mappedRole = mapAppRoleToUserRole(claims.app_role);
    const canAccessAdmin = hasPermission(mappedRole, "admin:access");

    let targetPath: string;
    if (canAccessAdmin) {
      if (tx.next) {
        targetPath = tx.next;
      } else if (mappedRole === "WORKER") {
        targetPath = "/admin/workers";
      } else {
        targetPath = "/admin";
      }
    } else if (tx.next?.startsWith("/admin")) {
      targetPath = "/login?error=forbidden";
    } else {
      targetPath = tx.next || "/";
    }

    return NextResponse.redirect(new URL(targetPath, origin));
  } catch (err) {
    console.error("KodeLokal SSO callback error:", err);
    const errorUrl = new URL("/login", origin);
    if (err instanceof Error && err.message === "USER_INACTIVE") {
      errorUrl.searchParams.set("error", "inactive");
    } else {
      errorUrl.searchParams.set("error", "sso_failed");
    }
    return NextResponse.redirect(errorUrl);
  }
}
