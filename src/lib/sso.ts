import crypto from "crypto";
import type { UserRole } from "@/db/schema";

export type KodeLokalAppProfile = Record<string, never>;

export type KodeLokalAppRole =
  | "admin"
  | "member"
  | "ceo"
  | "cto"
  | "pm"
  | "marketing"
  | "worker"
  | "client";

export interface KodeLokalUserClaims {
  sub: string;
  name: string;
  email: string;
  email_verified: boolean;
  picture?: string;
  global_role: "admin" | "user";
  app_role: KodeLokalAppRole;
  app_profile: KodeLokalAppProfile;
}

export interface OidcEndpoints {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
  jwks_uri: string;
  end_session_endpoint: string;
}

export interface SsoConfig {
  issuer: string;
  discoveryUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  postLogoutRedirectUri: string;
  enableEndSession: boolean;
  scopes: string;
}

export interface TokenResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  refresh_token?: string;
  id_token?: string;
  scope?: string;
}

const DEFAULT_ISSUER = "https://auth.kodelokal.store/api/auth";
const DEFAULT_DISCOVERY_URL = "https://auth.kodelokal.store/.well-known/openid-configuration";
const DEFAULT_CLIENT_ID = "mhRUkXqFiJLrqdRGuwTCcxLDMpXGfvsv";
const DEFAULT_SCOPES = "openid profile email offline_access";

const VALID_APP_ROLES = new Set<KodeLokalAppRole>([
  "admin",
  "member",
  "ceo",
  "cto",
  "pm",
  "marketing",
  "worker",
  "client",
]);

function getDefaultEndpoints(issuer: string): OidcEndpoints {
  const base = issuer.replace(/\/+$/, "");
  return {
    issuer: base,
    authorization_endpoint: `${base}/oauth2/authorize`,
    token_endpoint: `${base}/oauth2/token`,
    userinfo_endpoint: `${base}/oauth2/userinfo`,
    jwks_uri: `${base}/jwks`,
    end_session_endpoint: `${base}/oauth2/end-session`,
  };
}

export function getSsoConfig(requestOrigin?: string): SsoConfig {
  const issuer = (process.env.SSO_ISSUER || DEFAULT_ISSUER).replace(/\/+$/, "");
  const discoveryUrl = process.env.SSO_DISCOVERY_URL || DEFAULT_DISCOVERY_URL;
  const clientId = process.env.SSO_CLIENT_ID || DEFAULT_CLIENT_ID;
  const clientSecret = process.env.SSO_CLIENT_SECRET || "";
  const fallbackOrigin = requestOrigin || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001";
  const redirectUri =
    process.env.SSO_REDIRECT_URI || `${fallbackOrigin.replace(/\/+$/, "")}/api/auth/callback/kodelokal`;
  const postLogoutRedirectUri =
    process.env.SSO_POST_LOGOUT_REDIRECT_URI || fallbackOrigin.replace(/\/+$/, "");
  const enableEndSession = process.env.SSO_END_SESSION_ENABLED === "true";

  return {
    issuer,
    discoveryUrl,
    clientId,
    clientSecret,
    redirectUri,
    postLogoutRedirectUri,
    enableEndSession,
    scopes: DEFAULT_SCOPES,
  };
}

// ============================================================================
// OIDC DISCOVERY (WITH IN-MEMORY CACHE + SAFE FALLBACK)
// ============================================================================

let cachedDiscovery: { url: string; endpoints: OidcEndpoints; expiresAt: number } | null = null;
const DISCOVERY_CACHE_TTL_MS = 10 * 60 * 1000;

export async function getOidcEndpoints(config: SsoConfig): Promise<OidcEndpoints> {
  const now = Date.now();
  if (
    cachedDiscovery &&
    cachedDiscovery.url === config.discoveryUrl &&
    cachedDiscovery.expiresAt > now
  ) {
    return cachedDiscovery.endpoints;
  }

  const defaults = getDefaultEndpoints(config.issuer);

  try {
    const res = await fetch(config.discoveryUrl, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const doc = (await res.json()) as Partial<OidcEndpoints>;
      const endpoints: OidcEndpoints = {
        issuer: doc.issuer || defaults.issuer,
        authorization_endpoint: doc.authorization_endpoint || defaults.authorization_endpoint,
        token_endpoint: doc.token_endpoint || defaults.token_endpoint,
        userinfo_endpoint: doc.userinfo_endpoint || defaults.userinfo_endpoint,
        jwks_uri: doc.jwks_uri || defaults.jwks_uri,
        end_session_endpoint: doc.end_session_endpoint || defaults.end_session_endpoint,
      };
      cachedDiscovery = {
        url: config.discoveryUrl,
        endpoints,
        expiresAt: now + DISCOVERY_CACHE_TTL_MS,
      };
      return endpoints;
    }
  } catch {
    // Fall back to statically configured KodeLokal Auth endpoints if discovery is unreachable
  }

  return defaults;
}

// ============================================================================
// PKCE (S256) & STATE HELPERS
// ============================================================================

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function generateState(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function sanitizeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  return trimmed;
}

