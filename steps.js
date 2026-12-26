// What happens inside a step: scenes, words, patterns, reading, writing, talking, case workshops, checks and exams.
// Every step gets (r, L, u, st) = run, data file, unit, step and returns true when it was finished.
import { $, S, met, FIXRULES, addFixes, api, ask, artOf, audio, bare, esc, known, load, mic, norm, one, play, recStart, save, say, score, shuffle, sleep, stamp, toast } from './core.js';
import { ICON } from './icons.js';
import { actor, alive, app, B, CH, closeSheet, DE, face, FIELD, fine, focusIn, G, gloss, item, lookup, ready, seenIn, KEYB, KEYS, LINE, NAME, out, P, press, screen, TELL, tile, verdict, wait } from './ui.js';
import { byEar, dragGaps, drags, line, owner, pairs, review, session, task, weakest, whyArt } from './engine.js';
import { said, stt } from './speech.js';
import { C, lessonNow, level, low, pic, unit } from './course.js';

export const picture = (u, cls = '') => pic(u) ? `<img class="pic ${cls}" src="${pic(u)}" alt="">` : '';
const sheetOpen = () => $('#sheet').classList.contains('on');
export const FIX = f => `<div class="fixd"><p class="was" lang="de">${esc(f.wrong)}</p><p lang="de"><b>${esc(f.right)}</b></p><p class="soft">${esc(f.why)}</p></div>`;
const feedback = (j, who = 'dachs') => `<h1>Your feedback</h1>${TELL(who, `<p>${esc(j.good)}</p>`, 'proud')}${j.corrected ? `<h2>Your text, corrected</h2>${DE(j.corrected, 'big', 'p')}` : ''}${j.fixes?.length ? `<h2>Worth fixing</h2>${j.fixes.map(FIX).join('')}<p class="soft">These come back in your reviews until they stick.</p>` : '<p class="soft">Nothing to repair.</p>'}`;

/* ---------- a scene on the stage: the characters say their lines by themselves ---------- */
export async function scene(r, { lines, img = '', title = '', sub = '', text = '', p = [0, 1], cls = '', roles = null }) {
  const who = [...new Set(lines.map(l => l.s))].slice(0, 3), at = s => who.indexOf(s), side = i => i === 0 ? 'l' : i === who.length - 1 ? 'r' : 'c';
  const en = () => S.settings.sub ?? lessonNow() < 9, nm = w => (roles?.[w] || NAME[w]).split('=')[0], plays = roles ? who.map(w => `${NAME[w]} plays ${roles[w].split('=').reverse()[0]}`).join(', ') + '.' : '';
  const set = mood => `<div class="scene ${cls}">${img ? `<img class="bg" src="${img}" alt="">` : ''}<div class="bub say" lang="de"></div><div class="cast n${who.length}">${who.map((w, i) => CH(w, 'full', mood, side(i) === 'r' ? 'data-flip' : '')).join('')}</div></div>`;
  screen(`<h1 lang="de">${esc(title)}</h1>${sub ? `<p class="soft">${esc(sub)}</p>` : ''}${set('happy')}<p>${esc(text)}</p>${plays ? `<p class="soft">${esc(plays)}</p>` : ''}`, B('go', `${ICON.play} Watch the scene`, 'go'), p); $('.say').hidden = true;
  await press(); if (!alive(r)) return;
  let token = 0, end = false;
  const show = i => { const l = lines[i], b = $('.say'); if (!b) return; b.hidden = false; b.className = `bub say ${side(at(l.s))}`; b.innerHTML = `<b class="nm">${esc(nm(l.s))}</b>${DE(l.de, 'big', 'p')}${en() ? `<p class="soft" lang="en">${esc(l.en)}</p>` : ''}`; for (const w of who) actor(w)?.rest(w === l.s ? 'happy' : 'listen'); };
  let now = 0; const run = async rate => {
    const my = ++token; end = false; foot();
    for (let i = 0; i < lines.length; i++) { if (!alive(r) || my !== token) return; now = i; show(i); $('.scene .bar i').style.width = (i + 1) / lines.length * 100 + '%'; await play(lines[i].a, rate, lines[i].s); if (!alive(r) || my !== token) return; do await sleep(320); while (alive(r) && sheetOpen()); }
    if (my !== token || !alive(r)) return; end = true; foot(); for (const w of who) actor(w)?.mood('cheer', 1800);
  };
  const foot = () => { app.querySelector('.foot').innerHTML = `<div class="duo">${B('en', en() ? 'Hide English' : 'Show English')}${B('again', end ? 'Play again' : 'Start over')}</div>${B('go', end ? 'Continue' : 'Skip to the text', end ? 'go' : '')}`; };
  screen(set('listen'), ' ', p); $('.scene').insertAdjacentHTML('beforeend', '<div class="bar"><i style="width:0"></i></div>'); run(1);
  for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'go') break; if (a === 'en') { S.settings = stamp({ ...S.settings, sub: !en() }); save(); show(now); foot(); } if (a === 'again') { token++; audio.el.pause(); closeSheet(); await sleep(60); if (!alive(r)) return; run(.9); } }
  token++; audio.el.pause();
  screen(`<h1>What they said</h1><p class="soft">Tap any word you don't know.</p><div class="dlg">${lines.map(l => `<div class="turn ${side(at(l.s))}">${CH(l.s, 'face', 'idle', side(at(l.s)) === 'r' ? 'data-flip' : '')}${LINE(l)}</div>`).join('')}</div>`, B('go', 'Got the idea', 'go'), [p[0] + (p[1] - p[0]) * .8, p[1]]);
  await press(); if (!alive(r)) return; seenIn(lines.map(l => l.de).join(' ')); return true;
}

/* ---------- new words, a few at a time ----------
   Meet, connect, tap, connect by ear, drag into a sentence. Nothing is typed here: that comes after about twelve meetings. */
