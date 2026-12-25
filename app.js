// Deutsch Sprint. Plain JavaScript, no build step.
const API = 'https://lmtcjredhxaqpmndkxyx.supabase.co/functions/v1/api';
const $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.at = Date.now(); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };
const ICON = {
  play: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5v14a1 1 0 001.5.9l11-7a1 1 0 000-1.8l-11-7A1 1 0 008 5z"/></svg>',
  stop: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="6" y="6" width="12" height="12" rx="2"/></svg>',
  mic: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  today: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v1M12 20v1M3 12h1M20 12h1M5.6 5.6l.8.8M17.6 17.6l.8.8M18.4 5.6l-.8.8M6.4 17.6l-.8.8"/></svg>',
  path: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7.5a3.5 3.5 0 000-7h-7a3.5 3.5 0 010-7H16"/></svg>',
  talk: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12a3 3 0 013 3v6a3 3 0 01-3 3h-6l-5 4v-4H6a3 3 0 01-3-3V7a3 3 0 013-3z"/></svg>',
  set: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>',
  back: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>',
  again: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13a8 8 0 108-8H7M10 2L7 5l3 3"/></svg>',
  moon: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/></svg>',
  mute: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9v2a3 3 0 005 2.2M15 10V6a3 3 0 00-5.7-1.3M5 11a7 7 0 0011.5 5.4M19 11a7 7 0 01-.5 2.6M12 18v3M4 3l16 18"/></svg>',
  listen: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/></svg>',
  words: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="13" height="13" rx="2"/><path d="M8 4h9a4 4 0 014 4v8"/></svg>',
  pattern: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="7" height="7" rx="2"/><rect x="14" y="13" width="7" height="7" rx="2"/><path d="M14 7h3v3M10 17H7v-3"/></svg>',
  build: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h7M15 6h5M4 12h3M11 12h9M4 18h10M18 18h2"/></svg>',
  dictation: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 15.5L15.5 6l3 3L9 18.5H6z"/></svg>',
  write: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l5 5v13H6zM9.5 12h6M9.5 16h4"/></svg>',
  copy: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 15V6a2 2 0 012-2h9"/></svg>',
  send: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  minus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
  story: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5V20"/></svg>',
  test: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M12 6h8M12 13h8M12 20h5"/></svg>'
};
ICON.speak = ICON.mic; ICON.review = ICON.again; ICON.free = ICON.talk; ICON.read = ICON.story; ICON.tr = ICON.write;

/* ---------- saved progress ---------- */
const blank = () => ({ settings: { t: 0, min: 45, plan: '' }, done: {}, cards: {}, later: {}, days: {}, fixes: {} });
let S = blank(); try { S = { ...blank(), ...JSON.parse(localStorage.ds || '{}') }; } catch { }
let rev = +localStorage.dsRev || 0, dirty = localStorage.dsDirty === '1', INDEX = [], STORY = [], lessons = {};
const dev = localStorage.dsDev ||= Math.random().toString(36).slice(2, 8);
const stamp = o => ({ ...o, t: Date.now() });
function save() { localStorage.ds = JSON.stringify(S); dirty = true; localStorage.dsDirty = '1'; clearTimeout(save.t); save.t = setTimeout(sync, 4000); }
function merge(a, b) {
  const m = blank(); m.settings = (b.settings?.t || 0) > (a.settings?.t || 0) ? b.settings : a.settings;
  for (const k of ['done', 'cards', 'later', 'fixes']) { m[k] = { ...a[k] }; for (const [i, v] of Object.entries(b[k] || {})) if (!m[k][i] || (v.t || 0) > (m[k][i].t || 0)) m[k][i] = v; }
  m.days = { ...a.days }; for (const [d, v] of Object.entries(b.days || {})) { m.days[d] = { ...m.days[d] }; for (const [i, s] of Object.entries(v)) m.days[d][i] = Math.max(s, m.days[d][i] || 0); }
  return m;
}
async function api(action, body = {}) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, pass: localStorage.dsPass, ...body }) });
  const j = await r.json().catch(() => ({ error: 'no answer' })); if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status }); return j;
}
let syncing = false;
async function sync() {
  if (syncing || !localStorage.dsPass) return; syncing = true;
  try {
    for (let i = 0; i < 3; i++) {
      const r = await api('get'); S = merge(S, r.data || {}); rev = r.rev; localStorage.ds = JSON.stringify(S);
      if (!dirty) break; dirty = false;
      try { rev = (await api('put', { rev, data: S })).rev; localStorage.dsDirty = '0'; break; } catch (e) { dirty = true; if (e.status !== 409) throw e; }
    }
    localStorage.dsRev = rev; sync.ok = true;
  } catch (e) { sync.ok = false; if (e.status === 401) throw e; } finally { syncing = false; }
}

/* ---------- time: counts only active minutes ---------- */
let last = 0, sinceBreak = 0; for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => last = Date.now(), true);
let working = false;
setInterval(() => { if (!working || document.hidden || (Date.now() - last > 90000 && !audio.playing)) return; const d = S.days[day()] ||= {}; d[dev] = (d[dev] || 0) + 5; sinceBreak += 5; if (d[dev] % 60 === 0) save(); }, 5000);
const minutes = (d = day()) => Math.round(Object.values(S.days[d] || {}).reduce((a, b) => a + b, 0) / 60);
const low = () => S.settings.low === day(), target = () => low() ? 10 : S.settings.min;

/* ---------- sound ---------- */
const audio = { el: new Audio(), playing: false };
function play(id, rate = 1) { return new Promise(res => { const a = audio.el; a.pause(); a.src = `a/${id}.mp3`; a.playbackRate = rate; a.preservesPitch = true; audio.playing = true; const end = () => { audio.playing = false; res(); }; a.onended = end; a.onerror = end; a.play().catch(end); a.onpause = () => { if (!a.ended) end(); }; }); }
function say(text) { return new Promise(res => { if (!window.speechSynthesis) return res(); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; const v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('de')); u.voice = v.find(v => /natural|online|google/i.test(v.name)) || v[0] || null; u.rate = .92; u.onend = u.onerror = res; speechSynthesis.speak(u); }); }
let rec = null;
async function recStart() { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); const r = new MediaRecorder(st), ch = []; r.ondataavailable = e => ch.push(e.data); r.start(); rec = { stop: () => new Promise(res => { r.onstop = () => { st.getTracks().forEach(t => t.stop()); rec = null; res(new Blob(ch, { type: r.mimeType })); }; r.stop(); }) }; }
async function toWav(blob) {
  const c = new (window.AudioContext || webkitAudioContext)(), b = await c.decodeAudioData(await blob.arrayBuffer()); c.close();
  const o = new OfflineAudioContext(1, Math.ceil(b.duration * 16000), 16000), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); const f = (await o.startRendering()).getChannelData(0);
  const v = new DataView(new ArrayBuffer(44 + f.length * 2)), w = (p, t) => [...t].forEach((x, i) => v.setUint8(p + i, x.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, f.length * 2, true);
  f.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(new Blob([v])); });
}

/* ---------- AI ---------- */
const json = t => { try { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch { return null; } };
const level = () => (INDEX[Math.min(current(), INDEX.length) - 1] || INDEX[0]).level;
async function ask(system, user, max) { const j = json((await api('chat', { max, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })).text); if (!j) throw new Error('unclear answer'); return j; }
const FIXRULES = 'Only report real mistakes. Ignore missing punctuation and typing without umlauts. "right" is the full corrected short phrase or sentence. "why" is one short English sentence a beginner understands.';
async function listen(blob, targetText) {
  const data = await toWav(blob);
  const t = targetText ? `A German learner tries to say: "${targetText}". Listen to the recording. Judge only what you really hear. Reply with JSON only: {"heard":"exact words you hear, in German spelling","verdict":"clear"|"almost"|"again","tip":"one short, kind English tip about the ONE sound that matters most and how to move the mouth, or empty if clear. If they said different or missing words, do not comment on sounds: name the words that differed"}`
    : 'Write down exactly what this German learner says, including mistakes. Do not correct anything. Reply with JSON only: {"heard":"..."}';
  const j = json((await api('listen', { max: 1500, messages: [{ role: 'user', content: [{ type: 'text', text: t }, { type: 'input_audio', input_audio: { data, format: 'wav' } }] }] })).text); if (!j) throw new Error('unclear answer'); return j;
}
function addFixes(list) { let n = 0; for (const f of list || []) { if (!f?.wrong || !f?.right || f.wrong.trim() === f.right.trim()) continue; const id = f.right.trim().slice(0, 120); S.fixes[id] = stamp({ wrong: String(f.wrong).slice(0, 200), right: id, why: String(f.why || '').slice(0, 240) }); S.cards['x:' + id] = stamp({ b: 0, due: Date.now() + 6e5 }); n++; } if (n) save(); return n; }

/* ---------- lessons and order ---------- */
const STEPS = [['listen', 'Listen to the scene', 6], ['words', 'Learn the words', 9], ['pattern', 'One pattern', 5], ['build', 'Build sentences', 8], ['dictation', 'Hear it, write it', 6], ['speak', 'Say it out loud', 7], ['write', 'Write something real', 6], ['talk', 'Have a conversation', 8]];
const ALOUD = ['speak', 'talk'], key = (l, s) => `${l}.${s}`;
const lesson = async n => lessons[n] ||= await fetch(`data/${String(n).padStart(2, '0')}.json`).then(r => { if (!r.ok) throw new Error('lesson missing'); return r.json(); });
const handled = (l, s) => S.done[key(l, s)] || S.later[key(l, s)]?.open;
const complete = l => STEPS.every(([s]) => handled(l, s));
const ready = () => INDEX.filter(x => x.ready);
const current = () => (ready().find(x => !complete(x.id)) || ready().at(-1)).id;
const due = () => Object.entries(S.cards).filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due).map(([k]) => k);
const waiting = () => Object.entries(S.later).filter(([, v]) => v.open).map(([k]) => k);
/* stories: story k belongs after lesson 2k; its steps live beside the lesson steps as s1.read, s1.words, s1.tr */
const TALE = x => [['read', 'Read the story', Math.max(3, Math.round(x.n / 45))], ['words', 'Learn the new words', Math.max(2, Math.round(x.w * .6))], ['tr', 'Translate it', Math.max(4, Math.round(x.n / 18))]];
const tale = l => STORY.find(x => x.id === l);
function storyTask(x) { const st = x && TALE(x).find(([s]) => !S.done[key(x.id, s)]); return st && { type: 'story', l: x.id, s: st[0], title: st[1], min: st[2], sub: x.title_de }; }
function next() {
  const d = due(), n = low() ? 8 : 20;
  if (d.length >= 6 && next.last !== 'review') return { type: 'review', title: 'Bring back old words', min: Math.max(2, Math.round(Math.min(d.length, n) * .25)), sub: `${Math.min(d.length, n)} cards` };
  const lv = !low() && LEVELS.find(v => levelDone(v) && !S.done[`${v}.check`]); if (lv) return checkTask(lv);
  const l = INDEX[current() - 1]; const st = STEPS.find(([s]) => !handled(l.id, s));
  if (!low() && (!st || !STEPS.some(([s]) => handled(l.id, s)))) { const t = storyTask(STORY.find(x => x.after === (st ? l.id - 1 : l.id))); if (t) return t; }
  if (st) return { type: 'step', l: l.id, s: st[0], title: st[1], min: st[2], sub: `Lesson ${l.id}: ${l.title_de}` };
  const w = waiting(); if (w.length) return laterTask(w[0]);
  if (d.length) return { type: 'review', title: 'Bring back old words', min: 2, sub: `${Math.min(d.length, n)} cards` };
  const t = STORY.map(storyTask).find(Boolean); if (t) return t;
  return { type: 'free', title: 'Talk about anything', min: 10, sub: 'All ready lessons are done' };
}
const LEVELS = ['A1', 'A2', 'B1', 'B2'], levelDone = v => INDEX.filter(x => x.level === v).every(x => x.ready && complete(x.id));
const checkTask = v => ({ type: 'check', v, title: `${v} check`, icon: 'test', min: 8, sub: 'See what sticks and what to refresh' });
const laterTask = k => { const [l, s] = k.split('.'), st = STEPS.find(x => x[0] === s); return { type: 'step', l: +l, s, title: st[1], min: st[2], sub: `From lesson ${l}: ${INDEX[l - 1].title_de}` }; };

