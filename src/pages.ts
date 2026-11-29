const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function quizHtml(clientId: string): string {
  return QUIZ_TPL.replace('"__CID__"', JSON.stringify(clientId));
}

const QUIZ_TPL = `<!doctype html><html lang="ms"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Kidos</title>
<script src="https://accounts.google.com/gsi/client" async defer></script>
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
button.good{background:#d9f5e3;border-color:#2e9d5b}button.bad{background:#fde0e0;border-color:#d64545}
.big{font-size:44px;text-align:center;margin:8px 0}.streak{font-weight:700}
.lv{font-size:14px;margin:3px 0}.review{font-size:14px;border-top:1px solid #eee;padding:8px 0}
.ok{color:#2e9d5b;margin:8px 0}.no{color:#d64545;margin:8px 0}
</style></head><body><main><div class="card" id="app">Memuatkan…</div></main>
<script>
const CID="__CID__";
const app=document.getElementById('app');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(txt,fn,cls)=>{const b=el('button',cls||null,txt);b.onclick=fn;return b};
let me=null,Q=[],i=0,ans={},kind='practice',t0=0;
async function api(path,body){
  const r=await fetch(path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:undefined);
  let d={};try{d=await r.json()}catch(e){}
  if(r.status===401&&path!=='/api/login'&&path!=='/api/me'){login();throw new Error('auth')}
  if(!r.ok)throw Object.assign(new Error(d.error||'err'),{data:d,status:r.status});
  return d;
}
async function boot(){
  try{me=await api('/api/me')}catch(e){login();return}
  const nx=new URLSearchParams(location.search).get('next');
  if(nx==='/parent'&&me.role==='parent'){location.href='/parent';return}
  home();
}
function login(msg){
  app.replaceChildren(el('h2',null,'Hai! Jom belajar 🎮'),el('p',null,'Log masuk dengan akaun Google kamu.'));
  const box=el('div');app.append(box);
  if(msg)app.append(el('p','no',msg));
  const t=setInterval(()=>{if(window.google&&google.accounts&&google.accounts.id){clearInterval(t);
    google.accounts.id.initialize({client_id:CID,callback:onCred});
    google.accounts.id.renderButton(box,{theme:'filled_blue',size:'large',text:'signin_with'});}},200);
}
async function onCred(r){
  try{await api('/api/login',{credential:r.credential});boot()}
  catch(e){login(e.status===403?'Akaun ini belum dibenarkan. Minta ibu bapa tambah.':'Gagal log masuk. Cuba lagi.')}
}
async function home(){
  app.replaceChildren(el('p',null,'Memuatkan…'));
  const h=await api('/api/home');
  app.replaceChildren(el('h2',null,'Hai! Sedia untuk misi hari ini? 🚀'));
  app.append(el('p','streak','🔥 '+h.streak+' hari berturut-turut'));
  h.skills.forEach(s=>app.append(el('div','lv',s.skill+': Tahap '+s.level+'/3 '+'⭐'.repeat(s.level))));
  app.append(btn('▶ Latihan hari ini (10 soalan)',()=>start('practice')));
  app.append(btn(h.canAssess?'📝 Ujian bulanan (20 soalan)':'📝 Ujian bulanan (belum masanya)',()=>start('assessment'),h.canAssess?null:'skip'));
  if(me.role==='parent')app.append(btn('📊 Laporan ibu bapa',()=>{location.href='/parent'},'skip'));
  app.append(btn('Log keluar',async()=>{await fetch('/api/logout',{method:'POST'});login()},'skip'));
}
async function start(k){
  kind=k;
  try{Q=(await api('/api/session?kind='+k)).questions}
  catch(e){app.append(el('p','no',e.status===429?'Ujian bulanan sudah diambil baru-baru ini. Cuba lagi nanti.':'Alamak, ada masalah. Cuba lagi.'));return}
  i=0;ans={};t0=Date.now();show();
}
function show(){
  app.replaceChildren();
  const q=Q[i];
  const p=el('div','prog');const b=el('i');b.style.width=(i/Q.length*100)+'%';p.append(b);
  app.append(p,el('div','skill',q.skill+' · '+(i+1)+'/'+Q.length));
  if(q.passage)app.append(el('div','passage',q.passage));
  app.append(el('h2',null,q.q));
  const box=el('div');app.append(box);
  q.options.forEach((o,k)=>box.append(btn('ABCD'[k]+'. '+o,()=>pick(k,box))));
  box.append(btn('🤷 Tak tahu',()=>pick(-1,box),'skip'));
}
async function pick(k,box){
  const q=Q[i];ans[q.id]=k;
  if(kind!=='practice'){next();return}
  box.querySelectorAll('button').forEach(b=>b.disabled=true);
  let r;try{r=await api('/api/check',{id:q.id,choice:k})}catch(e){next();return}
  const bs=box.querySelectorAll('button');
  if(bs[r.answer])bs[r.answer].classList.add('good');
  if(k>=0&&!r.correct&&bs[k])bs[k].classList.add('bad');
  app.append(el('div',r.correct?'ok':'no',(r.correct?'✓ Betul! ':'✗ Jawapan: '+q.options[r.answer]+'. ')+r.why));
  app.append(btn(i+1<Q.length?'Seterusnya ➜':'Selesai ✅',next));
}
function next(){i++;i<Q.length?show():finish()}
async function finish(){
  app.replaceChildren(el('p',null,'Menghantar jawapan…'));
  let d;
  try{d=await api('/api/submit',{kind:kind,ids:Q.map(q=>q.id),answers:ans,duration:Math.round((Date.now()-t0)/1000)})}
  catch(e){app.replaceChildren(el('p',null,'Alamak, gagal hantar. Jangan tutup halaman ini!'),btn('Cuba lagi',finish));return}
  const pc=d.score/d.total;
  app.replaceChildren(el('div','big',pc>=.8?'🌟':pc>=.5?'👍':'💪'),el('h2',null,'Markah: '+d.score+' / '+d.total),
    el('p',null,pc>=.8?'Hebat! Kamu macam Optimus Prime — pemimpin sejati! 🚗🤖':pc>=.5?'Bagus! Kirby pun mula kecil sebelum jadi hebat. Sedut lagi ilmu! 🌸':'Tak apa! Dalam Terraria pun kena gali dulu baru jumpa harta karun. Esok kita gali lagi ⛏️'));
  app.append(el('p','streak','🔥 '+d.streak+' hari berturut-turut'));
  d.skills.forEach(s=>app.append(el('div','lv',s.skill+': '+s.ok+'/'+s.n+(s.up?' ⬆ naik tahap!':s.down?' ⬇ kita ulang asas dulu':''))));
  if(kind==='assessment')d.results.filter(r=>!r.correct).forEach(r=>{
    const q=Q.find(x=>x.id===r.id);const v=el('div','review');
    v.append(el('div','no','✗ '+q.q),el('div','ok','✓ '+q.options[r.answer]),el('small',null,r.why));app.append(v)});
  app.append(btn('Balik',home));
}
boot();
</script></body></html>`;