const keyed = (L, u) => L.words.map((w, i) => ({ w, k: `w:${u.kind === 'l' ? u.n : u.id}.${i}` }));
/* before the sentences: connect the lesson's words that were met least */
const warm = (L, u, ear, top) => { const l = []; for (const x of shuffle(keyed(L, u)).filter(x => S.cards[x.k]).sort((a, b) => met(a.k) - met(b.k))) if (l.length < 5 && !l.some(y => y.w.en === x.w.en)) l.push(x); return l.length > 3 ? [pairs(l, ear, top)] : []; };
async function learnWords(r, L, id, size) {
  const W = L.words, groups = []; for (let i = 0; i < W.length; i += size) groups.push(W.slice(i, i + size).map((w, j) => ({ w, k: `w:${id}.${i + j}` })));
  if (groups.length > 1 && groups.at(-1).length < 3) groups.at(-2).push(...groups.pop());
  const kn = `${id}.wplace`, cost = g => g.length * 2 + 3, all = groups.reduce((a, g) => a + cost(g), 0); let g0 = Math.min(S.done[kn]?.n || 0, groups.length - 1), from = groups.slice(0, g0).reduce((a, g) => a + cost(g), 0), last = '';
  for (let i = g0; i < groups.length; i++) {
    const g = groups[i], it = [...g.map(x => ({ t: 'meet', ...x })), pairs(shuffle(g))];
    for (const x of shuffle(g)) { const t = task(x.w, x.k, W.slice(0, W.indexOf(g.at(-1).w) + 1), last); last = t.t; it.push(t); }
    it.push(pairs(shuffle(g), 1), drags(shuffle(g), 1));
    if (!await session(r, it, { from, all })) return; from += cost(g); S.done[kn] = stamp({ n: i + 1 < groups.length ? i + 1 : 0 }); save();
  }
  return true;
}
/* a round of a word pack: six words, met, connected, tapped, spelled and dragged into sentences */
async function round(r, L, u, st) {
  const W = L.words, g = W.slice(st.i * 6, st.i === u.steps.length - 2 ? W.length : st.i * 6 + 6).map((w, j) => ({ w, k: `w:${u.id}.${st.i * 6 + j}` })), it = [];
  if (st.i === 0 && !S.done[st.k]) { const [a, b] = u.cast; screen(`<div class="ctr"><div class="cast n2">${CH(a, 'full', 'happy')}${CH(b || a, 'full', 'idle', 'data-flip')}</div><h1 lang="de">${esc(u.title)}</h1><p class="soft">${esc(u.en)}</p></div><p>${W.length} new words, six at a time. At the end you see a scene with them.</p>`, B('go', 'Start', 'go'), [0, 1]); await press(); if (!alive(r)) return; }
  if (st.i) { const b = await weakest(5, u.id + '.x'); if (!alive(r)) return; if (b.length > 3) it.push(pairs(b, 0, 'First, words you know')); }
  const pool = W.slice(0, W.indexOf(g.at(-1).w) + 1), easy = (x, n) => ({ t: one(['choose', 'pick', 'ear']), w: x.w, pool: pool.slice(0, pool.length - g.length + n) }), h = x => x.w.hit?.length === 1, sp = x => /^[A-Za-zÄÖÜäöüß]{3,11}$/.test(bare(x.w.de));
  for (const [part, n] of [[g.slice(0, 3), 3], [g.slice(3), g.length]]) { for (const x of part) it.push({ t: 'meet', ...x }); for (const x of shuffle(part)) it.push(easy(x, n)); }
  it.push(pairs(shuffle(g), 1)); shuffle(g).forEach((x, i) => { const c = [h(x) && 'gap', sp(x) && 'letters', artOf(x.w.de) && 'article'].filter(Boolean); it.push(S.done[st.k] ? task(x.w, x.k, pool) : { t: c[i % Math.max(1, c.length)] || 'choose', pool, ...x }); });
  it.push(drags(shuffle(g), 1));
  return !!await session(r, it, {});
}

/* ---------- reading: stories and the book, page by page ---------- */
const count = p => p.reduce((a, x) => a + x.de.split(' ').length, 0);
function pages(paras, size) { const o = [[]]; let n = 0; for (const p of paras) { const c = count(p); if (n && n + c > size) { o.push([]); n = 0; } o.at(-1).push(p); n += c; } if (o.length > 1 && o.at(-1).reduce((a, p) => a + count(p), 0) < size * .25) o.at(-2).push(...o.pop()); return o; }
async function reader(r, L, u, st, { size, top, all }) {
  const pp = pages(L.paras, size), kn = `${u.id}.${u.kind === 'b' ? 'place' : 'readPlace'}`; let i = Math.min(S.done[kn]?.n || 0, pp.length - 1), on = false, at = 0, tok = 0; gloss(L.gloss);
  const btn = () => { const b = app.querySelector('[data-act=hear]'); if (b) b.innerHTML = on ? `${ICON.stop} Stop` : `${ICON.play} ${at ? 'Listen on' : 'Listen'}`; };
  const draw = () => {
    let s = 0; at = 0; screen(`${i ? '' : top}<div class="page">${pp[i].map(p => `<p>${p.map(x => `<span class="st" lang="de" data-s="${s++}" data-a="${x.a}" data-en="${esc(x.en)}">${G(x.de)}</span>`).join(' ')}</p>`).join('')}</div>`, `<div class="foot reader">${i ? `<button class="btn sq" data-act="prev" aria-label="Page before">${ICON.back}</button>` : ''}${B('hear', '')}${B('go', i + 1 < pp.length ? 'Next page' : "I've read it", 'go')}</div>`, [i, all(pp.length)]); btn();
  };
  const hear = async () => {
    const my = ++tok; on = true; btn(); closeSheet();
    for (; ;) {
      const list = pp[i].flat(); if (at >= list.length) { if (i + 1 < pp.length) { await sleep(500); if (tok !== my || !alive(r)) return; i++; draw(); on = true; btn(); continue; } break; }
      const e = app.querySelector(`[data-s="${at}"]`); if (!e) return; app.querySelectorAll('.st.on').forEach(y => y.classList.remove('on')); e.classList.add('on'); e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      await play(list[at].a, .95); if (tok !== my || !alive(r)) return; if (sheetOpen()) { on = false; btn(); return; } at++; await sleep(200); if (tok !== my) return;
    }
    on = false; at = 0; app.querySelectorAll('.st.on').forEach(y => y.classList.remove('on')); btn();
  };
  const stop = () => { on = false; tok++; audio.el.pause(); };
  for (draw(); ;) {
    const a = await press(); if (!alive(r)) return;
    if (a === 'hear') { if (on) { stop(); btn(); } else hear(); continue; }
    const was = on; stop(); if (a !== 'prev') seenIn(pp[i].flat().map(x => x.de).join(' ')); if (a === 'prev') i--; else if (i + 1 >= pp.length) break; else i++;
    S.done[kn] = stamp({ n: i }); save(); draw(); if (was) hear();
  }
  S.done[kn] = stamp({ n: 0 }); gloss(null); return pp.length;
}
const quizItems = (Q, de) => Q.map(q => ({ t: 'quiz', q: { ...q, de, top: 'What happened?', s: one(['pieks', 'murmel', 'berta', 'wanda']) } }));

