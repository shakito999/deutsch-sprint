// Core: saved progress and sync, sound, recording, AI. Knows nothing about screens.
const API = 'https://lmtcjredhxaqpmndkxyx.supabase.co/functions/v1/api';
export const $ = s => document.querySelector(s);
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const one = a => a[Math.random() * a.length | 0];
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.at = Date.now(); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };

/* ---------- saved progress ----------
   done: 'LESSON.step', 'pK.round', 'bK.read', 'gK.go', 'cK.go', 'eA1.1'   cards: 'w:UNIT.INDEX', 'd:form', 'x:sentence'
   pts and days are kept per device and merged by the larger number, everything else by the newer time t */
const blank = () => ({ settings: { t: 0 }, done: {}, cards: {}, later: {}, days: {}, fixes: {}, pts: {} });
export let S = blank(); try { S = { ...blank(), ...JSON.parse(localStorage.ds || '{}') }; } catch { }
let rev = +localStorage.dsRev || 0, dirty = localStorage.dsDirty === '1', syncing = false;
const dev = localStorage.dsDev ||= Math.random().toString(36).slice(2, 8);
export const stamp = o => ({ ...o, t: Date.now() });
export function save() { localStorage.ds = JSON.stringify(S); dirty = true; localStorage.dsDirty = '1'; clearTimeout(save.t); save.t = setTimeout(() => sync().catch(() => { }), 4000); }
export const set = o => { S.settings = stamp({ ...S.settings, ...o }); save(); };
const most = (a = {}, b = {}) => { const m = { ...a }; for (const k in b) m[k] = Math.max(b[k], m[k] || 0); return m; };
function merge(a, b) {
  const m = blank(); m.settings = (b.settings?.t || 0) > (a.settings?.t || 0) ? b.settings : a.settings;
  for (const k of ['done', 'cards', 'later', 'fixes']) { m[k] = { ...a[k] }; for (const [i, v] of Object.entries(b[k] || {})) if (!m[k][i] || (v.t || 0) > (m[k][i].t || 0)) m[k][i] = v; }
  m.days = { ...a.days }; for (const d in b.days) m.days[d] = most(m.days[d], b.days[d]);
  m.pts = most(a.pts, b.pts);
  if (!Object.keys(m.pts).length) { const n = Object.keys(m.done).filter(k => !/lace$/.test(k)).length; if (n) m.pts.old = n * 8; } // work from before there were points
  return m;
}
export async function api(action, body = {}) {
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, pass: localStorage.dsPass, ...body }), signal: AbortSignal.timeout?.(action === 'listen' ? 50000 : 75000) });
  const j = await r.json().catch(() => ({ error: 'no answer' })); if (!r.ok) throw Object.assign(new Error(j.error || r.status), { status: r.status }); return j;
}
export async function sync() {
  if (syncing || !localStorage.dsPass) return; syncing = true;
  try {
    for (let i = 0; i < 3; i++) {
      const r = await api('get'); S = merge(S, r.data || {}); rev = r.rev; fold(); localStorage.ds = JSON.stringify(S);
      if (!dirty) break; dirty = false;
      try { rev = (await api('put', { rev, data: S })).rev; localStorage.dsDirty = '0'; break; } catch (e) { dirty = true; if (e.status !== 409) throw e; }
    }
    localStorage.dsRev = rev; sync.ok = true;
  } catch (e) { sync.ok = false; if (e.status === 401) throw e; } finally { syncing = false; }
}
addEventListener('visibilitychange', () => { if (document.hidden) { localStorage.ds = JSON.stringify(S); if (dirty) sync().catch(() => { }); } });

/* points only go up */
export const points = () => Object.values(S.pts).reduce((a, b) => a + b, 0);
export const score = n => { S.pts[dev] = (S.pts[dev] || 0) + n; score.run = (score.run || 0) + n; };
export const TITLES = [[0, 'Frischling', 'Newcomer'], [60, 'Brotkenner', 'Bread expert'], [200, 'Pfandflaschenprofi', 'Bottle deposit pro'], [450, 'Bahnsteigphilosoph', 'Platform philosopher'], [900, 'Artikeljäger', 'Article hunter'], [1600, 'Mülltrenner', 'Master of recycling'], [2600, 'Kommafreund', 'Friend of the comma'], [4000, 'Umlautdompteur', 'Umlaut tamer'], [6000, 'Fahrplanflüsterer', 'Timetable whisperer'], [8500, 'Nebensatzakrobat', 'Subordinate clause acrobat'], [12000, 'Dativdetektiv', 'Dative detective'], [16000, 'Käsefonduemeister', 'Fondue master'], [21000, 'Amtsdeutschbezwinger', 'Conqueror of official German'], [27000, 'Konjunktivkünstler', 'Subjunctive artist'], [35000, 'Donaudampfschifffahrtskapitän', 'Danube steamship captain']];
export const title = (p = points()) => TITLES.filter(x => x[0] <= p).at(-1), nextTitle = (p = points()) => TITLES.find(x => x[0] > p);

