import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import {
  buildAssessment, grade, isMastered, isoWeek, keyText, nextRung, pickMission, pickSession, planTopics, sampleFor, shouldQuarantine, splitSentences, streakOf,
  type LastSeen, type Progress, type Q, type QType,
  groupTries, type Try,
} from "./engine";
import {
  clearCookie, hashPin, hashToken, isAllowedParent, lockRemaining, newToken, normName, PIN_RE, readTok, setCookie, sign, verifyGoogle, verifyPin,
  verify, type KidTok, type ParentTok,
} from "./auth";
import { kidAppHtml, parentDashboardHtml, parentLoginHtml, kidReportHtml, notFoundHtml } from "./pages";
import { libraryHtml } from "./library";
import { handleMcp } from "./mcp";
import { callTutor, translateLines, DAILY_LIMIT, MAX_ASK, type Exercise, type Turn } from "./tutor";
import { privacyHtml } from "./pages";

export interface Env {
  DATABASE_URL: string;
  GOOGLE_CLIENT_ID: string;
  ALLOWED_PARENT_EMAILS: string;
  SESSION_SECRET: string;
  ANTHROPIC_API_KEY?: string; // optional: without it the AI tutor stays hidden
}
type Sql = NeonQueryFunction<false, false>;
type Row = Record<string, any>;

const ASSESS_GAP_DAYS = 21;
const DAY = 864e5;
const AVATARS = ["🤖", "🌸", "⛏️", "🚗", "⭐", "🐱", "🦖", "🚀", "🎮", "🐼"];

const json = (d: unknown, status = 200, headers: Record<string, string> | [string, string][] = {}) => {
  const h = new Headers(headers as HeadersInit);
  h.set("content-type", "application/json");
  return new Response(JSON.stringify(d), { status, headers: h });
};
const html = (s: string, status = 200) =>
  new Response(s, { status, headers: { "content-type": "text/html;charset=utf-8", "x-frame-options": "DENY", "referrer-policy": "same-origin" } });
const todayKL = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const subjectOf = (u: URL) => (/^[a-z]{2,12}$/.test(u.searchParams.get("subject") || "") ? u.searchParams.get("subject")! : "bm");

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      return await route(req, env);
    } catch (e) {
      console.error(e);
      return json({ error: "server" }, 500);
    }
  },
};

async function body<T>(req: Request): Promise<T | null> {
  return (await req.json().catch(() => null)) as T | null;
}

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const p = url.pathname;
  const m = req.method;

  // The parent's own Claude. Token auth (no cookies), so it sits outside the browser CSRF guard.
  const mcp = /^\/mcp\/([A-Za-z0-9_-]{40,100})$/.exec(p);
  if (mcp) return handleMcp(req, neon(env.DATABASE_URL), mcp[1]);

  // JSON-only mutations from our own origin (CSRF guard)
  if (m === "POST") {
    if (!(req.headers.get("content-type") || "").startsWith("application/json")) return json({ error: "content_type" }, 415);
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "origin" }, 403);
  }

  if (m === "GET" && p === "/") return html(kidAppHtml());
  if (m === "GET" && p === "/privacy") return html(privacyHtml());
  if (m === "POST" && p === "/api/login") return parentLogin(req, env);
  if (m === "POST" && p === "/api/logout")
    return json({ ok: true }, 200, [["set-cookie", clearCookie("parent")], ["set-cookie", clearCookie("kid")]]);

  const sql = neon(env.DATABASE_URL);

  // ---------------- parent area
  if (p === "/parent" || p.startsWith("/parent/") || p.startsWith("/api/parent/")) {
    const pt = await parentFrom(req, env, sql);
    if (!pt) {
      if (p.startsWith("/api/")) return json({ error: "auth" }, 401);
      return html(parentLoginHtml(env.GOOGLE_CLIENT_ID), 200);
    }
    return parentRoutes(req, env, sql, pt, url);
  }

  // ---------------- kid
  if (m === "GET" && p === "/api/state") return kidState(req, env, sql);
  if (m === "POST" && p === "/api/kid/login") return kidLogin(req, env, sql);
  if (m === "POST" && p === "/api/kid/logout") return json({ ok: true }, 200, { "set-cookie": clearCookie("kid") });

  if (p.startsWith("/api/")) {
    const kt = await readTok(req, "kid", env.SESSION_SECRET);
    if (!kt) return json({ error: "auth" }, 401);
    const kid = await kidRow(sql, kt);
    if (!kid) return json({ error: "auth" }, 401, { "set-cookie": clearCookie("kid") });
    if (m === "GET" && p === "/api/kid/home") return kidHome(sql, kid, subjectOf(url));
    if (m === "GET" && p === "/api/kid/session")
      return kidSession(sql, env, kid, subjectOf(url), url.searchParams.get("kind") === "assessment", Number(url.searchParams.get("topic")) || 0);
    if (m === "POST" && p === "/api/check") return check(req, env, sql, kid);
    if (m === "POST" && p === "/api/tutor/ask") return tutorAsk(req, env, sql, kid);
    if (m === "POST" && p === "/api/translate") return translate(req, env, sql, kid);
    if (m === "POST" && p === "/api/tutor/report") return tutorReport(req, sql, kid);
    if (m === "POST" && p === "/api/kid/submit") return submit(req, sql, kid);
    if (m === "POST" && p === "/api/kid/flag") return flag(req, sql, kid);
    return json({ error: "not_found" }, 404);
  }
  return html(notFoundHtml(), 404);
}

// ================================================================ parent auth

async function parentLogin(req: Request, env: Env): Promise<Response> {
  const b = await body<{ credential?: string }>(req);
  const g = await verifyGoogle(String(b?.credential || ""), env.GOOGLE_CLIENT_ID);
  if (!g) return json({ error: "token" }, 401);
  const sql = neon(env.DATABASE_URL);
  let rows = (await sql`SELECT id, family_id FROM parents WHERE email = ${g.email}`) as Row[];
  if (!rows.length) {
    // First login creates a family, but only for allow-listed emails. Invited co-parents already have a row.
    if (!isAllowedParent(g.email, env.ALLOWED_PARENT_EMAILS)) return json({ error: "not_allowed" }, 403);
    const fname = (g.name.split(" ")[0] || g.email.split("@")[0]) + "'s family";
    rows = (await sql`
      WITH f AS (INSERT INTO families (name) VALUES (${fname}) RETURNING id)
      INSERT INTO parents (family_id, email, name) SELECT id, ${g.email}, ${g.name} FROM f
      ON CONFLICT (email) DO NOTHING RETURNING id, family_id`) as Row[];
    if (!rows.length) rows = (await sql`SELECT id, family_id FROM parents WHERE email = ${g.email}`) as Row[];
  }
  const tok: ParentTok = { t: "parent", pid: rows[0].id, fam: rows[0].family_id, email: g.email, exp: Date.now() + 30 * DAY };
  return json({ ok: true }, 200, { "set-cookie": setCookie("parent", await sign(tok, env.SESSION_SECRET)) });
}

async function parentFrom(req: Request, env: Env, sql: Sql): Promise<ParentTok | null> {
  const t = await readTok(req, "parent", env.SESSION_SECRET);
  if (!t) return null;
  const ok = (await sql`SELECT 1 FROM parents WHERE id = ${t.pid} AND family_id = ${t.fam}`) as Row[];
  return ok.length ? t : null;
}

async function familyKid(sql: Sql, fam: string, id: string): Promise<Row | null> {
  if (!isUuid(id)) return null;
  const r = (await sql`SELECT id, family_id, name, year, avatar, created_at FROM kids WHERE id = ${id} AND family_id = ${fam} AND NOT archived`) as Row[];
  return r[0] || null;
}

