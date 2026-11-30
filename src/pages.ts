export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Colours are variables so both themes share one stylesheet. Follows the device setting until the toggle is used.
const LIGHT = `color-scheme:light;--bg:#ffeef6;--fg:#3a2340;--card:#fff;--shadow:#f3b6d4;--line:#f0b4d3;--rule:#eee;--track:#f6d3e5;
--accent:#ff5fa8;--strong:#c0287a;--soft:#f8f3ff;--soft-line:#8a6bd1;--active:#ffd9ec;--muted:#7a6580;
--good:#2e9d5b;--good-bg:#d9f5e3;--bad:#c62828;--bad-bg:#fde0e0;--page:#fff;--text:#222;--panel:#f7f2f5;--link:#1a56c4`;
const DARK = `color-scheme:dark;--bg:#1a1220;--fg:#f3e8f4;--card:#261a30;--shadow:#4a2a4a;--line:#6b3f63;--rule:#3d2e48;--track:#3d2a44;
--accent:#ff5fa8;--strong:#ff8cc4;--soft:#2f2342;--soft-line:#a98ff0;--active:#46264a;--muted:#b9a3bf;
--good:#62d792;--good-bg:#16402a;--bad:#ff8a8a;--bad-bg:#4a1f24;--page:#151218;--text:#ececf0;--panel:#241f29;--link:#8ab4ff`;
const THEME_CSS = `:root{${LIGHT}}@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${DARK}}}:root[data-theme=dark]{${DARK}}
a{color:var(--link)}.tt{display:flex;justify-content:flex-end;max-width:760px;margin:0 auto;padding:8px 12px 0}
.tt button{display:inline-block;width:auto;margin:0;padding:4px 10px;font-size:16px;border-radius:20px;border:1px solid var(--rule);background:transparent;color:inherit;cursor:pointer}`;
const THEME_EARLY = `<script>try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch(e){}
function flipTheme(){var d=document.documentElement,dark=d.dataset.theme?d.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches,n=dark?'light':'dark';
d.dataset.theme=n;try{localStorage.setItem('theme',n)}catch(e){}}</script>`;
const THEME_BTN = `<div class="tt"><button type="button" onclick="flipTheme()" title="Light / dark" aria-label="Light or dark theme">🌓</button></div>`;

export const head = (title: string, lang: string, css: string) =>
  `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${css}${THEME_CSS}</style>${THEME_EARLY}</head><body>${THEME_BTN}`;

export const notFoundHtml = () => head("Not found", "en", "body{font-family:system-ui;padding:24px;background:var(--page);color:var(--text)}") + `<h3>Not found</h3><a href="/">Home</a></body></html>`;

// ================================================================ kid app (Malay)
// All dynamic text is set via textContent in the client script; nothing user-supplied is put into innerHTML.

const KID_CSS = `body{font-family:system-ui,sans-serif;background:var(--bg);margin:0;color:var(--fg)}
main{max-width:560px;margin:0 auto;padding:16px}.card{background:var(--card);border-radius:18px;padding:18px;box-shadow:0 4px 0 var(--shadow)}
.prog{height:10px;background:var(--track);border-radius:6px;overflow:hidden;margin-bottom:12px}.prog i{display:block;height:100%;background:var(--accent);transition:width .3s}
.skill{font-size:12px;font-weight:700;color:var(--strong);text-transform:uppercase;display:flex;justify-content:space-between}
.passage,.lesson{background:var(--soft);border-left:4px solid var(--soft-line);padding:10px;border-radius:8px;margin:10px 0;font-size:15px;line-height:1.5;white-space:pre-wrap}
h2{font-size:20px;margin:8px 0 14px}
button{display:block;width:100%;text-align:left;font-size:17px;padding:13px;margin:8px 0;border-radius:12px;border:2px solid var(--line);background:var(--card);color:inherit;cursor:pointer}
button:active{background:var(--active)}button.skip{border-style:dashed;color:var(--muted);font-size:14px;text-align:center}
button.good{background:var(--good-bg);border-color:var(--good)}button.bad{background:var(--bad-bg);border-color:var(--bad)}
button.flag{display:inline;width:auto;font-size:13px;padding:2px 8px;margin:0;border:1px solid var(--rule)}
.tiles button,.pinpad button{display:inline-block;width:auto;margin:4px;text-align:center}
.pinpad button{width:30%;font-size:24px}.dots{font-size:30px;text-align:center;letter-spacing:8px;min-height:40px}
.profile{text-align:center;font-size:20px}.profile span{font-size:40px;display:block}
input,textarea{width:100%;box-sizing:border-box;font-size:18px;padding:12px;border-radius:12px;border:2px solid var(--line);background:var(--card);color:inherit}
.big{font-size:44px;text-align:center;margin:8px 0}.streak{font-weight:700}.lv{font-size:14px;margin:3px 0}
.review{font-size:14px;border-top:1px solid var(--rule);padding:8px 0}.ok{color:var(--good);margin:8px 0}.no{color:var(--bad);margin:8px 0}.hint{color:var(--soft-line);margin:8px 0}
button.center{text-align:center}.speed button{font-size:13px;padding:6px 9px;margin:2px}
.line{border:2px solid var(--line);border-radius:12px;padding:10px;margin:8px 0}.line .src{font-size:18px;line-height:1.5;cursor:pointer}
.line .tr{font-size:20px;line-height:1.6;color:var(--strong)}.line button{font-size:15px;padding:8px 12px;margin:6px 6px 0 0;display:inline-block;width:auto}.chat{background:var(--soft);border-radius:12px;padding:10px;margin:10px 0}
.me{text-align:right;color:var(--muted);margin:6px 0}.bot{white-space:pre-wrap;margin:6px 0;line-height:1.5}.note{font-size:12px;color:var(--muted)}button.on{background:var(--active);border-color:var(--accent);font-weight:700}
.tiles.subjects button{font-size:14px;padding:8px 12px}h3{font-size:16px;margin:16px 0 4px}`;

