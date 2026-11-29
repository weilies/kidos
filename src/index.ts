import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { QUESTIONS, SKILLS, SUBJECT, type Question, type Skill } from "./questions";
import { pickSession, nextLevel, streakOf, type LastSeen, type SkillStat } from "./engine";
import { clearCookie, makeCookie, readSession, roleFor, verifyGoogle, type Session } from "./auth";
import { parentHtml, quizHtml } from "./pages";

export interface Env {
  DATABASE_URL: string;
  GOOGLE_CLIENT_ID: string;
  KID_EMAIL: string;
  PARENT_EMAIL: string;
  SESSION_SECRET: string;
}
type Sql = NeonQueryFunction<false, false>;

const BY_ID = new Map(QUESTIONS.map((x) => [x.id, x]));
const CORE = QUESTIONS.filter((x) => x.core);
const ASSESS_GAP_DAYS = 21;

const json = (d: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", ...headers } });
const html = (s: string, status = 200) => new Response(s, { status, headers: { "content-type": "text/html;charset=utf-8" } });
const publicQ = ({ answer, why, core, ...rest }: Question) => rest;
const todayKL = () => new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);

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

async function route(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const p = url.pathname;
  const m = req.method;

  if (m === "GET" && p === "/") return html(quizHtml(env.GOOGLE_CLIENT_ID));

  if (m === "POST" && p === "/api/login") {
    const b = (await req.json().catch(() => null)) as { credential?: string } | null;
    const g = await verifyGoogle(String(b?.credential || ""), env.GOOGLE_CLIENT_ID);
    if (!g) return json({ error: "token" }, 401);
    const role = roleFor(g.email, env);
    if (!role) return json({ error: "not_allowed" }, 403);
    const s: Session = { email: g.email.toLowerCase(), role, exp: Date.now() + 30 * 864e5 };
    return json({ role, email: s.email }, 200, { "set-cookie": await makeCookie(s, env.SESSION_SECRET) });
  }
  if (m === "POST" && p === "/api/logout") return json({ ok: true }, 200, { "set-cookie": clearCookie() });

  const s = await readSession(req, env.SESSION_SECRET);

  if (p === "/parent" || p === "/parent/export.csv") {
    if (!s) return Response.redirect(url.origin + "/?next=/parent", 302);
    if (s.role !== "parent") return html("<h3>Parents only</h3>", 403);
    return p === "/parent" ? parentPage(env) : exportCsv(env);
  }

  if (!p.startsWith("/api/")) return new Response("Not found", { status: 404 });
  if (!s) return json({ error: "auth" }, 401);
  if (m === "GET" && p === "/api/me") return json({ email: s.email, role: s.role });

  const sql = neon(env.DATABASE_URL);

  if (m === "GET" && p === "/api/home") {
    const [levels, days, asm] = await Promise.all([getLevels(sql, s.email), getDays(sql, s.email), lastAssessment(sql, s.email)]);
    return json({
      streak: streakOf(days, todayKL()),
      skills: SKILLS.map((k) => ({ skill: k, level: levels.get(k) ?? 1 })),
      canAssess: !asm || Date.now() - asm > ASSESS_GAP_DAYS * 864e5,
    });
  }

  if (m === "GET" && p === "/api/session") {
    if (url.searchParams.get("kind") === "assessment") {
      const asm = await lastAssessment(sql, s.email);
      if (asm && Date.now() - asm < ASSESS_GAP_DAYS * 864e5) return json({ error: "too_soon" }, 429);
      return json({ kind: "assessment", questions: [...CORE].sort(() => Math.random() - 0.5).map(publicQ) });
    }
    const [levels, stats, last] = await Promise.all([getLevels(sql, s.email), getStats(sql, s.email), getLast(sql, s.email)]);
    return json({ kind: "practice", questions: pickSession(QUESTIONS, stats, levels, last, Date.now()).map(publicQ) });
  }

  if (m === "POST" && p === "/api/check") {
    const b = (await req.json().catch(() => null)) as { id?: string; choice?: number } | null;
    const q = BY_ID.get(String(b?.id));
    if (!q) return json({ error: "bad" }, 400);
    return json({ correct: b?.choice === q.answer, answer: q.answer, why: q.why });
  }

  if (m === "POST" && p === "/api/submit") return submit(req, env, sql, s);
  return json({ error: "not_found" }, 404);
}

// ---------------------------------------------------------------- data access

