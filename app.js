// Deutsch Sprint. Plain JavaScript, no build step.
const API = 'https://lmtcjredhxaqpmndkxyx.supabase.co/functions/v1/api';
const $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };
const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M6 3l15 9-15 9z"/></svg>', stop: '<svg viewBox="0 0 24 24"><path d="M5 5h14v14H5z"/></svg>', mic: '<svg viewBox="0 0 24 24"><path d="M12 15a4 4 0 004-4V6a4 4 0 00-8 0v5a4 4 0 004 4zm7-4a7 7 0 01-6 6.900V21h-2v-3.100A7 7 0 015 11h2a5 5 0 0010 0z"/></svg>' };

/* ---------- saved progress ---------- */
const blank = () => ({ settings: { t: 0, min: 45, plan: '' }, done: {}, cards: {}, later: {}, days: {}, fixes: {} });
let S = blank(); try { S = { ...blank(), ...JSON.parse(localStorage.ds || '{}') }; } catch { }
let rev = +localStorage.dsRev || 0, dirty = localStorage.dsDirty === '1', INDEX = [], lessons = {};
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
function next() {
  const d = due(), n = low() ? 8 : 20;
  if (d.length >= 6 && next.last !== 'review') return { type: 'review', title: 'Bring back old words', min: Math.max(2, Math.round(Math.min(d.length, n) * .25)), sub: `${Math.min(d.length, n)} cards` };
  const lv = !low() && LEVELS.find(v => levelDone(v) && !S.done[`${v}.check`]); if (lv) return checkTask(lv);
  const l = INDEX[current() - 1]; const st = STEPS.find(([s]) => !handled(l.id, s));
  if (st) return { type: 'step', l: l.id, s: st[0], title: st[1], min: st[2], sub: `Lesson ${l.id}: ${l.title_de}` };
  const w = waiting(); if (w.length) return laterTask(w[0]);
  if (d.length) return { type: 'review', title: 'Bring back old words', min: 2, sub: `${Math.min(d.length, n)} cards` };
  return { type: 'free', title: 'Talk about anything', min: 10, sub: 'All ready lessons are done' };
}
const LEVELS = ['A1', 'A2', 'B1', 'B2'], levelDone = v => INDEX.filter(x => x.level === v).every(x => x.ready && complete(x.id));
const checkTask = v => ({ type: 'check', v, title: `${v} check`, min: 8, sub: 'See what sticks and what to refresh' });
const laterTask = k => { const [l, s] = k.split('.'), st = STEPS.find(x => x[0] === s); return { type: 'step', l: +l, s, title: st[1], min: st[2], sub: `From lesson ${l}: ${INDEX[l - 1].title_de}` }; };

