import { NextRequest, NextResponse } from "next/server";
import {
  createOAuthTransactionToken,
  getSecureCookieOptions,
  OAUTH_TX_COOKIE_NAME,
} from "@/lib/auth";
import {
  buildAuthorizationUrl,
  generatePkcePair,
  generateState,
  getOidcEndpoints,
  getSsoConfig,
  sanitizeNextPath,
} from "@/lib/sso";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const config = getSsoConfig(origin);
  const endpoints = await getOidcEndpoints(config);

  const state = generateState();
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const next = sanitizeNextPath(request.nextUrl.searchParams.get("next"));

  const authorizationUrl = buildAuthorizationUrl({
    config,
    endpoints,
    state,
    codeChallenge,
  });

  const txToken = createOAuthTransactionToken({
    state,
    codeVerifier,
    next,
  });

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(OAUTH_TX_COOKIE_NAME, txToken, getSecureCookieOptions(10 * 60));
  return response;
}
