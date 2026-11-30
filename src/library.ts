// Parent learning library: materials and missions, split by subject and Tahun.
import { esc, head, P_CSS, POST_JS, triesHtml } from "./pages";

export interface LibraryData {
  subjects: { id: string; name: string }[];
  subject: string;
  year: number;
  kids: { id: string; name: string; year: number }[];
  materials: { id: number; title: string; status: string; summary: string | null; body: string; photos: number }[];
  topics: { id: number; title: string; mission: boolean; yours: boolean; assigned: string[];
    tries: { kid: string; tries: { at: number; score: number; total: number; written: number }[] }[]; questions: { id: number; type: string; level: number; status: string; stem: string; yours: boolean; key: string }[] }[];
}

const CSS = P_CSS + `.pick{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pick a{padding:6px 12px;border:1px solid var(--rule);border-radius:16px;text-decoration:none;color:inherit}
.pick a.on{background:var(--panel);font-weight:700}.box{background:var(--panel);border-radius:12px;padding:12px;margin:8px 0}
.tag{display:inline-block;padding:2px 10px;border-radius:12px;background:var(--rule);font-size:.8em;margin-left:6px;white-space:nowrap}
.retag{margin-top:6px;font-size:.9em}.retag select{font:inherit}
textarea,#title{width:100%;box-sizing:border-box;font:inherit;padding:8px}summary{cursor:pointer;padding:4px 0}form{display:block}form>*{margin:6px 0}`;