export function buildAuthorizationUrl(params: {
  config: SsoConfig;
  endpoints: OidcEndpoints;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL(params.endpoints.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", params.config.clientId);
  url.searchParams.set("redirect_uri", params.config.redirectUri);
  url.searchParams.set("scope", params.config.scopes);
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export function buildEndSessionUrl(params: {
  endpoints: OidcEndpoints;
  postLogoutRedirectUri: string;
  idTokenHint?: string;
}): string {
  const url = new URL(params.endpoints.end_session_endpoint);
  url.searchParams.set("post_logout_redirect_uri", params.postLogoutRedirectUri);
  if (params.idTokenHint) {
    url.searchParams.set("id_token_hint", params.idTokenHint);
  }
  return url.toString();
}

// ============================================================================
// TOKEN EXCHANGE (CONFIDENTIAL CLIENT: client_secret_basic + PKCE)
// ============================================================================

export async function exchangeCodeForTokens(params: {
  code: string;
  codeVerifier: string;
  config: SsoConfig;
  endpoints: OidcEndpoints;
}): Promise<TokenResponse> {
  if (!params.config.clientSecret) {
    throw new Error("SSO_CLIENT_SECRET belum dikonfigurasi di server.");
  }

  const basicAuth = Buffer.from(
    `${params.config.clientId}:${params.config.clientSecret}`,
    "utf8"
  ).toString("base64");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: params.code,
    redirect_uri: params.config.redirectUri,
    code_verifier: params.codeVerifier,
  });

  const res = await fetch(params.endpoints.token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      Authorization: `Basic ${basicAuth}`,
    },
    body: body.toString(),
    cache: "no-store",
  });

  const rawText = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    // non-JSON error body
  }

  if (!res.ok || typeof json.access_token !== "string") {
    const errMsg =
      (typeof json.error_description === "string" && json.error_description) ||
      (typeof json.error === "string" && json.error) ||
      `Token exchange gagal (HTTP ${res.status})`;
    throw new Error(errMsg);
  }

  return json as unknown as TokenResponse;
}

// ============================================================================
// JWKS VERIFICATION (SUPPORTS EdDSA / Ed25519, RS*, ES* — NO HARDCODED RS256)
// ============================================================================

interface JsonWebKeyWithMeta extends crypto.JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface JwksResponse {
  keys: JsonWebKeyWithMeta[];
}

let cachedJwks: { uri: string; keys: JsonWebKeyWithMeta[]; expiresAt: number } | null = null;
const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchJwksKeys(jwksUri: string, forceRefresh = false): Promise<JsonWebKeyWithMeta[]> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.uri === jwksUri && cachedJwks.expiresAt > now) {
    return cachedJwks.keys;
  }

  const res = await fetch(jwksUri, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    throw new Error(`Gagal mengambil JWKS (HTTP ${res.status})`);
  }

  const data = (await res.json()) as JwksResponse;
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwks = { uri: jwksUri, keys, expiresAt: now + JWKS_CACHE_TTL_MS };
  return keys;
}

function decodeJwtPart<T>(segment: string): T {
  const json = Buffer.from(segment, "base64url").toString("utf8");
  return JSON.parse(json) as T;
}

function verifyJwtSignatureWithJwk(
  alg: string,
  signingInput: Buffer,
  signature: Buffer,
  jwk: JsonWebKeyWithMeta
): boolean {
  const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });

  if (alg === "EdDSA") {
    return crypto.verify(null, signingInput, publicKey, signature);
  }

  const digestMap: Record<string, string> = {
    RS256: "RSA-SHA256",
    RS384: "RSA-SHA384",
    RS512: "RSA-SHA512",
    ES256: "SHA256",
    ES384: "SHA384",
    ES512: "SHA512",
  };

  const digest = digestMap[alg];
  if (!digest) {
    throw new Error(`Algoritma JWT tidak didukung: ${alg}`);
  }

  if (alg.startsWith("ES")) {
    return crypto.verify(
      digest,
      signingInput,
      { key: publicKey, dsaEncoding: "ieee-p1363" },
      signature
    );
  }

  return crypto.verify(digest, signingInput, publicKey, signature);
}