/* ---------- screen helpers ---------- */
let run = 0, up = '';
const alive = r => r === run, root = document.documentElement;
const UE = (c = '') => `<svg class="ue ${c}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="21" cy="14" r="6"/><circle cx="43" cy="14" r="6"/><path d="M15 31v4a17 17 0 0034 0v-4"/></svg>`;
const TABS = [['home', 'today', 'Today'], ['path', 'path', 'My path'], ['stories', 'story', 'Stories'], ['practice', 'talk', 'Practice'], ['set', 'set', 'Settings']];
/* o: [done, all] for a progress bar, or { p, back, tab, cls, first } */
function screen(body, foot = '', o = null) {
  if (Date.now() - toast.at > 500) $('#toast').classList.remove('on'); // an old hint must not cover the next screen
  if (Array.isArray(o)) o = { p: o }; o ||= {}; const pc = o.p && Math.round(o.p[0] / o.p[1] * 100), bar = o.p;
  const left = o.first ? '<span class="x"></span>' : `<button class="x" data-act="${o.back || 'home'}" aria-label="${o.back ? 'Back' : 'Stop and go home'}">${o.back ? ICON.back : ICON.x}</button>`;
  app.className = `${o.tab ? 'tabbed' : ''} ${o.cls || ''}`; up = o.back || '';
  app.innerHTML = (bar || o.back ? `<header class="top">${left}${bar ? `<div class="bar" role="progressbar" aria-label="Progress" aria-valuenow="${pc}"><i style="width:${screen.pc ?? pc}%"></i></div>` : ''}<span id="end"></span></header>` : '')
    + (o.tab ? '<div class="main">' : '') + `<div class="body"><div class="in">${body}</div></div>` + (foot.startsWith('<div') ? foot : foot ? `<div class="foot">${foot}</div>` : '') + (o.tab ? '</div>' : '')
    + (o.tab ? `<nav class="tabs">${TABS.map(([a, i, t]) => `<button data-act="${a}" ${a === o.tab ? 'aria-current="page"' : ''}>${ICON[i]}<span>${t}</span></button>`).join('')}</nav>` : '');
  if (bar) { const i = app.querySelector('.top .bar i'); i.offsetWidth; i.style.width = pc + '%'; } screen.pc = bar ? pc : undefined;
  app.querySelectorAll('textarea:not(.fix)').forEach(grow);
}
const grow = e => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 4 + 'px'; };
app.addEventListener('input', e => { if (e.target.matches('textarea:not(.fix)')) grow(e.target); });
/* the app always fills exactly the visible area, also with the keyboard open */
const reveal = () => { const e = document.activeElement; if (e?.matches?.('.body input, .body textarea')) e.scrollIntoView({ block: 'center' }); };
const fit = () => { const v = window.visualViewport, h = v ? v.height * v.scale : innerHeight; root.style.setProperty('--vh', h + 'px'); root.style.setProperty('--top', (v && v.scale === 1 ? v.offsetTop : 0) + 'px'); root.classList.toggle('kb', h < 480); if (h < 480) reveal(); };
fit(); (window.visualViewport || window).addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);
const wait = (t, p) => screen(`<div class="wait">${UE()}<p>${t}</p><div class="dots"><i></i><i></i><i></i></div></div>`, '', { p, cls: 'mid' });
const B = (act, label, cls = '') => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;
const P = (id, rate = 1, xl = '') => `<button class="play ${xl}" data-play="${id}" data-rate="${rate}" aria-label="Play${rate < 1 ? ' slowly' : ''}">${ICON.play}</button>`;
const item = (act, lead, title, sub, end = '', cls = '', off = '') => `<button class="item ${cls}" data-act="${act}" ${off}>${lead}<span><b>${title}</b><span class="soft">${sub}</span></span>${end}</button>`;
const tile = i => `<span class="th">${ICON[i]}</span>`, cover = l => { const x = tale(l) || INDEX[l - 1]; return x?.pic ? `img/${x.pic}` : ''; }, thumb = l => cover(l) ? `<img class="th" src="${cover(l)}" alt="" loading="lazy">` : tile('listen');
const LINE = (x, cls = '') => `<div class="line ${cls}">${P(x.a)}<span class="de" lang="de">${esc(x.de)}</span>${x.en ? `<span class="en">${esc(x.en)}</span>` : ''}</div>`;
const VD = (ok, t) => `<div class="vd">${ok ? ICON.check : ICON.again}<span>${t || (ok ? 'Right' : 'Not yet')}</span></div>`;
const GAPPED = t => esc(t).replace('___', '<span class="gap">&nbsp;</span>');
let resolver = null;
const press = () => new Promise(r => resolver = r); // resolves with the pressed data-act
const NAV = { home: () => home(), path: () => path(), stories: () => stories(), practice: () => practice(), ear: () => ear(), fixes: () => fixes(), set: () => settings() };
function leave() { audio.el.pause(); window.speechSynthesis?.cancel(); if (rec) rec.stop(); resolver = null; if (working) { working = false; save(); } }
/* the phone's back button returns to Today instead of closing the app */
const deep = () => { if (!history.state) history.pushState({ in: 1 }, ''); };
addEventListener('popstate', () => { if (!INDEX.length || !(S.settings.t > 1) || !localStorage.dsPass) return; const to = NAV[up] && up !== 'home' ? up : 'home'; leave(); if (to !== 'home') deep(); NAV[to](); });
app.addEventListener('click', e => {
  const p = e.target.closest('[data-play]'); if (p) { play(p.dataset.play, +p.dataset.rate); return; }
  const k = e.target.closest('[data-char]'); if (k) { const i = $('#in'); i.setRangeText(k.dataset.char, i.selectionStart, i.selectionEnd, 'end'); i.focus(); return; }
  const w = e.target.closest('[data-w]'); if (w) { mean(w); return; }
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (NAV[a]) { leave(); if (a === 'home' && history.state) return history.back(); if (a !== 'home') deep(); return NAV[a](); }
  if (resolver) { const r = resolver; resolver = null; r(a); }
});
app.addEventListener('mousedown', e => { if (e.target.closest('[data-char],.chatbar button')) e.preventDefault(); }); // keeps the keyboard open
addEventListener('keydown', e => { if (e.key !== 'Enter' || e.repeat || e.isComposing || e.target.closest?.('textarea,button,a,summary')) return; const g = app.querySelector('.foot .go'); if (g) { e.preventDefault(); g.click(); } });
const fine = matchMedia('(pointer:fine)').matches, focusIn = () => { $('#in')?.focus({ preventScroll: true }); if (root.classList.contains('kb')) reveal(); };
const KEYB = [...'äöüß'].map(c => `<button data-char="${c}" type="button">${c}</button>`).join(''), KEYS = `<div class="keys" aria-label="German letters">${KEYB}</div>`;
const FIELD = ph => `<input id="in" type="text" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${ph}" placeholder="${ph}">`;
const INPUT = (ph = 'Type in German') => FIELD(ph) + KEYS;
const gender = d => { const m = /^(der|die|das) /.exec(d); return `<span lang="de">${m ? `<span class="art ${m[1]}">${m[1]}</span> ${esc(d.slice(4))}` : esc(d)}</span>`; };
const norm = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[’'`]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const same = (a, ...b) => b.some(x => norm(a) === norm(x));
const diff = (typed, right) => { const t = norm(typed).split(' '); return right.split(' ').map(w => t.includes(norm(w)) ? esc(w) : `<mark>${esc(w)}</mark>`).join(' '); };
const face = w => w.pic ? `<img class="pic" src="img/${w.pic}" alt="">` : `<div class="emo" aria-hidden="true">${esc(w.emoji)}</div>`;

/* ---------- cards ---------- */
const GAP = [10 / 1440, 1, 3, 7, 16, 35, 80];
function grade(k, ok) { const c = S.cards[k] || { b: 0 }; const b = ok ? Math.min(c.b + 1, GAP.length - 1) : 0; S.cards[k] = stamp({ b, due: Date.now() + GAP[b] * 864e5 * (b > 1 ? .9 + Math.random() * .2 : 1), miss: (c.miss || 0) + (ok ? 0 : 1) }); save(); }
async function cardOf(k) { if (k.startsWith('x:')) { const f = S.fixes[k.slice(2)]; return f && { fix: f, de: f.right }; } const [l, i] = k.slice(2).split('.'); return (await lesson(+l || l)).words[i]; }
async function askCard(k, r, p) { // returns true if known
  const w = await cardOf(k); if (!w || !alive(r)) return true;
  screen(w.fix ? `<h2>Repair this sentence</h2><p class="big" lang="de">${esc(w.fix.wrong)}</p>${INPUT('Write it correctly')}`
    : `${face(w)}<p class="big">${esc(w.en)}</p><p class="soft hint">Say it aloud or in your head, then type it.</p>${INPUT()}`, B('show', 'Check', 'go'), p);
  focusIn(); await press(); if (!alive(r)) return;
  const typed = $('#in').value.trim(), ok = same(typed, w.de), noArt = !ok && /^(der|die|das) /.test(w.de) && same(typed.replace(/^(der|die|das) /i, ''), w.de.slice(4));
  if (w.a) play(w.a);
  screen(`<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, noArt ? 'The word is right. Check the article.' : !typed ? 'This is the answer' : '')}<p class="big">${gender(w.de)}</p>${w.fix ? '' : `<p>${esc(w.en)}</p>`}${w.pl ? `<p class="soft">Plural: ${esc(w.pl)}</p>` : ''}${typed && !ok ? `<p>You wrote: ${esc(typed)}</p>` : ''}${w.fix ? `<p>${esc(w.fix.why)}</p>` : ''}</div>${w.ex_de ? LINE({ a: w.xa, de: w.ex_de, en: w.ex_en }) : ''}`,
    ok ? B('yes', 'Continue', 'go') : B('no', 'Show me again soon', 'go') + B('yes', 'I knew it'), p);
  const a = await press(); if (!alive(r)) return; return a === 'yes';
}
async function review(r) {
  const q = due().slice(0, low() ? 8 : 20), n = q.length; let i = 0; const again = [];
  for (const k of q) { const ok = await askCard(k, r, [i++, n]); if (!alive(r)) return; grade(k, ok); if (!ok) again.push(k); }
  for (const k of again) { await askCard(k, r, [n, n]); if (!alive(r)) return; }
  next.last = 'review'; return true;
}

/* ---------- lesson steps ---------- */
const picture = L => cover(L.id) ? `<img class="pic" src="${cover(L.id)}" alt="">` : '';
const HEAR = d => `<h1>Write what you hear</h1><div class="stage">${P(d.a, 1, 'xl')}<button class="btn quiet" data-play="${d.a}" data-rate=".7">Play slowly</button></div>`;
const T = {
  async listen(L, r) {
    screen(`${picture(L)}<h1 lang="de">${esc(L.title_de)}</h1><p>${esc(L.goal)}</p><div class="box"><p><b>The scene.</b> ${esc(L.scene)}</p></div><p class="soft">Listen first without text. Catch any word you can. You don't need to understand it all.</p>`, B('go', `${ICON.play} Play the scene`, 'go'), [0, 3]);
    await press(); if (!alive(r)) return;
    const all = async (rate, on) => { for (const [i, l] of L.dialogue.entries()) { if (!alive(r) || all.stop) return; on(i); await play(l.a, rate); await new Promise(x => setTimeout(x, 250)); } if (alive(r) && !all.stop) on(-1); };
    const seen = i => { const w = $('.wave'); if (!w) return; w.classList.toggle('off', i < 0); $('#heard').textContent = i < 0 ? 'That was the whole scene.' : `Line ${i + 1} of ${L.dialogue.length}`; };
    for (; ;) {
      screen(`<div class="ctr">${picture(L)}<h1>Just listen</h1><p class="soft">${esc(L.scene)}</p><div class="wave">${'<i></i>'.repeat(9)}</div><p id="heard" class="soft" aria-live="polite">&nbsp;</p></div>`, B('go', 'Continue', 'go') + B('again', 'Play it again', 'quiet'), [1, 3]);
      all.stop = false; all(1, seen); const a = await press(); all.stop = true; audio.el.pause(); if (!alive(r)) return; if (a === 'go') break; await new Promise(x => setTimeout(x, 300)); if (!alive(r)) return;
    }
    screen(`<h1>Now with the text</h1><p class="soft">Tap a line to hear it again.</p><div class="dlg">${L.dialogue.map(l => LINE(l, l.s === 'B' ? 'b' : '')).join('')}</div>`, B('go', 'Got the idea', 'go') + B('all', 'Play all slowly'), [2, 3]);
    const mark = i => app.querySelectorAll('.line').forEach((e, j) => { e.classList.toggle('on', i === j); if (i === j) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    for (; ;) { const a = await press(); if (!alive(r)) return; all.stop = true; audio.el.pause(); if (a === 'go') return true; await new Promise(x => setTimeout(x, 350)); if (!alive(r)) return; all.stop = false; all(.8, mark); }
  },
  async words(L, r) {
    const n = L.words.length, size = low() ? 3 : 5; let c = 0;
    for (let i = 0; i < n; i += size) {
      const g = L.words.slice(i, i + size).map((w, j) => [w, `w:${L.id}.${i + j}`]);
      for (const [w] of g) {
        play(w.a); screen(`${face(w)}<div class="row one">${P(w.a)}<span class="big">${gender(w.de)}</span></div><p>${esc(w.en)}${w.pl ? `<br><span class="soft">Plural: ${esc(w.pl)}</span>` : ''}</p><div class="box">${LINE({ a: w.xa, de: w.ex_de, en: w.ex_en })}</div><p class="soft small hint">Say it once out loud, or move your lips silently.</p>`, B('go', 'Next', 'go'), [c++, n * 2]);
        await press(); if (!alive(r)) return;
      }
      for (const [, k] of shuffle(g)) { const ok = await askCard(k, r, [c++, n * 2]); if (!alive(r)) return; grade(k, ok); if (!ok) { await askCard(k, r, [c, n * 2]); if (!alive(r)) return; } }
    }
    return true;
  },
  async pattern(L, r) {
    const p = L.pattern;
    screen(`<h1>${esc(p.title)}</h1><p>${esc(p.explain)}</p><div class="box"><p><b>You already know this.</b> ${esc(p.bridge)}</p></div>${p.examples.map(x => LINE(x)).join('')}`, B('go', 'Try it', 'go'), [0, L.gaps.length + 2]);
    await press(); if (!alive(r)) return; let i = 1;
    for (const g of L.gaps) {
      screen(`<p class="soft">${esc(g.en)}</p><p class="big" lang="de">${GAPPED(g.text)}</p>${INPUT('Missing word')}`, B('go', 'Check', 'go'), [i++, L.gaps.length + 2]); focusIn();
      await press(); if (!alive(r)) return; const t = $('#in').value.trim(), full = g.text.replace('___', g.answer), ok = same(t, g.answer) || same(t, full); play(g.a);
      screen(`<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, t ? '' : 'This is the answer')}<p class="big" lang="de">${esc(full)}</p><p>${esc(g.en)}</p>${ok || !t ? '' : `<p>You wrote: ${esc(t)}</p>`}</div><p>${P(g.a)}</p>`, B('go', 'Continue', 'go'), [i, L.gaps.length + 2]); await press(); if (!alive(r)) return;
    }
    const s = L.sound; screen(`<h1>${esc(s.title)}</h1><p>${esc(s.tip)}</p>${s.examples.map((x, i) => LINE({ a: s.a[i], de: x })).join('')}`, B('go', 'Done', 'go'), [i, i + 1]); await press(); return alive(r);
  },
  async build(L, r) {
    let i = 0; const n = L.build.length;
    for (const b of L.build) {
      const words = b.de.split(' '), hard = i >= n / 2; let chosen = [], t;
      if (hard) { screen(`<p class="soft">Say this in German</p><p class="big">${esc(b.en)}</p>${INPUT()}`, B('go', 'Check', 'go') + B('hint', 'Give me the words'), [i, n]); focusIn(); const a = await press(); if (!alive(r)) return; t = a === 'go' ? $('#in').value.trim() : null; }
      if (!hard || t === null) {
        const order = shuffle(words.map((_, j) => j)), one = j => `<button data-act="t${j}" lang="de">${esc(words[j])}</button>`;
        const draw = () => { const y = $('.body')?.scrollTop || 0; screen(`<p class="soft">Put the words in order</p><p class="big">${esc(b.en)}</p><div class="tiles ans">${chosen.map(one).join('')}</div><div class="tiles">${order.filter(j => !chosen.includes(j)).map(one).join('')}</div>`, B('go', 'Check', 'go'), [i, n]); $('.body').scrollTop = chosen.length ? y : 0; };
        for (; ;) { draw(); const a = await press(); if (!alive(r)) return; if (a === 'go') break; const j = +a.slice(1); chosen = chosen.includes(j) ? chosen.filter(x => x !== j) : [...chosen, j]; }
        t = chosen.map(j => words[j]).join(' ');
      }
      const ok = same(t, b.de, ...(b.alts || [])); play(b.a); i++;
      screen(`<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, t ? '' : 'This is the answer')}<p class="big" lang="de">${ok || !t ? esc(b.de) : diff(t, b.de)}</p><p>${esc(b.en)}</p>${ok || !t ? '' : `<p>You wrote: ${esc(t)}</p>`}${b.alts?.length ? `<p class="soft">Also fine: ${b.alts.map(esc).join(' / ')}</p>` : ''}</div><p>${P(b.a)}</p>`, B('go', 'Continue', 'go') + (ok || !t ? '' : B('why', 'Why is mine wrong?')), [i, n]);
      if (await press() === 'why' && alive(r)) {
        wait('Looking at your sentence', [i, n]); let m;
        try { const j = await ask(`You help a ${level()} German learner. ${FIXRULES} Reply with JSON only: {"alsoCorrect":true|false,"why":"max 2 short English sentences"}`, `Task: ${b.en}\nExpected: ${b.de}\nLearner wrote: ${t}`); m = j.alsoCorrect ? `Yours is fine too. ${j.why}` : j.why; } catch { m = 'The AI did not answer. Compare the underlined words.'; }
        if (!alive(r)) return; screen(`<p class="big" lang="de">${diff(t, b.de)}</p><p>You wrote: ${esc(t)}</p><div class="box"><p>${esc(m)}</p></div>`, B('go', 'Continue', 'go'), [i, n]); await press();
      }
      if (!alive(r)) return;
    }
    return true;
  },
  async dictation(L, r) {
    let i = 0; const n = L.dictation.length;
    for (const d of L.dictation) {
      play(d.a); screen(HEAR(d) + INPUT('Write the sentence'), B('go', 'Check', 'go'), [i++, n]); if (fine) focusIn();
      await press(); if (!alive(r)) return; const t = $('#in').value.trim(), ok = same(t, d.de);
      screen(`<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, ok ? 'Every word right' : t ? '' : 'This is the sentence')}<p class="big" lang="de">${ok || !t ? esc(d.de) : diff(t, d.de)}</p>${ok || !t ? '' : `<p>You wrote: ${esc(t)}</p><p>Underlined words are the ones to listen for.</p>`}</div><p>${P(d.a)}</p>`, B('go', 'Continue', 'go'), [i, n]); await press(); if (!alive(r)) return;
    }
    return true;
  },
  async speak(L, r) {
    const items = [...L.chunks.filter(c => !c.de.includes('...')).slice(0, low() ? 3 : 6), { de: L.speak.model, a: L.speak.a, en: L.speak.prompt, last: true }]; let i = 0;
    for (const c of items) {
      play(c.a); let blob, url, note = '';
      for (; ;) {
        screen(`<div class="ctr"><p class="soft">${c.last ? 'Your turn. ' + esc(c.en) : esc(c.en)}</p><p class="big" lang="de">${esc(c.de)}</p><div class="stage">${P(c.a)}<button class="play xl rec ${rec ? 'on' : ''}" data-act="rec" aria-label="${rec ? 'Stop recording' : 'Record yourself'}">${rec ? ICON.stop : ICON.mic}</button>${url && !rec ? `<button class="play" data-act="mine" aria-label="Hear myself">${ICON.listen}</button>` : '<span class="play ghost"></span>'}</div><p class="soft">${rec ? 'Recording. Tap the square when you finish.' : url ? 'Left is the original, right is you. Compare the melody.' : 'Listen, then tap the microphone and copy the melody. Quiet is fine.'}</p></div>${note}`, B('go', 'Next', 'go') + (blob && !rec ? B('check', 'Check my pronunciation') : ''), [i, items.length]); if (note) $('.body').scrollTop = 1e6;
        const a = await press(); if (!alive(r)) return;
        if (a === 'go') { if (rec) await rec.stop(); break; }
        if (a === 'rec') { audio.el.pause(); try { if (rec) { blob = await rec.stop(); url = URL.createObjectURL(blob); note = ''; } else { note = ''; await recStart(); } } catch { note = `<div class="box no">${VD(0, 'The microphone is blocked')}<p>Allow it in the browser settings for this page, or do this step later.</p></div>`; } }
        if (a === 'mine') new Audio(url).play();
        if (a === 'check') { const ck = app.querySelector('[data-act=check]'); ck.disabled = true; ck.textContent = 'Listening ...'; try { const j = await listen(blob, c.de); const v = { clear: 'Clear. A German speaker would understand you.', almost: 'Almost there', again: 'Try it once more' }[j.verdict] || 'Checked'; note = `<div class="box ${j.verdict === 'clear' ? 'ok' : 'no'}">${VD(j.verdict === 'clear', v)}<p>I heard: ${esc(j.heard)}</p>${j.tip ? `<p>${esc(j.tip)}</p>` : ''}</div>`; } catch { note = `<div class="box no">${VD(0, 'The AI did not answer')}<p>Play yourself back and compare with the original.</p></div>`; } }
        if (!alive(r)) return;
      }
      i++;
    }
    return true;
  },
  async write(L, r) {
    screen(`<h1>Write something real</h1><p>${esc(L.write.prompt)}</p><textarea id="in" lang="de" spellcheck="false" aria-label="Your text" placeholder="Mistakes are welcome here"></textarea>${KEYS}<details><summary>I'm stuck, show an example</summary><p lang="de">${esc(L.write.model)}</p></details>`, B('go', 'Check my text', 'go'), [0, 2]);
    let t; do { await press(); if (!alive(r)) return; t = $('#in').value.trim(); if (!t) toast('Write one short sentence first'); } while (!t);
    wait('Reading your text', [1, 2]); let j;
    try { j = await ask(`You are a warm, precise German teacher for a ${level()} learner. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","corrected":"full corrected text","fixes":[{"wrong":"","right":"","why":""}]} with at most 3 fixes, most important first.`, `Task: ${L.write.prompt}\nText: ${t}`); } catch { }
    if (!alive(r)) return; if (!j) { screen(`<h1>Your text is written</h1><p>The AI did not answer, so compare with the example.</p><h2>Yours</h2><div class="box"><p>${esc(t)}</p></div><h2>Example</h2><div class="box ok"><p>${esc(L.write.model)}</p></div>`, B('go', 'Done', 'go'), [2, 2]); await press(); return alive(r); }
    addFixes(j.fixes); screen(feedback(j), B('go', 'Done', 'go'), [2, 2]); await press(); return alive(r);
  },
  async talk(L, r) { return talk(r, L.speak.roleplay, L); },
  async read(L, r) {
    const x = tale(L.id), n = L.questions.length + 2, all = L.paras.flat();
    screen(`${picture(L)}<h1 lang="de">${esc(L.title_de)}</h1><p>${esc(L.intro)}</p><p class="soft">${x.n} words, from ${esc(L.source)}. You don't need to know every word. Tap any word to see what it means.</p>${L.tip ? `<div class="box"><p>${esc(L.tip)}</p></div>` : ''}`, B('go', 'Start reading', 'go') + (S.done[key(L.id, 'read')] ? '' : B('skip', 'Not now')), [0, n]);
    if (await press() === 'skip') { if (alive(r)) skipTale(L.id); return; } if (!alive(r)) return;
    let on = false, at = 0;
    const btn = () => { const b = app.querySelector('[data-act=hear]'); if (b) b.innerHTML = on ? `${ICON.stop} Stop` : `${ICON.play} ${at ? 'Listen on' : 'Listen'}`; };
    const hear = async () => { on = true; btn(); $('#mean').innerHTML = ''; app.querySelector('.w.on')?.classList.remove('on'); const my = hear.n = (hear.n || 0) + 1; while (on && hear.n === my && at < all.length) { const e = app.querySelector(`[data-s="${at}"]`); if (!e) return; app.querySelectorAll('.st.on').forEach(y => y.classList.remove('on')); e.classList.add('on'); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); await play(all[at].a, .95); if (!alive(r) || !on || hear.n !== my) return; at++; await new Promise(y => setTimeout(y, 220)); } if (hear.n !== my) return; on = false; at = 0; app.querySelectorAll('.st.on').forEach(y => y.classList.remove('on')); btn(); };
    screen(`<h1 lang="de">${esc(L.title_de)}</h1>${PAGE(L.paras)}`, `<div class="foot duo"><div id="mean" class="mean" aria-live="polite"></div>${B('hear', '', '')}${B('go', "I've read it", 'go')}</div>`, [1, n]); btn(); mean.L = L; mean.full = true;
    for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'go') break; if (a === 'hear') { if (on) { on = false; audio.el.pause(); btn(); } else hear(); } if (a === 'sen') { on = false; btn(); play(all[mean.s].a, .85); } if (a === 'eng') { $('#mean .soft').textContent = all[mean.s].en; $('#mean [data-act=eng]').remove(); } }
    on = false; audio.el.pause(); let i = 2;
    for (const q of L.questions) {
      const o = shuffle(q.a), good = o.indexOf(q.a[0]), de = L.level[0] === 'B' ? 'lang="de"' : '', show = got => screen(`<p class="soft">What happened in the story?</p><p class="big" ${de}>${esc(q.q)}</p><div class="opts" ${de}>${o.map((t, k) => `<button class="opt ${got === undefined ? '' : k === good ? 'ok' : k === got ? 'no' : 'dim'}" data-act="o${k}" ${got === undefined ? '' : 'disabled'}><span>${esc(t)}</span>${got === undefined ? '' : k === good ? ICON.check : k === got ? ICON.x : ''}</button>`).join('')}</div>`, got === undefined ? '' : B('go', 'Continue', 'go'), [got === undefined ? i - 1 : i, n]);
      show(); const a = await press(); if (!alive(r)) return; show(+a.slice(1)); await press(); if (!alive(r)) return; i++;
    }
    return true;
  },
  async tr(L, r) {
    const n = L.paras.length, kn = key(L.id, 'place'); let i = Math.min(S.done[kn]?.n || 0, n - 1);
    screen(`${picture(L)}<h1>Translate it</h1><p>${n} short parts, one at a time. Write what it means in English, not word for word. You can stop after any part and your place is kept.</p>${i ? `<p class="soft">You are at part ${i + 1}.</p>` : ''}`, B('go', i ? 'Carry on' : 'Start', 'go') + (S.done[key(L.id, 'tr')] ? '' : B('skip', "Skip it for this story")), [i, n]);
    if (await press() === 'skip') { if (alive(r)) { S.done[key(L.id, 'tr')] = stamp({ skip: 1 }); save(); toast('You can still find it under Stories.'); home(); } return; } if (!alive(r)) return;
    for (; i < n; i++) {
      const p = L.paras[i], de = p.map(x => x.de).join(' '), en = p.map(x => x.en).join(' ');
      screen(`<p class="soft">Part ${i + 1} of ${n}. Tap a word if you need it.</p>${PAGE([p])}<textarea id="in" class="tr" lang="en" aria-label="Your translation" placeholder="In English"></textarea>`, `<div class="foot"><div id="mean" class="mean" aria-live="polite"></div>${B('go', 'Check', 'go')}</div>`, [i, n]); mean.L = L; mean.full = false; if (fine) focusIn();
      await press(); if (!alive(r)) return; const t = $('#in').value.trim(); let j = null;
      if (t) { wait('Reading your translation', [i, n]); try { j = await ask(`You check how well a ${L.level} German learner understood a text. They translate German into English; Bulgarian or Turkish is fine too. Judge only the meaning. Ignore spelling, style, tense choice and small words. Reply with JSON only: {"verdict":"right"|"mostly"|"not yet","note":"one short, kind, specific English sentence","missed":[{"de":"German word or phrase from the text","en":"what it means here"}]} with at most 3 items in missed, only for things they left out or misunderstood.`, `German: ${de}\nMeaning: ${en}\nLearner wrote: ${t}`); } catch { } if (!alive(r)) return; }
      const ok = j && j.verdict !== 'not yet', miss = (j?.missed || []).filter(x => x?.de && x?.en).slice(0, 3);
      screen(`${t ? j ? `<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, { right: 'You understood it', mostly: 'Mostly right' }[j.verdict] || 'Not yet')}<p>${esc(j.note)}</p>${miss.map(x => `<p><b lang="de">${esc(x.de)}</b> ${esc(x.en)}</p>`).join('')}</div>` : '<div class="box"><p>The AI did not answer. Compare it yourself below.</p></div>' : ''}${t ? `<h2>Yours</h2><p>${esc(t)}</p>` : ''}<h2>${t ? 'One good translation' : 'This is what it means'}</h2>${p.map(x => LINE(x)).join('')}`, B('go', i + 1 < n ? 'Next part' : 'Finish', 'go') + (i + 1 < n ? B('stop', 'Stop here, keep my place', 'quiet') : ''), [i + 1, n]);
      const a = await press(); if (!alive(r)) return; S.done[kn] = stamp({ n: i + 1 < n ? i + 1 : 0 }); save(); if (a === 'stop') { toast('Your place is kept.'); return history.state ? history.back() : home(); }
    }
    return true;
  }
};
/* ---------- story text ---------- */
const PAGE = paras => { let s = 0; return `<div class="page" lang="de">${paras.map(p => `<p>${p.map(x => `<span class="st" data-s="${s++}">${x.de.split(/([A-Za-zÄÖÜäöüßéà]+)/).map((w, k) => k % 2 ? `<span class="w" data-w="${esc(w)}">${w}</span>` : esc(w)).join('')}</span>`).join(' ')}</p>`).join('')}</div>`; };
let COMMON = {}; const PRE_ = /^(ab|an|auf|aus|bei|ein|fest|heim|her|hin|los|mit|nach|nieder|um|vor|weg|weiter|zu|zurück|zusammen|kaputt|hinaus|hinein|heraus|herein|herunter|hinunter|vorbei|fort|herum|hervor|empor)$/;
/* the end of a separable verb ("wacht ... auf") shows the meaning of the whole verb */
function meaning(w, el) { const G = mean.L.gloss, g = x => G[x.toLowerCase()] ?? COMMON[x.toLowerCase()], l = w.toLowerCase();
  if (PRE_.test(l)) for (const o of el.closest('.st').querySelectorAll('.w')) { const m = g(o.dataset.w); if (o !== el && m && new RegExp(`\\((sich )?${l}[a-zäöüß]{3,}\\)`).test(m)) return m; }
  return g(w) || 'no entry for this word'; }