// ------------------------------------------------------------------ parent report

export interface ParentData {
  kidEmail: string;
  attempts: { taken_at: string; kind: string; score: number; total: number; duration_sec: number }[]; // oldest first
  skills: { skill: string; n1: number; ok1: number; n2: number; ok2: number }[];
  levels: Record<string, number>;
  weak: { question_id: string; n: number; wrong: number; last_wrong: string | null }[];
  qInfo: Record<string, { q: string; correct: string; skill: string }>;
  skillOrder: readonly string[];
  streak: number;
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const col = (p: number) => (p >= 75 ? "#2e9d5b" : p >= 50 ? "#e0a100" : "#d64545");
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short" });

export function parentHtml(d: ParentData): string {
  const A = d.attempts.map((a) => ({ ...a, p: pct(a.score, a.total) }));
  const first = A[0];
  const recent = A.slice(-3);
  const recentAvg = recent.length ? Math.round(recent.reduce((s, a) => s + a.p, 0) / recent.length) : 0;
  const delta = first ? recentAvg - first.p : 0;
  const goalDate = first ? new Date(Date.parse(first.taken_at) + 90 * 864e5).toLocaleDateString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium" }) : "-";
  const goalPct = first ? Math.min(100, first.p + 15) : 0;
  const mins = Math.round(A.reduce((s, a) => s + a.duration_sec, 0) / 60);
  const days14 = new Set(A.filter((a) => Date.now() - Date.parse(a.taken_at) < 14 * 864e5).map((a) => a.taken_at.slice(0, 10))).size;

  const pts = A.slice(-30).map((a, i, arr) => `${arr.length > 1 ? (i / (arr.length - 1)) * 300 : 150},${60 - a.p * 0.56}`).join(" ");
  const spark = A.length ? `<svg viewBox="0 0 300 62" width="100%" height="62"><polyline fill="none" stroke="#c0287a" stroke-width="2" points="${pts}"/></svg>` : "";

  const sk = d.skillOrder.map((s) => {
    const r = d.skills.find((x) => x.skill === s);
    const p1 = r ? pct(r.ok1, r.n1) : 0;
    const trend = r && r.n2 >= 3 ? p1 - pct(r.ok2, r.n2) : null;
    return { s, r, p1, trend, level: d.levels[s] ?? 1 };
  });
  const focus = sk.filter((x) => x.r && x.r.n1 >= 3).sort((a, b) => a.p1 - b.p1).slice(0, 2).map((x) => x.s);

  const skHtml = sk
    .map(
      (x) =>
        `<tr><td><b>${esc(x.s)}</b></td><td>L${x.level}</td><td><div class="bar"><i style="width:${x.p1}%;background:${col(x.p1)}"></i></div></td><td>${x.r ? `${x.r.ok1}/${x.r.n1} (${x.p1}%)` : "–"}</td><td>${x.trend === null ? "–" : x.trend > 0 ? `▲ +${x.trend}` : x.trend < 0 ? `▼ ${x.trend}` : "＝"}</td></tr>`,
    )
    .join("");
  const weakHtml = d.weak
    .map((w) => {
      const i = d.qInfo[w.question_id];
      return `<li>${esc(i?.q ?? w.question_id)} <small>[${esc(i?.skill ?? "")}] salah ${w.wrong}/${w.n}${i ? ` · jawapan: ${esc(i.correct)}` : ""}</small></li>`;
    })
    .join("");
  const asm = A.filter((a) => a.kind === "assessment")
    .map((a) => `<tr><td>${esc(fmt(a.taken_at))}</td><td>${a.score}/${a.total}</td><td>${a.p}%</td></tr>`)
    .join("");
  const recentRows = [...A].reverse().slice(0, 20)
    .map((a) => `<tr><td>${esc(fmt(a.taken_at))}</td><td>${a.kind === "assessment" ? "Ujian" : "Latihan"}</td><td>${a.score}/${a.total} (${a.p}%)</td><td>${Math.round(a.duration_sec / 60)} min</td></tr>`)
    .join("");

  return `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Parent report</title>
<style>body{font-family:system-ui;max-width:720px;margin:16px auto;padding:0 12px;color:#222}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.c{background:#f7f2f5;border-radius:12px;padding:10px}
.c b{display:block;font-size:22px}table{width:100%;border-collapse:collapse}td{padding:6px;border-bottom:1px solid #eee;font-size:14px}
.bar{background:#eee;border-radius:6px;height:12px;overflow:hidden;min-width:80px}.bar i{display:block;height:100%}h3{margin-top:22px}small{color:#666}</style>
<h2>📊 Bahasa Malaysia · Darjah 4</h2><small>${esc(d.kidEmail)} · <a href="/">Back to app</a> · <a href="/parent/export.csv">Download CSV</a></small>
${A.length ? "" : "<p>No attempts yet. Have him sign in and finish the first practice.</p>"}
<div class="cards">
<div class="c">Baseline<b>${first ? first.p + "%" : "–"}</b></div>
<div class="c">Latest (avg of last 3)<b>${A.length ? recentAvg + "%" : "–"}</b></div>
<div class="c">Change<b style="color:${delta >= 0 ? "#2e9d5b" : "#d64545"}">${A.length ? (delta >= 0 ? "+" : "") + delta : "–"} pts</b></div>
<div class="c">3-month goal<b>${first ? goalPct + "%" : "–"}</b><small>by ${esc(goalDate)}</small></div>
<div class="c">Streak<b>🔥 ${d.streak}</b><small>${days14} active days in last 14</small></div>
<div class="c">Total practice<b>${mins} min</b><small>${A.length} sessions</small></div></div>
${spark}
${focus.length ? `<h3>Focus this week</h3><p>The app is now drawing most questions from: <b>${focus.map(esc).join(" and ")}</b>.</p>` : ""}
<h3>Skills (last 10 answers each, L = current difficulty 1-3)</h3>
<table><tr><td></td><td>Level</td><td></td><td>Accuracy</td><td>vs previous 10</td></tr>${skHtml}</table>
<h3>Most-missed questions</h3><ol>${weakHtml || "<li>–</li>"}</ol>
<h3>Monthly assessments</h3><table>${asm || "<tr><td>None yet. He can start one from the home screen (every 3 weeks at most).</td></tr>"}</table>
<h3>Recent sessions</h3><table>${recentRows || "<tr><td>–</td></tr>"}</table>`;
}
