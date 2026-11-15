import { neon } from "@neondatabase/serverless";
import { QUESTIONS, QUIZ_ID, SKILLS } from "./questions";

interface Env {
  DATABASE_URL: string;
  DASH_KEY: string;
}

const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json" } });
const html = (s: string, status = 200) =>
  new Response(s, { status, headers: { "content-type": "text/html;charset=utf-8" } });
const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === "GET" && url.pathname === "/") return html(QUIZ_HTML);
    if (req.method === "GET" && url.pathname === "/api/questions")
      return json(QUESTIONS.map(({ answer, why, ...q }) => q));
    if (req.method === "POST" && url.pathname === "/api/submit") return submit(req, env);
    if (req.method === "GET" && url.pathname === "/dashboard") return dashboard(url, env);
    return new Response("Not found", { status: 404 });
  },
};

async function submit(req: Request, env: Env): Promise<Response> {
  const body = (await req.json().catch(() => null)) as {
    answers?: Record<string, number>;
    duration?: number;
  } | null;
  if (!body || typeof body.answers !== "object" || body.answers === null) return json({ error: "bad request" }, 400);

  const rows = QUESTIONS.map((q) => {
    const c = body.answers![q.id];
    const chosen = Number.isInteger(c) && c >= 0 && c < q.options.length ? c : -1;
    return { q, chosen, correct: chosen === q.answer };
  });
  const score = rows.filter((r) => r.correct).length;
  const duration = Math.max(0, Math.min(7200, Math.round(Number(body.duration) || 0)));

  const sql = neon(env.DATABASE_URL);
  const att = (await sql`
    INSERT INTO attempts (quiz_id, total, score, duration_sec)
    VALUES (${QUIZ_ID}, ${rows.length}, ${score}, ${duration})
    RETURNING id`) as { id: number }[];
  await sql`
    INSERT INTO answers (attempt_id, question_id, skill, chosen, correct)
    SELECT ${att[0].id}::int, * FROM unnest(
      ${rows.map((r) => r.q.id)}::text[],
      ${rows.map((r) => r.q.skill)}::text[],
      ${rows.map((r) => r.chosen)}::int[],
      ${rows.map((r) => r.correct)}::bool[])`;

  return json({
    score,
    total: rows.length,
    results: rows.map((r) => ({ id: r.q.id, correct: r.correct, answer: r.q.answer, why: r.q.why })),
  });
}