function mean(el) { app.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); el.classList.add('on'); mean.s = +el.closest('.st').dataset.s; $('#mean').innerHTML = `<p><b lang="de">${esc(el.dataset.w)}</b> ${esc(meaning(el.dataset.w, el))}</p>${mean.full ? `<p class="soft"></p><div class="row"><button class="btn sm" data-act="sen">${ICON.play} Sentence</button><button class="btn sm" data-act="eng">In English</button></div>` : ''}`; requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' })); }
function skipTale(l) { S.done[key(l, 'read')] = S.done[key(l, 'words')] = S.done[key(l, 'tr')] = stamp({ skip: 1 }); save(); toast('It stays under Stories.'); if (history.state) history.back(); else home(); }
const FIX = f => `<div class="box"><p><s>${esc(f.wrong)}</s></p><p><b>${esc(f.right)}</b></p><p class="soft">${esc(f.why)}</p></div>`;
const feedback = j => `<h1>Your feedback</h1><div class="box ok">${VD(1, 'Done well')}<p>${esc(j.good)}</p></div>${j.corrected ? `<h2>Your text, corrected</h2><p class="big" lang="de">${esc(j.corrected)}</p>` : ''}${j.fixes?.length ? `<h2>Worth fixing</h2>${j.fixes.map(FIX).join('')}<p class="soft">These come back in your reviews until they stick.</p>` : '<p class="soft">Nothing to repair.</p>'}`;