export const kidAppHtml = () => head("Kidos", "ms", KID_CSS) + `<main><div class="card" id="app">Memuatkan…</div></main><script>
const app=document.getElementById('app');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const btn=(txt,fn,cls)=>{const b=el('button',cls||null,txt);b.onclick=fn;return b};
let tutorLive=false,SUBJ='bm',LANG='ms',Q=[],i=0,ans={},kind='practice',setId=null,t0=0;
try{SUBJ=localStorage.getItem('kidos-subject')||'bm'}catch(e){}
async function api(path,body){
  const r=await fetch(path,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:undefined);
  let d={};try{d=await r.json()}catch(e){}
  if(!r.ok)throw Object.assign(new Error(d.error||'err'),{data:d,status:r.status});
  return d;
}
const NAMEKEY='kidos-name';
const recall=()=>{try{return localStorage.getItem(NAMEKEY)||''}catch(e){return ''}};
const remember=n=>{try{n?localStorage.setItem(NAMEKEY,n):localStorage.removeItem(NAMEKEY)}catch(e){}};
// Read aloud with the device's own voice (free, nothing leaves the app). For Malay, Indonesian is the closest fallback.
const synth=window.speechSynthesis;if(synth)synth.getVoices();
const hush=()=>{if(synth)synth.cancel()};
const VOICE={ms:['ms-MY',/^ms([-_]|$)/i,/^id([-_]|$)/i,' tempat kosong ','Bahasa Melayu'],en:['en-GB',/^en([-_]|$)/i,null,' blank ','English'],
  zh:['zh-CN',/^(zh|cmn)[-_](CN|Hans)/i,/^(zh|cmn)([-_]TW|$)/i,' 空格 ','中文 (普通话)']}; // Mandarin, not the Cantonese voices
const SPEEDS=[['🐢',0.6],['Perlahan',0.75],['Biasa',0.9],['🐇 Laju',1.1]];
let RATE=0.9;try{RATE=Number(localStorage.getItem('kidos-rate'))||0.9}catch(e){}
const noVoice=n=>'🔇 Telefon belum ada suara ini. Android: Settings → cari “Text-to-speech” → Google → Install voice data → '+n+'.';
function listenBtn(label,text,lang){
  if(!synth)return el('p','hint','🔇 Pelayar ini tidak boleh bercakap. Cuba buka dengan Chrome.');
  const b=btn(label,()=>{
    const [code,main,alt,blank,voiceName]=VOICE[lang||LANG]||VOICE.ms;
    const vs=synth.getVoices(),v=vs.find(x=>main.test(x.lang))||(alt&&vs.find(x=>alt.test(x.lang)));
    if(vs.length&&!v){b.textContent=noVoice(voiceName);return}
    hush();const u=new SpeechSynthesisUtterance(text.replace(/_{2,}/g,blank));
    u.lang=v?v.lang.replace('_','-'):code;if(v)u.voice=v;u.rate=RATE;
    u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')b.textContent=noVoice(voiceName)};synth.speak(u)},'skip');
  return b;
}
function speedRow(){
  if(!synth)return '';
  const row=el('div','tiles speed');row.append(el('span','note','Kelajuan suara: '));
  SPEEDS.forEach(([label,r])=>{const b=btn(label,()=>{RATE=r;try{localStorage.setItem('kidos-rate',String(r))}catch(e){}
    document.querySelectorAll('.speed button').forEach(x=>x.classList.toggle('on',Number(x.dataset.r)===r))},r===RATE?'on':null);b.dataset.r=r;row.append(b)});
  return row;
}
// Reading one sentence at a time: hear it, see it in the other language, hear that too.
function lineBlock(text,lines,source){
  const wrap=el('div'),whole=el('div','passage',text),list=el('div');list.hidden=true;
  const toggle=btn('✂️ Pecah ayat demi ayat',()=>{const split=list.hidden;list.hidden=!split;whole.hidden=split;hush();
    toggle.textContent=split?'📄 Tunjuk perenggan penuh':'✂️ Pecah ayat demi ayat';if(split&&!list.childElementCount)build()},'skip');
  const other=LANG==='zh'?'ms':'zh',otherName=other==='zh'?'中文':'BM';let asked=null;
  function build(){
    list.append(speedRow());
    if(tutorLive)list.append(el('div','note','Tekan '+otherName+' untuk terjemahan. Terjemahan AI mungkin ada silap.'));
    lines.forEach((line,n)=>{
      const card=el('div','line'),row=el('div','tiles'),tr=el('div','tr');
      const say=listenBtn('🔊 '+(LANG==='zh'?'中文':LANG==='en'?'English':'Melayu'),line,LANG);
      const words=el('div','src',(n+1)+'. '+line);words.onclick=()=>say.click&&say.click();
      row.append(say);
      if(tutorLive){const t=btn(otherName,async()=>{t.disabled=true;t.textContent='… ⏳';
        try{asked=asked||api('/api/translate',source);const r=await asked;tr.textContent=r.lines[n];
          const hear=listenBtn('🔊 '+otherName,r.lines[n],r.target);t.replaceWith(hear);hear.click&&hear.click()}
        catch(e){asked=null;t.disabled=false;t.textContent=otherName+' (cuba lagi)'}});row.append(t)}
      card.append(words,tr,row);list.append(card)});
  }
  wrap.append(whole,toggle,list);return wrap;
}
async function boot(){
  const s=await api('/api/state');
  if(s.mode==='kid')return home();
  const n=recall();n?pin(n):askName();
}
function askName(){
  app.replaceChildren(el('h2',null,'Hai! 👋 Siapa nama kamu?'));
  const f=el('form'),inp=el('input');inp.placeholder='Nama kamu';inp.maxLength=40;inp.autocomplete='off';inp.setAttribute('aria-label','Nama kamu');
  f.append(inp,el('button','center','Seterusnya ➜'));f.onsubmit=e=>{e.preventDefault();const n=inp.value.trim();if(n)pin(n)};
  const a=el('a',null,'Ibu bapa: log masuk di sini');a.href='/parent';const pv=el('a','note','Privasi');pv.href='/privacy';app.append(f,a,el('br'),pv);inp.focus();
}
function pin(name,msg){
  let v='',busy=false;app.replaceChildren(el('h2',null,name+', masukkan PIN kamu 🔑'));
  const dots=el('div','dots','');app.append(dots);if(msg)app.append(el('p','no',msg));
  const pad=el('div','pinpad');app.append(pad);
  const draw=()=>dots.textContent='●'.repeat(v.length)||' ';
  [1,2,3,4,5,6,7,8,9,'⌫',0,'✔'].forEach(k=>pad.append(btn(String(k),async()=>{
    if(busy)return;
    if(k==='⌫'){v=v.slice(0,-1);return draw()}
    if(k==='✔'){if(v.length<4)return;busy=true;
      try{await api('/api/kid/login',{name:name,pin:v});remember(name);await home()}
      catch(e){const d=e.data||{};
        if(d.error==='locked'){const m=d.minutes||15;pin(name,'Terlalu banyak cubaan. Tunggu '+(m>60?Math.ceil(m/60)+' jam':m+' minit')+', atau minta ibu bapa tolong. 🔒')}
        else if(d.error==='ambiguous')pin(name,'Ada dua profil yang sama. Minta ibu bapa tukar PIN kamu.');
        else if(d.error==='wrong')pin(name,'Nama atau PIN salah. Cuba lagi.');
        else pin(name,'Alamak, ada masalah. Cuba lagi.')}
      return}
    if(v.length<6){v+=k;draw()}},'center')));
  app.append(btn('↩ Bukan saya (tukar nama)',()=>{remember('');askName()},'skip'));draw();
}
async function home(){
  hush();app.replaceChildren(el('p',null,'Memuatkan…'));
  const h=await api('/api/kid/home?subject='+SUBJ);
  if(h.subject){SUBJ=h.subject.id;LANG=h.subject.language}
  app.replaceChildren(el('h2',null,h.kid.avatar+' Hai '+h.kid.name+'! Sedia untuk misi hari ini? 🚀'));
  app.append(el('p','streak','🔥 '+h.streak+' hari berturut-turut'));
  if(h.subjects.length>1){const row=el('div','tiles subjects');h.subjects.forEach(x=>row.append(btn(x.name,()=>{SUBJ=x.id;
    try{localStorage.setItem('kidos-subject',x.id)}catch(e){}home()},x.id===SUBJ?'on':null)));app.append(row)}
  (h.feedback||[]).forEach(f=>{const v=el('div','review');v.append(el('b',null,'💬 Maklum balas: '),el('div',null,f.stem),el('div',null,'Kamu tulis: '+(f.text_answer||'')),el('div','ok',f.feedback));app.append(v)});
  if(h.missions.length){app.append(el('h3',null,'🎯 Misi'));
    h.missions.forEach(m=>{const t=m.tries||[];
      app.append(btn((t.length?'🔁 Cuba lagi: ':m.done?'▶ ':'🆕 ')+m.title+' ('+m.done+'/'+m.total+')',()=>start('practice',m.id)));
      if(t.length){const best=Math.max(...t.map(x=>x.score));
        app.append(el('div','note','Cubaan: '+t.map(x=>x.score+'/'+x.total).join(' → ')+' · 🏆 terbaik '+best+'/'+t[0].total))}})}
  if(h.topics.length){app.append(el('h3',null,'🪜 Latihan'));
    const st={active:'▶',mastered:'✅',locked:'🔒'};
    h.topics.forEach(t=>app.append(el('div','lv',st[t.status]+' '+t.title+(t.status!=='locked'?' · Tangga '+t.rung+'/4 '+'⭐'.repeat(t.rung):''))));
    app.append(btn('▶ Latihan hari ini (10 soalan)',()=>start('practice')))}
  if(!h.subject)app.append(el('p',null,'Belum ada soalan. Minta ibu bapa tambah bahan pelajaran!'));
  else app.append(btn(h.canAssess?'📝 Ujian bulanan':'📝 Ujian bulanan (lagi '+h.nextAssessDays+' hari)',()=>h.canAssess&&start('assessment'),h.canAssess?null:'skip'));
  app.append(speedRow(),listenBtn('🔊 Uji suara Kidos','Hai '+h.kid.name+'! Saya Kidos. Jom belajar bersama Kirby!','ms'));
  app.append(btn('↩ Log keluar',async()=>{await api('/api/kid/logout',{});boot()},'skip'));
}
async function start(k,topic){
  kind=k;let d;
  try{d=await api('/api/kid/session?subject='+SUBJ+'&kind='+k+(topic?'&topic='+topic:''))}
  catch(e){app.append(el('p','no',e.status===429?'Ujian bulanan sudah diambil baru-baru ini.':'Alamak, ada masalah. Cuba lagi.'));return}
  Q=d.questions;setId=d.setId||null;tutorLive=!!d.tutor;i=0;ans={};t0=Date.now();
  if(!Q.length){app.append(el('p','no','Belum ada soalan. Minta ibu bapa tambah bahan pelajaran!'));return}
  if(d.lesson){const worked=(d.lesson.worked||[]).map(w=>typeof w==='string'?w:JSON.stringify(w));
    app.replaceChildren(el('h2',null,'📖 Jom belajar dulu'),lineBlock([d.lesson.body_md].concat(worked.map(w=>'💡 '+w)).join('\\n\\n'),d.lesson.lines||[],{topic:d.lesson.topic_id}));
    app.append(speedRow(),listenBtn('🔊 Dengar pelajaran',[d.lesson.body_md].concat(worked).join('. ')),
      btn('Saya faham, jom mula! ➜',()=>{hush();show()}),btn('↩ Balik',home,'skip'));return}
  show();
}
function show(){
  app.replaceChildren();const q=Q[i];
  const p=el('div','prog');const b=el('i');b.style.width=(i/Q.length*100)+'%';p.append(b);
  const top=el('div','skill');top.append(el('span',null,q.skill+' · '+(i+1)+'/'+Q.length));
  const fl=btn('🚩 Lapor',async()=>{if(!fl.dataset.sure){fl.dataset.sure='1';fl.textContent='🚩 Soalan salah? Tekan lagi';return}fl.disabled=true;
    try{await api('/api/kid/flag',{id:q.id})}catch(e){}fl.textContent='🚩 Terima kasih!';fl.disabled=true},'flag');
  top.append(fl);app.append(p,top);
  // Sentence-by-sentence help is practice only; an assessment measures reading.
  if(q.passage)app.append(kind==='practice'&&q.lines&&q.lines.length?lineBlock(q.passage,q.lines,{question:q.id}):el('div','passage',q.passage));
  app.append(el('h2',null,q.stem));
  // Practice only: in an assessment, reading the text himself is part of what is measured.
  if(kind==='practice')app.append(speedRow(),listenBtn('🔊 Dengar soalan',[q.passage,q.stem].concat(q.type==='mcq'?q.options.map((o,k)=>'ABCD'[k]+'. '+o):[]).filter(Boolean).join('. ')));
  if(q.hint&&kind==='practice'){const h=btn('💡 Petunjuk',()=>{h.replaceWith(el('div','hint','💡 '+q.hint))},'skip');app.append(h)}
  const box=el('div');app.append(box);
  if(q.type==='mcq'){q.options.forEach((o,k)=>box.append(btn('ABCD'[k]+'. '+o,()=>answer({choice:k},box))));
    box.append(btn('🤷 Tak tahu',()=>answer({choice:-1},box),'skip'))}
  else if(q.type==='order_words'){const out=el('div','dots');out.style.fontSize='18px';out.style.letterSpacing='0';const used=[];
    const tiles=el('div','tiles');q.options.forEach(w=>{const t=btn(w,()=>{used.push(w);t.disabled=true;out.textContent=used.join(' ')});tiles.append(t)});
    box.append(out,tiles,btn('↺ Semula',()=>{used.length=0;out.textContent='';tiles.querySelectorAll('button').forEach(b=>b.disabled=false)},'skip'),
      btn('Hantar ✔',()=>answer({text:used.join(' ')},box)))}
  else{const inp=el(q.type==='write_sentence'?'textarea':'input');if(q.type==='write_sentence'){inp.rows=5;inp.maxLength=1000}
    inp.placeholder=q.type==='write_sentence'?'Tulis jawapan dalam ayat penuh…':'Taip jawapan…';box.append(inp,btn('Hantar ✔',()=>answer({text:inp.value},box)))}
}
const AI_NOTE='🤖 Kidos AI ialah komputer, bukan orang, dan boleh tersalah. Jangan beritahu nama penuh, alamat atau rahsia. Kalau rasa tak selesa, beritahu ibu atau ayah. Ibu bapa boleh baca perbualan ini.';
function botReply(box,r,lang){
  const wrap=el('div');wrap.append(el('div','bot','🤖 '+r.reply),listenBtn('🔊 Dengar',r.reply,lang));
  const rep=btn('🚩 Lapor jawapan AI',async()=>{rep.disabled=true;try{await api('/api/tutor/report',{id:r.id})}catch(e){}rep.textContent='🚩 Dilaporkan kepada ibu bapa'},'flag');
  wrap.append(rep);box.append(wrap);
}
function chatPanel(token){
  const box=el('div','chat'),log=el('div'),inp=el('input');inp.placeholder='Tanya Kidos… contoh: apa maksud “layu”?';inp.maxLength=300;inp.setAttribute('aria-label','Tanya Kidos');
  const quick=el('div','tiles'),controls=[];
  async function send(text){
    text=text.trim();if(!text)return;controls.forEach(c=>c.disabled=true);
    log.append(el('div','me',text));const wait=el('div','note','Kidos sedang berfikir… 🤔');log.append(wait);
    try{const r=await api('/api/tutor/ask',{token:token,message:text});wait.remove();botReply(log,r);inp.value=''}
    catch(e){wait.textContent=e.status===429?'Cukup untuk hari ini! Esok boleh tanya lagi. 🌙':'Kidos tak dapat jawab sekarang. Cuba lagi.'}
    controls.forEach(c=>c.disabled=false);
  }
  [['❓ Kenapa?','Kenapa jawapannya begitu?'],['中文 Terjemah','Terjemahkan soalan dan jawapan yang betul ke dalam Bahasa Cina.'],['💡 Contoh lain','Beri satu contoh lain yang mudah.']]
    .forEach(([label,msg])=>{const b=btn(label,()=>send(msg));controls.push(b);quick.append(b)});
  const go=btn('Hantar ✔',()=>send(inp.value),'center');controls.push(go);
  inp.onkeydown=e=>{if(e.key==='Enter')send(inp.value)};
  box.append(el('div','note',AI_NOTE),log,quick,inp,go);return box;
}
async function answer(a,box){
  const q=Q[i];ans[q.id]=a;
  if(kind!=='practice')return next();
  box.querySelectorAll('button,input,textarea').forEach(b=>b.disabled=true);
  const reading=tutorLive&&q.type==='write_sentence'?el('p','hint','🤖 Kidos sedang membaca jawapan kamu…'):null;
  if(reading)app.append(reading);
  let r;try{r=await api('/api/check',Object.assign({id:q.id},a))}catch(e){return next()}
  if(reading)reading.remove();
  if(q.type==='mcq'){const bs=box.querySelectorAll('button');if(r.answer!=null&&bs[r.answer])bs[r.answer].classList.add('good');
    if(a.choice>=0&&!r.correct&&bs[a.choice])bs[a.choice].classList.add('bad')}
  const comment=r.tutor&&r.tutor.comment;
  const msg=r.correct===null?(comment?'✍️ Bagus! ':'✍️ Bagus! Ayat kamu akan disemak, maklum balas datang nanti.'):r.correct?'✓ Betul! ':'✗ Jawapan: '+r.key+'. ';
  app.append(el('div',r.correct===false?'no':'ok',msg+(r.why||'')));
  app.append(listenBtn('🔊 Dengar penerangan',msg.replace(/[✓✗✍️]/g,'')+(r.why||'')));
  if(comment){const c=el('div','chat');c.append(el('div','note',AI_NOTE));botReply(c,comment);app.append(c)}
  if(r.tutor){const open=btn('💬 Tanya Kidos (AI)',()=>open.replaceWith(chatPanel(r.tutor.token)),'center');app.append(open)}
  app.append(btn(i+1<Q.length?'Seterusnya ➜':'Selesai ✅',next));
}
function next(){hush();i++;i<Q.length?show():finish()}
async function finish(){
  app.replaceChildren(el('p',null,'Menghantar jawapan…'));let d;
  try{d=await api('/api/kid/submit',{subject:SUBJ,kind:kind,setId:setId,ids:Q.map(q=>q.id),answers:ans,duration:Math.round((Date.now()-t0)/1000)})}
  catch(e){app.replaceChildren(el('p',null,'Alamak, gagal hantar. Jangan tutup halaman ini!'),btn('Cuba lagi',finish));return}
  const pc=d.total?d.score/d.total:1;
  app.replaceChildren(el('div','big',pc>=.8?'🌟':pc>=.5?'👍':'💪'),el('h2',null,d.total?'Markah: '+d.score+' / '+d.total:'Siap! ✍️'),
    el('p',null,pc>=.8?'Hebat! Kamu macam Optimus Prime — pemimpin sejati! 🚗🤖':pc>=.5?'Bagus! Kirby pun mula kecil sebelum jadi hebat. Sedut lagi ilmu! 🌸':'Tak apa! Dalam Terraria pun kena gali dulu baru jumpa harta karun. Esok kita gali lagi ⛏️'));
  app.append(el('p','streak','🔥 '+d.streak+' hari berturut-turut'));
  const written=Q.filter(q=>q.type==='write_sentence').length;
  if(written)app.append(el('p','hint',tutorLive?'✍️ Maklum balas untuk jawapan bertulis ada di halaman utama.':'✍️ '+written+' jawapan bertulis akan disemak. Maklum balas muncul di halaman utama.'));
  d.changes.forEach(c=>app.append(el('div','lv',c.mastered?'🏆 '+c.title+' dikuasai! Topik baru dibuka!':c.to>c.from?'⬆ '+c.title+': naik ke Tangga '+c.to+'!':'⬇ '+c.title+': kita ulang asas dulu (Tangga '+c.to+')')));
  if(kind==='assessment')d.results.filter(r=>r.correct===false).forEach(r=>{const q=Q.find(x=>x.id===r.id);const v=el('div','review');
    v.append(el('div','no','✗ '+q.stem),el('div','ok','✓ '+r.key),el('small',null,r.why));app.append(v)});
  app.append(btn('Balik',home));
}
boot().catch(()=>{app.textContent='Alamak, ada masalah. Muat semula halaman.'});
</script></body></html>`;