/* time: only active minutes, never a target. It decides when to suggest a break */
let last = 0; export const clock = { on: false, since: 0 };
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => last = Date.now(), true);
setInterval(() => { if (!clock.on || document.hidden || (Date.now() - last > 90000 && !audio.playing)) return; const d = S.days[day()] ||= {}; d[dev] = (d[dev] || 0) + 5; clock.since += 5; if (d[dev] % 60 === 0) save(); }, 5000);
export const minutes = d => Math.round(Object.values(S.days[d] || {}).reduce((a, b) => a + b, 0) / 60);

/* ---------- data files ---------- */
const files = {}; export const TRACK = {}; // clip id -> mouth shapes, one letter per 50 ms
const fileOf = u => /^\d+$/.test(u) ? String(u).padStart(2, '0') : u;
export const load = u => files[u] ||= fetch(`data/${fileOf(u)}.json`).then(r => { if (!r.ok) throw new Error(u + ' is missing'); return r.json(); }).then(d => { Object.assign(TRACK, d.M); return d; }).catch(e => { delete files[u]; throw e; });

/* ---------- sound ---------- */
export const audio = { el: new Audio(), playing: false, start: null, stop: null }; audio.el.preservesPitch = true;
export function play(id, rate = 1, who) {
  return new Promise(res => {
    const a = audio.el; a.pause(); a.src = `a/${id}.mp3`; a.playbackRate = rate; audio.playing = true;
    const end = () => { audio.playing = false; audio.stop?.(); res(); }; a.onended = end; a.onerror = end; a.onpause = () => { if (!a.ended) end(); };
    a.play().then(() => audio.start?.(id, who)).catch(end);
  });
}
export function say(text) { return new Promise(res => { if (!window.speechSynthesis) return res(); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; const v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('de')); u.voice = v.find(v => /natural|online|google/i.test(v.name)) || v[0] || null; u.rate = .92; u.onend = u.onerror = res; speechSynthesis.speak(u); }); }
export const mic = { now: null };
export async function recStart() { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); const r = new MediaRecorder(st), ch = []; r.ondataavailable = e => ch.push(e.data); r.start(); mic.now = { stop: () => new Promise(res => { r.onstop = () => { st.getTracks().forEach(t => t.stop()); mic.now = null; res(new Blob(ch, { type: r.mimeType })); }; r.stop(); }) }; }
/* the recording as plain samples, 16000 a second */
export async function samples(blob) {
  const c = new (window.AudioContext || webkitAudioContext)(), b = await c.decodeAudioData(await blob.arrayBuffer()); c.close();
  const o = new OfflineAudioContext(1, Math.ceil(b.duration * 16000), 16000), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0);
}
export async function toWav(blob) {
  const f = await samples(blob);
  const v = new DataView(new ArrayBuffer(44 + f.length * 2)), w = (p, t) => [...t].forEach((x, i) => v.setUint8(p + i, x.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + f.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, f.length * 2, true);
  f.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(new Blob([v])); });
}

/* ---------- AI ---------- */
const json = t => { try { return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)); } catch { return null; } };
export async function ask(system, user, max) { const j = json((await api('chat', { max, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })).text); if (!j) throw new Error('unclear answer'); return j; }
export const FIXRULES = 'Only report real mistakes. Ignore missing punctuation and typing without umlauts. "right" is the full corrected short phrase or sentence. "why" is one short English sentence a beginner understands.';
export async function listen(blob, targetText) {
  const data = await toWav(blob);
  const t = targetText ? `A German learner tries to say: "${targetText}". Listen to the recording. Judge only what you really hear. Reply with JSON only: {"heard":"exact words you hear, in German spelling","verdict":"clear"|"almost"|"again","tip":"one short, kind English tip about the ONE sound that matters most and how to move the mouth, or empty if clear. If they said different or missing words, do not comment on sounds: name the words that differed"}`
    : 'Write down exactly what this German learner says, including mistakes. Do not correct anything. Reply with JSON only: {"heard":"..."}';
  const j = json((await api('listen', { max: 1500, messages: [{ role: 'user', content: [{ type: 'text', text: t }, { type: 'input_audio', input_audio: { data, format: 'wav' } }] }] })).text); if (!j) throw new Error('unclear answer'); return j;
}