/* ---------- level check: 20 tasks from the lessons of one level ---------- */
async function check(v, r) {
  screen(`<div class="ctr">${UE()}<h1>${v} check</h1><p>20 short tasks from your ${v} lessons. It is not an exam and nobody sees it. It only shows which lessons are worth another look.</p></div>`, B('go', 'Start', 'go') + B('skip', 'Not now'), { p: [0, 20], cls: 'mid' }); const a = await press(); if (!alive(r)) return;
  if (a === 'skip') { S.done[`${v}.check`] = stamp({ skip: 1 }); save(); toast(`You can find it under My path, after the ${v} lessons.`); if (history.state) history.back(); else home(); return; }
  const Ls = []; for (const x of INDEX.filter(x => x.level === v && x.ready)) Ls.push(await lesson(x.id)); if (!alive(r)) return;
  const pick = (f, n) => shuffle(Ls.flatMap(f)).slice(0, n), sum = { Words: [0, 0], Grammar: [0, 0], Sentences: [0, 0], Listening: [0, 0] }, weak = {};
  const items = [...pick(L => L.words.map((w, i) => ({ k: 'Words', L, card: `w:${L.id}.${i}` })), 8), ...pick(L => L.gaps.map(g => ({ k: 'Grammar', L, a: g.a, top: `<p class="soft">${esc(g.en)}</p><p class="big" lang="de">${GAPPED(g.text)}</p>`, ph: 'Missing word', de: g.text.replace('___', g.answer), alts: [g.answer] })), 5),
    ...pick(L => L.build.map(b => ({ k: 'Sentences', L, a: b.a, top: `<p class="soft">Say this in German</p><p class="big">${esc(b.en)}</p>`, de: b.de, alts: b.alts || [] })), 4), ...pick(L => L.dictation.map(d => ({ k: 'Listening', L, a: d.a, first: 1, top: HEAR(d), de: d.de, alts: [] })), 3)];
  for (const [i, q] of items.entries()) {
    const p = [i, items.length]; let ok;
    if (q.card) { ok = await askCard(q.card, r, p); if (!alive(r)) return; grade(q.card, ok); }
    else {
      if (q.first) play(q.a); screen(q.top + INPUT(q.ph), B('go', 'Check', 'go'), p); if (!q.first || fine) focusIn(); await press(); if (!alive(r)) return; const t = $('#in').value.trim(); ok = same(t, q.de, ...q.alts); play(q.a);
      screen(`<div class="box ${ok ? 'ok' : 'no'}">${VD(ok, t ? '' : 'This is the answer')}<p class="big" lang="de">${ok || !t || q.k === 'Grammar' ? esc(q.de) : diff(t, q.de)}</p>${ok || !t ? '' : `<p>You wrote: ${esc(t)}</p>`}</div>`, B('go', 'Continue', 'go'), [i + 1, items.length]); await press(); if (!alive(r)) return;
    }
    sum[q.k][1]++; if (ok) sum[q.k][0]++; else weak[q.L.id] = (weak[q.L.id] || 0) + 1;
  }
  const got = Object.values(sum).reduce((x, y) => x + y[0], 0), n = items.length, w = Object.entries(weak).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([l]) => INDEX[l - 1]);
  S.done[`${v}.check`] = stamp({ got, n }); save();
  screen(`<h1>${got} of ${n}</h1><p>${got >= n * .8 ? `${v} is solid. Go on with a good feeling.` : got >= n * .55 ? `You have most of ${v}. Going on is fine, the reviews will bring back the rest.` : `Parts of ${v} have faded. That is normal, and relearning goes much faster than learning.`}</p>${Object.entries(sum).map(([k, [x, y]]) => `<div class="trail"><span class="k">${k}</span><div class="bar"><i style="width:${y ? x / y * 100 : 0}%"></i></div><span>${x} of ${y}</span></div>`).join('')}${w.length ? `<h2>Worth another look</h2>${w.map(x => `<div class="item">${thumb(x.id)}<span><b>Lesson ${x.id}: ${esc(x.title_de)}</b><span class="soft">${esc(x.title_en)}</span></span></div>`).join('')}<p class="soft">Open them under My path. The missed words are already in your reviews.</p>` : ''}`, B('go', 'Done', 'go')); await press(); return alive(r);
}