/* ---------- screen helpers ---------- */
let run = 0;
const alive = r => r === run;
function screen(body, foot = '', p = null) { app.innerHTML = (p ? `<div class="top"><button class="x" data-act="home" aria-label="Stop and go home">×</button><div class="bar"><i style="width:${Math.round(p[0] / p[1] * 100)}%"></i></div></div>` : '') + body + (foot ? `<div class="foot row">${foot}</div>` : ''); scrollTo(0, 0); }
const B = (act, label, cls = '') => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;
const P = (id, rate = 1, xl = '') => `<button class="play ${xl}" data-play="${id}" data-rate="${rate}" aria-label="Play${rate < 1 ? ' slowly' : ''}">${ICON.play}</button>`;
let resolver = null;
const press = () => new Promise(r => resolver = r); // resolves with the pressed data-act
app.addEventListener('click', e => {
  const p = e.target.closest('[data-play]'); if (p) { play(p.dataset.play, +p.dataset.rate); return; }
  const k = e.target.closest('[data-char]'); if (k) { const i = $('#in'); i.setRangeText(k.dataset.char, i.selectionStart, i.selectionEnd, 'end'); i.focus(); return; }
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'home') { audio.el.pause(); window.speechSynthesis?.cancel(); if (rec) rec.stop(); save(); return home(); }
  if (resolver) { const r = resolver; resolver = null; r(a); }
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'in' && e.target.tagName === 'INPUT') { e.preventDefault(); app.querySelector('.foot .go')?.click(); } });
const KEYS = '<div class="keys" aria-label="German letters">' + [...'äöüß'].map(c => `<button data-char="${c}" type="button">${c}</button>`).join('') + '</div>';
const INPUT = (ph = 'Type in German') => `<input id="in" type="text" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${ph}">${KEYS}`;
const gender = d => { const m = /^(der|die|das) /.exec(d); return m ? `<span class="${m[1]}">${esc(d)}</span>` : esc(d); };
const norm = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[’'`]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const same = (a, ...b) => b.some(x => norm(a) === norm(x));
const diff = (typed, right) => { const t = norm(typed).split(' '); return right.split(' ').map(w => t.includes(norm(w)) ? esc(w) : `<b><u>${esc(w)}</u></b>`).join(' '); };

/* ---------- cards ---------- */
const GAP = [10 / 1440, 1, 3, 7, 16, 35, 80];
function grade(k, ok) { const c = S.cards[k] || { b: 0 }; const b = ok ? Math.min(c.b + 1, GAP.length - 1) : 0; S.cards[k] = stamp({ b, due: Date.now() + GAP[b] * 864e5 * (b > 1 ? .9 + Math.random() * .2 : 1), miss: (c.miss || 0) + (ok ? 0 : 1) }); save(); }
async function cardOf(k) { if (k.startsWith('x:')) { const f = S.fixes[k.slice(2)]; return f && { fix: f, de: f.right }; } const [l, i] = k.slice(2).split('.'); return (await lesson(+l)).words[i]; }
async function askCard(k, r, p) { // returns true if known
  const w = await cardOf(k); if (!w || !alive(r)) return true;
  screen(w.fix ? `<p class="soft">Repair this sentence</p><p class="big">${esc(w.fix.wrong)}</p>${INPUT('Write it correctly')}`
    : `${w.pic ? `<img class="pic" src="img/${w.pic}" alt="">` : `<div class="emo" aria-hidden="true">${esc(w.emoji)}</div>`}<p class="big">${esc(w.en)}</p><p class="soft">Say it aloud or in your head, then type it.</p>${INPUT()}`, B('show', 'Check', 'go'), p);
  $('#in').focus({ preventScroll: true }); await press(); if (!alive(r)) return;
  const typed = $('#in').value.trim(), ok = same(typed, w.de), noArt = !ok && /^(der|die|das) /.test(w.de) && same(typed.replace(/^(der|die|das) /i, ''), w.de.slice(4));
  if (w.a) play(w.a);
  screen(`<div class="box ${ok ? 'ok' : 'no'}"><p class="big">${gender(w.de)}</p>${w.pl ? `<p class="soft">Plural: ${esc(w.pl)}</p>` : ''}${typed && !ok ? `<p>You wrote: ${esc(typed)}${noArt ? '. The word is right. Check the article.' : ''}</p>` : ''}${w.fix ? `<p>${esc(w.fix.why)}</p>` : ''}</div>${w.ex_de ? `<div class="line">${P(w.xa)}<span>${esc(w.ex_de)}</span><span class="en">${esc(w.ex_en)}</span></div>` : ''}`,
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
const T = {
  async listen(L, r) {
    screen(`<h1>${esc(L.title_de)}</h1><p>${esc(L.goal)}</p><div class="box"><p><b>The scene.</b> ${esc(L.scene)}</p></div><p>Listen first without text. Catch any word you can. You don't need to understand it all.</p>`, B('go', 'Play the scene', 'go'), [0, 3]);
    await press(); if (!alive(r)) return;
    const all = async (rate, on) => { for (const [i, l] of L.dialogue.entries()) { if (!alive(r) || all.stop) return; on?.(i); await play(l.a, rate); await new Promise(x => setTimeout(x, 250)); } on?.(-1); };
    screen(`<h1>Just listen</h1><p class="soft">${esc(L.scene)}</p>`, B('go', 'Continue', 'go'), [1, 3]); all.stop = false; all(1); await press(); all.stop = true; audio.el.pause(); if (!alive(r)) return;
    screen(`<h1>Now with the text</h1><div>${L.dialogue.map((l, i) => `<div class="line" id="l${i}">${P(l.a)}<span>${esc(l.de)}</span><span class="en">${esc(l.en)}</span></div>`).join('')}</div>`, B('all', 'Play all slowly') + B('go', 'Got the idea', 'go'), [2, 3]);
    const mark = i => app.querySelectorAll('.line').forEach((e, j) => e.classList.toggle('on', i === j));
    for (; ;) { const a = await press(); if (!alive(r)) return; all.stop = true; audio.el.pause(); if (a === 'go') return true; await new Promise(x => setTimeout(x, 350)); all.stop = false; all(.8, mark); }
  },
  async words(L, r) {
    const n = L.words.length, size = low() ? 3 : 5; let c = 0;
    for (let i = 0; i < n; i += size) {
      const g = L.words.slice(i, i + size).map((w, j) => [w, `w:${L.id}.${i + j}`]);
      for (const [w] of g) {
        play(w.a); screen(`${w.pic ? `<img class="pic" src="img/${w.pic}" alt="">` : `<div class="emo" aria-hidden="true">${esc(w.emoji)}</div>`}<div class="row" style="align-items:center;flex-wrap:nowrap">${P(w.a)}<span class="big">${gender(w.de)}</span></div><p>${esc(w.en)}${w.pl ? `<br><span class="soft">Plural: ${esc(w.pl)}</span>` : ''}</p><div class="line">${P(w.xa)}<span>${esc(w.ex_de)}</span><span class="en">${esc(w.ex_en)}</span></div><p class="soft small">Say it once out loud, or move your lips silently.</p>`, B('go', 'Next', 'go'), [c++, n * 2]);
        await press(); if (!alive(r)) return;
      }
      for (const [, k] of shuffle(g)) { const ok = await askCard(k, r, [c++, n * 2]); if (!alive(r)) return; grade(k, ok); if (!ok) { await askCard(k, r, [c, n * 2]); if (!alive(r)) return; } }
    }
    return true;
  },
  async pattern(L, r) {
    const p = L.pattern;
    screen(`<h1>${esc(p.title)}</h1><p>${esc(p.explain)}</p><div class="box"><p><b>You already know this:</b> ${esc(p.bridge)}</p></div>${p.examples.map(x => `<div class="line">${P(x.a)}<span>${esc(x.de)}</span><span class="en">${esc(x.en)}</span></div>`).join('')}`, B('go', 'Try it', 'go'), [0, L.gaps.length + 2]);
    await press(); if (!alive(r)) return; let i = 1;
    for (const g of L.gaps) {
      screen(`<p class="soft">${esc(g.en)}</p><p class="big">${esc(g.text).replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}</p>${INPUT('Missing word')}`, B('go', 'Check', 'go'), [i++, L.gaps.length + 2]); $('#in').focus({ preventScroll: true });
      await press(); if (!alive(r)) return; const t = $('#in').value, full = g.text.replace('___', g.answer), ok = same(t, g.answer) || same(t, full); play(g.a);
      screen(`<div class="box ${ok ? 'ok' : 'no'}"><p class="big">${esc(full)}</p><p>${ok ? 'Right.' : t ? `You wrote: ${esc(t)}` : 'Now you have seen it.'}</p></div>`, B('go', 'Continue', 'go'), [i, L.gaps.length + 2]); await press(); if (!alive(r)) return;
    }
    const s = L.sound; screen(`<h1>${esc(s.title)}</h1><p>${esc(s.tip)}</p>${s.examples.map((x, i) => `<div class="line">${P(s.a[i])}<span>${esc(x)}</span></div>`).join('')}`, B('go', 'Done', 'go'), [i, i + 1]); await press(); return alive(r);
  },
  async build(L, r) {
    let i = 0; const n = L.build.length;
    for (const b of L.build) {
      const words = b.de.split(' '), hard = i >= n / 2; let chosen = [], t;
      if (hard) { screen(`<p class="soft">Say this in German</p><p class="big">${esc(b.en)}</p>${INPUT()}`, B('hint', 'Give me the words') + B('go', 'Check', 'go'), [i, n]); $('#in').focus({ preventScroll: true }); const a = await press(); if (!alive(r)) return; t = a === 'go' ? $('#in').value : null; }
      if (!hard || t === null) {
        const order = shuffle(words.map((_, j) => j));
        const draw = () => screen(`<p class="soft">Put the words in order</p><p class="big">${esc(b.en)}</p><div class="tiles ans">${chosen.map(j => `<button data-act="t${j}">${esc(words[j])}</button>`).join('')}</div><div class="tiles">${order.filter(j => !chosen.includes(j)).map(j => `<button data-act="t${j}">${esc(words[j])}</button>`).join('')}</div>`, B('go', 'Check', 'go'), [i, n]);
        for (; ;) { draw(); const a = await press(); if (!alive(r)) return; if (a === 'go') break; const j = +a.slice(1); chosen = chosen.includes(j) ? chosen.filter(x => x !== j) : [...chosen, j]; }
        t = chosen.map(j => words[j]).join(' ');
      }
      const ok = same(t, b.de, ...(b.alts || [])); play(b.a); i++;
      screen(`<div class="box ${ok ? 'ok' : 'no'}"><p class="big">${ok ? esc(b.de) : diff(t, b.de)}</p>${ok ? '<p>Right.</p>' : `<p>You wrote: ${esc(t) || 'nothing yet'}</p>`}${b.alts?.length ? `<p class="soft">Also fine: ${b.alts.map(esc).join(' / ')}</p>` : ''}</div>`, B('go', 'Continue', 'go') + (ok || !t ? '' : B('why', 'Why is mine wrong?')), [i, n]);
      if (await press() === 'why' && alive(r)) { screen('<p>Looking at your sentence ...</p>', '', [i, n]); let m; try { const j = await ask(`You help a ${level()} German learner. ${FIXRULES} Reply with JSON only: {"alsoCorrect":true|false,"why":"max 2 short English sentences"}`, `Task: ${b.en}\nExpected: ${b.de}\nLearner wrote: ${t}`); m = j.alsoCorrect ? `Yours is fine too. ${j.why}` : j.why; } catch { m = 'The AI did not answer. Compare the underlined words.'; } if (!alive(r)) return; screen(`<div class="box"><p>${esc(m)}</p></div><p class="big">${esc(b.de)}</p>`, B('go', 'Continue', 'go'), [i, n]); await press(); }
      if (!alive(r)) return;
    }
    return true;
  },
  async dictation(L, r) {
    let i = 0; const n = L.dictation.length;
    for (const d of L.dictation) {
      play(d.a); screen(`<h1>Write what you hear</h1><div class="row" style="justify-content:center;margin:1rem 0">${P(d.a, 1, 'xl')}</div><p style="text-align:center"><button class="btn quiet" data-play="${d.a}" data-rate=".7">Play slowly</button></p>${INPUT('Write the sentence')}`, B('go', 'Check', 'go'), [i++, n]);
      await press(); if (!alive(r)) return; const t = $('#in').value, ok = same(t, d.de);
      screen(`<div class="box ${ok ? 'ok' : 'no'}"><p class="big">${ok ? esc(d.de) : diff(t, d.de)}</p>${ok ? '<p>Every word right.</p>' : `<p>You wrote: ${esc(t) || 'nothing yet'}</p><p class="soft">Underlined words are the ones to listen for.</p>`}</div><p>${P(d.a)}</p>`, B('go', 'Continue', 'go'), [i, n]); await press(); if (!alive(r)) return;
    }
    return true;
  },
  async speak(L, r) {
    const items = [...L.chunks.filter(c => !c.de.includes('...')).slice(0, low() ? 3 : 6), { de: L.speak.model, a: L.speak.a, en: L.speak.prompt, last: true }]; let i = 0;
    for (const c of items) {
      play(c.a); let blob, url, note = '';
      for (; ;) {
        screen(`<p class="soft">${c.last ? 'Your turn. ' + esc(c.en) : esc(c.en)}</p><p class="big">${esc(c.de)}</p><div class="row" style="align-items:center">${P(c.a)}<button class="play xl ${rec ? 'rec on' : 'rec'}" data-act="rec" aria-label="${rec ? 'Stop recording' : 'Record yourself'}">${rec ? ICON.stop : ICON.mic}</button>${url ? '<button class="btn" data-act="mine">Hear myself</button>' : ''}</div><p class="soft small">${rec ? 'Recording. Press the square when you finish.' : 'Listen, then copy the melody. Too quiet is fine.'}</p>${note}`, B('check', 'Check my pronunciation') + B('go', 'Next', 'go'), [i, items.length]);
        const ck = app.querySelector('[data-act=check]'); ck.disabled = !blob || !!rec;
        const a = await press(); if (!alive(r)) return;
        if (a === 'go') { if (rec) await rec.stop(); break; }
        if (a === 'rec') { audio.el.pause(); try { if (rec) { blob = await rec.stop(); url = URL.createObjectURL(blob); note = ''; } else await recStart(); } catch { note = '<div class="box no"><p>The microphone is blocked. Allow it in the browser settings for this page, or do this step later.</p></div>'; } }
        if (a === 'mine') new Audio(url).play();
        if (a === 'check') { ck.disabled = true; ck.textContent = 'Listening ...'; try { const j = await listen(blob, c.de); const v = { clear: 'Clear. A German speaker would understand you.', almost: 'Almost there.', again: 'Try it once more.' }[j.verdict] || ''; note = `<div class="box ${j.verdict === 'clear' ? 'ok' : ''}"><p><b>${v}</b></p><p>I heard: ${esc(j.heard)}</p>${j.tip ? `<p>${esc(j.tip)}</p>` : ''}</div>`; } catch { note = '<div class="box no"><p>The AI did not answer. Use "Hear myself" and compare with the original.</p></div>'; } }
        if (!alive(r)) return;
      }
      i++;
    }
    return true;
  },
  async write(L, r) {
    screen(`<h1>Write something real</h1><p>${esc(L.write.prompt)}</p><textarea id="in" lang="de" spellcheck="false" placeholder="Mistakes are welcome here"></textarea>${KEYS}<details><summary>I'm stuck, show an example</summary><p>${esc(L.write.model)}</p></details>`, B('go', 'Check my text', 'go'), [0, 2]);
    let t; do { await press(); if (!alive(r)) return; t = $('#in').value.trim(); if (!t) toast('Write one short sentence first'); } while (!t);
    screen('<p>Reading your text ...</p>', '', [1, 2]); let j;
    try { j = await ask(`You are a warm, precise German teacher for a ${level()} learner. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","corrected":"full corrected text","fixes":[{"wrong":"","right":"","why":""}]} with at most 3 fixes, most important first.`, `Task: ${L.write.prompt}\nText: ${t}`); } catch { }
    if (!alive(r)) return; if (!j) { screen(`<h1>Your text is written</h1><p>The AI did not answer, so compare with the example.</p><div class="box"><p>${esc(t)}</p></div><div class="box ok"><p>${esc(L.write.model)}</p></div>`, B('go', 'Done', 'go'), [2, 2]); await press(); return alive(r); }
    addFixes(j.fixes); screen(feedback(j), B('go', 'Done', 'go'), [2, 2]); await press(); return alive(r);
  },
  async talk(L, r) { return talk(r, L.speak.roleplay, L); }
};
const feedback = j => `<h1>Your feedback</h1><div class="box ok"><p>${esc(j.good)}</p>${j.corrected ? `<p class="big">${esc(j.corrected)}</p>` : ''}</div>${(j.fixes || []).map(f => `<div class="box"><p><s>${esc(f.wrong)}</s><br><b>${esc(f.right)}</b></p><p class="soft">${esc(f.why)}</p></div>`).join('')}<p class="soft">${j.fixes?.length ? 'These come back in your reviews until they stick.' : 'Nothing to repair.'}</p>`;

/* ---------- level check: 20 tasks from the lessons of one level ---------- */
async function check(v, r) {
  screen(`<h1>${v} check</h1><p>20 short tasks from your ${v} lessons. It is not an exam and nobody sees it. It only shows which lessons are worth another look.</p>`, B('skip', 'Not now') + B('go', 'Start', 'go')); const a = await press(); if (!alive(r)) return;
  if (a === 'skip') { S.done[`${v}.check`] = stamp({ skip: 1 }); save(); toast(`You can find it under My path, after the ${v} lessons.`); home(); return; }
  const Ls = []; for (const x of INDEX.filter(x => x.level === v && x.ready)) Ls.push(await lesson(x.id)); if (!alive(r)) return;
  const pick = (f, n) => shuffle(Ls.flatMap(f)).slice(0, n), sum = { Words: [0, 0], Grammar: [0, 0], Sentences: [0, 0], Listening: [0, 0] }, weak = {};
  const items = [...pick(L => L.words.map((w, i) => ({ k: 'Words', L, card: `w:${L.id}.${i}` })), 8), ...pick(L => L.gaps.map(g => ({ k: 'Grammar', L, a: g.a, top: `<p class="soft">${esc(g.en)}</p><p class="big">${esc(g.text).replace('___', '<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>')}</p>`, ph: 'Missing word', de: g.text.replace('___', g.answer), alts: [g.answer] })), 5),
    ...pick(L => L.build.map(b => ({ k: 'Sentences', L, a: b.a, top: `<p class="soft">Say this in German</p><p class="big">${esc(b.en)}</p>`, de: b.de, alts: b.alts || [] })), 4), ...pick(L => L.dictation.map(d => ({ k: 'Listening', L, a: d.a, first: 1, top: `<h1>Write what you hear</h1><div class="row" style="justify-content:center;margin:1rem 0">${P(d.a, 1, 'xl')}</div>`, de: d.de, alts: [] })), 3)];
  for (const [i, q] of items.entries()) {
    const p = [i, items.length]; let ok;
    if (q.card) { ok = await askCard(q.card, r, p); if (!alive(r)) return; grade(q.card, ok); }
    else {
      if (q.first) play(q.a); screen(q.top + INPUT(q.ph), B('go', 'Check', 'go'), p); $('#in').focus({ preventScroll: true }); await press(); if (!alive(r)) return; const t = $('#in').value; ok = same(t, q.de, ...q.alts); play(q.a);
      screen(`<div class="box ${ok ? 'ok' : 'no'}"><p class="big">${ok || q.k === 'Grammar' ? esc(q.de) : diff(t, q.de)}</p><p>${ok ? 'Right.' : t ? `You wrote: ${esc(t)}` : 'Now you have seen it.'}</p></div>`, B('go', 'Continue', 'go'), [i + 1, items.length]); await press(); if (!alive(r)) return;
    }
    sum[q.k][1]++; if (ok) sum[q.k][0]++; else weak[q.L.id] = (weak[q.L.id] || 0) + 1;
  }
  const got = Object.values(sum).reduce((x, y) => x + y[0], 0), n = items.length, w = Object.entries(weak).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([l]) => INDEX[l - 1]);
  S.done[`${v}.check`] = stamp({ got, n }); save();
  screen(`<h1>${got} of ${n}</h1><p>${got >= n * .8 ? `${v} is solid. Go on with a good feeling.` : got >= n * .55 ? `You have most of ${v}. Going on is fine, the reviews will bring back the rest.` : `Parts of ${v} have faded. That is normal, and relearning goes much faster than learning.`}</p><div class="box">${Object.entries(sum).map(([k, [x, y]]) => `<p><b>${k}</b> ${x} of ${y}</p>`).join('')}</div>${w.length ? `<h2>Worth another look</h2>${w.map(x => `<div class="box"><p><b>Lesson ${x.id}: ${esc(x.title_de)}</b><br><span class="soft">${esc(x.title_en)}</span></p></div>`).join('')}<p class="soft">Open them under My path. The missed words are already in your reviews.</p>` : ''}`, B('go', 'Done', 'go')); await press(); return alive(r);
}

/* ---------- conversation ---------- */
async function talk(r, role, L) {
  screen(`<h1>Have a conversation</h1><p>${L ? 'Use what you just learned. Short answers are fine, and English is allowed when you are stuck.' : 'Pick any topic. Short answers are fine.'}</p><button class="sign" data-act="here"><b>Talk here</b><span>Type or speak, with help</span></button><button class="sign lite" data-act="copy"><b>Talk in ChatGPT or Claude</b><span>Copies a prompt that knows your level</span></button><p style="margin-top:1.2rem"><button class="btn quiet" data-act="breathe">I feel nervous</button></p>`, '', [0, 1]);
  let a = await press(); if (!alive(r)) return;
  if (a === 'breathe') { screen('<h1>In for four, out for six</h1><div class="breath"></div><p>Nobody is listening except a computer. Three breaths are enough, and mistakes here are how you improve.</p>', B('here', "I'm ready", 'go')); a = await press(); if (!alive(r)) return; }
  if (a === 'copy') return external(r, role);
  const words = await known(120); if (!alive(r)) return;
  const sys = `You are a patient conversation partner for a ${level()} German learner. ${role || 'Have a friendly everyday chat. Ask what they want to talk about.'} Speak only simple, natural German at ${level()} level, 1-2 short sentences, and end with one easy question. Prefer these words: ${words}. If the learner makes a mistake, do not lecture: use the correct form naturally in your reply. If they write English, give them the German sentence they need and let them continue. Say du, unless your role is a stranger, official, doctor, landlord, shop worker or customer: then say Sie. Never leave the role. Plain text only, no emoji.`;
  const msgs = [{ role: 'user', content: '(The conversation starts. Say your first line.)' }], ses = crypto.randomUUID?.() || String(Math.random()); let busy = true, note = '', turns = 0;
  const draw = () => { screen(`<div class="chat">${msgs.slice(1).map(m => `<div class="msg ${m.role === 'user' ? 'me' : ''}" lang="de">${esc(m.content)}</div>`).join('')}${busy ? '<p class="soft">...</p>' : ''}</div>${note ? `<p style="white-space:pre-line">${esc(note)}</p>` : ''}<div style="margin-top:1rem">${INPUT('Your answer')}</div>`, `<button class="btn" data-act="rec">${rec ? 'Stop and send' : 'Speak'}</button>` + B('help', 'Help me answer') + B('go', 'Send', 'go') + (turns > 1 ? B('end', 'Finish and get feedback') : ''), [Math.min(turns, 6), 6]); scrollTo(0, 1e6); };
  const reply = async () => { busy = true; note = ''; draw(); try { const j = await api('chat', { session: ses, max: 1500, messages: [{ role: 'system', content: sys }, ...msgs] }); msgs.push({ role: 'assistant', content: j.text.trim() }); if (alive(r) && !S.settings.quiet) say(j.text); } catch (e) { note = navigator.onLine ? 'The AI did not answer. Press Send to try again.' : 'You are offline. Conversation needs internet.'; } busy = false; if (alive(r)) draw(); };
  await reply(); if (!alive(r)) return;
  for (; ;) {
    a = await press(); if (!alive(r)) return; let t = '';
    if (a === 'end') break;
    if (a === 'help') { try { const j = await ask(`Give a ${level()} German learner two short possible answers. Reply with JSON only: {"answers":["German = English","German = English"]}`, `The partner said: ${msgs.at(-1).content}`); note = (j.answers || []).join('\n'); } catch { note = 'Try: Ich verstehe nicht. Kannst du das wiederholen? (I do not understand. Can you repeat that?)'; } if (alive(r)) draw(); continue; }
    if (a === 'rec') { window.speechSynthesis?.cancel(); try { if (!rec) { await recStart(); note = 'Recording ...'; draw(); continue; } const b = await rec.stop(); note = 'Listening ...'; draw(); t = (await listen(b)).heard; } catch { note = 'I could not hear that. Check the microphone or type your answer.'; if (alive(r)) draw(); continue; } if (!alive(r)) return; }
    if (a === 'go') { t = $('#in').value.trim(); if (!t && msgs.at(-1).role === 'user') { await reply(); continue; } }
    if (!t) continue; if (msgs.at(-1).role === 'user' && msgs.length > 1) msgs.at(-1).content += ' ' + t; else msgs.push({ role: 'user', content: t }); turns++; await reply(); if (!alive(r)) return;
  }
  window.speechSynthesis?.cancel(); screen('<p>Collecting your feedback ...</p>'); let j;
  try { j = await ask(`You are a warm, precise German teacher. Review only the LEARNER lines of this ${level()} conversation. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","fixes":[{"wrong":"","right":"","why":""}]} with at most 4 fixes.`, msgs.slice(1).map(m => (m.role === 'user' ? 'LEARNER: ' : 'PARTNER: ') + m.content).join('\n')); } catch { j = { good: `You kept a German conversation going for ${turns} answers.`, fixes: [] }; }
  if (!alive(r)) return; addFixes(j.fixes); screen(feedback(j), B('go', 'Done', 'go')); await press(); return alive(r);
}
async function known(n) { const ks = Object.entries(S.cards).filter(([k]) => k.startsWith('w:')).sort((a, b) => b[1].t - a[1].t).slice(0, n); const o = []; for (const [k] of ks) { try { o.push((await cardOf(k)).de); } catch { } } return o.join(', ') || 'basic A1 words'; }
async function external(r, role) {
  const cur = current(), weak = [];
  for (const [k] of Object.entries(S.cards).filter(([k, c]) => k.startsWith('w:') && c.miss > 1).slice(0, 25)) try { weak.push((await cardOf(k)).de); } catch { }
  const fixes = Object.values(S.fixes).sort((a, b) => b.t - a.t).slice(0, 10).map(f => `- "${f.wrong}" should be "${f.right}"`).join('\n');
  const text = `You are my German conversation partner and coach. Use voice if I do.

ABOUT ME
Level: ${level()} (lesson ${cur} of ${INDEX.length} in my A0 to B2 course). ${S.settings.about || ''}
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
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into ChatGPT or Claude.'); } catch { }
  screen(`<h1>Copied. Now go and talk</h1><p>Paste it into ChatGPT or Claude, then switch on voice. Say "Feierabend" to finish.</p><details><summary>See the prompt</summary><textarea readonly style="font-size:.8rem;min-height:14rem">${esc(text)}</textarea></details><h2>When you come back</h2><p>Paste the FIX lines here, so your mistakes return in reviews.</p><textarea id="in" placeholder="FIX | ... | ... | ..."></textarea>`, B('skip', 'No report') + B('go', 'Save my report', 'go'));
  for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'skip') return true; const f = $('#in').value.split('\n').filter(l => /FIX\s*\|/i.test(l)).map(l => l.slice(l.search(/FIX/i)).split('|').map(x => x.trim())).map(([, wrong, right, why]) => ({ wrong, right, why })); const n = addFixes(f); if (n) { toast(`${n} mistakes saved for review`); return true; } toast('No FIX lines found in that text'); }
}

/* ---------- going through steps ---------- */
/* save the sound and pictures of this lesson and the next one for offline use */
const kept = new Set();
async function keep(n) {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  for (const i of [n, n + 1]) {
    if (kept.has(i) || !INDEX[i - 1]?.ready || !navigator.onLine) continue; kept.add(i);
    try { const t = JSON.stringify(await lesson(i)); for (const u of new Set([...[...t.matchAll(/"([0-9a-f]{14})"/g)].map(m => `a/${m[1]}.mp3`), ...[...t.matchAll(/"([0-9a-f]{10}[.]webp)"/g)].map(m => `img/${m[1]}`)])) await fetch(u); } catch { kept.delete(i); }
  }
}
async function start(t) {
  const r = ++run; last = Date.now(); working = true;
  try {
    let ok;
    if (t.type === 'review') ok = await review(r);
    else if (t.type === 'free') ok = await talk(r, null, null);
    else if (t.type === 'check') ok = await check(t.v, r);
    else {
      const k = key(t.l, t.s);
      if (ALOUD.includes(t.s) && S.settings.quiet && !S.done[k]) { S.later[k] = stamp({ open: true }); save(); return go(); }
      const L = await lesson(t.l); if (!alive(r)) return; keep(t.l);
      if (ALOUD.includes(t.s)) { screen(`<h1>${esc(t.title)}</h1><p>${esc(L.speak.prompt)}</p><p class="soft">About ${t.min} minutes. You need a place where you can talk.</p>`, B('later', "I can't talk here, do it later") + B('go', 'Start', 'go'), [0, 1]); const a = await press(); if (!alive(r)) return; if (a === 'later') { S.later[k] = stamp({ open: true }); save(); toast('Saved. It will be waiting for you.'); return home(); } }
      ok = await T[t.s](L, r); if (ok && alive(r)) { S.done[k] = stamp({}); if (S.later[k]) S.later[k] = stamp({ open: false }); next.last = 'step'; }
    }
    if (!ok || !alive(r)) return; save(); between(t);
  } catch (e) { console.error(e); if (alive(r)) { screen(`<h1>This step did not load</h1><p>${navigator.onLine ? 'Go home and open it again. Your progress is saved.' : 'You are offline. Steps you have opened before still work.'}</p>`, B('home', 'Go home', 'go')); } }
}
const go = () => start(next());
async function between(t) {
  const r = run, m = minutes(), tg = target(), n = next(), rest = sinceBreak > 1500; if (rest) sinceBreak = 0;
  const lesDone = t.type === 'step' && complete(t.l) && STEPS.at(-1)[0] === t.s;
  screen(`<h1>${lesDone ? `Lesson ${t.l} is done` : m >= tg && !between[day()] ? "That's today's goal" : 'Step done'}</h1>${lesDone ? `<p>You can now: ${esc(INDEX[t.l - 1].title_en.toLowerCase())}.</p>` : ''}<div class="trail"><div class="bar"><i style="width:${Math.min(100, m / tg * 100)}%"></i></div><span>${m} of ${tg} min</span></div>${rest ? '<div class="box"><p><b>Stand up for three minutes.</b> Drink some water and look out of a window. Your memory keeps working while you rest.</p></div>' : ''}${m >= tg ? '<p>You can stop here with a clear conscience, or carry on if it feels good.</p>' : ''}`, B('home', 'Stop here') + B('go', `Next: ${esc(n.title)}, ${n.min} min`, 'go'));
  if (m >= tg) between[day()] = 1; working = false; if (await press() === 'go' && alive(r)) start(n);
}

/* ---------- pages ---------- */
function home() {
  run++; working = false; resolver = null; const n = next(), m = minutes(), tg = target(), w = waiting(), days = Object.keys(S.days).filter(d => minutes(d) >= 1), gap = days.length ? Math.round((new Date(day()) - new Date(days.sort().filter(d => d !== day()).at(-1) || day())) / 864e5) : 0;
  screen(`<h1>${m >= tg ? "Today's goal is reached" : gap > 2 && !m ? 'Good to see you again' : m ? 'Carry on here' : 'Your next step'}</h1>${gap > 2 && !m ? '<p>Nothing is lost. Start with this one small step.</p>' : ''}
  <div class="post"><button class="sign" data-act="go"><b>${esc(n.title)}</b><span>${n.min} min, ${esc(n.sub)}</span></button>${w.length && !S.settings.quiet && !(n.type === 'step' && w.includes(key(n.l, n.s))) ? `<button class="sign lite" data-act="later"><b>Catch up on speaking</b><span>${w.length} saved for later</span></button>` : ''}</div>
  <div class="trail"><div class="bar"><i style="width:${Math.min(100, m / tg * 100)}%"></i></div><span>${m} of ${tg} min</span></div>
  <div class="row" style="margin-top:1.2rem"><button class="btn" data-act="low" aria-pressed="${low()}">${low() ? 'Back to a normal day' : 'Low energy today'}</button><button class="btn" data-act="quiet" aria-pressed="${!!S.settings.quiet}">${S.settings.quiet ? 'I can talk again' : "I can't talk now"}</button></div>
  ${S.settings.quiet ? '<p class="soft small">Speaking steps are being saved for later.</p>' : ''}
  <nav><button data-act="path">My path</button><button data-act="ear">Listen while walking</button><button data-act="free">Free conversation</button><button data-act="fixes">My mistakes</button><button data-act="set">Settings</button></nav>`);
  const r = run; press().then(a => { if (!alive(r)) return; const s = S.settings;
    if (a === 'go') start(n); else if (a === 'later') start(laterTask(w[0])); else if (a === 'free') start({ type: 'free' });
    else if (a === 'low') { S.settings = stamp({ ...s, low: low() ? '' : day() }); save(); toast(low() ? 'Today is 10 minutes. That counts.' : 'Back to your normal goal'); home(); }
    else if (a === 'quiet') { S.settings = stamp({ ...s, quiet: !s.quiet }); save(); home(); }
    else ({ path, ear, fixes, set: settings })[a]?.(); });
}
const back = B('home', 'Back', 'go');
async function path() {
  const r = ++run, c = current(); screen(`<h1>From zero to B2</h1>${['A1', 'A2', 'B1', 'B2'].map(v => `<h2>${v}</h2>${INDEX.filter(x => x.level === v).map(x => `<button class="les ${STEPS.every(([s]) => S.done[key(x.id, s)]) ? 'done' : ''}" data-act="l${x.id}" ${x.ready ? '' : 'disabled'}><i>${x.id}</i><span><b>${esc(x.title_de)}</b><br><span class="soft small">${esc(x.title_en)}${x.ready ? '' : ' (coming)'}</span></span></button>`).join('')}${INDEX.filter(x => x.level === v).every(x => x.ready) ? `<button class="les ${S.done[`${v}.check`]?.got ? 'done' : ''}" data-act="c${v}"><i>?</i><span><b>${v} check</b><br><span class="soft small">${S.done[`${v}.check`]?.n ? `Last time: ${S.done[`${v}.check`].got} of ${S.done[`${v}.check`].n}` : 'See what sticks, 8 minutes'}</span></span></button>` : ''}`).join('')}`, back);
  const a = await press(); if (!alive(r)) return; if (a[0] === 'c') return start(checkTask(a.slice(1))); const l = +a.slice(1);
  screen(`<h1>${esc(INDEX[l - 1].title_de)}</h1><p>${esc(INDEX[l - 1].title_en)}</p>${STEPS.map(([s, t, m]) => `<button class="les ${S.done[key(l, s)] ? 'done' : ''}" data-act="${s}"><b>${t}</b><span class="soft">${m} min</span></button>`).join('')}${l > c ? '<p class="soft">You can jump ahead. Your normal path stays where it is.</p>' : ''}`, back);
  const s = await press(); if (!alive(r)) return; const st = STEPS.find(x => x[0] === s); start({ type: 'step', l, s, title: st[1], min: st[2] });
}
async function ear() {
  const r = ++run, ids = ready().map(x => x.id).filter(i => S.done[key(i, 'listen')]); if (!ids.length) { screen('<h1>Listen while walking</h1><p>Finish your first listening step. Its scene then plays here, hands free.</p>', back); return; }
  screen('<h1>Listen while walking</h1><p>Your old scenes play one after another. Each line has a pause, so you can repeat it. Low effort still counts.</p><p class="big" id="now" lang="de"></p><p class="soft" id="en"></p>', B('home', 'Stop', 'go')); working = true;
  while (alive(r)) for (const i of shuffle(ids)) { const L = await lesson(i); for (const l of L.dialogue) { if (!alive(r)) return; $('#now').textContent = l.de; $('#en').textContent = l.en; const t0 = Date.now(); await play(l.a, .92); if (Date.now() - t0 < 100) await new Promise(x => setTimeout(x, 1000)); await new Promise(x => setTimeout(x, Math.max(900, (Date.now() - t0) * .9))); } }
}
function fixes() { ++run; const f = Object.values(S.fixes).sort((a, b) => b.t - a.t); screen(`<h1>My mistakes</h1>${f.length ? f.slice(0, 60).map(x => `<div class="box"><p><s>${esc(x.wrong)}</s><br><b>${esc(x.right)}</b></p><p class="soft">${esc(x.why)}</p></div>`).join('') : '<p>Mistakes from your writing and conversations are collected here and come back in reviews.</p>'}`, back); }
const estimate = m => { const h = 76 * 1.35 * 60 / m; return h < 14 ? `${Math.round(h)} days` : `${Math.round(h / 7)} weeks`; };
async function settings(first) {
  const r = ++run, s = S.settings, info = m => `<b>${m < 60 ? `${m} minutes` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`} a day.</b> About ${estimate(m)} to work through all 76 lessons.`;
  screen(`<h1>${first ? 'How much time do you want to give it?' : 'Settings'}</h1><p>${first ? 'Start smaller than you think. You can change this any day.' : 'Minutes per day'}</p><input id="min" type="range" min="10" max="300" step="5" value="${s.min}" aria-label="Minutes per day"><p id="info">${info(s.min)}</p><h2>When will you start?</h2><p class="soft">A fixed cue makes starting easier. Example: after my morning coffee, at my desk.</p><input id="in" type="text" value="${esc(s.plan)}" placeholder="After ..., I open this app"><h2>About you</h2><p class="soft">Added to the prompt you copy into ChatGPT or Claude: other languages, job, goals.</p><textarea id="about" style="min-height:5rem">${esc(s.about)}</textarea>${first ? '' : `<h2>Your numbers</h2><p>${Object.keys(S.days).filter(d => minutes(d) >= 1).length} days practised<br>${Object.keys(S.cards).filter(k => k.startsWith('w:') && S.cards[k].b > 2).length} words that stick<br>${Object.keys(S.days).reduce((a, d) => a + minutes(d), 0)} minutes in total</p><p class="soft">${sync.ok ? 'Progress is saved and synced.' : 'Progress is saved on this device. It syncs when you are online.'}</p><p class="small"><a href="credits.html">Picture credits</a></p>`}`, B('save', first ? 'Start learning' : 'Save', 'go'));
  $('#min').oninput = e => $('#info').innerHTML = info(+e.target.value);
  if (await press() !== 'save' || !alive(r)) return; S.settings = stamp({ ...S.settings, min: +$('#min').value, plan: $('#in').value.slice(0, 200), about: $('#about').value.slice(0, 600) }); save(); toast('Saved'); home();
}
async function login(msg = '') {
  const r = ++run; screen(`<h1>Deutsch Sprint</h1><p>Enter your passcode once on this device.</p><input id="in" type="password" autocomplete="current-password" aria-label="Passcode"><p>${esc(msg)}</p>`, B('go', 'Open', 'go'));
  await press(); if (!alive(r)) return; localStorage.dsPass = $('#in').value.trim(); boot(true);
}
async function boot(check) {
  const m = /[#&]k=([^&]+)/.exec(location.hash); if (m) { localStorage.dsPass = decodeURIComponent(m[1]); history.replaceState(null, '', location.pathname); check = true; }
  if (!localStorage.dsPass) return login();
  try { INDEX = await fetch('data/index.json').then(r => r.json()); } catch { return screen('<h1>No connection</h1><p>Open the app once with internet. After that, opened lessons also work offline.</p>', '<button class="btn go" onclick="location.reload()">Try again</button>'); }
  try { if (check || !(S.settings.t > 1)) { screen('<p>Opening ...</p>'); await sync(); if (check && !sync.ok && !(S.settings.t > 1)) return login('The server did not answer. Check your internet and try again.'); } else sync().then(() => { if (!working && $('.post')) home(); }).catch(() => login('That passcode is no longer valid.')); }
  catch { delete localStorage.dsPass; return login('That passcode is not right. Check for typing mistakes.'); }
  S.settings.t > 1 ? home() : settings(true);
}
addEventListener('visibilitychange', () => { if (document.hidden) { localStorage.ds = JSON.stringify(S); if (dirty) sync().catch(() => { }); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
boot();