// ---------------------------------------------------------------- privacy note (public, factual)
export const privacyHtml = () => head("Kidos – privacy", "en", "body{font-family:system-ui;max-width:640px;margin:0 auto;padding:12px;background:var(--page);color:var(--text);line-height:1.5}") + `<h2>Kidos privacy</h2>
<p>Kidos is a private family learning app. A parent signs in with Google and creates each child's profile.</p>
<ul><li><b>Stored:</b> the parent's email and name; each child's first name, school year, avatar and PIN (hashed); practice answers and results; study material the parent uploads; AI tutor conversations.</li>
<li><b>AI tutor:</b> off unless a parent switches it on. When used, the exercise, lesson or passage sentences to translate, and the text the child types are sent to Anthropic (Claude). Translations are saved. Kidos does not add names or account details. The child is told it is an AI, and the parent can read every conversation.</li>
<li><b>Where:</b> hosted on Cloudflare; database on Neon (Singapore region). Sign-in uses Google. Reading aloud uses the device's own voice service.</li>
<li><b>Sharing:</b> no advertising and no selling of data. A parent may connect their own Claude account to manage lessons and view results.</li>
<li><b>Questions or deletion:</b> ask the parent who runs this family's account.</li></ul>
<p><a href="/">Home</a></p></body></html>`;