/* ---------- conversation ---------- */
async function talk(r, role, L) {
  screen(`<h1>Have a conversation</h1><p>${L ? 'Use what you just learned. Short answers are fine, and English is allowed when you are stuck.' : 'Pick any topic. Short answers are fine.'}</p>${item('here', tile('talk'), 'Talk here', 'Type or speak, with help')}${item('copy', tile('copy'), 'Talk in ChatGPT or Claude', 'Copies a prompt that knows your level')}${item('breathe', tile('moon'), 'I feel nervous', 'Take three slow breaths first')}`, '', [0, 1]);
  let a = await press(); if (!alive(r)) return;
  if (a === 'breathe') { screen('<div class="ctr"><h1>In for four, out for six</h1><div class="breath"></div><p>Nobody is listening except a computer. Three breaths are enough, and mistakes here are how you improve.</p></div>', B('here', "I'm ready", 'go'), { p: [0, 1], cls: 'mid' }); a = await press(); if (!alive(r)) return; }
  if (a === 'copy') return external(r, role);
  const words = await known(120); if (!alive(r)) return;
  const sys = `You are a patient conversation partner for a ${level()} German learner. ${role || 'Have a friendly everyday chat. Ask what they want to talk about.'} Speak only simple, natural German at ${level()} level, 1-2 short sentences, and end with one easy question. Prefer these words: ${words}. If the learner makes a mistake, do not lecture: use the correct form naturally in your reply. If they write English, give them the German sentence they need and let them continue. Say du, unless your role is a stranger, official, doctor, landlord, shop worker or customer: then say Sie. Never leave the role. Plain text only, no emoji.`;
  const msgs = [{ role: 'user', content: '(The conversation starts. Say your first line.)' }], ses = crypto.randomUUID?.() || String(Math.random()); let busy = true, note = '', turns = 0;
  const draw = () => {
    if (!$('.chatbar')) { screen('<div class="chat" aria-live="polite"></div><p class="note"></p>', `<div class="foot chatbar"><div class="chips"><button data-act="help">Help me</button>${KEYB}</div><div class="say"><button class="round" data-act="rec"></button>${FIELD('Answer')}<button class="round go" data-act="go" aria-label="Send">${ICON.send}</button></div></div>`, [0, 6]); if (fine) focusIn(); }
    $('.chat').innerHTML = msgs.slice(1).map(m => `<div class="msg ${m.role === 'user' ? 'me' : ''}" lang="de">${esc(m.content)}</div>`).join('') + (busy ? '<div class="dots"><i></i><i></i><i></i></div>' : '');
    $('.note').textContent = note; $('.top .bar i').style.width = Math.min(turns, 6) / 6 * 100 + '%'; $('#end').innerHTML = turns > 1 ? '<button class="btn sm" data-act="end">Finish</button>' : '';
    const m = $('.round[data-act=rec]'); m.classList.toggle('on', !!rec); m.innerHTML = rec ? ICON.stop : ICON.mic; m.setAttribute('aria-label', rec ? 'Stop and send' : 'Speak'); $('.body').scrollTop = 1e6;
  };
  const reply = async () => { busy = true; note = ''; draw(); try { const j = await api('chat', { session: ses, max: 1500, messages: [{ role: 'system', content: sys }, ...msgs] }); if (!alive(r)) return; msgs.push({ role: 'assistant', content: j.text.trim() }); if (!S.settings.quiet) say(j.text); } catch (e) { note = navigator.onLine ? 'The AI did not answer. Press Send to try again.' : 'You are offline. Conversation needs internet.'; } busy = false; if (alive(r)) draw(); };
  await reply(); if (!alive(r)) return;
  for (; ;) {
    a = await press(); if (!alive(r)) return; let t = '';
    if (a === 'end') break;
    if (a === 'help') { note = 'Looking for two easy answers ...'; draw(); try { const j = await ask(`Give a ${level()} German learner two short possible answers. Reply with JSON only: {"answers":["German = English","German = English"]}`, `The partner said: ${msgs.at(-1).content}`); note = 'You could say:\n' + (j.answers || []).join('\n'); } catch { note = 'Try: Ich verstehe nicht. Kannst du das wiederholen? (I do not understand. Can you repeat that?)'; } if (!alive(r)) return; draw(); continue; }
    if (a === 'rec') { window.speechSynthesis?.cancel(); try { if (!rec) { await recStart(); note = 'Recording. Tap the square to send.'; draw(); continue; } const b = await rec.stop(); note = 'Listening ...'; draw(); t = (await listen(b)).heard; } catch { note = 'I could not hear that. Check the microphone or type your answer.'; if (!alive(r)) return; draw(); continue; } if (!alive(r)) return; }
    if (a === 'go') { if (rec) { await rec.stop(); note = ''; } t = $('#in').value.trim(); $('#in').value = ''; if (!t && msgs.at(-1).role === 'user') { await reply(); if (!alive(r)) return; continue; } if (!t) draw(); }
    if (!t) continue; if (msgs.at(-1).role === 'user' && msgs.length > 1) msgs.at(-1).content += ' ' + t; else msgs.push({ role: 'user', content: t }); turns++; await reply(); if (!alive(r)) return;
  }
  if (rec) await rec.stop(); window.speechSynthesis?.cancel(); wait('Collecting your feedback', [6, 6]); let j;
  try { j = await ask(`You are a warm, precise German teacher. Review only the LEARNER lines of this ${level()} conversation. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","fixes":[{"wrong":"","right":"","why":""}]} with at most 4 fixes.`, msgs.slice(1).map(m => (m.role === 'user' ? 'LEARNER: ' : 'PARTNER: ') + m.content).join('\n')); } catch { j = { good: `You kept a German conversation going for ${turns} answers.`, fixes: [] }; }
  if (!alive(r)) return; addFixes(j.fixes); screen(feedback(j), B('go', 'Done', 'go'), [6, 6]); await press(); return alive(r);
}
async function known(n) { const ks = Object.entries(S.cards).filter(([k]) => k.startsWith('w:')).sort((a, b) => b[1].t - a[1].t).slice(0, n); const o = []; for (const [k] of ks) { try { o.push((await cardOf(k)).de); } catch { } } return o.join(', ') || 'basic A1 words'; }
async function external(r, role) {
  const cur = current(), weak = [];
  for (const [k] of Object.entries(S.cards).filter(([k, c]) => k.startsWith('w:') && c.miss > 1).slice(0, 25)) try { weak.push((await cardOf(k)).de); } catch { }
  const fixes = Object.values(S.fixes).sort((a, b) => b.t - a.t).slice(0, 10).map(f => `- "${f.wrong}" should be "${f.right}"`).join('\n');
  const text = `You are my German conversation partner and coach. Use voice if I do.

ABOUT ME
Level: ${level()} (lesson ${cur} of ${INDEX.length} in my course). ${S.settings.about || ''}
Topics I have covered: ${INDEX.slice(0, cur).map(x => x.title_en).join('; ')}.
Words I know: ${await known(200)}.
Words I keep forgetting (use them often): ${weak.join(', ') || 'none yet'}.
My recent mistakes:
${fixes || '- none recorded yet'}

TODAY
${role || 'Ask me what I want to talk about.'}

HOW TO TALK WITH ME
1. Speak standard German at my level, slowly, 1-2 short sentences, and ask one question at a time. Then wait for me.
2. If I get stuck, give me the first two words. If I am still stuck, give me the sentence and let me repeat it.
3. During the talk, correct only mistakes that block understanding. Otherwise use the right form in your answer.
4. If you can hear me, tell me about one sound to improve at a time, and how to move my mouth.
5. Keep it relaxed. Do not give long explanations unless I ask.
6. After about 10 minutes, or when I say "Feierabend", stop and write a report in exactly this format, at most 6 lines:
FIX | what I said | correct German | short reason in English

Start now with your first line.`;
  let ok = 0; try { await navigator.clipboard.writeText(text); ok = 1; } catch { }
  screen(`<h1>${ok ? 'Copied. Now go and talk' : 'Copy the prompt'}</h1>${ok ? '' : '<p>Your browser did not allow copying. Open the prompt below and copy it by hand.</p>'}<p>Paste it into ChatGPT or Claude, then switch on voice. Say "Feierabend" to finish.</p><details><summary>See the prompt</summary><textarea class="fix" readonly aria-label="Prompt">${esc(text)}</textarea></details><h2>When you come back</h2><p>Paste the FIX lines here, so your mistakes return in reviews.</p><textarea id="in" aria-label="Report" placeholder="FIX | ... | ... | ..."></textarea>`, B('go', 'Save my report', 'go') + B('skip', 'No report'), [1, 1]);
  for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'skip') return true; const f = $('#in').value.split('\n').filter(l => /FIX\s*\|/i.test(l)).map(l => l.slice(l.search(/FIX/i)).split('|').map(x => x.trim())).map(([, wrong, right, why]) => ({ wrong, right, why })); const n = addFixes(f); if (n) { toast(n === 1 ? '1 mistake saved for review' : `${n} mistakes saved for review`); return true; } toast('No FIX lines found in that text'); }
}