/* ---------- the forms in one table. Rows: does it, it happens to it, receives it, of the ---------- */
const DER = { N: ['der', 'die', 'das', 'die'], A: ['den', 'die', 'das', 'die'], D: ['dem', 'der', 'dem', 'den'], G: ['des', 'der', 'des', 'der'] };
const END = { e: { N: 'e e e en', A: 'en e e en', D: 'en en en en' }, ein: { N: 'er e es en', A: 'en e es en', D: 'en en en en' }, none: { N: 'er e es e', A: 'en e es e', D: 'em er em en' } };
const EIN = { N: ['ein', 'eine', 'ein', 'keine'], A: ['einen', 'eine', 'ein', 'keine'], D: ['einem', 'einer', 'einem', 'keinen'], G: ['eines', 'einer', 'eines', 'keiner'] };
const ROW = { N: ['Wer?', 'does it'], A: ['Wen?', 'it happens to it'], D: ['Wem?', 'receives it, or after mit, bei, zu'], G: ['Wessen?', 'of the'] };
const adj = (k, art) => Object.fromEntries('NAD'.split('').map(c => [c, END[k][c].split(' ').map((e, i) => `${art ? art[c][i] + ' ' : ''}neu<b>${e}</b>`)]));
const mark = t => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v.map(x => `<b>${x}</b>`)]));
const FORMS = { der: ['der', () => mark(DER)], ein: ['ein', () => mark(EIN)], e: ['der neue', () => adj('e', DER)], a: ['ein neuer', () => adj('ein', EIN)], n: ['neuer', () => adj('none')], rel: ['der Mann, der', () => mark({ ...DER, D: ['dem', 'der', 'dem', 'denen'] })] };
export const CASE = { 1: ['der', 'N'], 2: ['ein', 'N'], 3: ['der', 'NA'], 4: ['ein', 'NA'], 5: ['pro', 'NA'], 6: ['der', 'NAD'], 7: ['pro', 'NAD'], 8: ['der', 'AD'], 9: ['ein', 'NAD'], 10: ['e', 'NAD'], 11: ['a', 'NAD'], 12: ['n', 'NAD'], 14: ['der', 'NADG'], 15: ['rel', 'NAD'], 17: ['der', 'NADG'] };
const PRO = [['ich', 'mich', 'mir'], ['du', 'dich', 'dir'], ['er', 'ihn', 'ihm'], ['sie', 'sie', 'ihr'], ['es', 'es', 'ihm'], ['wir', 'uns', 'uns'], ['ihr', 'euch', 'euch'], ['Sie', 'Sie', 'Ihnen']];
export function TABLE(kind, rows = 'NADG') {
  if (kind === 'pro') return `<table class="forms pro" lang="de"><tr>${[...rows].map(k => `<th>${ROW[k][0]}<small lang="en">${ROW[k][1].split(',')[0]}</small></th>`).join('')}</tr>${PRO.map(p => `<tr>${[...rows].map((_, i) => `<td class="${i && p[i] !== p[i - 1] ? 'new' : ''}">${p[i]}</td>`).join('')}</tr>`).join('')}</table>`;
  const t = FORMS[kind][1](), prev = {}; return `<table class="forms" lang="de"><tr><th></th>${['der', 'die', 'das'].map(g => `<th class="${g}">${CH({ der: 'dachs', die: 'berta', das: 'murmel' }[g], 'face')}</th>`).join('')}<th><small>mehr als eins</small></th></tr>${[...rows].filter(k => t[k]).map(k => `<tr><th>${ROW[k][0]}<small lang="en">${ROW[k][1]}</small></th>${t[k].map((x, i) => { const c = `${['der', 'die', 'das', 'pl'][i]} ${prev[i] !== undefined && prev[i] !== x ? 'new' : ''}`; prev[i] = x; return `<td class="${c}">${x}</td>`; }).join('')}</tr>`).join('')}</table>`;
}
export const TABLES = [['der', 'The'], ['ein', 'A, and not a (also mein, dein, sein)'], ['pro', 'Me, you, him'], ['e', 'Adjectives after der'], ['a', 'Adjectives after ein'], ['n', 'Adjectives with nothing in front']];

