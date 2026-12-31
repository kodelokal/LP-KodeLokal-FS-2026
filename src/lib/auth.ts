import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { users, type User, type UserRole } from "@/db/schema";
import { hasPermission, ROLE_META, type PermissionKey } from "@/lib/rbac";
import {
  mapAppRoleToUserRole,
  resolveUserRole,
  type KodeLokalAppProfile,
  type KodeLokalAppRole,
  type KodeLokalUserClaims,
} from "@/lib/sso";

export const SESSION_COOKIE_NAME = "kl_session";
export const ID_TOKEN_COOKIE_NAME = "kl_id_token";
export const OAUTH_TX_COOKIE_NAME = "kl_oauth_tx";

const SESSION_DURATION_SECONDS = 14 * 24 * 60 * 60; // 14 days
const OAUTH_TX_DURATION_SECONDS = 10 * 60; // 10 minutes
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SsoSessionPayload {
  sub: string;
  userId: string;
  email: string;
  name: string;
  email_verified: boolean;
  picture?: string;
  global_role: "admin" | "user";
  app_role: KodeLokalAppRole;
  app_profile: KodeLokalAppProfile;
  role: UserRole;
}

export interface OAuthTransactionPayload {
  state: string;
  codeVerifier: string;
  next: string | null;
}

export type SafeUser = Omit<User, "passwordHash"> & {
  sub?: string;
  picture?: string;
  emailVerified?: boolean;
  globalRole?: "admin" | "user";
  appRole?: KodeLokalAppRole;
  appProfile?: KodeLokalAppProfile;
};

function getCookieSigningSecret(): string {
  return process.env.AUTH_SECRET || process.env.SSO_CLIENT_SECRET || "kodelokal-default-secret";
}