/* ---------- going through steps ---------- */
/* save the sound and pictures of this lesson and the next one for offline use */
const kept = new Set();
async function keep(n) {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  for (const i of tale(n) ? [n] : [n, n + 1]) {
    if (kept.has(i) || !(tale(i) || INDEX[i - 1]?.ready) || !navigator.onLine) continue; kept.add(i);
    try { const t = JSON.stringify(await lesson(i)); for (const u of new Set([...[...t.matchAll(/"([0-9a-f]{14})"/g)].map(m => `a/${m[1]}.mp3`), ...[...t.matchAll(/"([0-9a-f]{10}[.]webp)"/g)].map(m => `img/${m[1]}`)])) await fetch(u); } catch { kept.delete(i); }
  }
}
async function start(t) {
  const r = ++run; last = Date.now(); working = true; deep();
  try {
    let ok;
    if (t.type === 'review') ok = await review(r);
    else if (t.type === 'free') ok = await talk(r, null, null);
    else if (t.type === 'check') ok = await check(t.v, r);
    else {
      const k = key(t.l, t.s);
      if (ALOUD.includes(t.s) && S.settings.quiet && !S.done[k]) { S.later[k] = stamp({ open: true }); save(); return go(); }
      const L = await lesson(t.l); if (!alive(r)) return; keep(t.l);
      if (ALOUD.includes(t.s)) { screen(`${picture(L)}<h1>${esc(t.title)}</h1><p>${esc(L.speak.prompt)}</p><p class="soft">About ${t.min} minutes. You need a place where you can talk.</p>`, B('go', 'Start', 'go') + B('later', "I can't talk here, do it later"), [0, 1]); const a = await press(); if (!alive(r)) return; if (a === 'later') { S.later[k] = stamp({ open: true }); save(); toast('Saved. It will be waiting for you.'); return history.state ? history.back() : home(); } }
      ok = await T[t.s](L, r); if (ok && alive(r)) { S.done[k] = stamp({}); if (S.later[k]) S.later[k] = stamp({ open: false }); next.last = 'step'; }
    }
    if (!ok || !alive(r)) return; save(); between(t);
  } catch (e) { console.error(e); if (alive(r)) { screen(`<h1>This step did not load</h1><p>${navigator.onLine ? 'Go home and open it again. Your progress is saved.' : 'You are offline. Steps you have opened before still work.'}</p>`, B('home', 'Go home', 'go'), { cls: 'mid' }); } }
}
const go = () => start(next());
async function between(t) {
  const r = run, m = minutes(), tg = target(), n = next(), rest = sinceBreak > 1500, goal = m >= tg; if (rest) sinceBreak = 0;
  const x = t.type === 'story' && tale(t.l), lesDone = x ? t.s === 'tr' : t.type === 'step' && complete(t.l) && STEPS.at(-1)[0] === t.s, can = x ? `You worked through all ${x.n} German words of it.` : lesDone ? INDEX[t.l - 1].title_en : '';
  screen(`<div class="ctr">${UE(lesDone || goal ? 'hop' : 'sm')}<h1>${lesDone ? x ? esc(x.title_de) : `Lesson ${t.l} is done` : goal && !between[day()] ? "That's today's goal" : 'Step done'}</h1>${lesDone ? `<p>${esc(can)}</p>` : ''}<div class="ring" style="--p:${Math.min(100, m / tg * 100)}"><span class="num">${m}</span><span class="soft">of ${tg} min</span></div>${goal ? '<p>You can stop here with a clear conscience, or carry on if it feels good.</p>' : ''}</div>${rest ? '<div class="box"><p><b>Stand up for three minutes.</b> Drink some water and look out of a window. Your memory keeps working while you rest.</p></div>' : ''}`, B('go', `Next: ${esc(n.title)}, ${n.min} min`, 'go') + B('home', 'Stop here', 'quiet'), { cls: 'mid' });
  if (goal) between[day()] = 1; working = false; if (await press() === 'go' && alive(r)) start(n);
}