async function getLevels(sql: Sql, email: string) {
  const rows = (await sql`SELECT skill, level FROM skill_state WHERE user_email = ${email}`) as any[];
  return new Map<Skill, number>(rows.map((r) => [r.skill as Skill, Number(r.level)]));
}
async function getStats(sql: Sql, email: string) {
  const rows = (await sql`
    SELECT skill, count(*)::int AS n, sum(correct::int)::int AS ok FROM (
      SELECT a.skill, a.correct, row_number() OVER (PARTITION BY a.skill ORDER BY t.taken_at DESC, a.id DESC) AS rn
      FROM answers a JOIN attempts t ON t.id = a.attempt_id
      WHERE t.user_email = ${email} AND t.quiz_id = ${SUBJECT}) x
    WHERE rn <= 10 GROUP BY skill`) as any[];
  return new Map<Skill, SkillStat>(rows.map((r) => [r.skill as Skill, { n: r.n, ok: r.ok }]));
}
async function getLast(sql: Sql, email: string) {
  const rows = (await sql`
    SELECT DISTINCT ON (a.question_id) a.question_id, a.correct, extract(epoch FROM t.taken_at) * 1000 AS at
    FROM answers a JOIN attempts t ON t.id = a.attempt_id
    WHERE t.user_email = ${email} AND t.quiz_id = ${SUBJECT}
    ORDER BY a.question_id, t.taken_at DESC, a.id DESC`) as any[];
  return new Map<string, LastSeen>(rows.map((r) => [r.question_id, { correct: r.correct, at: Number(r.at) }]));
}
async function getDays(sql: Sql, email: string) {
  const rows = (await sql`
    SELECT DISTINCT (taken_at AT TIME ZONE 'Asia/Kuala_Lumpur')::date::text AS d
    FROM attempts WHERE user_email = ${email} ORDER BY d DESC LIMIT 60`) as any[];
  return rows.map((r) => r.d as string);
}
async function lastAssessment(sql: Sql, email: string) {
  const rows = (await sql`
    SELECT extract(epoch FROM max(taken_at)) * 1000 AS at FROM attempts
    WHERE user_email = ${email} AND kind = 'assessment' AND quiz_id = ${SUBJECT}`) as any[];
  return rows[0]?.at ? Number(rows[0].at) : null;
}

// ---------------------------------------------------------------- submit

async function submit(req: Request, env: Env, sql: Sql, s: Session): Promise<Response> {
  const b = (await req.json().catch(() => null)) as {
    kind?: string; ids?: string[]; answers?: Record<string, number>; duration?: number;
  } | null;
  if (!b || typeof b.answers !== "object" || b.answers === null) return json({ error: "bad" }, 400);

  const kind = b.kind === "assessment" ? "assessment" : "practice";
  const ids = kind === "assessment" ? CORE.map((x) => x.id) : [...new Set(Array.isArray(b.ids) ? b.ids : [])].slice(0, 20);
  const rows = ids
    .map((id) => BY_ID.get(String(id)))
    .filter((x): x is Question => !!x)
    .map((x) => {
      const c = b.answers![x.id];
      const chosen = Number.isInteger(c) && c >= 0 && c < x.options.length ? c : -1;
      return { x, chosen, correct: chosen === x.answer };
    });
  if (!rows.length) return json({ error: "bad" }, 400);

  const score = rows.filter((r) => r.correct).length;
  const duration = Math.max(0, Math.min(7200, Math.round(Number(b.duration) || 0)));

  const att = (await sql`
    INSERT INTO attempts (quiz_id, kind, user_email, total, score, duration_sec)
    VALUES (${SUBJECT}, ${kind}, ${s.email}, ${rows.length}, ${score}, ${duration}) RETURNING id`) as { id: number }[];
  await sql`
    INSERT INTO answers (attempt_id, question_id, skill, level, chosen, correct)
    SELECT ${att[0].id}::int, * FROM unnest(
      ${rows.map((r) => r.x.id)}::text[], ${rows.map((r) => r.x.skill)}::text[], ${rows.map((r) => r.x.level)}::int[],
      ${rows.map((r) => r.chosen)}::int[], ${rows.map((r) => r.correct)}::bool[])`;

  // adapt difficulty per skill
  const levels = await getLevels(sql, s.email);
  const skills = SKILLS.map((k) => {
    const mine = rows.filter((r) => r.x.skill === k);
    const ok = mine.filter((r) => r.correct).length;
    const cur = levels.get(k) ?? 1;
    const nl = nextLevel(cur, mine.length, ok);
    return { skill: k, n: mine.length, ok, level: nl, up: nl > cur, down: nl < cur, changed: mine.length > 0 && !levels.has(k) || nl !== cur };
  }).filter((x) => x.n > 0);
  await Promise.all(
    skills.filter((x) => x.changed).map((x) => sql`
      INSERT INTO skill_state (user_email, skill, level) VALUES (${s.email}, ${x.skill}, ${x.level})
      ON CONFLICT (user_email, skill) DO UPDATE SET level = EXCLUDED.level, updated_at = now()`),
  );

  const days = await getDays(sql, s.email);
  return json({
    score,
    total: rows.length,
    streak: streakOf(days, todayKL()),
    skills: skills.map(({ skill, n, ok, up, down }) => ({ skill, n, ok, up, down })),
    results: rows.map((r) => ({ id: r.x.id, correct: r.correct, answer: r.x.answer, why: r.x.why })),
  });
}