async function parentRoutes(req: Request, env: Env, sql: Sql, pt: ParentTok, url: URL): Promise<Response> {
  const p = url.pathname;
  const m = req.method;
  const fam = pt.fam;

  if (m === "GET" && p === "/parent") return parentDashboard(sql, env, pt);

  let mm = /^\/parent\/kids\/([^/]+)(\/export\.csv)?$/.exec(p);
  if (m === "GET" && mm) {
    const kid = await familyKid(sql, fam, mm[1]);
    if (!kid) return html(notFoundHtml(), 404);
    return mm[2] ? exportCsv(sql, kid, subjectOf(url)) : kidReport(sql, kid, subjectOf(url));
  }

  if (m === "POST" && p === "/api/parent/kids") {
    const b = await body<{ name?: string; year?: number; avatar?: string; pin?: string }>(req);
    const name = String(b?.name || "").trim().slice(0, 40);
    const year = Number(b?.year);
    const pin = String(b?.pin || "");
    const avatar = AVATARS.includes(String(b?.avatar)) ? String(b!.avatar) : AVATARS[0];
    if (!name || !Number.isInteger(year) || year < 1 || year > 6) return json({ error: "Name and Tahun 1-6 are required." }, 400);
    if (!PIN_RE.test(pin)) return json({ error: "PIN must be 4-6 digits." }, 400);
    const h = await hashPin(pin);
    const r = (await sql`INSERT INTO kids (family_id, name, year, avatar, pin_salt, pin_hash)
      VALUES (${fam}, ${name}, ${year}, ${avatar}, ${h.salt}, ${h.hash}) RETURNING id`) as Row[];
    return json({ id: r[0].id });
  }

  mm = /^\/api\/parent\/kids\/([^/]+)\/pin$/.exec(p);
  if (m === "POST" && mm) {
    const kid = await familyKid(sql, fam, mm[1]);
    if (!kid) return json({ error: "not_found" }, 404);
    const b = await body<{ pin?: string }>(req);
    const pin = String(b?.pin || "");
    if (!PIN_RE.test(pin)) return json({ error: "PIN must be 4-6 digits." }, 400);
    const h = await hashPin(pin);
    await sql`UPDATE kids SET pin_salt = ${h.salt}, pin_hash = ${h.hash} WHERE id = ${kid.id} AND family_id = ${fam}`;
    await sql`DELETE FROM pin_failures WHERE kid_id = ${kid.id}`;
    return json({ ok: true });
  }

  if (m === "GET" && p === "/parent/library") return library(sql, pt, url);

  if (m === "POST" && p === "/api/parent/materials") return addMaterial(req, sql, fam);
  mm = /^\/api\/parent\/materials\/(\d{1,9})\/delete$/.exec(p);
  if (m === "POST" && mm) {
    const id = Number(mm[1]);
    const own = (await sql`SELECT 1 FROM materials WHERE id = ${id} AND family_id = ${fam}`) as Row[];
    if (!own.length) return json({ error: "not_found" }, 404);
    await sql`UPDATE questions SET material_id = NULL WHERE material_id = ${id} AND family_id = ${fam}`; // missions stay
    await sql`DELETE FROM materials WHERE id = ${id} AND family_id = ${fam}`; // photos cascade
    return json({ ok: true });
  }
  // Retag a material or one of the family's own missions to another subject / Tahun.
  mm = /^\/api\/parent\/(materials|topics)\/(\d{1,9})\/tag$/.exec(p);
  if (m === "POST" && mm) {
    const b = await body<{ subject?: string; year?: number }>(req);
    const year = Number(b?.year);
    const subject = ((await sql`SELECT id FROM subjects WHERE id = ${String(b?.subject || "")}`) as Row[])[0]?.id as string | undefined;
    if (!subject || !Number.isInteger(year) || year < 1 || year > 6) return json({ error: "Pick a subject and a Tahun 1-6." }, 400);
    const id = Number(mm[2]);
    if (mm[1] === "materials") {
      const r = (await sql`UPDATE materials SET subject_id = ${subject}, year = ${year} WHERE id = ${id} AND family_id = ${fam} RETURNING id`) as Row[];
      return r.length ? json({ ok: true }) : json({ error: "not_found" }, 404);
    }
    try {
      const r = (await sql`UPDATE topics SET subject_id = ${subject}, year = ${year} WHERE id = ${id} AND family_id = ${fam} RETURNING id`) as Row[];
      if (!r.length) return json({ error: "Only missions your family created can be retagged." }, 404);
      await sql`UPDATE questions SET subject_id = ${subject}, year = ${year} WHERE topic_id = ${id} AND family_id = ${fam}`;
      return json({ ok: true });
    } catch { return json({ error: "A mission with that code already exists there." }, 409); }
  }
  // Show a mission from another Tahun to one kid (kids otherwise get their own Tahun only).
  mm = /^\/api\/parent\/missions\/(\d{1,9})\/assign$/.exec(p);
  if (m === "POST" && mm) {
    const b = await body<{ kid?: string; on?: boolean }>(req);
    const kid = await familyKid(sql, fam, String(b?.kid || ""));
    const topic = ((await sql`SELECT id FROM topics WHERE id = ${Number(mm[1])} AND (family_id IS NULL OR family_id = ${fam})
      AND source IN ('mission','material')`) as Row[])[0];
    if (!kid || !topic) return json({ error: "not_found" }, 404);
    if (b?.on) await sql`INSERT INTO kid_missions (kid_id, topic_id, family_id) VALUES (${kid.id}, ${topic.id}, ${fam}) ON CONFLICT DO NOTHING`;
    else await sql`DELETE FROM kid_missions WHERE kid_id = ${kid.id} AND topic_id = ${topic.id} AND family_id = ${fam}`;
    return json({ ok: true });
  }
  mm = /^\/api\/parent\/questions\/(\d{1,9})\/retire$/.exec(p);
  if (m === "POST" && mm) {
    const r = (await sql`UPDATE questions SET status = 'retired' WHERE id = ${Number(mm[1])} AND family_id = ${fam} RETURNING id`) as Row[];
    return r.length ? json({ ok: true }) : json({ error: "not_found" }, 404);
  }
  if (m === "POST" && p === "/api/parent/connector") {
    // Replaces any earlier link. Only the hash is stored, so the link is shown once.
    const token = newToken();
    await sql`INSERT INTO mcp_tokens (family_id, token_hash) VALUES (${fam}, ${await hashToken(token)})
      ON CONFLICT (family_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, created_at = now(), last_used_at = NULL`;
    return json({ url: `${url.origin}/mcp/${token}` });
  }
  if (m === "POST" && p === "/api/parent/connector/revoke") {
    await sql`DELETE FROM mcp_tokens WHERE family_id = ${fam}`;
    return json({ ok: true });
  }

  if (m === "POST" && p === "/api/parent/tutor") {
    const b = await body<{ on?: boolean }>(req);
    await sql`UPDATE families SET tutor_on = ${b?.on === true} WHERE id = ${fam}`;
    return json({ ok: true });
  }
  if (m === "POST" && p === "/api/parent/tutor/test") {
    // Lets the parent judge the AI's Malay (and check the key works) without using the kid's login.
    if (!env.ANTHROPIC_API_KEY) return json({ error: "Add the ANTHROPIC_API_KEY secret in Cloudflare first." }, 400);
    const b = await body<{ message?: string }>(req);
    const message = String(b?.message || "").trim().slice(0, MAX_ASK);
    if (!message) return json({ error: "Type a message." }, 400);
    const q = ((await sql`SELECT id, type, options, answer, accepted, stem, passage, explanation, year FROM questions
      WHERE status = 'approved' AND subject_id = 'bm' AND type = 'mcq' AND (family_id IS NULL OR family_id = ${fam}) ORDER BY random() LIMIT 1`) as Row[])[0];
    if (!q) return json({ error: "No question to test with." }, 400);
    const full = { ...q, options: q.options ?? [], accepted: q.accepted ?? [] } as unknown as FullQ;
    try {
      const r = await callTutor(env.ANTHROPIC_API_KEY, { language: "ms", year: q.year, task: "ask", exercise: exerciseOf(full, "(parent test)"), history: [], message });
      return json({ stem: q.stem, reply: r.reply, tokens: r.inputTokens + r.outputTokens });
    } catch (e) {
      console.error("tutor test:", e instanceof Error ? e.message : e);
      const status = (e as { status?: number }).status;
      return json({ error: status === 401 ? "The API key was rejected." : status === 429 ? "Rate or spend limit reached." : "The AI did not answer" + (status ? ` (HTTP ${status})` : "") + "." }, 502);
    }
  }

  if (m === "POST" && p === "/api/parent/invite") {
    const b = await body<{ email?: string }>(req);
    const email = String(b?.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Invalid email." }, 400);
    const r = (await sql`INSERT INTO parents (family_id, email) VALUES (${fam}, ${email}) ON CONFLICT (email) DO NOTHING RETURNING id`) as Row[];
    return r.length ? json({ ok: true }) : json({ error: "That email already belongs to a family." }, 409);
  }
  return p.startsWith("/api/") ? json({ error: "not_found" }, 404) : html(notFoundHtml(), 404);
}

// ================================================================ kid auth

async function kidState(req: Request, env: Env, sql: Sql): Promise<Response> {
  const kt = await readTok(req, "kid", env.SESSION_SECRET);
  const kid = kt ? await kidRow(sql, kt) : null;
  return json(kid ? { mode: "kid", kid: { name: kid.name, avatar: kid.avatar, year: kid.year } } : { mode: "none" });
}

/**
 * Name + PIN from any device. Names are not unique, so the PIN must match exactly one kid.
 * Unknown name and wrong PIN get the same answer, and the kid list is never sent to the browser.
 */
async function kidLogin(req: Request, env: Env, sql: Sql): Promise<Response> {
  const b = await body<{ name?: string; pin?: string }>(req);
  const name = normName(String(b?.name || "")).slice(0, 40);
  const pin = String(b?.pin || "");
  if (!name || !PIN_RE.test(pin)) return json({ error: "bad" }, 400);
  const kids = (await sql`SELECT id, family_id, pin_salt, pin_hash FROM kids
    WHERE lower(regexp_replace(btrim(name), '\\s+', ' ', 'g')) = ${name} AND NOT archived ORDER BY created_at LIMIT 5`) as Row[];

  const dropAttempt = (kidId: string, at: string) => sql`DELETE FROM pin_failures WHERE kid_id = ${kidId} AND failed_at::text = ${at}`;
  const open: { kid: Row; at: string; times: number[] }[] = [];
  let lockedFor = 0;
  for (const kid of kids) {
    // Record the attempt before checking it, so parallel guesses cannot slip under the limit.
    const mine = (await sql`INSERT INTO pin_failures (kid_id) VALUES (${kid.id}) RETURNING failed_at::text AS at`) as Row[];
    const at = mine[0].at as string;
    const prior = (await sql`SELECT extract(epoch FROM failed_at) * 1000 AS t FROM pin_failures
      WHERE kid_id = ${kid.id} AND failed_at > now() - interval '24 hours' AND failed_at::text <> ${at}`) as Row[];
    const times = prior.map((f) => Number(f.t));
    const wait = lockRemaining(times);
    if (wait > 0) {
      await dropAttempt(kid.id, at);
      lockedFor = Math.max(lockedFor, wait);
    } else open.push({ kid, at, times });
  }

  const matches: typeof open = [];
  for (const c of open) if (await verifyPin(pin, c.kid.pin_salt, c.kid.pin_hash)) matches.push(c);

  if (matches.length > 1) {
    for (const c of matches) await dropAttempt(c.kid.id, c.at);
    return json({ error: "ambiguous" }, 409);
  }
  if (!matches.length) {
    if (open.length) lockedFor = Math.min(...open.map((c) => lockRemaining([...c.times, Date.now()])));
    return lockedFor > 0 ? json({ error: "locked", minutes: Math.ceil(lockedFor / 60000) }, 429) : json({ error: "wrong" }, 401);
  }
  const { kid } = matches[0];
  await sql`DELETE FROM pin_failures WHERE kid_id = ${kid.id}`;
  const tok: KidTok = { t: "kid", kid: kid.id, fam: kid.family_id, exp: Date.now() + 12 * 3600_000 };
  // Also sign any parent out on this device, so a kid cannot open /parent (it shows answer keys).
  return json({ ok: true }, 200, [
    ["set-cookie", setCookie("kid", await sign(tok, env.SESSION_SECRET))],
    ["set-cookie", clearCookie("parent")],
  ]);
}

async function kidRow(sql: Sql, kt: KidTok): Promise<Row | null> {
  const r = (await sql`SELECT id, family_id, name, year, avatar FROM kids WHERE id = ${kt.kid} AND family_id = ${kt.fam} AND NOT archived`) as Row[];
  return r[0] || null;
}

// ================================================================ kid data

interface FullQ extends Q { stem: string; passage: string | null; hint: string | null; explanation: string | null }

/** Questions a kid may be served: approved, subject, the kid's own Tahun (plus missions a parent assigned), shared bank or own family. */
async function bankFor(sql: Sql, kid: Row, subject: string): Promise<FullQ[]> {
  const rows = (await sql`
    SELECT id, topic_id, skill, level, type, options, answer, accepted, stem, passage, hint, explanation
    FROM questions
    WHERE status = 'approved' AND subject_id = ${subject} AND (family_id IS NULL OR family_id = ${kid.family_id})
      AND (year = ${kid.year} OR topic_id IN (SELECT topic_id FROM kid_missions WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id}))`) as Row[];
  return rows.map((r) => ({ ...r, options: r.options ?? [], accepted: r.accepted ?? [] }) as FullQ);
}

/** Missions (Claude's or starter ones) are always open; the other topics form the locked ladder. */
const isMission = (t: Row) => t.source === "mission" || t.source === "material";

async function planFor(sql: Sql, kid: Row, bank: Q[]) {
  const ids = [...new Set(bank.map((q) => q.topic_id))];
  if (!ids.length) return { plan: [] as Progress[], topics: [] as Row[], missions: [] as Row[] };
  const [topics, prog] = await Promise.all([
    sql`SELECT id, sort, title, skill, year, source FROM topics WHERE id = ANY(${ids}::int[]) ORDER BY year, sort, id`,
    sql`SELECT topic_id, status, rung FROM topic_progress WHERE kid_id = ${kid.id}`,
  ]) as [Row[], Row[]];
  const plan = planTopics(topics.filter((t) => !isMission(t)) as any, prog as any);
  const changed = plan.filter((p) => {
    const o = (prog as Row[]).find((x) => x.topic_id === p.topic_id);
    return !o || o.status !== p.status;
  });
  if (changed.length)
    await sql`
      INSERT INTO topic_progress (kid_id, topic_id, status, rung)
      SELECT ${kid.id}::uuid, * FROM unnest(${changed.map((c) => c.topic_id)}::int[], ${changed.map((c) => c.status)}::text[], ${changed.map((c) => c.rung)}::int[])
      ON CONFLICT (kid_id, topic_id) DO UPDATE SET status = EXCLUDED.status, updated_at = now()`;
  return { plan, topics, missions: topics.filter(isMission) };
}

/** Every attempt a kid made at each mission (an attempt is the set of answers saved together). */
async function missionTries(sql: Sql, kid: Row, topicIds: number[], keep = 10) {
  if (!topicIds.length) return new Map<number, Try[]>();
  const rows = (await sql`
    SELECT a.topic_id, extract(epoch FROM t.taken_at) * 1000 AS at, count(*) FILTER (WHERE a.correct IS NOT NULL)::int AS total,
      count(*) FILTER (WHERE a.correct)::int AS score, count(*) FILTER (WHERE a.correct IS NULL)::int AS written
    FROM answers a JOIN attempts t ON t.id = a.attempt_id
    WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND a.topic_id = ANY(${topicIds}::int[])
    GROUP BY a.topic_id, a.attempt_id, t.taken_at ORDER BY t.taken_at`) as Row[];
  return groupTries(rows as any, keep);
}

async function lastSeen(sql: Sql, kid: Row, subject: string) {
  const rows = (await sql`
    SELECT DISTINCT ON (a.question_id) a.question_id, a.correct, extract(epoch FROM t.taken_at) * 1000 AS at
    FROM answers a JOIN attempts t ON t.id = a.attempt_id
    WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND t.subject_id = ${subject}
    ORDER BY a.question_id, t.taken_at DESC, a.id DESC`) as Row[];
  return new Map<number, LastSeen>(rows.map((r) => [r.question_id, { correct: r.correct, at: Number(r.at) }]));
}
async function activeDays(sql: Sql, kid: Row) {
  const rows = (await sql`SELECT DISTINCT (taken_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date::text AS d
    FROM attempts WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id} ORDER BY d DESC LIMIT 90`) as Row[];
  return rows.map((r) => r.d as string);
}
async function lastAssessmentAt(sql: Sql, kid: Row, subject: string) {
  const r = (await sql`SELECT extract(epoch FROM max(taken_at)) * 1000 AS at FROM attempts
    WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id} AND subject_id = ${subject} AND kind = 'assessment'`) as Row[];
  return r[0]?.at ? Number(r[0].at) : null;
}

/** What the kid's browser may see: never answer / accepted / explanation. */
function publicQ(q: FullQ, rng = Math.random) {
  const base = { id: q.id, skill: q.skill, level: q.level, type: q.type as QType, stem: q.stem, passage: q.passage, hint: q.hint };
  if (q.type === "mcq") return { ...base, options: q.options };
  if (q.type === "order_words") {
    const tiles = [...q.options];
    for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
    return { ...base, options: tiles };
  }
  return { ...base, options: [] };
}

/** Subjects that have something to practise for this kid. */
async function kidSubjects(sql: Sql, kid: Row): Promise<Row[]> {
  return (await sql`SELECT id, name, language FROM subjects WHERE id IN (
      SELECT subject_id FROM questions WHERE status = 'approved' AND (family_id IS NULL OR family_id = ${kid.family_id})
        AND (year = ${kid.year} OR topic_id IN (SELECT topic_id FROM kid_missions WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id})))
    ORDER BY (id <> 'bm'), id`) as Row[];
}

async function kidHome(sql: Sql, kid: Row, wanted: string): Promise<Response> {
  const subjects = await kidSubjects(sql, kid);
  const current = subjects.find((x) => x.id === wanted) || subjects[0] || null;
  const subject = (current?.id as string) || wanted;
  const bank = await bankFor(sql, kid, subject);
  const [{ plan, topics, missions }, days, asm, last, feedback] = await Promise.all([
    planFor(sql, kid, bank),
    activeDays(sql, kid),
    lastAssessmentAt(sql, kid, subject),
    lastSeen(sql, kid, subject),
    sql`SELECT q.stem, a.text_answer, a.feedback FROM answers a JOIN attempts t ON t.id = a.attempt_id JOIN questions q ON q.id = a.question_id
        WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND a.feedback IS NOT NULL AND t.taken_at > now() - interval '14 days'
        ORDER BY a.id DESC LIMIT 3`,
  ]);
  const tmap = new Map((topics as Row[]).map((t) => [t.id, t]));
  const tries = await missionTries(sql, kid, (missions as Row[]).map((m) => m.id as number));
  return json({
    kid: { name: kid.name, avatar: kid.avatar, year: kid.year },
    subjects,
    subject: current,
    streak: streakOf(days, todayKL()),
    topics: plan.map((p) => ({ title: tmap.get(p.topic_id)?.title, status: p.status, rung: p.rung })),
    missions: [...missions].sort((a, b) => b.id - a.id).map((t) => {
      const qs = bank.filter((q) => q.topic_id === t.id);
      return { id: t.id, title: t.title, total: qs.length, done: qs.filter((q) => last.has(q.id)).length, tries: tries.get(t.id) ?? [] };
    }),
    canAssess: !!bank.length && (!asm || Date.now() - asm > ASSESS_GAP_DAYS * DAY),
    nextAssessDays: asm ? Math.max(0, Math.ceil((asm + ASSESS_GAP_DAYS * DAY - Date.now()) / DAY)) : 0,
    feedback,
  });
}

async function currentAssessment(sql: Sql, kid: Row, subject: string, bank: FullQ[], last: Map<number, LastSeen>) {
  const sets = (await sql`
    SELECT s.id, s.question_ids FROM assessment_sets s
    WHERE s.kid_id = ${kid.id} AND s.family_id = ${kid.family_id} AND s.subject_id = ${subject} AND s.status = 'approved'
      AND NOT EXISTS (SELECT 1 FROM attempts a WHERE a.assessment_set_id = s.id AND a.kid_id = ${kid.id})
    ORDER BY s.created_at DESC LIMIT 1`) as Row[];
  if (sets[0]) return { id: sets[0].id as number, ids: sets[0].question_ids as number[] };
  // No set from Claude yet: build one (fixed once created, so results stay comparable), avoiding the last 14 days.
  const { plan } = await planFor(sql, kid, bank);
  const ladder = new Set(plan.map((p) => p.topic_id));
  const pool = ladder.size ? bank.filter((q) => ladder.has(q.topic_id)) : bank;
  const fresh = pool.filter((q) => { const l = last.get(q.id); return !l || Date.now() - l.at > 14 * DAY; });
  const ids = buildAssessment(fresh.length >= 20 ? fresh : pool, 20);
  if (!ids.length) return null;
  const r = (await sql`INSERT INTO assessment_sets (family_id, kid_id, subject_id, name, question_ids, status)
    VALUES (${kid.family_id}, ${kid.id}, ${subject}, ${"Auto " + todayKL()}, ${ids}::int[], 'approved') RETURNING id`) as Row[];
  return { id: r[0].id as number, ids };
}

async function kidSession(sql: Sql, env: Env, kid: Row, subject: string, assessment: boolean, topic: number): Promise<Response> {
  const bank = await bankFor(sql, kid, subject);
  const last = await lastSeen(sql, kid, subject);
  if (assessment) {
    const at = await lastAssessmentAt(sql, kid, subject);
    if (at && Date.now() - at < ASSESS_GAP_DAYS * DAY) return json({ error: "too_soon" }, 429);
    const set = await currentAssessment(sql, kid, subject, bank, last);
    if (!set) return json({ error: "empty" }, 404);
    const by = new Map(bank.map((q) => [q.id, q]));
    const qs = set.ids.map((id) => by.get(id)).filter((q): q is FullQ => !!q); // drops anything quarantined since
    return json({ kind: "assessment", setId: set.id, questions: qs.map((q) => publicQ(q)) });
  }
  const lessonFor = async (id: number) =>
    (((await sql`SELECT topic_id, body_md, examples, worked FROM lessons WHERE topic_id = ${id}`) as Row[])[0] || null) as Row | null;
  if (topic) {
    const own = bank.filter((q) => q.topic_id === topic); // bank is already limited to what this kid may see
    if (!own.length) return json({ error: "empty" }, 404);
    return practiceJson(await tutorOn(sql, env, kid), await lessonFor(topic), pickMission(own, last));
  }
  const { plan } = await planFor(sql, kid, bank);
  const ladder = new Set(plan.map((p) => p.topic_id));
  const qs = pickSession({ bank: bank.filter((q) => ladder.has(q.topic_id)), plan, last, now: Date.now() }) as FullQ[];
  const active = plan.find((p) => p.status === "active");
  return practiceJson(await tutorOn(sql, env, kid), active ? await lessonFor(active.topic_id) : null, qs);
}

const lessonLines = (l: Row) =>
  splitSentences([l.body_md, ...((l.worked ?? []) as unknown[]).map((w) => (typeof w === "string" ? w : ""))].join("\n"));

/** Practice only: passages and lessons also come as sentence lists. Assessments never do. */
function practiceJson(tutor: boolean, lesson: Row | null, qs: FullQ[]): Response {
  return json({
    kind: "practice", tutor,
    lesson: lesson ? { ...lesson, lines: lessonLines(lesson) } : null,
    questions: qs.map((q) => ({ ...publicQ(q), lines: q.passage ? splitSentences(q.passage) : [] })),
  });
}

/**
 * Chinese (or, for Chinese subjects, Malay) for each sentence of a passage or lesson the kid can see.
 * The browser sends only an id, never text, and each sentence is translated once and then cached.
 */
async function translate(req: Request, env: Env, sql: Sql, kid: Row): Promise<Response> {
  if (!(await tutorOn(sql, env, kid))) return json({ error: "off" }, 403);
  const b = await body<{ question?: number; topic?: number }>(req);
  let lines: string[] = [];
  let source = 0; // a question id used to find the subject language
  if (b?.question) {
    const q = await visibleQuestion(sql, kid, Number(b.question));
    if (q?.passage) { lines = splitSentences(q.passage); source = q.id; }
  } else if (Number.isInteger(Number(b?.topic))) {
    const r = (await sql`SELECT l.body_md, l.worked, q.id FROM lessons l JOIN questions q ON q.topic_id = l.topic_id
      WHERE l.topic_id = ${Number(b!.topic)} AND q.status = 'approved' AND (q.family_id IS NULL OR q.family_id = ${kid.family_id}) LIMIT 1`) as Row[];
    if (r[0]) { lines = lessonLines(r[0]); source = r[0].id; }
  }
  if (!lines.length) return json({ error: "bad" }, 400);
  const target = (await subjectLanguage(sql, source)) === "zh" ? "ms" : "zh";
  const hashes = await Promise.all(lines.map((l) => hashToken(l)));
  const cached = (await sql`SELECT hash, translated FROM translations
    WHERE family_id = ${kid.family_id} AND target = ${target} AND hash = ANY(${hashes}::text[])`) as Row[];
  const have = new Map<string, string>(cached.map((r) => [r.hash, r.translated]));
  const missing = lines.map((text, i) => ({ text, hash: hashes[i] })).filter((x, i, all) => !have.has(x.hash) && all.findIndex((y) => y.hash === x.hash) === i);
  if (missing.length) {
    try {
      const made = await translateLines(env.ANTHROPIC_API_KEY!, missing.map((x) => x.text), target);
      await sql`INSERT INTO translations (family_id, target, hash, source, translated)
        SELECT ${kid.family_id}::uuid, ${target}, * FROM unnest(${missing.map((x) => x.hash)}::text[], ${missing.map((x) => x.text)}::text[], ${made}::text[])
        ON CONFLICT DO NOTHING`;
      missing.forEach((x, i) => have.set(x.hash, made[i]));
    } catch (e) {
      console.error("translate:", e instanceof Error ? e.message : e);
      return json({ error: "unavailable" }, 502);
    }
  }
  return json({ target, lines: hashes.map((h) => have.get(h) || "") });
}

async function visibleQuestion(sql: Sql, kid: Row, id: number): Promise<FullQ | null> {
  if (!Number.isInteger(id)) return null;
  const r = (await sql`SELECT id, topic_id, skill, level, type, options, answer, accepted, stem, passage, hint, explanation
    FROM questions WHERE id = ${id} AND status = 'approved' AND (family_id IS NULL OR family_id = ${kid.family_id})`) as Row[];
  return r[0] ? ({ ...r[0], options: r[0].options ?? [], accepted: r[0].accepted ?? [] } as FullQ) : null;
}

async function check(req: Request, env: Env, sql: Sql, kid: Row): Promise<Response> {
  const b = await body<{ id?: number; choice?: number; text?: string }>(req);
  const q = await visibleQuestion(sql, kid, Number(b?.id));
  if (!q) return json({ error: "bad" }, 400);
  const text = typeof b?.text === "string" ? b.text.slice(0, 1000).trim() : "";
  const correct = grade(q, { choice: b?.choice, text });
  const result = { correct, answer: q.type === "mcq" ? q.answer : null, key: keyText(q), why: q.explanation || "" };
  if (!(await tutorOn(sql, env, kid))) return json(result);
  const childAnswer = (q.type === "mcq" ? (q.options[Number(b?.choice)] ?? "Tak tahu") : text).slice(0, 1000);
  const token = await sign({ t: "ask", kid: kid.id, q: q.id, a: childAnswer, exp: Date.now() + 3600_000 }, env.SESSION_SECRET);
  // Written answers get comments straight away; if the AI is unavailable the answer is still accepted.
  const marked = q.type === "write_sentence" && text ? await tutorTurn(env, sql, kid, q, "mark", text, childAnswer) : null;
  return json({ ...result, tutor: { token, comment: marked && "reply" in marked ? marked : null } });
}

// ================================================================ AI tutor

async function tutorOn(sql: Sql, env: Env, kid: Row): Promise<boolean> {
  if (!env.ANTHROPIC_API_KEY) return false;
  const f = (await sql`SELECT tutor_on FROM families WHERE id = ${kid.family_id}`) as Row[];
  return !!f[0]?.tutor_on;
}

const exerciseOf = (q: FullQ, childAnswer: string): Exercise =>
  ({ stem: q.stem, passage: q.passage, options: q.type === "mcq" ? q.options : [], correct: keyText(q), why: q.explanation || "", childAnswer });

async function subjectLanguage(sql: Sql, questionId: number): Promise<string> {
  const r = (await sql`SELECT s.language FROM questions q JOIN subjects s ON s.id = q.subject_id WHERE q.id = ${questionId}`) as Row[];
  return r[0]?.language || "ms";
}

/** One AI reply: reserve a slot in today's limit, call the model, store the exchange for the parent. */
async function tutorTurn(env: Env, sql: Sql, kid: Row, q: FullQ, kind: "ask" | "mark", message: string, childAnswer: string):
  Promise<{ id: number; reply: string; left: number } | { error: "limit" | "unavailable" }> {
  const history = kind === "ask"
    ? ((await sql`SELECT kid_text AS kid, reply FROM (SELECT id, kid_text, reply FROM tutor_messages WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id}
        AND question_id = ${q.id} AND kind = 'ask' AND reply IS NOT NULL AND created_at > now() - interval '1 hour' ORDER BY id DESC LIMIT 4) h ORDER BY id`) as unknown as Turn[])
    : [];
  const id = ((await sql`INSERT INTO tutor_messages (family_id, kid_id, question_id, kind, kid_text)
    VALUES (${kid.family_id}, ${kid.id}, ${q.id}, ${kind}, ${message}) RETURNING id`) as Row[])[0].id as number;
  // Counting rows up to our own id keeps parallel requests under the limit.
  const used = ((await sql`SELECT count(*)::int AS n FROM tutor_messages WHERE kid_id = ${kid.id} AND id <= ${id}
    AND (created_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date = (now() AT TIME ZONE 'Asia/Kuala_Lumpur')::date`) as Row[])[0].n as number;
  const drop = () => sql`DELETE FROM tutor_messages WHERE id = ${id} AND kid_id = ${kid.id}`;
  if (used > DAILY_LIMIT) { await drop(); return { error: "limit" }; }
  try {
    const r = await callTutor(env.ANTHROPIC_API_KEY!, { language: await subjectLanguage(sql, q.id), year: kid.year, task: kind,
      exercise: exerciseOf(q, childAnswer), history, message });
    await sql`UPDATE tutor_messages SET reply = ${r.reply}, flagged = ${r.concern}, flag_note = ${r.concern ? "AI flagged a concern" : null},
      input_tokens = ${r.inputTokens}, output_tokens = ${r.outputTokens} WHERE id = ${id}`;
    return { id, reply: r.reply, left: DAILY_LIMIT - used };
  } catch (e) {
    console.error("tutor:", e instanceof Error ? e.message : e);
    await drop(); // a failed call does not use up the day's limit
    return { error: "unavailable" };
  }
}

async function tutorAsk(req: Request, env: Env, sql: Sql, kid: Row): Promise<Response> {
  if (!(await tutorOn(sql, env, kid))) return json({ error: "off" }, 403);
  const b = await body<{ token?: string; message?: string }>(req);
  const t = await verify(String(b?.token || ""), "ask", env.SESSION_SECRET);
  const message = String(b?.message || "").trim().slice(0, MAX_ASK);
  if (!t || t.kid !== kid.id || !message) return json({ error: "bad" }, 400);
  const q = await visibleQuestion(sql, kid, t.q);
  if (!q) return json({ error: "bad" }, 400);
  const r = await tutorTurn(env, sql, kid, q, "ask", message, t.a);
  return "error" in r ? json(r, r.error === "limit" ? 429 : 502) : json(r);
}

async function tutorReport(req: Request, sql: Sql, kid: Row): Promise<Response> {
  const b = await body<{ id?: number }>(req);
  await sql`UPDATE tutor_messages SET flagged = true, flag_note = 'kid reported this reply'
    WHERE id = ${Number(b?.id) || 0} AND kid_id = ${kid.id} AND family_id = ${kid.family_id}`;
  return json({ ok: true });
}

async function flag(req: Request, sql: Sql, kid: Row): Promise<Response> {
  const b = await body<{ id?: number; note?: string }>(req);
  const id = Number(b?.id);
  if (!Number.isInteger(id)) return json({ error: "bad" }, 400);
  const note = `🚩 kid ${kid.id} ${new Date().toISOString()}: ${String(b?.note || "").slice(0, 200)}`;
  await sql`UPDATE questions SET status = 'flagged', flag_note = ${note}
    WHERE id = ${id} AND status = 'approved' AND (family_id IS NULL OR family_id = ${kid.family_id})`;
  return json({ ok: true });
}

type Ans = { choice?: number; text?: string };
async function submit(req: Request, sql: Sql, kid: Row): Promise<Response> {
  const b = await body<{ subject?: string; kind?: string; setId?: number; ids?: number[]; answers?: Record<string, Ans>; duration?: number }>(req);
  if (!b || typeof b.answers !== "object" || b.answers === null) return json({ error: "bad" }, 400);
  const subject = /^[a-z]{2,12}$/.test(String(b.subject)) ? String(b.subject) : "bm";
  const kind = b.kind === "assessment" ? "assessment" : "practice";
  const bank = await bankFor(sql, kid, subject);
  const by = new Map(bank.map((q) => [q.id, q]));

  let ids: number[];
  let setId: number | null = null;
  if (kind === "assessment") {
    const s = (await sql`SELECT id, question_ids FROM assessment_sets WHERE id = ${Number(b.setId) || 0}
      AND kid_id = ${kid.id} AND family_id = ${kid.family_id} AND subject_id = ${subject}`) as Row[];
    if (!s[0]) return json({ error: "bad" }, 400);
    const done = (await sql`SELECT 1 FROM attempts WHERE assessment_set_id = ${s[0].id} AND kid_id = ${kid.id}`) as Row[];
    if (done.length) return json({ error: "done" }, 409);
    setId = s[0].id;
    ids = s[0].question_ids;
  } else {
    ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map(Number))].slice(0, 20);
  }
  const rows = ids.map((id) => by.get(id)).filter((q): q is FullQ => !!q).map((q) => {
    const a = (b.answers![String(q.id)] || {}) as Ans;
    const choice = Number.isInteger(a.choice) && a.choice! >= 0 && a.choice! < q.options.length ? a.choice! : -1;
    const text = typeof a.text === "string" ? a.text.slice(0, 1000) : null;
    return { q, choice, text, correct: grade(q, { choice, text: text ?? "" }) };
  });
  if (!rows.length) return json({ error: "bad" }, 400);

  const score = rows.filter((r) => r.correct === true).length;
  const duration = Math.max(0, Math.min(7200, Math.round(Number(b.duration) || 0)));
  const att = (await sql`
    INSERT INTO attempts (family_id, kid_id, subject_id, kind, assessment_set_id, total, score, duration_sec)
    VALUES (${kid.family_id}, ${kid.id}, ${subject}, ${kind}, ${setId}, ${rows.length}, ${score}, ${duration}) RETURNING id`) as Row[];
  await sql`
    INSERT INTO answers (attempt_id, question_id, topic_id, skill, level, chosen, text_answer, correct)
    SELECT ${att[0].id}::int, * FROM unnest(
      ${rows.map((r) => r.q.id)}::int[], ${rows.map((r) => r.q.topic_id)}::int[], ${rows.map((r) => r.q.skill)}::text[],
      ${rows.map((r) => r.q.level)}::int[], ${rows.map((r) => r.choice)}::int[], ${rows.map((r) => r.text)}::text[],
      ${rows.map((r) => r.correct)}::bool[])`;

  // Keep the AI's comment with the written answer it was about, so it shows on the home screen and in the report.
  await sql`UPDATE answers a SET feedback = (SELECT m.reply FROM tutor_messages m WHERE m.kid_id = ${kid.id} AND m.question_id = a.question_id
      AND m.kind = 'mark' AND m.reply IS NOT NULL AND m.kid_text = btrim(a.text_answer, ${" \n\r\t"}) AND m.created_at > now() - interval '2 hours'
      ORDER BY m.id DESC LIMIT 1)
    WHERE a.attempt_id = ${att[0].id} AND a.text_answer IS NOT NULL AND a.feedback IS NULL`;

  const changes = await updateProgress(sql, kid, [...new Set(rows.map((r) => r.q.topic_id))], subject);
  await quarantine(sql, rows.map((r) => r.q.id));

  const days = await activeDays(sql, kid);
  return json({
    score,
    total: rows.filter((r) => r.correct !== null).length,
    streak: streakOf(days, todayKL()),
    changes,
    results: kind === "assessment"
      ? rows.map((r) => ({ id: r.q.id, correct: r.correct, key: keyText(r.q), why: r.q.explanation || "" }))
      : [],
  });
}