async function dashboard(url: URL, env: Env): Promise<Response> {
  if (!env.DASH_KEY || url.searchParams.get("key") !== env.DASH_KEY) return html("<h3>🔒 Salah kunci</h3>", 401);
  const sql = neon(env.DATABASE_URL);

  const attempts = (await sql`
    SELECT id, taken_at, score, total, duration_sec FROM attempts
    WHERE quiz_id = ${QUIZ_ID} ORDER BY taken_at DESC LIMIT 20`) as any[];
  const skillRows = (await sql`
    SELECT skill, count(*)::int AS n, sum(correct::int)::int AS ok FROM answers
    WHERE attempt_id = (SELECT id FROM attempts WHERE quiz_id = ${QUIZ_ID} ORDER BY taken_at DESC LIMIT 1)
    GROUP BY skill`) as { skill: string; n: number; ok: number }[];
  const missed = (await sql`
    SELECT question_id, sum((NOT correct)::int)::int AS wrong, count(*)::int AS n FROM answers
    GROUP BY question_id HAVING sum((NOT correct)::int) > 0
    ORDER BY wrong DESC, question_id LIMIT 5`) as { question_id: string; wrong: number; n: number }[];

  const bySkill = new Map(skillRows.map((r) => [r.skill, r]));
  const pct = (ok: number, n: number) => (n ? Math.round((ok / n) * 100) : 0);
  const color = (p: number) => (p >= 75 ? "#2e9d5b" : p >= 50 ? "#e0a100" : "#d64545");
  const skillHtml = SKILLS.map((s) => {
    const r = bySkill.get(s);
    const p = r ? pct(r.ok, r.n) : 0;
    return `<div class="row"><b>${esc(s)}</b><div class="bar"><i style="width:${p}%;background:${color(p)}"></i></div><span>${r ? `${r.ok}/${r.n} (${p}%)` : "–"}</span></div>`;
  }).join("");

  const qText = new Map(QUESTIONS.map((q) => [q.id, q.q]));
  const attemptHtml = attempts
    .map(
      (a) =>
        `<tr><td>${esc(new Date(a.taken_at).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur" }))}</td><td>${a.score}/${a.total} (${pct(a.score, a.total)}%)</td><td>${Math.round(a.duration_sec / 60)} min</td></tr>`,
    )
    .join("");
  const missedHtml = missed
    .map((m) => `<li>${esc(qText.get(m.question_id) ?? m.question_id)} <small>(salah ${m.wrong}/${m.n})</small></li>`)
    .join("");

  return html(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Dashboard</title>
<style>body{font-family:system-ui;max-width:640px;margin:16px auto;padding:0 12px;color:#222}
.row{display:grid;grid-template-columns:110px 1fr 90px;gap:8px;align-items:center;margin:6px 0}
.bar{background:#eee;border-radius:6px;height:14px;overflow:hidden}.bar i{display:block;height:100%}
table{width:100%;border-collapse:collapse}td{padding:6px;border-bottom:1px solid #eee}</style>
<h2>📊 Bahasa Malaysia – Darjah 4</h2>
<h3>Percubaan terkini mengikut kemahiran</h3>${skillHtml || "<p>Belum ada data.</p>"}
<h3>Soalan paling banyak salah</h3><ol>${missedHtml || "<li>–</li>"}</ol>
<h3>Sejarah percubaan</h3><table>${attemptHtml || "<tr><td>Belum ada.</td></tr>"}</table>`);
}

const QUIZ_HTML = `<!doctype html><html lang="ms"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Kuiz Bahasa Malaysia</title>
<style>
body{font-family:system-ui,sans-serif;background:#ffeef6;margin:0;color:#3a2340}
main{max-width:560px;margin:0 auto;padding:16px}
.card{background:#fff;border-radius:18px;padding:18px;box-shadow:0 4px 0 #f3b6d4}
.prog{height:10px;background:#f6d3e5;border-radius:6px;overflow:hidden;margin-bottom:12px}
.prog i{display:block;height:100%;background:#ff5fa8;transition:width .3s}
.skill{font-size:12px;font-weight:700;color:#c0287a;text-transform:uppercase}
.passage{background:#f8f3ff;border-left:4px solid #8a6bd1;padding:10px;border-radius:8px;margin:10px 0;font-size:15px;line-height:1.5}
h2{font-size:20px;margin:8px 0 14px}
button{display:block;width:100%;text-align:left;font-size:17px;padding:13px;margin:8px 0;border-radius:12px;border:2px solid #f0b4d3;background:#fff;color:inherit;cursor:pointer}
button:active{background:#ffd9ec}button.skip{border-style:dashed;color:#7a6580;font-size:14px;text-align:center}
.big{font-size:44px;text-align:center;margin:8px 0}
.review{font-size:14px;border-top:1px solid #eee;padding:8px 0}
.ok{color:#2e9d5b}.no{color:#d64545}
</style></head><body><main><div class="card" id="app">Memuatkan…</div></main>
<script>
let Q=[],i=0,ans={},t0=Date.now();
const app=document.getElementById('app');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
async function start(){
  const r=await fetch('/api/questions');Q=await r.json();i=0;ans={};t0=Date.now();show();
}
function show(){
  app.replaceChildren();
  const q=Q[i];
  const p=el('div','prog');const b=el('i');b.style.width=(i/Q.length*100)+'%';p.append(b);
  app.append(p,el('div','skill',q.skill+' · '+(i+1)+'/'+Q.length));
  if(q.passage)app.append(el('div','passage',q.passage));
  app.append(el('h2',null,q.q));
  q.options.forEach((o,k)=>{const bt=el('button',null,'ABCD'[k]+'. '+o);bt.onclick=()=>pick(k);app.append(bt)});
  const s=el('button','skip','🤷 Tak tahu');s.onclick=()=>pick(-1);app.append(s);
}
function pick(k){ans[Q[i].id]=k;i++;i<Q.length?show():finish()}
async function finish(){
  app.replaceChildren(el('p',null,'Menghantar jawapan…'));
  let d;
  try{
    const r=await fetch('/api/submit',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({answers:ans,duration:Math.round((Date.now()-t0)/1000)})});
    d=await r.json();if(!r.ok)throw 0;
  }catch(e){
    app.replaceChildren(el('p',null,'Alamak, gagal hantar. Jangan tutup halaman ini!'));
    const b=el('button',null,'Cuba lagi');b.onclick=finish;app.append(b);return;
  }
  app.replaceChildren();
  app.append(el('div','big',d.score>=d.total*0.75?'🌟':d.score>=d.total*0.5?'👍':'💪'),
    el('h2',null,'Markah: '+d.score+' / '+d.total),
    el('p',null,'Ini cuma ujian asas. Tiada marah, kita cari mana nak naik level! 🎮'));
  d.results.forEach(r=>{
    if(r.correct)return;
    const q=Q.find(x=>x.id===r.id);
    const v=el('div','review');
    v.append(el('div','no','✗ '+q.q),el('div','ok','✓ '+q.options[r.answer]),el('small',null,r.why));
    app.append(v);
  });
  const again=el('button',null,'Main semula');again.onclick=start;app.append(again);
}
start();
</script></body></html>`;