// ================================================================ parent (English)

export const P_CSS = `html{background:var(--page)}body{font-family:system-ui;max-width:760px;margin:0 auto 16px;padding:0 12px;color:var(--text)}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}.c{background:var(--panel);border-radius:12px;padding:10px}
.c b{display:block;font-size:22px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid var(--rule);font-size:14px;text-align:left;vertical-align:top}
.bar{background:var(--track);border-radius:6px;height:12px;overflow:hidden;min-width:80px}.bar i{display:block;height:100%}h3{margin-top:24px}small{color:var(--muted)}
form{display:flex;flex-wrap:wrap;gap:6px;align-items:center}input,select,button{font-size:15px;padding:6px 8px}.err{color:var(--bad)}a.kid{text-decoration:none;color:inherit}`;

export function parentLoginHtml(clientId: string): string {
  return head("Kidos – parent sign-in", "en", P_CSS) + `<script src="https://accounts.google.com/gsi/client" async defer></script>
<h2>Kidos · Parent sign-in</h2><p>Sign in with your Google account. Kids sign in on the <a href="/">home page</a> with their name and PIN. <a href="/privacy">Privacy</a></p><div id="g"></div><p class="err" id="e"></p>
<script>
const CID=${JSON.stringify(clientId).replace(/</g, "\\u003c")};
async function cb(r){const x=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({credential:r.credential})});
  if(x.ok)location.reload();else document.getElementById('e').textContent=x.status===403?'This Google account is not allowed. Ask the family owner to invite you.':'Sign-in failed, try again.'}
const gTimer=setInterval(()=>{if(window.google&&google.accounts&&google.accounts.id){clearInterval(gTimer);google.accounts.id.initialize({client_id:CID,callback:cb});
  google.accounts.id.renderButton(document.getElementById('g'),{theme:'filled_blue',size:'large'})}},200);
</script></body></html>`;
}