/** Rung up/down per touched topic (answers since the rung started), mastery, and per-skill level. */
async function updateProgress(sql: Sql, kid: Row, topicIds: number[], subject: string) {
  const prog = (await sql`SELECT topic_id, status, rung, extract(epoch FROM rung_since) * 1000 AS since
    FROM topic_progress WHERE kid_id = ${kid.id} AND topic_id = ANY(${topicIds}::int[])`) as Row[];
  const hist = (await sql`
    SELECT topic_id, level, correct, at FROM (
      SELECT a.topic_id, a.level, a.correct, extract(epoch FROM t.taken_at) * 1000 AS at,
        row_number() OVER (PARTITION BY a.topic_id ORDER BY t.taken_at DESC, a.id DESC) rn
      FROM answers a JOIN attempts t ON t.id = a.attempt_id
      WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND a.correct IS NOT NULL AND a.topic_id = ANY(${topicIds}::int[])) x
    WHERE rn <= 40 ORDER BY topic_id, rn`) as Row[];
  const out: { topic_id: number; from: number; to: number; mastered: boolean }[] = [];
  for (const tid of topicIds) {
    const p = prog.find((x) => x.topic_id === tid) || { topic_id: tid, status: "active", rung: 2, since: 0 };
    const h = hist.filter((x) => x.topic_id === tid);
    const onRung = h.filter((x) => Number(x.at) >= Number(p.since) - 1000).map((x) => x.correct as boolean);
    const rung = nextRung(p.rung, onRung);
    const mastered = p.status === "mastered" || isMastered(h.filter((x) => x.level >= 3).map((x) => x.correct as boolean));
    const status = mastered ? "mastered" : p.status === "locked" ? "locked" : "active";
    if (rung !== p.rung || status !== p.status) {
      await sql`INSERT INTO topic_progress (kid_id, topic_id, status, rung, rung_since)
        VALUES (${kid.id}, ${tid}, ${status}, ${rung}, now())
        ON CONFLICT (kid_id, topic_id) DO UPDATE SET status = EXCLUDED.status, rung = EXCLUDED.rung, updated_at = now(),
          rung_since = CASE WHEN topic_progress.rung <> EXCLUDED.rung THEN now() ELSE topic_progress.rung_since END`;
      out.push({ topic_id: tid, from: p.rung, to: rung, mastered: mastered && p.status !== "mastered" });
    }
  }
  await sql`
    INSERT INTO mastery (kid_id, subject_id, skill, level)
    SELECT ${kid.id}::uuid, ${subject}, t.skill, max(tp.rung) FROM topic_progress tp JOIN topics t ON t.id = tp.topic_id
    WHERE tp.kid_id = ${kid.id} AND t.subject_id = ${subject} GROUP BY t.skill
    ON CONFLICT (kid_id, subject_id, skill) DO UPDATE SET level = EXCLUDED.level, updated_at = now()`;
  const titles = (await sql`SELECT id, title FROM topics WHERE id = ANY(${out.map((o) => o.topic_id)}::int[])`) as Row[];
  return out.map((o) => ({ ...o, title: titles.find((t) => t.id === o.topic_id)?.title || "" }));
}