function signToken<T extends object>(payload: T, ttlSeconds: number): string {
  const envelope = {
    data: payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCookieSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken<T>(token: string): T | null {
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getCookieSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      data?: T;
      exp?: number;
    };
    if (!parsed || typeof parsed.exp !== "number" || !parsed.data) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function getSecureCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Mengisi kolom password_hash (NOT NULL) untuk akun yang hanya bisa masuk lewat SSO. */
export function createSsoPlaceholderHash(): string {
  return `sso:${crypto.randomBytes(24).toString("hex")}`;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================================================
// OAUTH PKCE + STATE TRANSACTION COOKIE
// ============================================================================

export function createOAuthTransactionToken(payload: OAuthTransactionPayload): string {
  return signToken(payload, OAUTH_TX_DURATION_SECONDS);
}

export function verifyOAuthTransactionToken(token: string): OAuthTransactionPayload | null {
  return verifyToken<OAuthTransactionPayload>(token);
}

export async function setOAuthTransactionCookie(payload: OAuthTransactionPayload): Promise<void> {
  const cookieStore = await cookies();
  const signed = createOAuthTransactionToken(payload);
  cookieStore.set(OAUTH_TX_COOKIE_NAME, signed, getSecureCookieOptions(OAUTH_TX_DURATION_SECONDS));
}

export async function consumeOAuthTransactionCookie(): Promise<OAuthTransactionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(OAUTH_TX_COOKIE_NAME)?.value;
  cookieStore.delete(OAUTH_TX_COOKIE_NAME);
  if (!raw) return null;
  return verifyOAuthTransactionToken(raw);
}

// ============================================================================
// SSO USER SYNC & SESSION COOKIE
// ============================================================================

async function syncSsoUserWithDatabase(
  claims: KodeLokalUserClaims
): Promise<{ userId: string; isActive: boolean; role: UserRole }> {
  const mappedRole = mapAppRoleToUserRole(claims.app_role);
  if (!process.env.DATABASE_URL) {
    return { userId: claims.sub, isActive: true, role: mappedRole };
  }

  try {
    const { db } = await import("@/db");
    const emailNormalized = claims.email.trim().toLowerCase();

    const existingRows = await db
      .select()
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      const role = resolveUserRole(claims, existing.role);
      if (!existing.isActive) {
        return { userId: existing.id, isActive: false, role };
      }
      // Email belum terverifikasi: akses ditolak, tapi persetujuan Worker jangan sampai terhapus.
      const keepApproval = claims.app_role === "member" && existing.role === "WORKER";

      await db
        .update(users)
        .set({
          name: claims.name,
          role: keepApproval ? existing.role : role,
          avatarUrl: claims.picture ?? existing.avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));

      return { userId: existing.id, isActive: true, role };
    }

    const [created] = await db
      .insert(users)
      .values({
        name: claims.name,
        email: emailNormalized,
        passwordHash: createSsoPlaceholderHash(),
        role: mappedRole,
        title: ROLE_META[mappedRole]?.label || "Pengguna KodeLokal",
        avatarUrl: claims.picture ?? null,
        isActive: true,
      })
      .returning({ id: users.id, isActive: users.isActive });

    return { userId: created.id, isActive: created.isActive, role: mappedRole };
  } catch (err) {
    console.warn("SSO DB sync skipped/failed, falling back to stateless SSO session:", err);
    return { userId: claims.sub, isActive: true, role: mappedRole };
  }
}

export async function createSsoSession(
  claims: KodeLokalUserClaims,
  idToken?: string
): Promise<SsoSessionPayload> {
  const { userId, isActive, role } = await syncSsoUserWithDatabase(claims);

  if (!isActive) {
    throw new Error("USER_INACTIVE");
  }

  const sessionPayload: SsoSessionPayload = {
    sub: claims.sub,
    userId,
    email: claims.email,
    name: claims.name,
    email_verified: claims.email_verified,
    picture: claims.picture,
    global_role: claims.global_role,
    app_role: claims.app_role,
    app_profile: claims.app_profile,
    role,
  };

  const cookieStore = await cookies();
  const signedSession = signToken(sessionPayload, SESSION_DURATION_SECONDS);
  cookieStore.set(SESSION_COOKIE_NAME, signedSession, getSecureCookieOptions(SESSION_DURATION_SECONDS));

  if (idToken) {
    cookieStore.set(ID_TOKEN_COOKIE_NAME, idToken, getSecureCookieOptions(SESSION_DURATION_SECONDS));
  } else {
    cookieStore.delete(ID_TOKEN_COOKIE_NAME);
  }

  return sessionPayload;
}

export async function destroySession(): Promise<{ idToken?: string }> {
  const cookieStore = await cookies();
  const idToken = cookieStore.get(ID_TOKEN_COOKIE_NAME)?.value;

  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(ID_TOKEN_COOKIE_NAME);
  cookieStore.delete(OAUTH_TX_COOKIE_NAME);

  return { idToken };
}

export async function getCurrentSession(): Promise<SsoSessionPayload | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  return verifyToken<SsoSessionPayload>(rawToken);
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const session = await getCurrentSession();
  if (!session) return null;

  const now = new Date();
  const baseUser: SafeUser = {
    id: session.userId,
    name: session.name,
    email: session.email,
    role: session.role,
    title: ROLE_META[session.role]?.label || "Tim KodeLokal",
    avatarUrl: session.picture ?? null,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    sub: session.sub,
    picture: session.picture,
    emailVerified: session.email_verified,
    globalRole: session.global_role,
    appRole: session.app_role,
    appProfile: session.app_profile,
  };

  if (process.env.DATABASE_URL && UUID_REGEX.test(session.userId)) {
    try {
      const { db } = await import("@/db");
      const [dbUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, session.userId))
        .limit(1);

      if (dbUser) {
        if (!dbUser.isActive) return null;
        const { passwordHash: _ignored, ...safeDbUser } = dbUser;
        void _ignored;
        return {
          ...safeDbUser,
          // Dihitung ulang supaya persetujuan / pencabutan Worker langsung berlaku.
          role: resolveUserRole(session, dbUser.role),
          avatarUrl: session.picture ?? safeDbUser.avatarUrl,
          sub: session.sub,
          picture: session.picture ?? safeDbUser.avatarUrl ?? undefined,
          emailVerified: session.email_verified,
          globalRole: session.global_role,
          appRole: session.app_role,
          appProfile: session.app_profile,
        };
      }
    } catch {
      // Fallback to verified SSO cookie claims
    }
  }

  return baseUser;
}

export async function requireAuth(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/api/auth/login");
  }
  if (!hasPermission(user.role, "admin:access")) {
    redirect("/login?error=forbidden");
  }
  return user;
}

export async function requirePermission(permission: PermissionKey): Promise<SafeUser> {
  const user = await requireAuth();
  if (!hasPermission(user.role, permission)) {
    throw new Error("Anda tidak memiliki hak akses untuk tindakan ini.");
  }
  return user;
}
