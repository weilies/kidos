// Auth helpers. Pure except verifyGoogle (fetches Google's JWKS).

export type Kind = "parent" | "kid";
export interface ParentTok { t: "parent"; pid: string; fam: string; email: string; exp: number }
export interface KidTok { t: "kid"; kid: string; fam: string; exp: number }
/** Proof that a kid already answered question q, so the tutor cannot be used to get answers beforehand. */
export interface AskTok { t: "ask"; kid: string; q: number; a: string; exp: number }
export type Tok = ParentTok | KidTok | AskTok;

export const COOKIE: Record<Kind, { name: string; maxAge: number }> = {
  parent: { name: "sid", maxAge: 30 * 86400 },
  kid: { name: "kid", maxAge: 12 * 3600 },
};

const enc = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const hmacKey = (secret: string) =>
  crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

/** Signed value "payload.sig" (HMAC-SHA256). Payload carries its own kind `t`, so cookies can't be swapped. */
export async function sign(tok: Tok, secret: string): Promise<string> {
  if (!secret || secret.length < 16) throw new Error("SESSION_SECRET too short");
  const p = b64u(enc.encode(JSON.stringify(tok)));
  const sig = b64u(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(p)));
  return `${p}.${sig}`;
}
export async function verify<K extends Tok["t"]>(value: string, kind: K, secret: string, now = Date.now()): Promise<Extract<Tok, { t: K }> | null> {
  const [p, sig] = (value || "").split(".");
  if (!p || !sig || !secret) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), unb64u(sig), enc.encode(p));
    if (!ok) return null;
    const t = JSON.parse(new TextDecoder().decode(unb64u(p))) as Tok;
    return t.t === kind && typeof t.exp === "number" && t.exp > now ? (t as Extract<Tok, { t: K }>) : null;
  } catch {
    return null;
  }
}

export const setCookie = (kind: Kind, value: string) =>
  `${COOKIE[kind].name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${COOKIE[kind].maxAge}`;
export const clearCookie = (kind: Kind) => `${COOKIE[kind].name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
export function cookieValue(req: Request, name: string): string {
  const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(req.headers.get("cookie") || "");
  return m ? m[1] : "";
}
export async function readTok<K extends Kind>(req: Request, kind: K, secret: string) {
  return verify(cookieValue(req, COOKIE[kind].name), kind, secret);
}

export const emailList = (v?: string) => (v || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
export const isAllowedParent = (email: string, allowed?: string) => emailList(allowed).includes(email.trim().toLowerCase());

// ---------------------------------------------------------------- MCP connector token
export const newToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
export const hashToken = async (t: string) => b64u(await crypto.subtle.digest("SHA-256", enc.encode(t)));

// ---------------------------------------------------------------- PIN
export const PIN_RE = /^\d{4,6}$/;
export const PBKDF2_ITER = 100_000; // Workers' WebCrypto caps PBKDF2 at 100k iterations
export const LOCK_TRIES = 5;
export const LOCK_MS = 15 * 60_000;
export const DAY_TRIES = 20;
export const DAY_MS = 24 * 3600_000;
/** Kids sign in by typing their first name: ignore case and extra spaces. */
export const normName = (s: string) => s.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

export async function hashPin(pin: string, saltB64?: string): Promise<{ salt: string; hash: string }> {
  const salt = saltB64 ? unb64u(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITER }, key, 256);
  return { salt: b64u(salt), hash: b64u(bits) };
}
export async function verifyPin(pin: string, salt: string, hash: string): Promise<boolean> {
  if (!PIN_RE.test(pin)) return false;
  const h = (await hashPin(pin, salt)).hash;
  if (h.length !== hash.length) return false;
  let d = 0;
  for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ hash.charCodeAt(i);
  return d === 0;
}
/**
 * failures = timestamps (ms) of wrong PINs. Locked while >=5 fall inside 15 min, or >=20 inside 24 h
 * (sign-in is open to any device, so slow guessing is capped too). Returns ms until unlock (0 = open).
 */
export function lockRemaining(failures: number[], now = Date.now()): number {
  const until = (tries: number, span: number) => {
    const recent = failures.filter((t) => now - t < span).sort((a, b) => b - a);
    return recent.length < tries ? 0 : Math.max(0, recent[tries - 1] + span - now);
  };
  return Math.max(until(LOCK_TRIES, LOCK_MS), until(DAY_TRIES, DAY_MS));
}

/** Verifies a Google Identity Services ID token (RS256) against Google's published keys. */
export async function verifyGoogle(idToken: string, clientId: string): Promise<{ email: string; name: string } | null> {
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
    return { email: String(payload.email).toLowerCase(), name: String(payload.name || "") };
  } catch {
    return null;
  }
}