export const POST_JS = `<script>
async function post(u,b){const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});let d={};try{d=await r.json()}catch(e){};if(!r.ok)throw new Error(d.error||'Failed');return d}
function form(id,u,f,done){const F=document.getElementById(id);if(!F)return;F.onsubmit=async e=>{e.preventDefault();const E=F.querySelector('.err');E.textContent='';
  try{await post(u,f(new FormData(F)));done?done():location.reload()}catch(x){E.textContent=x.message}}}
</script>`;

export interface DashData {
  family: string; email: string;
  kids: { id: string; name: string; year: number; avatar: string; sessions: number; baseline: number | null; latest: number | null; streak: number }[];
  parents: { email: string; name: string | null }[];
  sample: { id: number; skill: string; level: number; type: string; stem: string; options: string[] | null; key: string; explanation: string | null }[];
  week: string;
  flagged: { id: number; skill: string; stem: string; flag_note: string | null }[];
  avatars: string[];
  connector: { created_at: string; last_used_at: string | null } | null;
  tutor: { hasKey: boolean; on: boolean; limit: number;
    chats: { kid: string; stem: string; kind: string; kid_text: string; reply: string | null; flagged: boolean; flag_note: string | null; created_at: string; tokens: number }[] };
}

export function parentDashboardHtml(d: DashData): string {
  const kids = d.kids.map((k) => {
    const delta = k.baseline != null && k.latest != null ? k.latest - k.baseline : null;
    return `<a class="kid c" href="/parent/kids/${esc(k.id)}"><span style="font-size:28px">${esc(k.avatar)}</span> <b>${esc(k.name)}</b>
<small>Tahun ${esc(k.year)} · ${k.sessions} sessions · 🔥 ${k.streak}</small><br>
Latest ${k.latest ?? "–"}% ${delta == null ? "" : `<span style="color:${delta >= 0 ? "#2e9d5b" : "#d64545"}">(${delta >= 0 ? "+" : ""}${delta} vs baseline)</span>`}</a>
<form id="pin-${esc(k.id)}" data-kid="${esc(k.id)}" class="pinform"><small>Reset PIN / unlock:</small><input name="pin" inputmode="numeric" pattern="\\d{4,6}" placeholder="new PIN" required size="6"><button>Save</button><span class="err"></span></form>`;
  }).join("");
  const sample = d.sample.map((q) => `<tr><td>#${q.id}<br><small>${esc(q.skill)} · rung ${q.level} · ${esc(q.type)}</small></td>
<td>${esc(q.stem)}${q.options?.length ? `<br><small>${q.options.map(esc).join(" · ")}</small>` : ""}</td><td><b>${esc(q.key)}</b><br><small>${esc(q.explanation || "")}</small></td></tr>`).join("");
  const flagged = d.flagged.map((q) => `<li>#${q.id} [${esc(q.skill)}] ${esc(q.stem)} <small>${esc(q.flag_note || "")}</small></li>`).join("");
  return head("Kidos – parent", "en", P_CSS) + `<h2>👪 ${esc(d.family)}</h2><small>Signed in as ${esc(d.email)} · <a href="#" id="out">Sign out</a></small>
<p><a href="/parent/library"><b>📚 Learning library</b></a> · materials and missions by subject and Tahun</p>
<h3>Kids</h3><div class="cards">${kids || "<p>No kids yet. Add one below.</p>"}</div>
<h3>Add kid</h3><form id="add"><input name="name" placeholder="First name" required maxlength="40">
<select name="year">${[1, 2, 3, 4, 5, 6].map((y) => `<option value="${y}"${y === 4 ? " selected" : ""}>Tahun ${y}</option>`).join("")}</select>
<select name="avatar">${d.avatars.map((a) => `<option>${esc(a)}</option>`).join("")}</select>
<input name="pin" inputmode="numeric" pattern="\\d{4,6}" placeholder="PIN (4-6 digits)" required size="10"><button>Add</button><span class="err"></span></form>
<h3>Kid sign-in</h3><p>On any phone, tablet or computer, open <a href="/" id="kidurl">the home page</a> and enter the kid's first name and PIN. A kid signing in also signs you out on that device. On a shared device, sign out here when you finish.</p>
<h3>Kidos AI tutor</h3>
${d.tutor.chats.some((c) => c.flagged) ? `<p class="err"><b>⚠️ ${d.tutor.chats.filter((c) => c.flagged).length} flagged conversation(s). Please read them below.</b></p>` : ""}
<p>${!d.tutor.hasKey ? "Not set up: add the <b>ANTHROPIC_API_KEY</b> secret in Cloudflare (Worker → Settings → Variables and Secrets)."
  : d.tutor.on ? "<b>On.</b> After a practice answer your kid can ask why, ask for a translation, and gets comments on written answers." : "Off. Your kid cannot see it."}
Limit: ${d.tutor.limit} AI replies per kid per day.</p>
<p><small>While it is on, the exercise, lesson or passage sentences to translate, and whatever your kid types are sent to Anthropic's Claude (Haiku); names and account details are not added. AI can be wrong. Check the conversations below. Turning it on means you consent to this for your kid.</small></p>
${d.tutor.hasKey ? `<button id="tt" data-on="${d.tutor.on ? "0" : "1"}">${d.tutor.on ? "Turn tutor off" : "Turn tutor on for my kids"}</button>
<form id="try"><input name="message" maxlength="300" placeholder="Test it, e.g. Kenapa jawapannya begitu?" style="flex:1;min-width:200px"><button>Test reply</button><span class="err"></span></form><div id="tryout"></div>` : ""}
<details${d.tutor.chats.some((c) => c.flagged) ? " open" : ""}><summary>Conversations (${d.tutor.chats.length} latest, flagged first)</summary>
<ol>${d.tutor.chats.map((c) => `<li>${c.flagged ? `<b class="err">⚠️ ${esc(c.flag_note || "flagged")}</b><br>` : ""}<small>${esc(c.kid)} · ${esc(fmt(c.created_at))} · ${c.kind === "mark" ? "written answer" : "question"} · ${c.tokens} tokens · ${esc(c.stem)}</small><br>
<b>Kid:</b> ${esc(c.kid_text)}<br><b>AI:</b> ${esc(c.reply || "(no reply)")}</li>`).join("") || "<li>None yet.</li>"}</ol></details>
<h3>Connect your Claude</h3>
<p>Lets <b>your</b> Claude read the materials you add, build missions and review results. ${d.connector
  ? `A link is active (created ${esc(fmt(d.connector.created_at))}; ${d.connector.last_used_at ? "last used " + esc(fmt(d.connector.last_used_at)) : "not used yet"}).`
  : "No link yet."}</p>
<button id="mk">${d.connector ? "Replace link" : "Create link"}</button> ${d.connector ? '<button id="rv">Turn off</button>' : ""} <span class="err" id="ce"></span>
<div id="cl" hidden><p><input id="cu" readonly style="width:100%;box-sizing:border-box"> <button id="cp">Copy</button></p>
<ol><li>In claude.ai: Settings → Connectors → Add custom connector. Name it Kidos, paste the link.</li>
<li>In a chat, turn the Kidos connector on and say: <i>"Check Kidos and turn my new materials into missions."</i></li></ol>
<p><small>The link works like a password and is shown only now. Add it to your own parent account only: it shows answer keys and can change missions. Replace or turn it off here if it leaks.</small></p></div>
<h3>Weekly spot-check (${esc(d.week)}): 5 random live questions with keys</h3><p><small>If a key looks wrong, tell Claude the question number to retire it.</small></p>
<table><tr><th>#</th><th>Question</th><th>Key</th></tr>${sample || "<tr><td colspan=3>No live questions.</td></tr>"}</table>
<h3>Flagged / quarantined questions</h3><ol>${flagged || "<li>None 🎉</li>"}</ol>
<h3>Parents in this family</h3><ul>${d.parents.map((p) => `<li>${esc(p.email)}${p.name ? ` (${esc(p.name)})` : ""}</li>`).join("")}</ul>
<form id="inv"><input name="email" type="email" placeholder="co-parent@gmail.com" required><button>Invite co-parent</button><span class="err"></span></form>
${POST_JS}<script>
form('add','/api/parent/kids',f=>({name:f.get('name'),year:Number(f.get('year')),avatar:f.get('avatar'),pin:f.get('pin')}));
form('inv','/api/parent/invite',f=>({email:f.get('email')}));
document.querySelectorAll('.pinform').forEach(F=>form(F.id,'/api/parent/kids/'+F.dataset.kid+'/pin',f=>({pin:f.get('pin')}),()=>{F.querySelector('.err').textContent='Saved ✓'}));
document.getElementById('kidurl').textContent=location.origin;
const tt=document.getElementById('tt');if(tt)tt.onclick=async()=>{tt.disabled=true;await post('/api/parent/tutor',{on:tt.dataset.on==='1'});location.reload()};
const tr=document.getElementById('try');if(tr)tr.onsubmit=async e=>{e.preventDefault();const E=tr.querySelector('.err'),O=document.getElementById('tryout'),B=tr.querySelector('button');
  E.textContent='';O.textContent='Asking…';B.disabled=true;
  try{const d=await post('/api/parent/tutor/test',{message:new FormData(tr).get('message')});O.textContent='';
    [['Question used',d.stem],['AI reply',d.reply],['Tokens',d.tokens]].forEach(([k,v])=>{const p=document.createElement('p'),b=document.createElement('b');b.textContent=k+': ';p.append(b,String(v));O.append(p)})}
  catch(x){O.textContent='';E.textContent=x.message}B.disabled=false};
document.getElementById('mk').onclick=async()=>{try{const d=await post('/api/parent/connector',{});const u=document.getElementById('cu');u.value=d.url;document.getElementById('cl').hidden=false;u.select()}catch(x){document.getElementById('ce').textContent=x.message}};
document.getElementById('cp').onclick=async e=>{const u=document.getElementById('cu');u.select();try{await navigator.clipboard.writeText(u.value);e.target.textContent='Copied ✓'}catch(x){e.target.textContent='Select and copy'}};
const rv=document.getElementById('rv');if(rv)rv.onclick=async()=>{await post('/api/parent/connector/revoke',{});location.reload()};
document.getElementById('out').onclick=async e=>{e.preventDefault();await post('/api/logout',{});location.reload()};
</script></body></html>`;
}

// ---------------------------------------------------------------- per-kid report

export interface ReportData {
  kid: { id: string; name: string; year: number; avatar: string };
  subject: string;
  attempts: { taken_at: string; kind: string; score: number; total: number; duration_sec: number }[]; // oldest first
  skills: { skill: string; n1: number; ok1: number; n2: number; ok2: number }[];
  levels: Record<string, number>;
  weak: { stem: string; skill: string; n: number; wrong: number; key: string }[];
  streak: number;
  topics: { title: string; status: string; rung: number }[];
  subjects: { id: string; name: string }[];
  written: { stem: string; text_answer: string; feedback: string | null }[];
  missions?: { title: string; year: number; tries: { at: string | number; score: number; total: number; written: number }[] }[];
}

/** Every attempt at a mission, oldest first: "5/8 → 7/8 → 8/8", date on hover. Written answers have no score and are noted apart. */
export function triesHtml(tries: { at: string | number; score: number; total: number; written: number }[]): string {
  const when = (t: { at: string | number }) => new Date(t.at).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short" });
  return tries.map((t, i) => `<span title="${esc(when(t))}">#${i + 1}: <b>${t.score}/${t.total}</b>${t.written ? ` +${t.written} written` : ""}</span>`).join(" → ");
}
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const col = (p: number) => (p >= 75 ? "#2e9d5b" : p >= 50 ? "#e0a100" : "#d64545");
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", dateStyle: "medium", timeStyle: "short" });

export function kidReportHtml(d: ReportData): string {
  const A = d.attempts.filter((a) => a.total > 0).map((a) => ({ ...a, p: pct(a.score, a.total) }));
  const first = A[0];
  const recent = A.slice(-3);
  const recentAvg = recent.length ? Math.round(recent.reduce((s, a) => s + a.p, 0) / recent.length) : 0;
  const delta = first ? recentAvg - first.p : 0;
  const mins = Math.round(d.attempts.reduce((s, a) => s + a.duration_sec, 0) / 60);
  const days14 = new Set(A.filter((a) => Date.now() - Date.parse(a.taken_at) < 14 * 864e5).map((a) => a.taken_at.slice(0, 10))).size;
  const pts = A.slice(-30).map((a, i, arr) => `${arr.length > 1 ? (i / (arr.length - 1)) * 300 : 150},${60 - a.p * 0.56}`).join(" ");
  const spark = A.length ? `<svg viewBox="0 0 300 62" width="100%" height="62"><polyline fill="none" style="stroke:var(--strong)" stroke-width="2" points="${pts}"/></svg>` : "";
  const sk = d.skills.map((r) => {
    const p1 = pct(r.ok1, r.n1);
    const trend = r.n2 >= 3 ? p1 - pct(r.ok2, r.n2) : null;
    return `<tr><td><b>${esc(r.skill)}</b></td><td>R${esc(d.levels[r.skill] ?? "–")}</td><td><div class="bar"><i style="width:${p1}%;background:${col(p1)}"></i></div></td>
<td>${r.ok1}/${r.n1} (${p1}%)</td><td>${trend === null ? "–" : trend > 0 ? `▲ +${trend}` : trend < 0 ? `▼ ${trend}` : "＝"}</td></tr>`;
  }).join("");
  const topics = d.topics.map((t) => `<tr><td>${esc(t.title)}</td><td>${esc(t.status)}</td><td>${t.status === "locked" ? "–" : "rung " + esc(t.rung)}</td></tr>`).join("");
  const weak = d.weak.map((w) => `<li>${esc(w.stem)} <small>[${esc(w.skill)}] wrong ${w.wrong}/${w.n} · key: ${esc(w.key)}</small></li>`).join("");
  const asm = A.filter((a) => a.kind === "assessment").map((a) => `<tr><td>${esc(fmt(a.taken_at))}</td><td>${a.score}/${a.total}</td><td>${a.p}%</td></tr>`).join("");
  const rows = [...A].reverse().slice(0, 20)
    .map((a) => `<tr><td>${esc(fmt(a.taken_at))}</td><td>${esc(a.kind)}</td><td>${a.score}/${a.total} (${a.p}%)</td><td>${Math.round(a.duration_sec / 60)} min</td></tr>`).join("");
  const base = `/parent/kids/${encodeURIComponent(d.kid.id)}`;
  return head(`${d.kid.name} – report`, "en", P_CSS) + `<h2>${esc(d.kid.avatar)} ${esc(d.kid.name)} · ${esc(d.subject.toUpperCase())} · Tahun ${esc(d.kid.year)}</h2>
<small><a href="/parent">← Family</a> · <a href="${esc(base)}/export.csv?subject=${esc(d.subject)}">Download CSV</a></small>
${d.subjects.length > 1 ? `<p>${d.subjects.map((x) => `<a href="${esc(base)}?subject=${esc(x.id)}">${esc(x.name)}</a>`).join(" · ")}</p>` : ""}
${A.length ? "" : "<p>No attempts yet.</p>"}
<div class="cards"><div class="c">Baseline (first)<b>${first ? first.p + "%" : "–"}</b></div>
<div class="c">Latest (avg of last 3)<b>${A.length ? recentAvg + "%" : "–"}</b></div>
<div class="c">Change<b style="color:${delta >= 0 ? "#2e9d5b" : "#d64545"}">${A.length ? (delta >= 0 ? "+" : "") + delta : "–"} pts</b></div>
<div class="c">Streak<b>🔥 ${d.streak}</b><small>${days14} active days in last 14</small></div>
<div class="c">Total practice<b>${mins} min</b><small>${d.attempts.length} sessions</small></div></div>${spark}
<h3>Topics (ladder rung 1 guided … 4 book-level)</h3><table>${topics || "<tr><td>–</td></tr>"}</table>
<h3>Skills (last 10 graded answers; trend vs previous 10)</h3><table><tr><th></th><th>Rung</th><th></th><th>Accuracy</th><th>Trend</th></tr>${sk || "<tr><td>–</td></tr>"}</table>
<h3>Missions: every attempt</h3>${(d.missions ?? []).map((m) => `<p><b>${esc(m.title)}</b> <small>Tahun ${m.year}</small><br>${triesHtml(m.tries)}<br><small>Best ${Math.max(...m.tries.map((t) => t.score))}/${m.tries[0].total} · ${m.tries.length} attempt${m.tries.length === 1 ? "" : "s"}</small></p>`).join("") || "<p>–</p>"}
<h3>Written answers</h3><ol>${d.written.map((w) => `<li>${esc(w.stem)}<br><b>${esc(w.text_answer)}</b><br><small>${w.feedback ? "Feedback: " + esc(w.feedback) : "Waiting for feedback: ask your Claude."}</small></li>`).join("") || "<li>–</li>"}</ol>
<h3>Most-missed questions</h3><ol>${weak || "<li>–</li>"}</ol>
<h3>Monthly assessments</h3><table>${asm || "<tr><td>None yet (one every 3 weeks at most).</td></tr>"}</table>
<h3>Recent sessions</h3><table>${rows || "<tr><td>–</td></tr>"}</table></body></html>`;
}