/** SPEC §9.2: >=4 graded answers and <25% correct -> flagged (wrong key looks exactly like this). */
async function quarantine(sql: Sql, qids: number[]) {
  const st = (await sql`SELECT question_id, count(*)::int n, sum(correct::int)::int ok FROM answers
    WHERE question_id = ANY(${qids}::int[]) AND correct IS NOT NULL GROUP BY question_id`) as Row[];
  const bad = st.filter((s) => shouldQuarantine(s.n, s.ok)).map((s) => s.question_id as number);
  if (bad.length)
    await sql`UPDATE questions SET status = 'flagged', flag_note = 'auto-quarantine: <25% correct after >=4 answers'
      WHERE id = ANY(${bad}::int[]) AND status = 'approved'`;
}

// ================================================================ parent pages

async function parentDashboard(sql: Sql, env: Env, pt: ParentTok): Promise<Response> {
  const fam = pt.fam;
  const [famRow, kids, stats, parents, live, flagged, connector, chats] = await Promise.all([
    sql`SELECT name, tutor_on FROM families WHERE id = ${fam}`,
    sql`SELECT id, name, year, avatar FROM kids WHERE family_id = ${fam} AND NOT archived ORDER BY created_at`,
    sql`SELECT kid_id, taken_at, score, total, kind FROM attempts WHERE family_id = ${fam} ORDER BY taken_at`,
    sql`SELECT email, name FROM parents WHERE family_id = ${fam} ORDER BY created_at`,
    sql`SELECT q.id, q.skill, q.level, q.type, q.stem, q.options, q.answer, q.accepted, q.explanation
        FROM questions q WHERE q.status = 'approved' AND (q.family_id IS NULL OR q.family_id = ${fam}) ORDER BY q.id`,
    sql`SELECT id, skill, stem, flag_note FROM questions WHERE status = 'flagged' AND (family_id IS NULL OR family_id = ${fam}) ORDER BY id DESC LIMIT 20`,
    sql`SELECT created_at, last_used_at FROM mcp_tokens WHERE family_id = ${fam}`,
    sql`SELECT k.name AS kid, q.stem, m.kind, m.kid_text, m.reply, m.flagged, m.flag_note, m.created_at,
          (coalesce(m.input_tokens, 0) + coalesce(m.output_tokens, 0)) AS tokens
        FROM tutor_messages m JOIN kids k ON k.id = m.kid_id JOIN questions q ON q.id = m.question_id
        WHERE m.family_id = ${fam} ORDER BY m.flagged DESC, m.id DESC LIMIT 40`,
  ]) as any[][];
  const week = isoWeek(Date.now());
  const sample = sampleFor(live, fam + week, 5).map((q) => ({ ...q, key: keyText({ ...q, options: q.options ?? [], accepted: q.accepted ?? [] } as Q) }));
  const cards = kids.map((k) => {
    const a = stats.filter((s) => s.kid_id === k.id && s.total > 0).map((s) => ({ ...s, p: Math.round((s.score / s.total) * 100) }));
    const days = [...new Set(a.map((s) => new Date(new Date(s.taken_at).getTime() + 8 * 3600_000).toISOString().slice(0, 10)))];
    const recent = a.slice(-3);
    return {
      ...k,
      sessions: a.length,
      baseline: a[0]?.p ?? null,
      latest: recent.length ? Math.round(recent.reduce((s, x) => s + x.p, 0) / recent.length) : null,
      streak: streakOf(days, todayKL()),
    };
  });
  return html(parentDashboardHtml({ family: famRow[0]?.name || "Family", email: pt.email, kids: cards, parents, sample, week, flagged, avatars: AVATARS, connector: connector[0] || null,
    tutor: { hasKey: !!env.ANTHROPIC_API_KEY, on: !!famRow[0]?.tutor_on, limit: DAILY_LIMIT, chats: chats as any } }));
}