/* ---------- cards ---------- */
const GAP = [10 / 1440, 1, 3, 7, 16, 35, 80]; // days until a card comes back
/* m = how often a word was met anywhere: tapped, matched, heard, dragged, read in a sentence. Writing waits until WRITE meetings */
export const WRITE = 12, OLD = [2, 4, 6, 9, 12, 14, 15], mOf = c => c ? c.m ?? OLD[c.b] ?? 15 : 0, met = k => mOf(S.cards[k]);
export const meet = (k, make) => { const c = S.cards[k]; if (c || make) S.cards[k] = stamp({ ...(c || { b: 0, due: Date.now() + 864e5 }), m: mOf(c) + 1 }); };
export const canWrite = (k, de) => { const m = met(k); return m >= WRITE || (m >= 10 && bare(de).length <= 5); }; // short words may be written a little earlier
/* a card climbs only when it is due, so practising a word five times in one lesson does not count as five days */
export function grade(k, ok, extra) { const c = S.cards[k] || { b: 0 }; if (ok && c.b > 0 && c.due > Date.now() && !extra) return; const b = ok ? Math.min(c.b + 1, GAP.length - 1) : 0; S.cards[k] = stamp({ ...c, ...extra, m: mOf(S.cards[k]), b, due: Date.now() + GAP[b] * 864e5 * (b > 1 ? .9 + Math.random() * .2 : 1), miss: (c.miss || 0) + (ok ? 0 : 1) }); save(); }
/* one word, one card: when a newer lesson teaches a word of an old unit, the old card hands everything it earned to the card of that lesson.
   The old one stays in the record with `to`, so nothing is lost and no list shows the word twice */
export const cards = () => Object.entries(S.cards).filter(([, c]) => !c.to);
let SAME = {};
export function fold(m) {
  if (m) SAME = m; let n = 0;
  for (const [old, k] of Object.entries(SAME)) { const o = S.cards[old], c = S.cards[k]; if (!o || o.to) continue; const top = c && c.b > o.b ? c : o; S.cards[k] = stamp({ ...o, ...c, b: top.b, due: top.due, m: Math.max(mOf(o), mOf(c)), miss: Math.max(o.miss || 0, c?.miss || 0) }); S.cards[old] = stamp({ ...o, to: k }); n++; }
  if (n) save(); return n;
}
export const due = () => cards().filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due).map(([k]) => k);
export async function cardOf(k) {
  if (k.startsWith('x:')) { const f = S.fixes[k.slice(2)]; return f && { fix: f, de: f.right }; }
  if (k.startsWith('d:')) { const c = S.cards[k]; return c?.de && { de: c.de, en: c.en, pl: c.pl, emoji: '📝' }; }
  const [u, i] = k.slice(2).split('.'); return (await load(u)).words[i];
}
export function addFixes(list) { let n = 0; for (const f of list || []) { if (!f?.wrong || !f?.right || f.wrong.trim() === f.right.trim()) continue; const id = f.right.trim().slice(0, 120); S.fixes[id] = stamp({ wrong: String(f.wrong).slice(0, 200), right: id, why: String(f.why || '').slice(0, 240) }); S.cards['x:' + id] = stamp({ b: 0, due: Date.now() + 6e5 }); n++; } if (n) save(); return n; }
export async function known(n) { const o = []; for (const [k] of cards().filter(([k]) => k.startsWith('w:')).sort((a, b) => b[1].t - a[1].t).slice(0, n)) try { o.push((await cardOf(k)).de); } catch { } return o.join(', ') || 'basic A1 words'; }

/* ---------- comparing answers ---------- */
export const norm = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[’'`]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const same = (a, ...b) => b.some(x => norm(a) === norm(x));
export const diff = (typed, right) => { const t = norm(typed).split(' '); return right.split(' ').map(w => t.includes(norm(w)) ? esc(w) : `<mark>${esc(w)}</mark>`).join(' '); };
/* one small slip: say what it is and mark the letters in the right word. Empty when more than one spot is wrong */
export function slip(typed, right) {
  const f = c => c.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9 ]/g, ''), t = f(typed.trim()).replace(/ +/g, ' '), R = [...right], U = R.map(f); let i = 0, j = R.length, a = 0, b = t.length;
  while (i < j && t.startsWith(U[i], a) && a + U[i].length <= b) a += U[i++].length;
  while (j > i && b - U[j - 1].length >= a && t.slice(a, b).endsWith(U[j - 1])) b -= U[--j].length;
  const miss = U.slice(i, j).join(''), more = t.slice(a, b), all = U.join('').length; if (!miss && !more || miss.length > 2 || more.length > 2 || all - miss.length <= all / 2) return '';
  if (/ /.test(miss + more)) return miss === ' ' && !more ? 'A space is missing.' : more === ' ' && !miss ? 'It is one word, without a space.' : '';
  let s = i, e = j; while (s && R[s - 1] !== ' ') s--; while (e < R.length && R[e] !== ' ') e++; const h = (x, y) => esc(R.slice(x, y).join('')), w = m => `<b lang="de">${h(s, i)}${m}${h(j, e).replace(/[.,!?]+$/, '')}</b>`;
  return !miss ? `Without the ${more.length > 1 ? 'letters' : 'letter'} <mark>${esc(more)}</mark>: ${w('')}.` : `${more ? 'Look here' : j - i > 1 ? 'Letters are missing' : 'One letter is missing'}: ${w(`<mark>${h(i, j)}</mark>`)}.`;
}
export const bare = d => d.replace(/ \(.*\)$/, '').replace(/^((der|die|das) (?=.*[A-ZÄÖÜ])|sich )/, '');
export const artOf = d => /^(der|die|das) (?=.*[A-ZÄÖÜ])/.exec(d)?.[1]; // an article needs a noun after it: das Brot, but not das ist
