// Parent learning library: materials and missions, split by subject and Tahun.
import { esc, head, P_CSS, POST_JS } from "./pages";

export interface LibraryData {
  subjects: { id: string; name: string }[];
  subject: string;
  year: number;
  materials: { id: number; title: string; status: string; summary: string | null; body: string; photos: number }[];
  topics: { id: number; title: string; mission: boolean; questions: { id: number; type: string; level: number; status: string; stem: string; yours: boolean; key: string }[] }[];
}

const CSS = P_CSS + `.pick{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.pick a{padding:6px 12px;border:1px solid var(--rule);border-radius:16px;text-decoration:none;color:inherit}
.pick a.on{background:var(--panel);font-weight:700}.box{background:var(--panel);border-radius:12px;padding:12px;margin:8px 0}
textarea,#title{width:100%;box-sizing:border-box;font:inherit;padding:8px}summary{cursor:pointer;padding:4px 0}form{display:block}form>*{margin:6px 0}`;

export function libraryHtml(d: LibraryData): string {
  const link = (subject: string, year: number) => `/parent/library?subject=${encodeURIComponent(subject)}&year=${year}`;
  const subjectName = d.subjects.find((s) => s.id === d.subject)?.name || d.subject;
  const materials = d.materials.map((m) => `<div class="box"><b>${esc(m.title)}</b> · ${m.status === "done" ? "✅ processed" : "⏳ waiting for Claude"}
<br><small>${m.photos} photo(s)${m.body ? " · notes: " + esc(m.body.slice(0, 120)) + (m.body.length > 120 ? "…" : "") : ""}</small>
${m.summary ? `<br><small>Claude: ${esc(m.summary)}</small>` : ""}<br><button data-post="/api/parent/materials/${m.id}/delete">Delete material</button></div>`).join("");
  const topics = d.topics.filter((t) => t.questions.length).map((t) => `<details class="box"><summary><b>${t.mission ? "🎯" : "🪜"} ${esc(t.title)}</b> · ${t.questions.length} questions</summary>
<table><tr><th>#</th><th>Question</th><th>Key</th></tr>${t.questions.map((q) => `<tr><td>#${q.id}<br><small>rung ${q.level} · ${esc(q.type)}${q.status === "flagged" ? " · 🚩" : ""}</small></td>
<td>${esc(q.stem)}</td><td><b>${esc(q.key || "(Claude gives feedback)")}</b>${q.yours ? `<br><button data-post="/api/parent/questions/${q.id}/retire">Retire</button>` : ""}</td></tr>`).join("")}</table></details>`).join("");
  return head("Kidos – library", "en", CSS) + `<h2>📚 Learning library</h2><small><a href="/parent">← Family</a></small>
<div class="pick">${d.subjects.map((s) => `<a href="${link(s.id, d.year)}"${s.id === d.subject ? ' class="on"' : ""}>${esc(s.name)}</a>`).join("")}</div>
<div class="pick">${[1, 2, 3, 4, 5, 6].map((y) => `<a href="${link(d.subject, y)}"${y === d.year ? ' class="on"' : ""}>Tahun ${y}</a>`).join("")}</div>
<h3>Add material · ${esc(subjectName)} · Tahun ${d.year}</h3>
<form id="mat" class="box"><input id="title" placeholder="Title, e.g. Unit 5 Kata Ganda" maxlength="120" required>
<textarea id="notes" rows="4" maxlength="20000" placeholder="Paste text, or say what he finds hard (optional)"></textarea>
<label>Photos of book pages (up to 6)<br><input id="photos" type="file" accept="image/*" multiple></label>
<button>Save material</button> <span class="err" id="me"></span></form>
<p><small>Then ask your own Claude (see "Connect your Claude" on the family page): <i>"Check Kidos and turn my new materials into missions."</i> Nothing is analysed until you do.</small></p>
<h3>Materials</h3>${materials || "<p>None yet.</p>"}
<h3>Missions and topics</h3>${topics || "<p>No questions for this subject and Tahun yet.</p>"}
${POST_JS}<script>
async function shrink(file){
  const img=await createImageBitmap(file,{imageOrientation:'from-image'});
  const s=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return {mime:'image/jpeg',data:c.toDataURL('image/jpeg',0.72).split(',')[1]};
}
document.getElementById('mat').onsubmit=async e=>{
  e.preventDefault();const E=document.getElementById('me'),B=e.target.querySelector('button'),files=[...document.getElementById('photos').files];
  if(files.length>6){E.textContent='At most 6 photos at a time.';return}
  B.disabled=true;E.textContent='Saving…';
  try{const out=[];for(const f of files){try{out.push(await shrink(f))}catch(x){throw new Error('Could not read '+f.name+'. Use a JPG or PNG photo.')}}
    await post('/api/parent/materials',{subject:${JSON.stringify(d.subject).replace(/</g, "\\u003c")},year:${Number(d.year)},title:document.getElementById('title').value,body:document.getElementById('notes').value,files:out});
    location.reload()}
  catch(x){E.textContent=x.message;B.disabled=false}
};
document.querySelectorAll('button[data-post]').forEach(b=>b.onclick=async()=>{
  if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Tap again to confirm';return}
  b.disabled=true;try{await post(b.dataset.post,{});location.reload()}catch(x){b.textContent=x.message}});
</script></body></html>`;
}