async function kidReport(sql: Sql, kid: Row, subject: string): Promise<Response> {
  const missionRows = (await sql`SELECT id, title, year FROM topics WHERE subject_id = ${subject} AND source IN ('mission','material')
      AND (family_id = ${kid.family_id} OR (family_id IS NULL AND year = ${kid.year})) ORDER BY id DESC`) as Row[];
  const tries = await missionTries(sql, kid, missionRows.map((r) => r.id as number), 50);
  const [attempts, skills, levels, weak, days, topics, subjects, written] = await Promise.all([
    sql`SELECT taken_at, kind, score, total, duration_sec FROM attempts
        WHERE kid_id = ${kid.id} AND family_id = ${kid.family_id} AND subject_id = ${subject} ORDER BY taken_at ASC LIMIT 500`,
    sql`SELECT skill,
          sum((rn <= 10)::int)::int AS n1, sum((rn <= 10 AND correct)::int)::int AS ok1,
          sum((rn > 10)::int)::int AS n2, sum((rn > 10 AND correct)::int)::int AS ok2
        FROM (SELECT a.skill, a.correct, row_number() OVER (PARTITION BY a.skill ORDER BY t.taken_at DESC, a.id DESC) AS rn
              FROM answers a JOIN attempts t ON t.id = a.attempt_id
              WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND t.subject_id = ${subject} AND a.correct IS NOT NULL) x
        WHERE rn <= 20 GROUP BY skill ORDER BY skill`,
    sql`SELECT skill, level FROM mastery WHERE kid_id = ${kid.id} AND subject_id = ${subject}`,
    sql`SELECT q.stem, q.skill, q.type, q.options, q.answer, q.accepted, count(*)::int AS n, sum((NOT a.correct)::int)::int AS wrong
        FROM answers a JOIN attempts t ON t.id = a.attempt_id JOIN questions q ON q.id = a.question_id
        WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND t.subject_id = ${subject} AND a.correct IS NOT NULL
        GROUP BY q.id HAVING sum((NOT a.correct)::int) > 0 ORDER BY wrong DESC, n DESC LIMIT 10`,
    activeDays(sql, kid),
    sql`SELECT t.title, tp.status, tp.rung FROM topic_progress tp JOIN topics t ON t.id = tp.topic_id
        WHERE tp.kid_id = ${kid.id} AND t.subject_id = ${subject} ORDER BY t.year, t.sort`,
    sql`SELECT DISTINCT s.id, s.name FROM attempts a JOIN subjects s ON s.id = a.subject_id
        WHERE a.kid_id = ${kid.id} AND a.family_id = ${kid.family_id} ORDER BY s.id`,
    sql`SELECT q.stem, a.text_answer, a.feedback FROM answers a JOIN attempts t ON t.id = a.attempt_id JOIN questions q ON q.id = a.question_id
        WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND t.subject_id = ${subject} AND q.type = 'write_sentence'
          AND coalesce(a.text_answer, '') <> '' ORDER BY a.id DESC LIMIT 15`,
  ]) as [Row[], Row[], Row[], Row[], string[], Row[], Row[], Row[]];
  return html(kidReportHtml({
    kid: { id: kid.id, name: kid.name, year: kid.year, avatar: kid.avatar },
    subject,
    attempts: attempts.map((a) => ({ ...a, taken_at: new Date(a.taken_at).toISOString() })) as any,
    skills: skills as any,
    levels: Object.fromEntries(levels.map((l) => [l.skill, l.level])),
    weak: weak.map((w) => ({ stem: w.stem, skill: w.skill, n: w.n, wrong: w.wrong, key: keyText({ ...w, options: w.options ?? [], accepted: w.accepted ?? [] } as Q) })),
    streak: streakOf(days, todayKL()),
    topics: topics as any,
    subjects: subjects as any,
    written: written as any,
    missions: missionRows.filter((r) => tries.has(r.id)).map((r) => ({ title: r.title, year: r.year, tries: (tries.get(r.id) ?? []).map((t) => ({ ...t, at: new Date(t.at).toISOString() })) })),
  }));
}