/* ---------- pages ---------- */
const hello = () => { const h = new Date().getHours(); return h < 11 && h > 3 ? 'Guten Morgen' : h < 18 && h > 3 ? 'Guten Tag' : 'Guten Abend'; };
const tog = (act, on, icon, t) => `<button class="tog" data-act="${act}" aria-pressed="${!!on}">${ICON[on ? 'check' : icon]}<span>${t}</span></button>`;
function home() {
  const r = ++run; working = false; resolver = null; const n = next(), m = minutes(), tg = target(), w = waiting(), q = S.settings.quiet, days = Object.keys(S.days).filter(d => minutes(d) >= 1), gap = days.length ? Math.round((new Date(day()) - new Date(days.sort().filter(d => d !== day()).at(-1) || day())) / 864e5) : 0;
  const k = n.type === 'step' ? STEPS.findIndex(([s]) => s === n.s) : -1;
  screen(`<h1 lang="de">${hello()}</h1><p class="soft">${m >= tg ? "Today's goal is reached. Anything more is a bonus." : gap > 2 && !m ? 'Good to see you again. Nothing is lost, start with this one small step.' : m ? 'Carry on here.' : 'This is your next step.'}</p>
  <div class="post"><button class="hero" data-act="go">${n.l && cover(n.l) ? `<img src="${cover(n.l)}" alt="">` : `<span class="art0">${ICON[n.icon || n.type] || ICON.listen}</span>`}<span class="cap"><b>${esc(n.title)}</b><span class="sub">${esc(n.sub)}</span>${k >= 0 ? `<span class="segs" role="img" aria-label="Step ${k + 1} of 8">${STEPS.map(([s], i) => `<i class="${i === k ? 'now' : handled(n.l, s) ? 'on' : ''}"></i>`).join('')}</span>` : ''}<span class="start">${ICON.play}Start, ${n.min} min</span></span></button></div>
  <div class="trail"><div class="bar"><i style="width:${Math.min(100, m / tg * 100)}%"></i></div><span>${m} of ${tg} min today</span></div>
  <div class="pair">${tog('low', low(), 'moon', 'Low energy')}${tog('quiet', q, 'mute', "Can't talk")}</div>
  ${low() || q ? `<p class="soft small">${low() ? 'Today is 10 minutes, and that counts. ' : ''}${q ? 'Speaking steps are saved for later.' : ''}</p>` : ''}
  ${w.length && !q && !(k >= 0 && w.includes(key(n.l, n.s))) ? item('later', tile('mic'), 'Catch up on speaking', `${w.length} saved for later`) : ''}`, '', { tab: 'home' });
  press().then(a => { if (!alive(r)) return; const s = S.settings;
    if (a === 'go') start(n); else if (a === 'later') start(laterTask(w[0]));
    else if (a === 'low') { S.settings = stamp({ ...s, low: low() ? '' : day() }); save(); home(); }
    else if (a === 'quiet') { S.settings = stamp({ ...s, quiet: !s.quiet }); save(); home(); } });
}
async function practice() {
  const r = ++run, w = waiting(), d = due().length, f = Object.keys(S.fixes).length;
  screen(`<h1>Practice</h1><p class="soft">Extra things for when you have time. None of it is required.</p>
  ${item('free', tile('talk'), 'Free conversation', 'Talk about anything, with help')}
  ${w.length ? item('later', tile('mic'), 'Catch up on speaking', 'Steps you saved for later', `<span class="cnt">${w.length}</span>`) : ''}
  ${d ? item('rev', tile('again'), 'Bring back old words', 'Cards that are due now', `<span class="cnt">${d}</span>`) : ''}
  ${item('ear', tile('listen'), 'Listen while walking', 'Your old scenes, hands free')}
  ${item('fixes', tile('dictation'), 'My mistakes', 'Collected from writing and talking', f ? `<span class="cnt">${f}</span>` : '')}`, '', { tab: 'practice' });
  const a = await press(); if (!alive(r)) return; if (a === 'free') start({ type: 'free' }); else if (a === 'later') start(laterTask(w[0])); else if (a === 'rev') start({ type: 'review' });
}
const TICK = `<span class="tick">${ICON.check}</span>`;
async function path() {
  const r = ++run, c = current(), full = l => STEPS.every(([s]) => S.done[key(l, s)]), of = v => INDEX.filter(x => x.level === v), cl = INDEX[c - 1].level;
  const row = x => item(`l${x.id}`, thumb(x.id), `${x.id}. ${esc(x.title_de)}`, `${esc(x.title_en)}${x.ready ? '' : ' (coming)'}`, full(x.id) ? TICK : '', x.id === c ? 'now' : '', x.ready ? '' : 'disabled');
  const test = v => { const t = S.done[`${v}.check`]; return of(v).every(x => x.ready) ? item(`c${v}`, tile('test'), `${v} check`, t?.n ? `Last time: ${t.got} of ${t.n}` : 'See what sticks, 8 minutes', t?.n ? TICK : '') : ''; };
  screen(`<h1>My path</h1><p class="soft">76 lessons, and a story after every second one. You are at lesson ${c}.</p><div class="lv">${LEVELS.map(v => `<button data-jump="${v}" class="${v === cl ? 'on' : ''}">${v}</button>`).join('')}</div>${LEVELS.map(v => `<div class="lh" id="${v}"><h2>${v}</h2><span class="soft">${of(v).filter(x => full(x.id)).length} of ${of(v).length} done</span></div>${of(v).map(row).join('')}${test(v)}`).join('')}`, '', { tab: 'path' });
  const body = $('.body'), lv = [...app.querySelectorAll('[data-jump]')]; lv.forEach(b => b.onclick = () => $('#' + b.dataset.jump).scrollIntoView({ behavior: 'smooth' }));
  body.onscroll = () => { if (!body.isConnected) return; const y = body.getBoundingClientRect().top + 100, v = LEVELS.filter(v => $('#' + v).getBoundingClientRect().top <= y).at(-1) || 'A1'; lv.forEach(b => b.classList.toggle('on', b.dataset.jump === v)); };
  if (c > 3) app.querySelector('.item.now')?.scrollIntoView({ block: 'center' });
  const a = await press(); if (!alive(r)) return; if (a[0] === 'c') return start(checkTask(a.slice(1))); const l = +a.slice(1), x = INDEX[l - 1];
  screen(`${picture(x)}<h1 lang="de">${esc(x.title_de)}</h1><p>${esc(x.title_en)}</p>${STEPS.map(([s, t, m]) => item(s, tile(s), t, `${m} min`, S.done[key(l, s)] ? TICK : '')).join('')}${l > c ? '<p class="soft">You can jump ahead. Your normal path stays where it is.</p>' : ''}`, '', { back: 'path' });
  const s = await press(); if (!alive(r)) return; const st = STEPS.find(x => x[0] === s); start({ type: 'step', l, s, title: st[1], min: st[2] });
}
async function stories() {
  const r = ++run, read = x => { const d = S.done[key(x.id, 'read')]; return d && !d.skip; }, nx = STORY.find(x => !read(x)), c = current();
  const row = x => item(x.id, thumb(x.id), esc(x.title_de), `${esc(x.title_en)}, ${x.n} words`, read(x) ? TICK : '', x === nx ? 'now' : '');
  screen(`<h1>Stories</h1><p class="soft">Children's stories, short at first and a full page later. Any of them is open, but the first ones are the easiest.</p>${LEVELS.map(v => { const g = STORY.filter(x => x.level === v); return g.length ? `<div class="lh"><h2>${v}</h2><span class="soft">${g.filter(read).length} of ${g.length} read</span></div>${g.map(row).join('')}` : ''; }).join('')}`, '', { tab: 'stories' });
  if (nx && nx !== STORY[0]) app.querySelector('.item.now')?.scrollIntoView({ block: 'nearest' });
  const l = await press(); if (!alive(r)) return; const x = tale(l), ds = s => { const d = S.done[key(l, s)]; return d && !d.skip ? TICK : ''; };
  screen(`${picture(x)}<h1 lang="de">${esc(x.title_de)}</h1><p>${esc(x.title_en)}</p>${TALE(x).map(([s, t, m]) => item(s, tile(s), t, `${m} min`, ds(s))).join('')}${x.after > c ? `<p class="soft">Easier after lesson ${x.after}, but you can try it now.</p>` : ''}`, '', { back: 'stories' });
  const s = await press(); if (!alive(r)) return; const st = TALE(x).find(y => y[0] === s); start({ type: 'story', l, s, title: st[1], min: st[2], sub: x.title_de });
}
async function ear() {
  const r = ++run, ids = ready().map(x => x.id).filter(i => S.done[key(i, 'listen')]); if (!ids.length) { screen(`<div class="ctr">${UE()}<h1>Listen while walking</h1><p>Finish your first listening step. Its scene then plays here, hands free.</p></div>`, '', { back: 'practice', cls: 'mid' }); return; }
  screen(`<div class="ctr"><h1>Listen while walking</h1><p class="soft">Your old scenes, one after another. After each line there is a pause, so you can repeat it.</p><div class="wave">${'<i></i>'.repeat(9)}</div><p class="big" id="now" lang="de"></p><p class="soft" id="en"></p></div>`, B('practice', 'Stop', 'go'), { back: 'practice', cls: 'mid' }); working = true;
  while (alive(r)) for (const i of shuffle(ids)) {
    let L; try { L = await lesson(i); } catch { await new Promise(x => setTimeout(x, 1500)); continue; }
    for (const l of L.dialogue) {
      if (!alive(r)) return; $('#now').textContent = l.de; $('#en').textContent = l.en; $('.wave').classList.remove('off'); const t0 = Date.now(); await play(l.a, .92); if (!alive(r)) return;
      $('.wave').classList.add('off'); await new Promise(x => setTimeout(x, Math.max(1000, (Date.now() - t0) * .9)));
    }
  }
}
function fixes() { ++run; const f = Object.values(S.fixes).sort((a, b) => b.t - a.t); screen(f.length ? `<h1>My mistakes</h1><p class="soft">They come back in your reviews until they stick.</p>${f.slice(0, 60).map(FIX).join('')}` : `<div class="ctr">${UE()}<h1>No mistakes yet</h1><p>Mistakes from your writing and conversations are collected here and come back in reviews.</p></div>`, '', { back: 'practice', cls: f.length ? '' : 'mid' }); }