// ---------------------------------------------------------------- parent report

async function parentPage(env: Env): Promise<Response> {
  const kid = (env.KID_EMAIL || "").split(",")[0].trim().toLowerCase();
  if (!kid) return html("<h3>KID_EMAIL is not set.</h3>", 500);
  const sql = neon(env.DATABASE_URL);

  const [attempts, skills, levels, weak, days] = await Promise.all([
    sql`SELECT taken_at, kind, score, total, duration_sec FROM attempts
        WHERE user_email = ${kid} AND quiz_id = ${SUBJECT} ORDER BY taken_at ASC LIMIT 400`,
    sql`SELECT skill,
          sum((rn <= 10)::int)::int AS n1, sum((rn <= 10 AND correct)::int)::int AS ok1,
          sum((rn > 10)::int)::int AS n2, sum((rn > 10 AND correct)::int)::int AS ok2
        FROM (SELECT a.skill, a.correct,
                row_number() OVER (PARTITION BY a.skill ORDER BY t.taken_at DESC, a.id DESC) AS rn
              FROM answers a JOIN attempts t ON t.id = a.attempt_id
              WHERE t.user_email = ${kid} AND t.quiz_id = ${SUBJECT}) x
        WHERE rn <= 20 GROUP BY skill`,
    getLevels(sql, kid),
    sql`SELECT a.question_id, count(*)::int AS n, sum((NOT a.correct)::int)::int AS wrong,
          max(t.taken_at) FILTER (WHERE NOT a.correct) AS last_wrong
        FROM answers a JOIN attempts t ON t.id = a.attempt_id
        WHERE t.user_email = ${kid} AND t.quiz_id = ${SUBJECT}
        GROUP BY a.question_id HAVING sum((NOT a.correct)::int) > 0
        ORDER BY wrong DESC, last_wrong DESC LIMIT 8`,
    getDays(sql, kid),
  ]);

  const qInfo: Record<string, { q: string; correct: string; skill: string }> = {};
  for (const x of QUESTIONS) qInfo[x.id] = { q: x.q, correct: x.options[x.answer], skill: x.skill };

  return html(
    parentHtml({
      kidEmail: kid,
      attempts: (attempts as any[]).map((a) => ({ ...a, taken_at: new Date(a.taken_at).toISOString() })),
      skills: skills as any[],
      levels: Object.fromEntries(levels),
      weak: (weak as any[]).map((w) => ({ ...w, last_wrong: w.last_wrong ? new Date(w.last_wrong).toISOString() : null })),
      qInfo,
      skillOrder: SKILLS,
      streak: streakOf(days, todayKL()),
    }),
  );
}

async function exportCsv(env: Env): Promise<Response> {
  const kid = (env.KID_EMAIL || "").split(",")[0].trim().toLowerCase();
  const sql = neon(env.DATABASE_URL);
  const rows = (await sql`
    SELECT t.taken_at, t.kind, a.question_id, a.skill, a.level, a.chosen, a.correct
    FROM answers a JOIN attempts t ON t.id = a.attempt_id
    WHERE t.user_email = ${kid} AND t.quiz_id = ${SUBJECT} ORDER BY t.taken_at, a.id`) as any[];
  const csv = ["date,kind,question_id,skill,level,chosen,correct"]
    .concat(rows.map((r) => [new Date(r.taken_at).toISOString(), r.kind, r.question_id, r.skill, r.level, r.chosen, r.correct].join(",")))
    .join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv", "content-disposition": 'attachment; filename="kidos-answers.csv"' } });
}
