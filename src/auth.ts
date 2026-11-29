export type Role = "kid" | "parent";
export interface Session { email: string; role: Role; exp: number }
interface AuthEnv { KID_EMAIL?: string; PARENT_EMAIL?: string; SESSION_SECRET: string }

const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const hmacKey = (secret: string) =>
  crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function makeCookie(s: Session, secret: string): Promise<string> {
  const p = b64u(enc.encode(JSON.stringify(s)));
  const sig = b64u(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(p)));
  return `sid=${p}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`;
}
export const clearCookie = () => "sid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";

export async function readSession(req: Request, secret: string): Promise<Session | null> {
  const m = /(?:^|;\s*)sid=([^;]+)/.exec(req.headers.get("cookie") || "");
  if (!m || !secret) return null;
  const [p, sig] = m[1].split(".");
  if (!p || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64u(sig), enc.encode(p));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(unb64u(p))) as Session;
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

const list = (v?: string) => (v || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
export function roleFor(email: string, env: AuthEnv): Role | null {
  const e = email.toLowerCase();
  if (list(env.PARENT_EMAIL).includes(e)) return "parent";
  if (list(env.KID_EMAIL).includes(e)) return "kid";
  return null;
}

/** Verifies a Google Identity Services ID token (RS256) against Google's published keys. */
export async function verifyGoogle(idToken: string, clientId: string): Promise<{ email: string } | null> {
  try {
    const [h, p, s] = idToken.split(".");
    if (!h || !p || !s || !clientId) return null;
    const header = JSON.parse(new TextDecoder().decode(unb64u(h)));
    const payload = JSON.parse(new TextDecoder().decode(unb64u(p)));
    const jwks = (await (
      await fetch("https://www.googleapis.com/oauth2/v3/certs", { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit)
    ).json()) as { keys: (JsonWebKey & { kid: string })[] };
    const jwk = jwks.keys.find((k) => k.kid === header.kid);
    if (!jwk || header.alg !== "RS256") return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, unb64u(s), enc.encode(h + "." + p));
    if (!ok) return null;
    if (payload.aud !== clientId) return null;
    if (payload.iss !== "https://accounts.google.com" && payload.iss !== "accounts.google.com") return null;
    if (payload.exp * 1000 < Date.now()) return null;
    if (!payload.email || payload.email_verified !== true) return null;
    return { email: String(payload.email) };
  } catch {
    return null;
  }
}