/* ---------- settings and first start ---------- */
const estimate = m => { const h = (76 * 1.35 * 60 + STORY.reduce((a, x) => a + TALE(x).reduce((b, y) => b + y[2], 0), 0)) / m; return h < 14 ? `${Math.round(h)} days` : `${Math.round(h / 7)} weeks`; };
const info = m => `About ${estimate(m)} to work through all 76 lessons and the stories.`, PRE = [15, 30, 45, 60, 90, 120, 180, 240], hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`;
const MINS = m => `<div class="mins"><button data-min="-1" aria-label="Less time">${ICON.minus}</button><output><span class="num">${m}</span>minutes a day</output><button data-min="1" aria-label="More time">${ICON.plus}</button></div><div class="chips">${PRE.map(x => `<button data-to="${x}" class="${x === m ? 'on' : ''}">${hm(x)}</button>`).join('')}</div><p id="info" class="soft">${info(m)}</p>`;
function minsOn(f) {
  let m = +$('.mins .num').textContent;
  const set = x => { m = Math.max(10, Math.min(300, x)); $('.mins .num').textContent = m; $('#info').textContent = info(m); app.querySelectorAll('[data-to]').forEach(b => b.classList.toggle('on', +b.dataset.to === m)); f(m); };
  app.querySelectorAll('[data-min]').forEach(b => b.onclick = () => set(b.dataset.min > 0 ? m + (m >= 60 ? 15 : 5) : m - (m > 60 ? 15 : 5))); app.querySelectorAll('[data-to]').forEach(b => b.onclick = () => set(+b.dataset.to));
}
const CUES = ['After my morning coffee', 'In my lunch break', 'After work', 'In the evening, on the sofa'], CUE = p => `<div class="chips">${CUES.map(c => `<button data-cue="${c}" class="${c === p ? 'on' : ''}">${c}</button>`).join('')}</div><input id="plan" type="text" value="${esc(p)}" maxlength="200" enterkeyhint="done" aria-label="When you will start" placeholder="Or write your own">`;
const cueOn = f => { const i = $('#plan'), mark = () => { app.querySelectorAll('[data-cue]').forEach(b => b.classList.toggle('on', b.dataset.cue === i.value)); f(i.value.trim()); }; i.oninput = mark; app.querySelectorAll('[data-cue]').forEach(b => b.onclick = () => { i.value = b.dataset.cue; mark(); }); };
const ABOUT = a => `<textarea id="about" maxlength="600" aria-label="About you" placeholder="I speak English and ... My goal is ...">${esc(a)}</textarea>`, aboutOn = f => $('#about').addEventListener('input', e => f(e.target.value.trim()));
function settings() {
  ++run; const s = S.settings, put = o => { S.settings = stamp({ ...S.settings, ...o }); save(); };
  const n = [[Object.keys(S.days).filter(d => minutes(d) >= 1).length, 'days practised'], [Object.keys(S.cards).filter(k => k.startsWith('w:') && S.cards[k].b > 2).length, 'words that stick'], [Object.keys(S.days).reduce((a, d) => a + minutes(d), 0), 'minutes in total']];
  screen(`<h1>Settings</h1><p class="soft">Changes are saved by themselves.</p><h2>Time per day</h2>${MINS(s.min)}<h2>When you start</h2><p class="soft">A fixed moment makes starting easier.</p>${CUE(s.plan)}<h2>About you</h2><p class="soft">Added to the prompt you copy into ChatGPT or Claude: other languages, job, goals.</p>${ABOUT(s.about)}<h2>So far</h2><div class="stats">${n.map(([x, t]) => `<div><span class="num">${x}</span><span class="soft small">${t}</span></div>`).join('')}</div><p class="soft">${sync.ok ? 'Progress is saved and synced.' : 'Progress is saved on this device. It syncs when you are online.'}</p><p><a class="lnk" href="credits.html">Picture credits</a></p>`, '', { tab: 'set' });
  minsOn(min => put({ min })); cueOn(plan => put({ plan })); aboutOn(about => put({ about }));
}
async function setup() {
  const r = ++run, d = { min: S.settings.min, plan: S.settings.plan || '', about: S.settings.about || '' }; let i = 0;
  const pages = [
    () => { screen(`${UE('sm')}<h1>How much time do you want to give it?</h1><p class="soft">Start smaller than you think. You can change this any day.</p>${MINS(d.min)}`, B('go', 'Continue', 'go'), { p: [1, 3], first: 1 }); minsOn(m => d.min = m); },
    () => { screen(`<h1>When will you start?</h1><p class="soft">Tie it to something you already do. That makes starting much easier.</p>${CUE(d.plan)}`, B('go', 'Continue', 'go'), { p: [2, 3], back: 'prev' }); cueOn(p => d.plan = p); },
    () => { screen(`<h1>Anything the AI should know?</h1><p class="soft">Other languages you speak, your job, your goal. You can leave this empty.</p>${ABOUT(d.about)}`, B('go', 'Start learning', 'go'), { p: [3, 3], back: 'prev' }); aboutOn(a => d.about = a); }];
  while (i < 3) { pages[i](); const a = await press(); if (!alive(r)) return; i += a === 'prev' ? -1 : 1; }
  S.settings = stamp({ ...S.settings, ...d }); save(); home();
}
async function login(msg = '') {
  const r = ++run; screen(`${UE()}<h1>Deutsch Sprint</h1><p>German for life and work, one small step at a time.</p><label for="in">Your passcode</label><input id="in" type="password" autocomplete="current-password" enterkeyhint="go"><p class="soft">You only need it once on this device.</p>${msg ? `<div class="box no" role="alert"><p>${esc(msg)}</p></div>` : ''}`, B('go', 'Open', 'go'), { cls: 'mid' });
  for (; ;) { await press(); if (!alive(r)) return; const v = $('#in').value.trim(); if (v) { localStorage.dsPass = v; return boot(true); } toast('Type your passcode first'); }
}
async function boot(check) {
  const m = /[#&]k=([^&]+)/.exec(location.hash); if (m) { localStorage.dsPass = decodeURIComponent(m[1]); history.replaceState(null, '', location.pathname); check = true; }
  if (!localStorage.dsPass) return login();
  try { [INDEX, { STORY, COMMON }] = await Promise.all(['index', 'stories'].map(f => fetch(`data/${f}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }))); } catch { screen('<h1>No connection</h1><p>Open the app once with internet. After that, opened lessons also work offline.</p>', B('reload', 'Try again', 'go'), { cls: 'mid' }); await press(); return location.reload(); }
  try { if (check || !(S.settings.t > 1)) { wait('Opening'); await sync(); if (!sync.ok && !(S.settings.t > 1)) return login('The server did not answer. Check your internet and try again.'); } else sync().then(() => { if (!working && $('.post')) home(); }).catch(() => login('That passcode is no longer valid.')); }
  catch { delete localStorage.dsPass; return login('That passcode is not right. Check for typing mistakes.'); }
  S.settings.t > 1 ? home() : setup();
}
addEventListener('visibilitychange', () => { if (document.hidden) { localStorage.ds = JSON.stringify(S); if (dirty) sync().catch(() => { }); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
boot();