/* ---------- conversation ---------- */
export const PERSON = {
  pieks: ['a shy, hopeful young hedgehog who is learning German too, carries a far too big backpack, takes things literally and is amazed by small things', 'Small, curious, takes everything literally'],
  dachs: ['Herr Dachs, a correct, dry, secretly kind badger who loves stamps, rules, timetables and commas. He says Sie to everybody and expects Sie', 'Correct, dry, secretly kind'],
  berta: ['Berta, a warm, dramatic cow who sings opera, exaggerates everything and always offers food', 'Sings, exaggerates, always has cake'],
  murmel: ['Murmel, a sleepy marmot from the Swiss Alps for whom nothing is urgent. Calm, dry, very lazy logic', 'Sleepy, calm, nothing is urgent'],
  wanda: ['Wanda, a charming raccoon from Vienna who trades with everything and always has a deal for you', 'Charming, always has a deal for you']
};
export async function talk(r, role, who = 'wanda', L = null) {
  const nm = NAME[who]; screen(`<div class="ctr">${CH(who, 'full', 'happy')}<h1>Talk with ${nm}</h1><p class="soft">Short answers are fine, and English is allowed when you are stuck.</p></div>${L ? `<p>${esc(L.speak.prompt)}</p>` : ''}${item('copy', tile('copy'), 'Use ChatGPT or Claude instead', 'Copies a prompt that knows your level')}${item('breathe', tile('moon'), 'I feel nervous', 'Take three slow breaths first')}`, B('here', 'Start talking', 'go'), [0, 1]);
  let a = await press(); if (!alive(r)) return;
  if (a === 'breathe') { screen(`<div class="ctr"><h1>In for four, out for six</h1><div class="breath">${CH('murmel', 'bust', 'sleep')}</div><p>Nobody is listening except a computer. Three breaths are enough, and mistakes here are how you improve.</p></div>`, B('here', "I'm ready", 'go'), { p: [0, 1], cls: 'mid' }); a = await press(); if (!alive(r)) return; }
  if (a === 'copy') return external(r, role);
  const words = await known(120); if (!alive(r)) return;
  const easy = level() === 'A1'; /* in A1 two answers to tap come with every line, writing is a choice */
  const sys = `You are ${PERSON[who][0]}. You are the conversation partner of a ${level()} German learner. ${role ? `In this scene: ${role} Play that part with your own personality and dry humour.` : 'Have a friendly everyday chat. Tell small odd things from your day and ask about theirs.'} Speak only simple, natural German at ${level()} level, 1-2 short sentences, and end with one easy question. Prefer these words: ${words}. If the learner makes a mistake, do not lecture: use the correct form naturally in your reply. If they write English, give them the German sentence they need and let them continue. ${who === 'dachs' ? 'Say Sie.' : 'Say du, unless your part in the scene is a stranger, official, doctor, landlord, shop worker or customer: then say Sie.'} Never leave the part. Plain text only, no emoji, no stage directions.${easy ? ' After your line, start a new line with >>> and give two short, different answers the learner could give, in the form German = English | German = English. Whole sentences with easy words. Never invent a name, age or country for the learner: write ... there instead.' : ''}`;
  const msgs = [{ role: 'user', content: '(The conversation starts. Say your first line.)' }], ses = crypto.randomUUID?.() || String(Math.random()); let busy = true, note = '', tips = [], turns = 0;
  const draw = () => {
    if (!$('.chatbar')) { screen(`<div class="partner">${CH(who, 'bust', 'idle')}</div><div class="chat" aria-live="polite"></div><p class="note"></p>`, `<div class="foot chatbar"><div class="chips"><button data-act="help">Help me</button>${KEYB}</div><div class="say"><button class="round" data-act="rec"></button>${FIELD('Answer')}<button class="round go" data-act="go" aria-label="Send">${ICON.send}</button></div></div>`, { p: [0, 6], cls: 'talking' }); if (fine) focusIn(); }
    $('.chat').innerHTML = msgs.slice(1).map(m => `<div class="msg ${m.role === 'user' ? 'me' : ''}"><span class="st" lang="de">${G(m.content)}</span></div>`).join('') + (busy ? '<div class="dots"><i></i><i></i><i></i></div>' : ''); actor(who)?.rest(busy ? 'think' : 'listen');
    $('.note').textContent = note; if (tips.length) $('.note').insertAdjacentHTML('beforeend', `<span class="tips">${tips.map((x, i) => `<button class="btn sm" data-act="y${i}"><span><b lang="de">${esc(x[0].trim())}</b>${x[1] ? `<br>${esc(x[1].trim())}` : ''}</span></button>`).join('')}</span>`); $('.top .bar i').style.width = Math.min(turns, 6) / 6 * 100 + '%'; $('#end').innerHTML = turns > 1 ? '<button class="btn sm" data-act="end">Finish</button>' : '';
    const m = $('.round[data-act=rec]'); m.classList.toggle('on', !!mic.now); m.innerHTML = mic.now ? ICON.stop : ICON.mic; m.setAttribute('aria-label', mic.now ? 'Stop and send' : 'Speak'); $('.body').scrollTop = 1e6;
  };
  const voice = async t => { const f = { paused: false, ended: false, currentTime: 0 }, p = actor(who); p?.speak(f); await say(t); f.ended = true; p?.hush(); };
  const pairsOf = l => l.map(x => x.split('=')).filter(x => x[0].trim()).slice(0, 3);
  const reply = async () => { busy = true; note = ''; draw(); try { const j = await api('chat', { session: ses, max: 1500, messages: [{ role: 'system', content: sys }, ...msgs] }); if (!alive(r)) return; const [said1, more] = j.text.split('>>>'); msgs.push({ role: 'assistant', content: said1.trim() }); if (easy && more) { tips = pairsOf(more.split('|')); if (tips.length) note = 'Tap an answer, or write your own'; } if (!S.settings.quiet) voice(said1); } catch { note = navigator.onLine ? 'The AI did not answer. Press Send to try again.' : 'You are offline. Conversation needs internet.'; } busy = false; if (alive(r)) draw(); };
  await reply(); if (!alive(r)) return;
  for (; ;) {
    a = await press(); if (!alive(r)) return; let t = /^y\d$/.test(a) ? tips[a[1]][0].trim() : ''; if (/\.\.\.|…/.test(t)) { const f = $('#in'); f.value = t.replace(/\s*(\.\.\.|…).*$/, ' '); f.focus(); continue; } tips = [];
    if (a === 'end') break;
    if (a === 'help') { note = 'Looking for two easy answers ...'; draw(); try { const j = await ask(`Give a ${level()} German learner two short possible answers. Reply with JSON only: {"answers":["German = English","German = English"]}`, `The partner said: ${msgs.at(-1).content}`); note = 'You could say, tap one:'; tips = pairsOf(j.answers || []); } catch { note = 'Try: Ich verstehe nicht. Kannst du das wiederholen? (I do not understand. Can you repeat that?)'; } if (!alive(r)) return; draw(); continue; }
    if (a === 'rec') { window.speechSynthesis?.cancel(); try { if (!mic.now) { await recStart(); note = 'Recording. Tap the square to send.'; draw(); continue; } const b = await mic.now.stop(); note = 'Listening ...'; draw(); t = await said(b); } catch { t = ''; } if (!alive(r)) return; if (!t) { note = 'I could not hear that. Try again or type your answer.'; draw(); continue; } }
    if (a === 'go') { if (mic.now) { await mic.now.stop(); note = ''; } t = $('#in').value.trim(); $('#in').value = ''; if (!t && msgs.at(-1).role === 'user') { await reply(); if (!alive(r)) return; continue; } if (!t) draw(); }
    if (!t) continue; if (msgs.at(-1).role === 'user' && msgs.length > 1) msgs.at(-1).content += ' ' + t; else msgs.push({ role: 'user', content: t }); turns++; score(2); await reply(); if (!alive(r)) return;
  }
  if (mic.now) await mic.now.stop(); window.speechSynthesis?.cancel(); wait('Collecting your feedback', [6, 6]); let j;
  try { j = await ask(`You are a warm, precise German teacher. Review only the LEARNER lines of this ${level()} conversation. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","fixes":[{"wrong":"","right":"","why":""}]} with at most 4 fixes.`, msgs.slice(1).map(m => (m.role === 'user' ? 'LEARNER: ' : 'PARTNER: ') + m.content).join('\n')); } catch { j = { good: `You kept a German conversation going for ${turns} answers.`, fixes: [] }; }
  if (!alive(r)) return; addFixes(j.fixes); screen(feedback(j, who), B('go', 'Done', 'go'), [6, 6]); await press(); return alive(r) || undefined;
}
async function external(r, role) {
  const cur = lessonNow(), weak = [];
  for (const [k, c] of Object.entries(S.cards).filter(([k, c]) => k.startsWith('w:') && c.miss > 1).slice(0, 25)) try { const [u, i] = k.slice(2).split('.'); weak.push((await load(u)).words[i].de); } catch { }
  const fixes = Object.values(S.fixes).sort((a, b) => b.t - a.t).slice(0, 10).map(f => `- "${f.wrong}" should be "${f.right}"`).join('\n');
  const text = `You are my German conversation partner and coach. Use voice if I do.

ABOUT ME
Level: ${level()} (lesson ${cur} of ${C.lessons.length} in my course). ${S.settings.about || ''}
Topics I have covered: ${C.lessons.slice(0, cur).map(x => x.title_en).join('; ')}.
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
  let ok = 0; try { await navigator.clipboard.writeText(text); ok = 1; } catch { } if (!alive(r)) return;
  screen(`<h1>${ok ? 'Copied. Now go and talk' : 'Copy the prompt'}</h1>${ok ? '' : '<p>Your browser did not allow copying. Open the prompt below and copy it by hand.</p>'}<p>Paste it into ChatGPT or Claude, then switch on voice. Say "Feierabend" to finish.</p><details><summary>See the prompt</summary><textarea class="fix" readonly aria-label="Prompt">${esc(text)}</textarea></details><h2>When you come back</h2><p>Paste the FIX lines here, so your mistakes return in reviews.</p><textarea id="in" aria-label="Report" placeholder="FIX | ... | ... | ..."></textarea>`, B('go', 'Save my report', 'go') + B('skip', 'No report'), [1, 1]);
  for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'skip') return true; const n = addFixes($('#in').value.split('\n').filter(l => /FIX\s*\|/i.test(l)).map(l => l.slice(l.search(/FIX/i)).split('|').map(x => x.trim())).map(([, wrong, right, why]) => ({ wrong, right, why }))); if (n) { toast(n === 1 ? '1 mistake saved for review' : `${n} mistakes saved for review`); return true; } toast('No FIX lines found in that text'); }
}
/* write a text, Herr Dachs reads it. Returns { t, j } */
async function writing(r, { prompt, model, points = [], h = 'Write something real', lvl = level(), bits = [] }, p) {
  screen(`<h1>${h}</h1>${TELL('dachs', `<p>${esc(prompt)}</p>${points.length ? `<ul>${points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`)}<textarea id="in" lang="de" spellcheck="false" aria-label="Your text" placeholder="${bits.length ? 'Tap a phrase below or write' : 'Mistakes are welcome here'}"></textarea>${KEYS}${bits.length ? `<div class="chips bits" lang="de">${bits.map((x, i) => `<button data-act="i${i}">${esc(x.de)}<small lang="en">${esc(x.en)}</small></button>`).join('')}</div>` : ''}${model ? `<details><summary>I'm stuck, show an example</summary>${DE(model, '', 'p')}</details>` : ''}`, B('go', 'Let Herr Dachs read it', 'go'), p);
  let t; do { t = ''; const a = await press(); if (!alive(r)) return; const e = $('#in'); if (/^i\d+$/.test(a)) { const x = bits[a.slice(1)].de.replace(/\s*(\.\.\.|…)\s*[.?!]?$/, ' '), b = e.value; e.setRangeText((b && !/\s$/.test(b.slice(0, e.selectionStart)) ? ' ' : '') + x, e.selectionStart, e.selectionEnd, 'end'); continue; } t = e.value.trim(); if (!t) toast('Write one short sentence first'); } while (!t);
  wait('Herr Dachs puts his glasses on', p); $('.wait').innerHTML = `${CH('dachs', 'bust', 'think')}<p>Herr Dachs is reading</p><div class="dots"><i></i><i></i><i></i></div>`; let j;
  try { j = await ask(`You are a warm, precise German teacher for a ${lvl} learner. ${FIXRULES} Reply with JSON only: {"good":"one specific thing done well, English","corrected":"full corrected text","done":0-10 how completely the task is answered for ${lvl},"language":0-10 how correct and rich the language is for ${lvl},"fixes":[{"wrong":"","right":"","why":""}]} with at most 3 fixes, most important first.`, `Task: ${prompt} ${points.join(' ')}\nText: ${t}`); } catch { }
  return alive(r) ? { t, j } : undefined;
}

/* a gap sentence with its answer in place, and wrong options for it from the same lesson */
const FILLED = q => { const [x, y] = q.text.split('___'); return `<div class="line">${P(q.a, 1, '', q.s)}<span class="st de" lang="de">${G(x)}<b class="fill">${G(q.answer)}</b>${G(y)}</span><span class="en">${esc(q.en)}</span></div>`; };
const first = q => q.text.startsWith('___'), up = t => t[0].toUpperCase() + t.slice(1), low1 = t => t[0].toLowerCase() + t.slice(1), noun = q => !first(q) && /^[A-ZÄÖÜ]/.test(q.answer);
export function choices(q, all) {
  const seen = new Set([q.answer.toLowerCase()]), form = x => noun(x) ? x.answer : first(q) ? up(x.answer) : low1(x.answer);
  const l = shuffle(all).sort((a, b) => (noun(a) === noun(q) ? 0 : 1) - (noun(b) === noun(q) ? 0 : 1)).filter(x => !(q.alts || []).includes(x.answer) && !seen.has(x.answer.toLowerCase()) && seen.add(x.answer.toLowerCase())).map(form).slice(0, 3);
  return [q.answer, ...l];
}

/* Choose first, then type once the sentence's words are familiar. */
export const cloze = (q, all) => ({ t: 'cloze', q: { ...q, [ready(q.text.replace('___', q.answer)) ? 'help' : 'pick']: choices(q, all) } });

/* ---------- the steps ---------- */
export const RUN = {
  async listen(r, L, u) { return scene(r, { lines: L.dialogue, img: pic(u), title: L.title_de, sub: L.goal, text: L.scene, roles: L.roles }); },
  async scene(r, L, u) { return scene(r, { lines: L.scene, img: pic(u), title: L.title_de, sub: L.title_en, text: L.intro }); },
  async words(r, L, u) { return learnWords(r, L, u.kind === 'l' ? u.n : u.id, low() ? 3 : 5); },
  round,
  async pattern(r, L, u) {
    const p = L.pattern, s = L.sound, dg = L.gaps.filter((q, i) => L.gaps.findIndex(y => y.answer.toLowerCase() === q.answer.toLowerCase()) === i && q.text.length < 60).slice(0, 4), first = [...warm(L, u), ...(dg.length > 2 ? [dragGaps(dg)] : [])], n = L.gaps.length + 3 + first.length;
    screen(`<h1>${esc(p.title)}</h1>${TELL('dachs', p.explain.split(/(?<=[.?!]) (?=[A-ZÄÖÜ])/).map(x => `<p>${esc(x)}</p>`).join(''))}<div class="box"><p><b>You already know this.</b> ${esc(p.bridge)}</p></div>${p.examples.map(x => LINE(x)).join('')}`, B('go', 'Next', 'go'), [0, n]); await press(); if (!alive(r)) return;
    screen(`<h1>Read these first</h1><p class="soft">Tap a sentence to hear it. In a moment the marked words are missing.</p>${L.gaps.map(FILLED).join('')}`, B('go', 'Try it', 'go'), [1, n]); await press(); if (!alive(r)) return;
    if (!await session(r, [...first, ...L.gaps.map(q => cloze(q, L.gaps))], { from: 2, all: n })) return;
    screen(`<h1>${esc(s.title)}</h1>${TELL('berta', `<p>${esc(s.tip)}</p>`, 'happy')}${s.examples.map((de, i) => LINE({ a: s.a[i], de, s: 'berta' })).join('')}`, B('go', 'Done', 'go'), [n - 1, n]); await press(); return alive(r) || undefined;
  },
  async build(r, L, u) {
    const it = [...warm(L, u, 1), ...L.build.map(line)]; for (const b of [3, 6]) if (u.n > b) try { it.push(line(one((await load(String(u.n - b))).build))); } catch { } if (!alive(r)) return;
    const n = it.length, old = new Set([...L.dialogue, ...L.pattern.examples, ...L.gaps.map(q => ({ de: q.text.replace('___', q.answer) })), ...L.words.map(w => ({ de: w.ex_de }))].map(x => norm(x.de)));
    const see = [...L.chunks, ...(L.level[0] === 'A' ? L.build : [])].filter(x => !x.de.includes('...') && !old.has(norm(x.de)) && old.add(norm(x.de))).slice(0, 7);
    if (see.length) { screen(`<h1>Sentences worth keeping</h1><p class="soft">Listen and read. You build sentences like these next.</p>${see.map(x => LINE(x)).join('')}`, B('go', 'Build them', 'go'), [0, n + 1]); await press(); if (!alive(r)) return; seenIn(see.map(x => x.de).join(' ')); }
    return !!await session(r, it, { from: 1, all: n + 1 });
  },
  async dictation(r, L, u) { return !!await session(r, [...warm(L, u, 1), ...L.dictation.map(q => byEar(q, L.dictation))]); },
  async speak(r, L) {
    stt.warm();
    const c = L.chunks.filter(c => !c.de.includes('...')).slice(0, low() ? 3 : 6), end = { de: L.speak.model, a: L.speak.a, en: L.speak.prompt, top: 'Your turn', s: L.cast?.A };
    return !!await session(r, [...c, end].map(q => ({ t: 'say', q })));
  },
  async write(r, L, u) {
    /* first the example with holes, then the learner's own text with phrases to tap */
    const A = L.level[0] === 'A', used = new Set(), rows = [];
    if (A) for (const s of L.write.model.split(/(?<=[.!?])\s+/)) { const w = s.split(' ').slice(1).map(x => x.replace(/[^A-Za-zÄÖÜäöüß-]/g, '')).filter(x => x.length > 2 && !used.has(x.toLowerCase()) && s.split(x).length === 2 && lookup(x).some(y => y.k)).sort((a, b) => b.length - a.length)[0]; if (w && rows.length < 5) { used.add(w.toLowerCase()); const [a, b] = s.split(w); rows.push({ html: `<p lang="de">${esc(a)}___${esc(b)}</p>`, text: w, de: s }); } }
    if (rows.length > 1 && !await session(r, [{ t: 'drag', top: 'Complete the example first', rows }], { all: 3 })) return;
    const w = await writing(r, { ...L.write, bits: A ? L.chunks.slice(0, 8) : [] }, [1, 3]); if (!w) return; const { t, j } = w; score(5);
    if (j) { addFixes(j.fixes); screen(feedback(j), B('go', 'Done', 'go'), [2, 2]); }
    else screen(`<h1>Your text is written</h1><p>The AI did not answer, so compare with the example.</p><h2>Yours</h2><p>${esc(t)}</p><h2>Example</h2>${DE(L.write.model, 'big', 'p')}`, B('go', 'Done', 'go'), [2, 2]);
    await press(); return alive(r) || undefined;
  },
  async talk(r, L, u) { return talk(r, L.speak.roleplay, (u.cast || []).find(x => x !== 'pieks') || 'wanda', L); },

  async read(r, L, u, st) {
    const book = u.kind === 'b', Q = L.questions, skip = !book && !S.done[st.k];
    if (book) screen(`${picture(u, 'wide')}<p class="soft">Chapter ${u.n}</p><h1 lang="de">${esc(L.title_de)}</h1><p class="soft">${esc(L.title_en)}</p>${L.recap ? `<p><b>Before.</b> ${esc(L.recap)}</p>` : ''}<p class="soft">Tap any word or let it be read to you. You don't need to know every word.</p>`, B('go', S.done[`${u.id}.place`]?.n ? 'Read on' : 'Open the book', 'go'), [0, 1]);
    else screen(`${picture(u, 'wide')}<h1 lang="de">${esc(L.title_de)}</h1><p>${esc(L.intro)}</p><p class="soft">${u.words} words, from ${esc(L.source)}. You don't need to know every word. Tap any word to see what it means.</p>${L.tip ? `<div class="box"><p>${esc(L.tip)}</p></div>` : ''}`, B('go', 'Start reading', 'go'), [0, 1]);
    await press(); if (!alive(r)) return;
    const n = await reader(r, L, u, st, { size: book ? 95 : 80, top: `<h1 lang="de">${esc(L.title_de)}</h1>`, all: k => k + Q.length + (L.guess ? 1 : 0) }); if (!n) return; score(5);
    const all = n + Q.length + (L.guess ? 1 : 0); if (!await session(r, quizItems(Q, !book && L.level[0] === 'B'), { from: n, all })) return;
    if (L.guess) { screen(`<h2 class="ask">What do you think?</h2>${TELL('pieks', `<p class="big">${esc(L.guess.q)}</p>`, 'think')}<div class="opts">${L.guess.a.map((t, i) => `<button class="opt" data-act="o${i}"><span>${esc(t)}</span></button>`).join('')}</div>`, '', [all - 1, all]); const g = await press(); if (!alive(r)) return; app.querySelector(`[data-act=${g}]`).classList.add('sel'); await verdict(true, { note: 'Wir werden sehen', pts: 1, why: 'The next chapter knows. Pieks is already nervous.' }); if (!alive(r)) return; }
    return true;
  },
  async tr(r, L, u, st) {
    const n = L.paras.length, kn = `${u.id}.place`; let i = Math.min(S.done[kn]?.n || 0, n - 1); gloss(L.gloss);
    screen(`${picture(u, 'wide')}<h1>Translate it</h1><p>${n} short parts, one at a time. Write what it means in English, not word for word. You can stop after any part and your place is kept.</p>${i ? `<p class="soft">You are at part ${i + 1}.</p>` : ''}`, B('go', i ? 'Carry on' : 'Start', 'go') + (S.done[st.k] ? '' : B('skip', 'Skip it for this story')), [i, n]);
    if (await press() === 'skip') { if (alive(r)) { S.done[st.k] = stamp({ skip: 1 }); save(); toast('You can still find it under Stories.'); out(); } return; } if (!alive(r)) return;
    for (; i < n; i++) {
      const p = L.paras[i], de = p.map(x => x.de).join(' '), en = p.map(x => x.en).join(' ');
      screen(`<p class="soft">Part ${i + 1} of ${n}</p><div class="page"><p>${p.map(x => `<span class="st" lang="de" data-a="${x.a}">${G(x.de)}</span>`).join(' ')}</p></div><textarea id="in" class="tr" lang="en" aria-label="Your translation" placeholder="In English"></textarea>`, B('go', 'Check', 'go'), [i, n]); if (fine) focusIn();
      await press(); if (!alive(r)) return; const t = $('#in').value.trim(); let j = null;
      if (t) { wait('Reading your translation', [i, n]); try { j = await ask(`You check how well a ${L.level} German learner understood a text. They translate German into English; Bulgarian or Turkish is fine too. Judge only the meaning. Ignore spelling, style, tense choice and small words. Reply with JSON only: {"verdict":"right"|"mostly"|"not yet","note":"one short, kind, specific English sentence","missed":[{"de":"German word or phrase from the text","en":"what it means here"}]} with at most 3 items in missed, only for things they left out or misunderstood.`, `German: ${de}\nMeaning: ${en}\nLearner wrote: ${t}`); } catch { } if (!alive(r)) return; score(4); }
      const ok = j && j.verdict !== 'not yet', miss = (j?.missed || []).filter(x => x?.de && x?.en).slice(0, 3);
      screen(`${t ? TELL('dachs', j ? `<p><b>${{ right: 'You understood it.', mostly: 'Mostly right.' }[j.verdict] || 'Not yet.'}</b> ${esc(j.note)}</p>${miss.map(x => `<p><b lang="de">${esc(x.de)}</b> ${esc(x.en)}</p>`).join('')}` : '<p>The AI did not answer. Compare it yourself below.</p>', ok ? 'proud' : 'comfort') : ''}${t ? `<h2>Yours</h2><p>${esc(t)}</p>` : ''}<h2>${t ? 'One good translation' : 'This is what it means'}</h2>${p.map(x => LINE(x)).join('')}`, B('go', i + 1 < n ? 'Next part' : 'Finish', 'go') + (i + 1 < n ? B('stop', 'Stop here, keep my place', 'quiet') : ''), [i + 1, n]);
      const a = await press(); if (!alive(r)) return; S.done[kn] = stamp({ n: i + 1 < n ? i + 1 : 0 }); save(); if (a === 'stop') { toast('Your place is kept.'); return void out(); }
    }
    return true;
  },

  /* a case workshop: the characters explain, then the table, then ten sentences */
  async case(r, L, u) {
    const T = CASE[u.n], all = 10 + L.intro.length + 1; let i = 0;
    for (; i < L.intro.length; i++) { const x = L.intro[i]; screen(`<h1 lang="de">${esc(L.title_de)}</h1><p class="soft">${esc(L.title_en)}</p><div class="stage">${CH(x.s, 'full', 'happy')}</div><div class="bub up"><p class="big mid2">${esc(x.t)}</p></div>`, B('go', 'Go on', 'go'), [i, all]); actor(x.s)?.nod(); await press(); if (!alive(r)) return; }
    screen(`<h1>${T ? 'All of it in one table' : 'Something to hold on to'}</h1>${T ? TABLE(...T) : ''}<div class="box"><p><b>You already know this.</b> ${esc(L.bridge)}</p></div>`, B('go', 'Try it', 'go'), [i, all]); await press(); if (!alive(r)) return;
    const seen = S.done[`${u.id}.go`] ? shuffle(L.items) : [...L.items.slice(0, 2), ...shuffle(L.items.slice(2))];
    const s = await session(r, seen.slice(0, 10).map(q => ({ t: 'cloze', q: { ...q, keep: true, ask: 'Which one fits?', s: q.s || 'dachs' } })), { from: i + 1, all }); return s && { got: s.good, n: s.n };
  },

  /* ticket inspection at the end of a station: ten tasks from everything there */
  async check(r, _, u) {
    const st = u.station, us = st.items.map(unit).filter(x => 'lp'.includes(x.kind)); screen(`<div class="ctr">${CH('dachs', 'full', 'idle')}<h1 lang="de">Die Fahrkarten, bitte!</h1><p>Herr Dachs checks what you packed in ${esc(st.city)}. Ten short tasks, and nobody gets thrown off the train.</p></div>`, B('go', 'Show him', 'go'), { p: [0, 10], cls: 'mid' }); await press(); if (!alive(r)) return;
    const Ls = []; for (const x of us) Ls.push([x, await load(x.kind === 'l' ? x.n : x.id)]); if (!alive(r)) return;
    const pick = (f, n) => shuffle(Ls.flatMap(f)).slice(0, n), pool = Ls.flatMap(([, L]) => L.words);
    const it = shuffle([...pick(([x, L]) => L.words.map((w, i) => ({ w, k: `w:${x.kind === 'l' ? x.n : x.id}.${i}` })), 5).map((x, i) => i < 2 ? { t: artOf(x.w.de) ? 'article' : 'pick', pool, ...x } : { ...task(x.w, x.k, pool) }), ...pick(([, L]) => L.gaps || [], 2).map(q => cloze(q, Ls.flatMap(([, L]) => L.gaps || []))), ...pick(([, L]) => L.build || [], 2).map(q => ({ t: 'order', q })), ...pick(([, L]) => L.dictation || [], 1).map(q => byEar(q, Ls.flatMap(([, L]) => L.dictation || [])))]).map(x => ({ ...x, again: false }));
    const s = await session(r, it); return s && { got: s.good, n: s.n };
  },

  /* a whole exam: no answers in between, everything explained at the end */
  async exam(r, L, u) {
    const count = L.parts.reduce((a, p) => a + (p.k === 'write' ? 1 : p.k === 'read' ? p.items.reduce((b, x) => b + x.qs.length, 0) : p.items.length), 0), res = [], wrong = []; let i = 0;
    screen(`<div class="ctr">${CH('dachs', 'full', 'proud')}<h1>${L.level} exam ${L.n}</h1></div><p>Four parts like the real ${L.level} exam: listening, reading, writing, speaking. Take about ${{ A1: 20, A2: 25, B1: 35, B2: 45 }[L.level]} minutes in one go. You see the answers at the end.</p><p class="soft">You need 60 of 100 points, like in the real one. Nobody sees the result, and you can take it again.</p>`, B('go', 'Start the exam', 'go'), [0, count]); await press(); if (!alive(r)) return;
    const choose = async (top, q, id) => {
      const o = shuffle(q.a); let sel = -1; screen(`${top}${DE(q.q, 'big', 'p')}<div class="opts" lang="de">${o.map((t, k) => `<button class="opt" data-act="o${k}"><span>${esc(t)}</span></button>`).join('')}</div>`, B('go', 'Next', 'go'), [i, count]); const go = app.querySelector('.foot .go'); go.disabled = true;
      for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'go') break; if (a[0] === 'o') { sel = +a.slice(1); app.querySelectorAll('.opts .opt').forEach((b, k) => b.classList.toggle('sel', k === sel)); go.disabled = false; } }
      i++; const ok = o[sel] === q.a[0]; if (!ok) wrong.push({ ...q, mine: o[sel], id }); return { ok };
    };
    for (const [pi, part] of L.parts.entries()) {
      const nm = { hear: ['Hören', 'You hear every recording as often as you need. In the real exam it is once or twice.'], read: ['Lesen', 'Read the text, then answer. You can look back.'], write: ['Schreiben', 'Write what the task asks for. Every point counts.'], speak: ['Sprechen', 'Answer out loud. The AI listens and gives points.'] }[part.k];
      screen(`<div class="ctr">${CH({ hear: 'berta', read: 'murmel', write: 'dachs', speak: 'wanda' }[part.k], 'full', 'happy')}<h1 lang="de">${nm[0]}</h1><p>Part ${pi + 1} of ${L.parts.length}. ${nm[1]}</p></div>`, B('go', 'Go on', 'go') + (part.k === 'speak' ? B('later', "I can't talk here, leave it out") : ''), { p: [i, count], cls: 'mid' }); const a = await press(); if (!alive(r)) return; if (a === 'later') { i += part.items.length; continue; }
      let good = 0, n = 0;
      if (part.k === 'hear') for (const x of part.items) { const all = async () => { for (const l of x.lines) { await play(l.a, 1, l.s); await sleep(250); if (!alive(r) || all.off) return; } }; const who = [...new Set(x.lines.map(l => l.s))].slice(0, 2); all.off = false; const pr = choose(`<p class="soft">${esc(x.setup || '')}</p><div class="cast small n${who.length}">${who.map((w, k) => CH(w, 'bust', 'idle', k ? 'data-flip' : '')).join('')}</div><p class="ctr"><button class="btn sm" id="play">${ICON.play} Listen</button></p>`, x, 'hear'); $('#play').onclick = e => { e.stopPropagation(); all.off = true; audio.el.pause(); setTimeout(() => { all.off = false; all(); }, 60); }; all(); const c = await pr; all.off = true; audio.el.pause(); if (!c) return; n++; good += c.ok; }
      if (part.k === 'read') for (const x of part.items) for (const q of x.qs) { const c = await choose(`<article class="paper"><h2 lang="de">${esc(x.title)}</h2>${x.text.split('\n').filter(Boolean).map(t => `<p lang="de">${esc(t)}</p>`).join('')}</article>`, q, 'read'); if (!c) return; n++; good += c.ok; }
      if (part.k === 'write') { const w = await writing(r, { ...part, model: '', h: 'Schreiben', lvl: L.level }, [i, count]); if (!w) return; i++; n = 20; good = w.j ? Math.round((+w.j.done || 0) + (+w.j.language || 0)) : NaN; res.w = w; if (w.j) addFixes(w.j.fixes); }
      if (part.k === 'speak') for (const x of part.items) { const g = await answer(r, x, L.level, [i, count]); if (!g) return; i++; n += 10; good += g.points; (res.s ||= []).push({ ...x, ...g }); }
      res.push([nm[0], good, n]);
    }
    const valid = res.filter(x => x[2] && !Number.isNaN(x[1])), pts = valid.length ? Math.round(valid.reduce((a, x) => a + x[1] / x[2], 0) / valid.length * 100) : 0, pass = pts >= 60; score(20);
    screen(`<div class="ctr">${CH('dachs', 'full', pass ? 'cheer' : 'comfort')}<h1 lang="de">${pass ? 'Bestanden!' : 'Noch nicht ganz'}</h1><p class="huge">${pts}<small> of 100</small></p></div><p>${pass ? `This was a ${L.level} exam and you passed it.` : 'Relearning goes much faster than learning. Look at the answers, then come back in a week.'}</p>${res.map(([k, g, n]) => `<div class="trail"><span class="k" lang="de">${k}</span><div class="bar"><i style="width:${n && g ? g / n * 100 : 0}%"></i></div><span>${Number.isNaN(g) ? 'no result' : Math.round(g / n * 100)}</span></div>`).join('')}
      ${wrong.length ? `<h2>What went wrong</h2>${wrong.map(q => `<div class="fixd">${DE(q.q, '', 'p')}<p class="was" lang="de">${esc(q.mine)}</p><p lang="de"><b>${esc(q.a[0])}</b></p>${q.why ? `<p class="soft">${esc(q.why)}</p>` : ''}</div>`).join('')}` : ''}
      ${res.w?.j ? `<h2>Your text, corrected</h2>${DE(res.w.j.corrected, 'big', 'p')}${(res.w.j.fixes || []).map(FIX).join('')}` : ''}${res.s ? `<h2>Speaking</h2>${res.s.map(x => `<div class="fixd"><p><b>${esc(x.prompt)}</b></p><p>I heard: ${esc(x.heard)}</p><p class="soft">${esc(x.tip)}</p><p lang="de">${esc(x.model)}</p></div>`).join('')}` : ''}`, B('go', 'Done', 'go'), [count, count]); await press(); return alive(r) ? { got: pts, n: 100 } : undefined;
  }
};
async function answer(r, x, lvl, p) {
  let note = '';
  for (; ;) {
    const on = !!mic.now; screen(`<h2 class="ask">Answer out loud</h2>${TELL('wanda', `<p class="big">${esc(x.prompt)}</p>`, on ? 'listen' : 'idle')}<div class="stage"><button class="play xl rec ${on ? 'on' : ''}" data-act="rec" aria-label="${on ? 'Stop recording' : 'Record your answer'}">${on ? ICON.stop : ICON.mic}</button></div><p class="soft ctr">${on ? 'Recording. Tap the square when you finish.' : 'Tap the microphone and speak. A few sentences are enough.'}</p>${note}`, B('go', 'Leave this one out', 'quiet'), p);
    const a = await press(); if (!alive(r)) return; if (a === 'go') { if (mic.now) await mic.now.stop(); return { points: 0, heard: 'nothing', tip: 'You left this one out.' }; }
    try {
      if (!mic.now) { await recStart(); if (!alive(r)) { mic.now?.stop(); return; } continue; } const b = await mic.now.stop(); wait('Wanda is listening', p); const h = await said(b); if (!alive(r)) return;
      if (!h) { note = '<div class="box no"><p>I could not hear an answer. Try speaking again.</p></div>'; continue; }
      const j = await ask(`You examine spoken ${lvl} German. Reply with JSON only: {"points":0-10,"tip":"one or two short English sentences: what was good and the one thing to improve"}. Judge whether the task is answered and understandable for ${lvl}. The text comes from speech recognition, so ignore punctuation and spelling.`, `Task: ${x.prompt}\nLearner said: ${h}`); if (!alive(r)) return; score(3); return { points: Math.max(0, Math.min(10, +j.points || 0)), heard: h, tip: j.tip };
    } catch { if (!alive(r)) return; note = '<div class="box no"><p><b>That did not work.</b> Check the microphone and the internet, then try again.</p></div>'; }
  }
}

/* ---------- small extra sessions ---------- */
/* der, die, das with the nouns you know; new learners get the most common ones */
export async function articles(r, n = 12) {
  const ws = []; for (const [k] of shuffle(Object.entries(S.cards).filter(([k]) => k[0] === 'w'))) { if (ws.length >= n) break; try { const [u, i] = k.slice(2).split('.'), w = (await load(u)).words[i]; if (artOf(w.de) && !/Plural/.test(w.de)) ws.push(w); } catch { } }
  for (let l = 1; ws.length < n && l < 6; l++) for (const w of (await load(String(l))).words) if (ws.length < n && artOf(w.de) && !/Plural/.test(w.de) && !ws.includes(w)) ws.push(w);
  if (!alive(r)) return; const s = await session(r, shuffle(ws).map(w => ({ t: 'article', w }))); return s && { got: s.good, n: s.n };
}
/* sentences from the workshops that were already done */
export async function caseMix(r, n = 12) {
  const done = C.cases.filter(x => S.done[`g${x.id}.go`]), list = done.length ? done : C.cases.slice(0, 1), q = []; for (const x of list) q.push(...(await load('g' + x.id)).items); if (!alive(r)) return;
  const s = await session(r, shuffle(q).slice(0, n).map((q, j) => ({ t: 'cloze', q: { ...q, keep: true, ask: 'Which one fits?', s: q.s || 'dachs' } }))); return s && { got: s.good, n: s.n };
}
export { review, session };