export async function verifyIdToken(params: {
  idToken: string;
  issuer: string;
  clientId: string;
  jwksUri: string;
}): Promise<Record<string, unknown>> {
  const parts = params.idToken.split(".");
  if (parts.length !== 3) {
    throw new Error("Format id_token tidak valid.");
  }

  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeJwtPart<{ alg?: string; kid?: string }>(headerSeg);
  const payload = decodeJwtPart<Record<string, unknown>>(payloadSeg);

  if (!header.alg) {
    throw new Error("Header id_token tidak memiliki alg.");
  }

  let keys = await fetchJwksKeys(params.jwksUri, false);
  let candidates = header.kid ? keys.filter((k) => k.kid === header.kid) : keys;

  if (candidates.length === 0 && header.kid) {
    keys = await fetchJwksKeys(params.jwksUri, true);
    candidates = keys.filter((k) => k.kid === header.kid);
  }

  if (candidates.length === 0) {
    throw new Error("Kunci verifikasi JWKS untuk id_token tidak ditemukan.");
  }

  const signingInput = Buffer.from(`${headerSeg}.${payloadSeg}`, "ascii");
  const signature = Buffer.from(sigSeg, "base64url");

  let verified = false;
  for (const jwk of candidates) {
    try {
      if (verifyJwtSignatureWithJwk(header.alg, signingInput, signature, jwk)) {
        verified = true;
        break;
      }
    } catch {
      // try next candidate key
    }
  }

  if (!verified) {
    throw new Error("Tanda tangan id_token tidak valid.");
  }

  const normalizedIssuer = params.issuer.replace(/\/+$/, "");
  const tokenIss = typeof payload.iss === "string" ? payload.iss.replace(/\/+$/, "") : "";
  if (tokenIss !== normalizedIssuer) {
    throw new Error(`Issuer id_token tidak cocok (${tokenIss}).`);
  }

  const aud = payload.aud;
  const audValid =
    aud === params.clientId || (Array.isArray(aud) && aud.includes(params.clientId));
  if (!audValid) {
    throw new Error("Audience id_token tidak cocok dengan client_id.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const clockSkewSec = 60;
  if (typeof payload.exp === "number" && payload.exp + clockSkewSec < nowSec) {
    throw new Error("id_token sudah kedaluwarsa.");
  }
  if (typeof payload.nbf === "number" && payload.nbf - clockSkewSec > nowSec) {
    throw new Error("id_token belum berlaku.");
  }

  return payload;
}

// ============================================================================
// USERINFO FETCH & CLAIMS NORMALIZATION
// ============================================================================

export function normalizeAppRole(raw: unknown): KodeLokalAppRole {
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase() as KodeLokalAppRole;
    if (VALID_APP_ROLES.has(lower)) {
      return lower;
    }
  }
  return "member";
}

export function mapAppRoleToUserRole(appRole: KodeLokalAppRole): UserRole {
  switch (appRole) {
    case "ceo":
      return "CEO";
    case "cto":
      return "CTO";
    case "admin":
      return "ADMIN";
    case "pm":
      return "PM";
    case "marketing":
      return "MARKETING";
    case "worker":
      return "WORKER";
    case "client":
    case "member":
    default:
      return "CLIENT";
  }
}

/**
 * Role final di aplikasi ini. `app_role` dari SSO tetap jadi acuan utama. Pengecualian:
 * akun SSO tanpa role khusus ("member") yang emailnya terverifikasi dan sudah disetujui
 * sebagai Worker di database kita mendapat akses Worker.
 */
export function resolveUserRole(
  claims: Pick<KodeLokalUserClaims, "app_role" | "email_verified">,
  dbRole: UserRole | null | undefined
): UserRole {
  if (claims.app_role === "member" && claims.email_verified && dbRole === "WORKER") {
    return "WORKER";
  }
  return mapAppRoleToUserRole(claims.app_role);
}

export async function fetchUserInfo(
  accessToken: string,
  userinfoEndpoint: string,
  idTokenClaims?: Record<string, unknown>
): Promise<KodeLokalUserClaims> {
  const res = await fetch(userinfoEndpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Gagal mengambil profil UserInfo (HTTP ${res.status}).`);
  }

  const info = (await res.json()) as Record<string, unknown>;

  const sub =
    (typeof info.sub === "string" && info.sub) ||
    (typeof idTokenClaims?.sub === "string" && idTokenClaims.sub) ||
    "";
  const email =
    (typeof info.email === "string" && info.email.trim().toLowerCase()) ||
    (typeof idTokenClaims?.email === "string" && idTokenClaims.email.trim().toLowerCase()) ||
    "";

  if (!sub || !email) {
    throw new Error("UserInfo tidak mengembalikan sub atau email yang valid.");
  }

  const name =
    (typeof info.name === "string" && info.name.trim()) ||
    [info.given_name, info.family_name]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .join(" ") ||
    email.split("@")[0] ||
    "Pengguna KodeLokal";

  const picture =
    typeof info.picture === "string" && info.picture.trim().length > 0
      ? info.picture.trim()
      : undefined;

  const rawGlobalRole = info.global_role ?? idTokenClaims?.global_role;
  const global_role: "admin" | "user" = rawGlobalRole === "admin" ? "admin" : "user";

  const app_role = normalizeAppRole(info.app_role ?? idTokenClaims?.app_role);

  const rawAppProfile = info.app_profile ?? idTokenClaims?.app_profile;
  const app_profile: KodeLokalAppProfile =
    rawAppProfile && typeof rawAppProfile === "object" && !Array.isArray(rawAppProfile)
      ? (rawAppProfile as KodeLokalAppProfile)
      : ({} as KodeLokalAppProfile);

  return {
    sub,
    name,
    email,
    email_verified: info.email_verified === true || info.email_verified === "true",
    picture,
    global_role,
    app_role,
    app_profile,
  };
}