export function libraryHtml(d: LibraryData): string {
  const link = (subject: string, year: number) => `/parent/library?subject=${encodeURIComponent(subject)}&year=${year}`;
  const subjectName = d.subjects.find((s) => s.id === d.subject)?.name || d.subject;
  const tag = `<span class="tag">${esc(subjectName)} · Tahun ${d.year}</span>`;
  const retag = (kind: string, id: number) => `<div class="retag"><small>Move to:</small> <select class="rs">${d.subjects.map((s) => `<option value="${esc(s.id)}"${s.id === d.subject ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select>
<select class="ry">${[1, 2, 3, 4, 5, 6].map((y) => `<option value="${y}"${y === d.year ? " selected" : ""}>Tahun ${y}</option>`).join("")}</select>
<button data-tag="/api/parent/${kind}/${id}/tag">Retag</button></div>`;
  const materials = d.materials.map((m) => `<div class="box"><b>${esc(m.title)}</b>${tag} · ${m.status === "done" ? "✅ processed" : "⏳ waiting for Claude"}
<br><small>${m.photos} page(s)${m.body ? " · notes: " + esc(m.body.slice(0, 120)) + (m.body.length > 120 ? "…" : "") : ""}</small>
${m.summary ? `<br><small>Claude: ${esc(m.summary)}</small>` : ""}${retag("materials", m.id)}<br><button data-post="/api/parent/materials/${m.id}/delete">Delete material</button></div>`).join("");
  const topics = d.topics.filter((t) => t.questions.length).map((t) => `<details class="box"><summary><b>${t.mission ? "🎯" : "🪜"} ${esc(t.title)}</b>${tag} · ${t.questions.length} questions${t.tries.length ? ` · ${t.tries.reduce((n, k) => n + k.tries.length, 0)} attempts` : ""}</summary>
${t.tries.map((k) => `<p><b>${esc(k.kid)}</b>: ${triesHtml(k.tries)}</p>`).join("")}
${t.mission ? `<p><small>Kids see this mission when they are in Tahun ${d.year}.${d.kids.some((k) => k.year !== d.year) ? " Also show it to:" : ""}</small>
${d.kids.filter((k) => k.year !== d.year).map((k) => `<label><input type="checkbox" data-assign="/api/parent/missions/${t.id}/assign" data-kid="${esc(k.id)}"${t.assigned.includes(k.id) ? " checked" : ""}> ${esc(k.name)} (Tahun ${k.year})</label>`).join(" ")}</p>` : ""}
${t.yours ? retag("topics", t.id) : ""}
<table><tr><th>#</th><th>Question</th><th>Key</th></tr>${t.questions.map((q) => `<tr><td>#${q.id}<br><small>rung ${q.level} · ${esc(q.type)}${q.status === "flagged" ? " · 🚩" : ""}</small></td>
<td>${esc(q.stem)}</td><td><b>${esc(q.key || "(Claude gives feedback)")}</b>${q.yours ? `<br><button data-post="/api/parent/questions/${q.id}/retire">Retire</button>` : ""}</td></tr>`).join("")}</table></details>`).join("");
  return head("Kidos – library", "en", CSS) + `<h2>📚 Learning library</h2><small><a href="/parent">← Family</a></small>
<div class="pick">${d.subjects.map((s) => `<a href="${link(s.id, d.year)}"${s.id === d.subject ? ' class="on"' : ""}>${esc(s.name)}</a>`).join("")}</div>
<div class="pick">${[1, 2, 3, 4, 5, 6].map((y) => `<a href="${link(d.subject, y)}"${y === d.year ? ' class="on"' : ""}>Tahun ${y}</a>`).join("")}</div>
<h3>Add material · ${esc(subjectName)} · Tahun ${d.year}</h3>
<form id="mat" class="box"><input id="title" placeholder="Title, e.g. Unit 5 Kata Ganda" maxlength="120" required>
<textarea id="notes" rows="4" maxlength="20000" placeholder="Paste text, or say what he finds hard (optional)"></textarea>
<label>Photos or PDF of book pages (up to 20 pages per material)<br><input id="photos" type="file" accept="image/*,application/pdf,.pdf" multiple></label>
<label>PDF pages to take (optional, e.g. 12-20)<br><input id="range" inputmode="numeric" placeholder="all" size="10"></label>
<button>Save material</button> <span class="err" id="me"></span></form>
<p><small>Then ask your own Claude (see "Connect your Claude" on the family page): <i>"Check Kidos and turn my new materials into missions."</i> Nothing is analysed until you do.</small></p>
<h3>Materials</h3>${materials || "<p>None yet.</p>"}
<h3>Missions and topics</h3>${topics || "<p>No questions for this subject and Tahun yet.</p>"}
${POST_JS}<script>
const MAX=20,PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/';
const jpeg=(c)=>({mime:'image/jpeg',data:c.toDataURL('image/jpeg',0.72).split(',')[1]});
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);return [c,g]}
async function shrink(file){
  const img=await createImageBitmap(file,{imageOrientation:'from-image'});
  const s=Math.min(1,1400/Math.max(img.width,img.height)),[c,g]=canvas(img.width*s,img.height*s);
  g.drawImage(img,0,0,c.width,c.height);return jpeg(c);
}
// PDFs are turned into page images (plus their text) in this browser, so Claude can read scanned and typed books alike.
async function pdfPages(file,range,room,status){
  const lib=await import(PDFJS+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';
  const doc=await lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
  let from=1,to=doc.numPages;
  if(range){const m=/^\\s*(\\d+)\\s*(?:-\\s*(\\d+))?\\s*$/.exec(range);if(!m)throw new Error('Write pages like 12-20.');from=Number(m[1]);to=Number(m[2]||m[1])}
  if(from<1||to>doc.numPages||from>to)throw new Error(file.name+' has '+doc.numPages+' pages.');
  if(to-from+1>room)throw new Error(file.name+': '+(to-from+1)+' pages chosen, only '+room+' fit. Use the pages box (e.g. 1-'+room+') and save the rest as another material.');
  const images=[];let text='';
  for(let n=from;n<=to;n++){status('Reading page '+n+' of '+file.name+'…');
    const page=await doc.getPage(n),base=page.getViewport({scale:1}),v=page.getViewport({scale:Math.min(2.5,1400/Math.max(base.width,base.height))}),[c,g]=canvas(v.width,v.height);
    // intent 'print' keeps rendering even if the tab is in the background
    await page.render({canvasContext:g,viewport:v,intent:'print'}).promise;
    images.push(jpeg(c));
    const t=(await page.getTextContent()).items.map(x=>x.str).join(' ').replace(/\\s+/g,' ').trim();if(t)text+='\\n[page '+n+'] '+t}
  await doc.destroy();return {images,text};
}
document.getElementById('mat').onsubmit=async e=>{
  e.preventDefault();const E=document.getElementById('me'),B=e.target.querySelector('button'),files=[...document.getElementById('photos').files];
  B.disabled=true;E.textContent='Preparing…';
  try{const out=[];let notes=document.getElementById('notes').value;
    for(const f of files){
      if(out.length>=MAX)throw new Error('At most '+MAX+' pages per material.');
      if(f.type==='application/pdf'||/\\.pdf$/i.test(f.name)){let r;
        try{r=await pdfPages(f,document.getElementById('range').value,MAX-out.length,t=>E.textContent=t)}
        catch(x){throw new Error(x.name==='PasswordException'?f.name+' is password protected.':x.name==='InvalidPDFException'?f.name+' is not a readable PDF.':x.message)}
        out.push(...r.images);if(r.text)notes+='\\n\\nText from '+f.name+':'+r.text}
      else{try{out.push(await shrink(f))}catch(x){throw new Error('Could not read '+f.name+'. Use JPG, PNG or PDF.')}}
    }
    E.textContent='Saving…';
    await post('/api/parent/materials',{subject:${JSON.stringify(d.subject).replace(/</g, "\\u003c")},year:${Number(d.year)},title:document.getElementById('title').value,body:notes.slice(0,20000),files:out});
    location.reload()}
  catch(x){E.textContent=x.message;B.disabled=false}
};
document.querySelectorAll('button[data-tag]').forEach(b=>b.onclick=async()=>{
  const r=b.closest('.retag');b.disabled=true;
  try{await post(b.dataset.tag,{subject:r.querySelector('.rs').value,year:Number(r.querySelector('.ry').value)});location.reload()}catch(x){b.textContent=x.message;b.disabled=false}});
document.querySelectorAll('input[data-assign]').forEach(c=>c.onchange=async()=>{
  c.disabled=true;try{await post(c.dataset.assign,{kid:c.dataset.kid,on:c.checked})}catch(x){c.checked=!c.checked}c.disabled=false});
document.querySelectorAll('button[data-post]').forEach(b=>b.onclick=async()=>{
  if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Tap again to confirm';return}
  b.disabled=true;try{await post(b.dataset.post,{});location.reload()}catch(x){b.textContent=x.message}});
</script></body></html>`;
}
