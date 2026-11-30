import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: user.id,
      sub: user.sub,
      name: user.name,
      email: user.email,
      email_verified: user.emailVerified ?? false,
      picture: user.picture ?? user.avatarUrl ?? undefined,
      role: user.role,
      app_role: user.appRole ?? "member",
      app_profile: user.appProfile ?? {},
      global_role: user.globalRole ?? "user",
      canAccessAdmin: hasPermission(user.role, "admin:access"),
    },
  });
}