// ================================================================ learning library

const MAX_PHOTOS = 20; // photos or rendered PDF pages per material
const MAX_PHOTO_B64 = 1_500_000;

async function addMaterial(req: Request, sql: Sql, fam: string): Promise<Response> {
  const b = await body<{ subject?: string; year?: number; title?: string; body?: string; files?: { mime?: string; data?: string }[] }>(req);
  const title = String(b?.title || "").trim().slice(0, 120);
  const notes = String(b?.body || "").trim().slice(0, 20000);
  const year = Number(b?.year);
  const files = Array.isArray(b?.files) ? b!.files! : [];
  if (!title || !Number.isInteger(year) || year < 1 || year > 6) return json({ error: "Title and Tahun are required." }, 400);
  if (!notes && !files.length) return json({ error: "Add some notes or at least one photo." }, 400);
  if (files.length > MAX_PHOTOS) return json({ error: `At most ${MAX_PHOTOS} photos or pages per material.` }, 400);
  const ok = files.every((f) => /^image\/(jpeg|png|webp)$/.test(String(f?.mime)) && typeof f.data === "string"
    && f.data.length > 0 && f.data.length <= MAX_PHOTO_B64 && /^[A-Za-z0-9+/]+={0,2}$/.test(f.data));
  if (!ok) return json({ error: "A photo or page is too large or not an image." }, 400);
  const subject = ((await sql`SELECT id FROM subjects WHERE id = ${String(b?.subject || "")}`) as Row[])[0]?.id;
  if (!subject) return json({ error: "Unknown subject." }, 400);
  const id = ((await sql`INSERT INTO materials (family_id, subject_id, year, title, kind, body)
    VALUES (${fam}, ${subject}, ${year}, ${title}, 'upload', ${notes}) RETURNING id`) as Row[])[0].id as number;
  for (const f of files) await sql`INSERT INTO material_files (material_id, family_id, mime, data) VALUES (${id}, ${fam}, ${f.mime}, ${f.data})`;
  return json({ id });
}

