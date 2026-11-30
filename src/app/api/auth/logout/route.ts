import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { buildEndSessionUrl, getOidcEndpoints, getSsoConfig } from "@/lib/sso";

export const dynamic = "force-dynamic";

async function resolveLogoutRedirect(request: NextRequest, idToken?: string): Promise<string> {
  const origin = request.nextUrl.origin;
  const config = getSsoConfig(origin);
  const forceSsoLogout = request.nextUrl.searchParams.get("sso") === "1";

  if ((config.enableEndSession || forceSsoLogout) && idToken) {
    const endpoints = await getOidcEndpoints(config);
    return buildEndSessionUrl({
      endpoints,
      postLogoutRedirectUri: config.postLogoutRedirectUri,
      idTokenHint: idToken,
    });
  }

  return "/";
}

export async function POST(request: NextRequest) {
  const { idToken } = await destroySession();
  const redirectUrl = await resolveLogoutRedirect(request, idToken);
  return NextResponse.json({ ok: true, redirectUrl });
}

export async function GET(request: NextRequest) {
  const { idToken } = await destroySession();
  const redirectUrl = await resolveLogoutRedirect(request, idToken);
  const target = redirectUrl.startsWith("http")
    ? redirectUrl
    : new URL(redirectUrl, request.nextUrl.origin).toString();
  return NextResponse.redirect(target);
}