async function library(sql: Sql, pt: ParentTok, url: URL): Promise<Response> {
  const fam = pt.fam;
  const [subjects, kids] = (await Promise.all([
    sql`SELECT id, name FROM subjects ORDER BY (id <> 'bm'), id`,
    sql`SELECT year FROM kids WHERE family_id = ${fam} AND NOT archived ORDER BY created_at LIMIT 1`,
  ])) as Row[][];
  const subject = subjects.some((x) => x.id === url.searchParams.get("subject")) ? url.searchParams.get("subject")! : "bm";
  const asked = Number(url.searchParams.get("year"));
  const year = Number.isInteger(asked) && asked >= 1 && asked <= 6 ? asked : Number(kids[0]?.year || 4);
  const [materials, topics, questions, kidRows, assigned, tryRows] = (await Promise.all([
    sql`SELECT m.id, m.title, m.status, m.summary, m.body, m.created_at, count(f.id)::int AS photos
        FROM materials m LEFT JOIN material_files f ON f.material_id = m.id
        WHERE m.family_id = ${fam} AND m.subject_id = ${subject} AND m.year = ${year} GROUP BY m.id ORDER BY m.id DESC LIMIT 50`,
    sql`SELECT id, title, source, family_id FROM topics WHERE subject_id = ${subject} AND year = ${year} AND (family_id IS NULL OR family_id = ${fam}) ORDER BY sort, id`,
    sql`SELECT id, topic_id, type, level, status, stem, options, answer, accepted, (family_id = ${fam}) AS yours FROM questions
        WHERE subject_id = ${subject} AND year = ${year} AND status IN ('approved','flagged') AND (family_id IS NULL OR family_id = ${fam}) ORDER BY id`,
    sql`SELECT id, name, year FROM kids WHERE family_id = ${fam} AND NOT archived ORDER BY created_at`,
    sql`SELECT kid_id, topic_id FROM kid_missions WHERE family_id = ${fam}`,
    sql`SELECT t.kid_id, a.topic_id, extract(epoch FROM t.taken_at) * 1000 AS at, count(*) FILTER (WHERE a.correct IS NOT NULL)::int AS total,
          count(*) FILTER (WHERE a.correct)::int AS score, count(*) FILTER (WHERE a.correct IS NULL)::int AS written
        FROM answers a JOIN attempts t ON t.id = a.attempt_id JOIN topics p ON p.id = a.topic_id
        WHERE t.family_id = ${fam} AND p.subject_id = ${subject} AND p.year = ${year}
        GROUP BY t.kid_id, a.topic_id, a.attempt_id, t.taken_at ORDER BY t.taken_at`,
  ])) as Row[][];
  const triesBy = new Map<string, Map<number, Try[]>>();
  for (const k of kidRows) triesBy.set(k.id, groupTries(tryRows.filter((r) => r.kid_id === k.id) as any, 20));
  return html(libraryHtml({
    subjects: subjects as any, subject, year,
    kids: kidRows.map((k) => ({ id: k.id, name: k.name, year: k.year })),
    materials: materials as any,
    topics: topics.map((t) => ({
      id: t.id, title: t.title, mission: isMission(t), yours: t.family_id === fam,
      assigned: assigned.filter((a) => a.topic_id === t.id).map((a) => a.kid_id as string),
      tries: kidRows.map((k) => ({ kid: k.name as string, tries: triesBy.get(k.id)?.get(t.id) ?? [] })).filter((x) => x.tries.length),
      questions: questions.filter((q) => q.topic_id === t.id).map((q) => ({
        id: q.id, type: q.type, level: q.level, status: q.status, stem: q.stem, yours: !!q.yours,
        key: keyText({ ...q, options: q.options ?? [], accepted: q.accepted ?? [] } as unknown as Q),
      })),
    })),
  }));
}

const csvCell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // no spreadsheet formulas
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
async function exportCsv(sql: Sql, kid: Row, subject: string): Promise<Response> {
  const rows = (await sql`
    SELECT t.taken_at, t.kind, a.question_id, q.stem, a.skill, a.level, a.chosen, a.text_answer, a.correct
    FROM answers a JOIN attempts t ON t.id = a.attempt_id JOIN questions q ON q.id = a.question_id
    WHERE t.kid_id = ${kid.id} AND t.family_id = ${kid.family_id} AND t.subject_id = ${subject} ORDER BY t.taken_at, a.id`) as Row[];
  const csv = ["date,kind,question_id,question,skill,rung,chosen,text_answer,correct"]
    .concat(rows.map((r) => [new Date(r.taken_at).toISOString(), r.kind, r.question_id, r.stem, r.skill, r.level, r.chosen, r.text_answer, r.correct].map(csvCell).join(",")))
    .join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv;charset=utf-8", "content-disposition": `attachment; filename="kidos-${subject}.csv"` } });
}
