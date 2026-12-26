// The five pages, everything behind them, and the flow from one step to the next.
import { $, S, api, artOf, audio, bare, cardOf, clock, day, due, esc, grade, load, minutes, nextTitle, norm, one, play, points, say, save, score, set, shuffle, sleep, stamp, sync, title, TITLES, toast } from './core.js';
import { ICON } from './icons.js';
import { actor, alive, app, B, begin, CH, DE, deep, dict, G, gender, item, leave, LINE, loadDict, NAME, NAV, out, P, press, screen, TELL, TICK, tile, wait, WHO } from './ui.js';
import { review, session, task, X } from './engine.js';
import { ALOUD, begun, C, canSkip, closed, full, has, lessonNow, LEVELS, level, loadCourse, low, next, laterTask, pic, skip, spot, station, taskOf, unit, waiting, wordCount } from './course.js';
import { articles, caseMix, choices, FIX, PERSON, picture, RUN, TABLE, TABLES, talk } from './steps.js';

let working = false, FUN = {}; const pal = () => S.settings.pal || 'pieks', dataOf = u => load(u.kind === 'l' ? u.n : u.id);
NAV.ready = () => S.settings.t > 1 && C.lessons.length > 0;
const page = o => { working = false; const r = begin(); return r; };

/* ---------- from step to step ---------- */
/* fetch the pictures and voices of a unit once, so that it also works offline */
const kept = new Set();
async function keep(id) {
  if (!id || kept.has(id) || !navigator.serviceWorker?.controller || navigator.connection?.saveData || !navigator.onLine || /^[ce]/.test(id)) return; kept.add(id);
  try { const t = JSON.stringify(await dataOf(unit(id))); for (const u of new Set([...[...t.matchAll(/"([0-9a-f]{14})"/g)].map(m => `a/${m[1]}.mp3`), ...[...t.matchAll(/"([0-9a-f]{10}[.]webp)"/g)].map(m => `img/${m[1]}`)])) await fetch(u); } catch { kept.delete(id); }
}
const later = k => { S.later[k] = stamp({ open: true }); save(); };
export async function start(t) {
  const r = begin(), p0 = points(); working = true; clock.on = true; deep();
  try {
    let ok; const u = t.id && unit(t.id), st = t.step;
    if (t.type === 'review') ok = await review(r, t.n);
    else if (t.type === 'free') ok = await friends(r);
    else if (t.run) ok = await t.run(r);
    else {
      const loud = ALOUD.includes(st.s); if (loud && S.settings.quiet && !S.done[st.k]) { later(st.k); return start(next()); }
      const L = st.s === 'check' ? null : await load(st.s === 'exam' ? st.k : u.kind === 'l' ? u.n : u.id); if (!alive(r)) return; keep(t.id);
      if (loud) { screen(`${picture(u, 'wide')}<h1>${esc(st.t)}</h1><p>${esc(L.speak.prompt)}</p><p class="soft">You need a place where you can talk.</p>`, B('go', 'Start', 'go') + B('later', "I can't talk here, do it later"), [0, 1]); const a = await press(); if (!alive(r)) return; if (a === 'later') { later(st.k); toast('Saved. It will be waiting for you.'); return out(); } }
      ok = await RUN[st.s](r, L, u, st);
      if (ok && alive(r)) { const o = S.done[st.k]; S.done[st.k] = stamp(ok.n ? { got: st.s === 'exam' ? Math.max(ok.got, o?.got || 0) : ok.got, n: ok.n } : {}); if (S.later[st.k]) S.later[st.k] = stamp({ open: false }); score(5); }
    }
    if (!ok || !alive(r)) return; next.last = t.type === 'review' ? 'review' : 'step'; save(); between(r, t, p0, ok);
  } catch (e) { console.error(e); if (alive(r)) screen(`<div class="ctr">${CH('murmel', 'bust', 'oops')}<h1>This step did not load</h1><p>${navigator.onLine ? 'Go home and open it again. Your progress is saved.' : 'You are offline. Steps you have opened before still work.'}</p></div>`, B('home', 'Go home', 'go'), { cls: 'mid' }); }
}
const label = n => n.type === 'review' ? `${n.n} words to bring back` : n.type === 'free' ? 'A free conversation' : n.step.t;
async function between(r, t, p0, res) {
  const u = t.id && unit(t.id), whole = u && full(t.id), got = points() - p0, now = title(), was = title(p0), who = whole && u.cast ? u.cast[0] : one(WHO), rest = clock.since > 1500; if (rest) clock.since = 0;
  if (t.step?.s === 'check' && u.station.card) { await postcard(r, u.station); if (!alive(r)) return; }
  if (now !== was) { screen(`<div class="ctr">${CH(pal(), 'full', 'cheer')}<p class="soft">You have a new title</p><h1 lang="de">${now[1]}</h1><p>${now[2]}</p></div>`, B('go', 'Danke', 'go'), { cls: 'mid party' }); await press(); if (!alive(r)) return; }
  const n = t.run ? null : next(), head = t.type === 'review' ? 'Your words are back' : t.run ? 'Schön gespielt' : whole ? (u.kind === 'l' ? `Lesson ${u.n} is done` : u.title) : 'Step done';
  const sc = res?.n && t.type !== 'review' ? t.step?.s === 'exam' ? `${res.got} of 100 points in the exam` : `${res.got ?? res.good} of ${res.n} right at the first try` : whole && u.kind === 'p' ? `${u.words} new words are in your cards.` : whole && u.kind === 'l' ? esc(u.en) : '';
  screen(`<div class="ctr">${CH(who, 'full', rest ? 'sleep' : 'cheer')}<h1>${esc(head)}</h1>${sc ? `<p>${sc}</p>` : ''}<p class="plus">+${got} points</p></div>${rest ? '<div class="box"><p><b>Stand up for three minutes.</b> Drink some water and look out of a window. Your memory keeps working while you rest.</p></div>' : ''}`, (n ? B('go', `Next: ${esc(label(n))}`, 'go') : B('again', 'Play again', 'go')) + B(t.run ? 'play' : 'home', 'Stop here', 'quiet'), { cls: 'mid' });
  clock.on = false; working = false; const a = await press(); if (!alive(r)) return; if (a === 'again') start(t); else if (a === 'go') start(n);
}

/* ---------- today ---------- */
const HI = [['Schön, dass du da bist.', 'Nice that you are here.']];
const hello = () => { const h = new Date().getHours(); return h < 11 && h > 3 ? 'Guten Morgen' : h < 18 && h > 3 ? 'Guten Tag' : 'Guten Abend'; };
const tog = (act, on, icon, t) => `<button class="tog" data-act="${act}" aria-pressed="${!!on}">${ICON[on ? 'check' : icon]}<span>${t}</span></button>`;
function lineFor(who) { const l = (FUN.hello || []).filter(x => x.s === who && (LEVELS.indexOf(x.level) <= LEVELS.indexOf(level()))); if (!l.length) return { de: HI[0][0], en: HI[0][1], s: who }; const d = Math.floor(Date.now() / 36e5); return l[d % l.length]; }
NAV.home = () => {
  const r = page(), n = next(), u = n.id && unit(n.id), w = waiting(), q = S.settings.quiet, who = pal(), l = lineFor(who), st = station(), i = u ? u.steps.indexOf(n.step) : -1, many = u && u.steps.length > 1;
  const days = Object.keys(S.days).filter(d => minutes(d) >= 1 && d !== day()).sort(), gap = days.length ? Math.round((new Date(day()) - new Date(days.at(-1))) / 864e5) : 0;
  screen(`<header class="hi"><div><h1 lang="de">${hello()}</h1><p class="soft">${gap > 2 && !minutes(day()) ? 'Good to see you again. Nothing is lost.' : `${esc(st.city)}, station ${st.n} of ${C.stations.length}`}</p></div><button class="me" data-act="me" aria-label="Your profile">${CH(who, 'face')}<span>${points()}</span></button></header>
  <div class="scene today">${st.pic ? `<img class="bg" src="img/${st.pic}" alt="">` : ''}<div class="bub say l"><div class="row one">${P(l.a, 1, '', who)}<span class="st big mid2" lang="de" data-en="${esc(l.en)}" ${l.a ? `data-a="${l.a}"` : ''}>${G(l.de)}</span></div></div><div class="cast n1">${CH(who, 'full', low() ? 'sleep' : 'happy')}</div></div>
  <button class="hero" data-act="go"><span class="art0">${u?.emoji ? `<span class="emo">${u.emoji}</span>` : ICON[u ? n.step.s : n.type] || ICON.listen}</span><span class="cap"><b>${u ? esc(u.title) : n.type === 'review' ? 'Bring back old words' : 'Talk with somebody'}</b><span class="sub">${u ? `${esc(label(n))}` : esc(label(n))}</span>${many ? `<span class="segs" role="img" aria-label="Step ${i + 1} of ${u.steps.length}">${u.steps.map((s, j) => `<i class="${j === i ? 'now' : has(s.k) ? 'on' : ''}"></i>`).join('')}</span>` : ''}</span><span class="start">${ICON.play}Start</span></button>
  <div class="pair">${tog('low', low(), 'moon', 'Low energy')}${tog('quiet', q, 'mute', "Can't talk")}</div>
  ${low() || q ? `<p class="soft small">${low() ? 'Short steps and nothing heavy today. ' : ''}${q ? 'Speaking steps are saved for later.' : ''}</p>` : ''}
  ${item('mix', tile('again'), 'Quick mix', 'Ten small tasks, about three minutes')}
  ${w.length && !q && !w.includes(n.step?.k) ? item('later', tile('mic'), 'Catch up on speaking', `${w.length} saved for later`) : ''}`, '', { tab: 'home', cls: 'homep' });
  (async () => { for (; ;) { const a = await press(); if (!alive(r)) return; if (a === 'go') return start(n); if (a === 'mix') return start({ run: quick }); if (a === 'later') return start(laterTask(w[0])); if (a === 'low') { set({ low: low() ? '' : day() }); return NAV.home(); } if (a === 'quiet') { set({ quiet: !S.settings.quiet }); return NAV.home(); } } })();
};
/* ten small things from everything seen so far */
async function quick(r) {
  const it = [], keys = Object.keys(S.cards).filter(k => k[0] === 'w'), pool = [], ls = C.lessons.filter(x => S.done[`${x.id}.listen`]).map(x => x.id);
  for (const k of shuffle(keys).sort((a, b) => S.cards[a].due - S.cards[b].due).slice(0, 8)) try { pool.push([await cardOf(k), k]); } catch { }
  const src = await load(String(one(ls.length ? ls : [1]))); if (!alive(r)) return; const words = [...pool.map(x => x[0]), ...src.words];
  if (pool.length < 4) for (const w of shuffle(src.words).slice(0, 6)) it.push({ t: one(['choose', 'pick', 'ear']), w, pool: src.words });
  let last = ''; for (const [w, k] of pool.slice(0, 6)) { const x = task(w, k, words, last); last = x.t; it.push(x); }
  if (ls.length) { it.push({ t: 'order', q: one(src.build) }, { t: 'cloze', q: (q => ({ ...q, help: choices(q, src.gaps) }))(one(src.gaps)) }); const g = C.cases.filter(x => S.done[`g${x.id}.go`]); if (g.length) it.push({ t: 'cloze', q: { ...one((await load('g' + one(g).id)).items), keep: true, ask: 'Which one fits?' } }); }
  const a = words.filter(w => artOf(w.de)); if (a.length) it.push({ t: 'article', w: one(a) }); if (!alive(r)) return; const s = await session(r, shuffle(it).slice(0, 10)); return s && { got: s.good, n: s.n };
}

/* ---------- path ---------- */
const DX = [0, 46, 72, 46, 0, -46, -72, -46], ROW = 108; let shown = '';
const railLeft = x => `${x / 320 * 100}%`;
const mark = u => u.emoji ? `<span class="emo">${u.emoji}</span>` : ICON[u.icon || { l: 'listen', b: 'story' }[u.kind]] || ICON.words;
const KIND = { l: 'Lesson', p: 'Words', b: 'Book', g: 'Cases', c: 'Check', e: 'Exam' };
NAV.path = async () => {
  const r = page(), cur = spot(), lv = shown || unit(cur).station.level, ss = C.stations.filter(s => s.level === lv); let k = 0;
  const track = s => {
    const pts = s.items.map((_, i) => [160 + DX[(k + i) % 8], i * ROW + 50]), d = pts.map(([x, y], i) => i ? `C${pts[i - 1][0]} ${pts[i - 1][1] + 54} ${x} ${y - 54} ${x} ${y}` : `M${x} ${y}`).join(''), done = s.items.filter(closed).length;
    const nodes = s.items.map((id, i) => { const u = unit(id), [x, y] = pts[i], now = id === cur, right = x <= 160; return `<div class="nd ${right ? 'r' : 'l'} ${now ? 'now' : ''} ${full(id) ? 'done' : closed(id) ? 'gone' : begun(id) ? 'half' : ''} k${u.kind}" style="top:${y}px;left:${railLeft(x)}"><button data-act="u${id}" aria-label="${KIND[u.kind]}: ${esc(u.title)}">${full(id) ? ICON.check : mark(u)}</button><span class="lb"><b lang="de">${esc(u.title)}</b><small>${KIND[u.kind]}${u.kind === 'l' ? ' ' + u.n : ''}</small></span></div>`; }).join('');
    const me = s.items.indexOf(cur); k += s.items.length;
    return `<section class="stop" id="st${s.n}"><div class="ban">${s.pic ? `<img src="img/${s.pic}" alt="" loading="lazy">` : ''}<span><b lang="de">${esc(s.city)}</b><small>Station ${s.n}, ${done} of ${s.items.length} done</small></span>${closed('c' + s.n) && s.card && S.done[`c${s.n}.go`] ? `<button class="round" data-act="m${s.n}" aria-label="Postcard from ${esc(s.city)}">${ICON.mail}</button>` : ''}</div><div class="rail" style="height:${s.items.length * ROW}px"><svg viewBox="0 0 320 ${s.items.length * ROW}" preserveAspectRatio="none" aria-hidden="true"><path class="sl" d="${d}"/><path class="ra" d="${d}"/><path class="ri" d="${d}"/></svg>${nodes}${me >= 0 ? `<div class="here" style="top:${pts[me][1]}px;left:${railLeft(pts[me][0])};--s:${pts[me][0] <= 160 ? -1 : 1}">${CH(pal(), 'face', 'happy')}</div>` : ''}</div></section>`;
  };
  const body = ss.map(track).join('');
  screen(`<h1>Your path</h1><div class="lv" role="tablist">${LEVELS.map(v => `<button data-act="v${v}" role="tab" aria-selected="${v === lv}" class="${v === lv ? 'on' : ''}">${v}</button>`).join('')}</div>${body}`, '', { tab: 'path', cls: 'pathp' });
  if (NAV.path.y !== undefined && NAV.path.lv === lv) $('.body').scrollTop = NAV.path.y; else app.querySelector('.nd.now')?.scrollIntoView({ block: 'center' });
  const a = await press(); if (!alive(r)) return; NAV.path.y = undefined;
  if (a[0] === 'v') { shown = a.slice(1); return NAV.path(); } NAV.path.y = $('.body').scrollTop; NAV.path.lv = lv; deep();
  if (a[0] === 'm') { await postcard(r, C.stations[a.slice(1) - 1], 'path'); if (alive(r)) NAV.path(); return; } sheetOf(a.slice(1), 'path');
};
/* one unit: what it is, its steps, start */
async function sheetOf(id, back) {
  const r = page(), u = unit(id), st = u.steps.find(x => !has(x.k)), res = S.done[u.steps[0]?.k], cur = u.kind === 'l' && +u.n > lessonNow(); deep();
  const about = { g: 'Two or three friends explain it, then you try ten sentences.', c: 'Ten quick tasks from this station. Afterwards Herr Specht sends you a postcard.', e: 'Like the real one. You see all answers at the end.', p: `${u.words} words from first meeting to writing them, then a scene.`, b: `${u.words} words. Tap anything you don't know.`, s: `${u.words} words. Tap anything you don't know.` }[u.kind];
  screen(`${u.pic ? picture(u, 'wide') : u.kind === 'c' || u.kind === 'e' ? `<div class="ctr">${CH('dachs', 'full', 'proud')}</div>` : u.kind === 'g' ? `<div class="cast n3">${CH('dachs', 'bust')}${CH('berta', 'bust')}${CH('murmel', 'bust')}</div>` : `<div class="emo xl">${u.emoji || ''}</div>`}<h1 lang="de">${esc(u.title)}</h1><p>${esc(u.en)}</p>${about ? `<p class="soft">${about}</p>` : ''}${res?.n ? `<p><b>Last time ${res.got} of ${res.n}.</b></p>` : ''}
    ${u.steps.length > 1 ? u.steps.map((x, i) => item('s' + i, tile(x.s), x.t, S.later[x.k]?.open ? 'Saved for later' : S.done[x.k]?.n && !res?.n ? `${S.done[x.k].got} of ${S.done[x.k].n}` : '', has(x.k) ? TICK : '', x === st ? 'now' : '')).join('') : ''}${cur ? '<p class="soft">You can jump ahead. Your normal path stays where it is.</p>' : ''}`, B('go', st ? begun(id) ? 'Carry on' : 'Start' : 'Do it again', 'go') + (canSkip(id) && !closed(id) && u.kind !== 's' ? B('skip', 'I know this, skip it', 'quiet') : ''), { back });
  const a = await press(); if (!alive(r)) return; if (a === 'skip') { skip(id); toast('Skipped. It stays open on the path.'); return out(); } start(taskOf(id, a === 'go' ? st || u.steps[0] : u.steps[a.slice(1)]));
}
/* a postcard from Herr Specht */
async function postcard(r, s, back) {
  screen(`<p class="soft ctr">A postcard for you</p><article class="card">${s.pic ? `<img src="img/${s.pic}" alt="${esc(s.city)}">` : ''}<div class="txt"><div class="row">${P(s.card.a, .95)}<span class="stamp" lang="de">${esc(s.city)}</span></div>${DE(s.card.de, 'big mid2', 'p')}<p class="sig" lang="de">Euer Herr Specht</p></div></article><details><summary>In English</summary><p>${esc(s.card.en)}</p></details>`, B('go', back ? 'Close' : 'Put it on the wall', 'go'), back ? { back } : null); play(s.card.a, .95); await press();
}

/* ---------- words ---------- */
NAV.words = async () => {
  const r = page(), c = wordCount(), d = due().length, now = level(); let q = '';
  const packs = v => C.packs.filter(x => x.level === v).map(x => { const id = 'p' + x.id, n = unit(id).steps.filter(s => has(s.k)).length; return `<button class="pk ${full(id) ? 'done' : ''}" data-act="u${id}"><span class="emo">${x.emoji}</span><b lang="de">${esc(x.title_de)}</b><small>${esc(x.title_en)}</small><span class="bar"><i style="width:${n / unit(id).steps.length * 100}%"></i></span></button>`; }).join('');
  screen(`<h1>Words</h1><div class="find">${ICON.search}<input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Search a word" placeholder="German or English"></div><div id="hits"></div><div id="rest">
    ${item('mine', tile('words'), 'My words', c.met ? `${c.met} met, ${c.stick} of them stick` : 'They collect here as you learn')}${d ? item('rev', tile('again'), 'Bring back old words', 'Due now', `<span class="cnt">${d}</span>`) : ''}
    ${LEVELS.map(v => packs(v) ? `<h2>${v === now ? 'For your level' : v}</h2><div class="pks">${packs(v)}</div>` : '').join('')}</div>`, '', { tab: 'words' });
  $('#q').oninput = e => { q = e.target.value.trim(); $('#rest').hidden = q.length > 1; $('#hits').innerHTML = q.length > 1 ? found(q) : ''; };
  for (; ;) {
    const a = await press(); if (!alive(r)) return;
    if (a[0] === 'h') { const w = dict().L[a.slice(1)]; w[3] ? play(w[3]) : say(w[0].replace(/ \(.*\)/, '')); continue; }
    if (a[0] === 'k') { const w = dict().L[a.slice(1)]; grade(w[4] || 'd:' + bare(w[0]).toLowerCase(), false, w[4] ? {} : { de: w[0], en: w[1], pl: w[2] || undefined }); app.querySelector(`[data-act=${a}]`).outerHTML = TICK; toast('It will come back in your reviews.'); continue; }
    if (a === 'mine') return mine(); if (a === 'rev') return start({ type: 'review', n: 20 }); if (a[0] === 'u') return sheetOf(a.slice(1), 'words');
  }
};
function found(q) {
  const n = norm(q), hit = []; dict().L.forEach((w, i) => { const d = norm(bare(w[0])), e = ' ' + norm(w[1]) + ' '; const s = d === n || e.includes(` ${n} `) ? 0 : d.startsWith(n) || e.includes(' ' + n) ? 1 : d.includes(n) ? 2 : 9; if (s < 9) hit.push([s, d.length, i, w]); });
  hit.sort((a, b) => a[0] - b[0] || a[1] - b[1]); return hit.length ? hit.slice(0, 30).map(([, , i, w]) => `<div class="ent"><button class="play" data-act="h${i}" aria-label="Hear it">${ICON.play}</button><p><b>${gender(w[0])}</b>${w[2] ? ` <span class="soft">${esc(w[2])}</span>` : ''}<br>${esc(w[1])}</p>${S.cards[w[4] || 'd:' + bare(w[0]).toLowerCase()] ? TICK : `<button class="btn sm" data-act="k${i}">Keep</button>`}</div>`).join('') : '<p class="soft">Nothing found. Try a shorter piece of the word.</p>';
}
async function mine() {
  const r = page(); deep(); const ks = Object.entries(S.cards).filter(([k]) => k[0] === 'w' || k[0] === 'd').sort((a, b) => a[1].b - b[1].b || (b[1].miss || 0) - (a[1].miss || 0)); let n = 40;
  if (!ks.length) { screen(`<div class="ctr">${CH('pieks', 'full', 'happy')}<h1>No words yet</h1><p>Every word you learn or keep lands here. Pieks has packed an empty box for them.</p></div>`, B('go', 'Start with the next step', 'go'), { back: 'words', cls: 'mid' }); await press(); if (alive(r)) start(next()); return; }
  for (; ;) {
    const ws = await Promise.all(ks.slice(0, n).map(([k, c]) => cardOf(k).then(w => w && ({ w, k, c })).catch(() => null))); if (!alive(r)) return;
    screen(`<h1>My words</h1><p class="soft">The shakiest ones are on top. Three dots mean it sticks.</p>${ws.filter(Boolean).map(({ w, c }) => `<div class="ent">${P(w.a) || ''}<p><b>${gender(w.de)}</b><br>${esc(w.en)}</p><span class="dots3" role="img" aria-label="${Math.min(c.b, 3)} of 3"><i class="${c.b > 0 ? 'on' : ''}"></i><i class="${c.b > 1 ? 'on' : ''}"></i><i class="${c.b > 2 ? 'on' : ''}"></i></span></div>`).join('')}${ks.length > n ? B('more', 'Show more') : ''}`, B('go', 'Practise the shaky ones', 'go'), { back: 'words' });
    const a = await press(); if (!alive(r)) return; if (a === 'more') { n += 60; continue; }
    const weak = shuffle(ws.filter(Boolean).slice(0, 25)).slice(0, 12), pool = ws.filter(Boolean).map(x => x.w); return start({ run: async r => { let last = ''; const s = await session(r, weak.map(({ w, k }) => { const x = task(w, k, pool, last); last = x.t; return x; })); return s && { got: s.good, n: s.n }; } });
  }
}

/* ---------- stories ---------- */
NAV.stories = async () => {
  const r = page(), rd = id => has(id + '.read'), ch = C.book.find(x => !rd('b' + x.n)) || C.book.at(-1), nx = C.tales.find(x => !rd(x.id)), row = x => item('u' + x.id, `<img class="thb" src="img/${x.pic}" alt="" loading="lazy">`, esc(x.title_de), `${esc(x.title_en)}, ${x.n} words`, rd(x.id) ? TICK : '', x === nx ? 'now' : '');
  screen(`<h1>Stories</h1>${ch ? `<button class="bookh" data-act="ub${ch.n}">${ch.pic ? `<img src="img/${ch.pic}" alt="">` : ''}<span class="cap"><b lang="de">Die Stadt ohne Gestern</b><span>${has(`b${C.book[0].n}.read`) ? `Chapter ${ch.n} of ${C.book.length}: <span lang="de">${esc(ch.title_de)}</span>` : 'A town whose language has no past. It starts with very easy words and grows with you.'}</span><span class="start">${ICON.play}${has(`b${C.book[0].n}.read`) || S.done['b1.place']?.n ? 'Read on' : 'Open the book'}</span></span></button>${item('book', tile('story'), 'All chapters', `${C.book.filter(x => rd('b' + x.n)).length} of ${C.book.length} read`)}` : ''}
  <h2>Fairy tales</h2><p class="soft">Children's stories, short at first and a full page later. The first ones are the easiest.</p>${LEVELS.map(v => { const g = C.tales.filter(x => x.level === v); return g.length ? `<div class="lh"><h3>${v}</h3><span class="soft">${g.filter(x => rd(x.id)).length} of ${g.length} read</span></div>${g.map(row).join('')}` : ''; }).join('')}`, '', { tab: 'stories' });
  const a = await press(); if (!alive(r)) return; if (a === 'book') return bookList(); sheetOf(a.slice(1), 'stories');
};
async function bookList() {
  const r = page(), rd = n => has(`b${n}.read`), nx = C.book.find(x => !rd(x.n)); deep();
  screen(`<h1 lang="de">Die Stadt ohne Gestern</h1><p class="soft">${C.book.length} chapters. Each one uses words you have already met, plus a few new ones.</p>${C.book.map(x => item('ub' + x.n, `<span class="th n">${x.n}</span>`, esc(x.title_de), `${esc(x.title_en)}, ${x.w} words`, rd(x.n) ? TICK : '', x === nx ? 'now' : '')).join('')}`, '', { back: 'stories' });
  app.querySelector('.item.now')?.scrollIntoView({ block: 'center' }); const a = await press(); if (alive(r)) sheetOf(a.slice(1), 'stories');
}

/* ---------- play ---------- */
NAV.play = async () => {
  const r = page(), w = waiting(), f = Object.keys(S.fixes).length, big = (act, who, t, s, cls) => `<button class="gm ${cls}" data-act="${act}"><span><b>${t}</b><small>${s}</small></span>${CH(who, 'bust')}</button>`;
  screen(`<h1>Play</h1><p class="soft">Extras for when you feel like it.</p><div class="gms">${big('art', 'berta', 'der, die, das', 'Twelve nouns, three voices', 'g1')}${big('cases', 'dachs', 'Cases', 'All forms, and a quick drill', 'g2')}${big('free', 'wanda', 'Talk to somebody', 'Choose who you want to meet', 'g3')}${FUN.jokes ? big('jokes', 'murmel', 'Jokes and sayings', 'Tongue twisters too', 'g4') : ''}</div>
  ${FUN.songs?.length ? item('songs', tile('song'), 'Songs', 'Old German songs to sing along') : ''}${C.exams.length ? item('exams', tile('exam'), 'Exams', 'A1 to B2, like the real ones') : ''}${item('mix', tile('again'), 'Quick mix', 'Ten small tasks')}${item('ear', tile('listen'), 'Listen while walking', 'Your old scenes, hands free')}${w.length ? item('later', tile('mic'), 'Catch up on speaking', 'Steps you saved for later', `<span class="cnt">${w.length}</span>`) : ''}${item('fixes', tile('dictation'), 'My mistakes', 'Collected from writing and talking', f ? `<span class="cnt">${f}</span>` : '')}`, '', { tab: 'play' });
  const a = await press(); if (!alive(r)) return; if (a === 'art') return start({ run: articles }); if (a === 'free') return start({ run: friends }); if (a === 'mix') return start({ run: quick }); if (a === 'later') return start(laterTask(w[0])); PAGE[a]();
};
async function friends(r) {
  const L = level(); screen(`<h1>Who do you want to talk to?</h1>${WHO.map(w => item(w, CH(w, 'face'), NAME[w], esc(PERSON[w][1]))).join('')}`, '', [0, 1]); const who = await press(); if (!alive(r)) return; return talk(r, null, who);
}
const PAGE = {
  async cases() {
    const r = page(); deep(); let k = 'der'; const done = C.cases.filter(x => S.done[`g${x.id}.go`]).length;
    for (; ;) {
      screen(`<h1>The forms</h1><p class="soft">Bulgarian lost most of its падежи, Turkish still has them: -i for “wen”, -e for “wem”. German shows them on the little word in front.</p><div class="chips">${TABLES.map(([t, n]) => `<button data-act="t${t}" class="${t === k ? 'on' : ''}">${esc(n.split(' (')[0])}</button>`).join('')}</div>${TABLE(k, k === 'der' || k === 'ein' ? 'NADG' : 'NAD')}<p class="soft small">A marked box is where the form changes.</p><h2>Workshops</h2>${C.cases.map(x => item('ug' + x.id, tile('cases'), esc(x.title_de), esc(x.title_en), has(`g${x.id}.go`) ? TICK : '')).join('')}`, B('go', done ? 'Mixed drill, twelve sentences' : 'First drill, twelve sentences', 'go'), { back: 'play' });
      const a = await press(); if (!alive(r)) return; if (a === 'go') return start({ run: caseMix }); if (a[0] === 'u') return sheetOf(a.slice(1), 'play'); k = a.slice(1);
    }
  },
  async exams() {
    const r = page(); deep(); screen(`<h1>Exams</h1><p class="soft">Four parts like in the real exam. You need 60 of 100 points. Every station on the path also ends with a short check.</p>${LEVELS.map(v => { const l = C.exams.filter(x => x.level === v); return l.length ? `<h2>${v}</h2>${l.map(x => { const d = S.done[`e${v}.${x.n}`]; return item(`e${v}.${x.n}`, tile('exam'), `${v} exam ${x.n}`, d?.n ? `Best result: ${d.got} of 100` : 'Not taken yet', d?.got >= 60 ? TICK : ''); }).join('')}` : ''; }).join('')}`, '', { back: 'play' });
    const a = await press(); if (!alive(r)) return; const [id, n] = a.split('.'), u = unit(id); start({ type: 'unit', id, step: u.steps.find(x => x.n === +n) });
  },
  async jokes() {
    const r = page(); deep(); const all = [...FUN.jokes.map(x => ({ ...x, k: 'joke' })), ...(FUN.sayings || []).map(x => ({ ...x, k: 'saying' })), ...(FUN.twisters || []).map(x => ({ ...x, k: 'twister' }))].filter(x => LEVELS.indexOf(x.level) <= LEVELS.indexOf(level()) + 1); let list = shuffle(all), i = 0;
    for (; ;) {
      const x = list[i % list.length], who = x.s || one(WHO);
      if (x.k === 'joke') {
        screen(`<p class="soft">A joke</p>${TELL(who, `<div class="row one">${P(x.a, 1, '', who)}${DE(x.de, 'big mid2')}</div>`, 'sly')}`, B('go', 'And?', 'go'), { back: 'play' }); play(x.a, 1, who); await press(); if (!alive(r)) return;
        screen(`<p class="soft">A joke</p>${TELL(who, DE(x.de, 'mid2', 'p') + `<div class="row one">${P(x.b, 1, '', who)}${DE(x.end, 'big')}</div>`, 'cheer')}<details><summary>I don't get it</summary><p>${esc(x.en)}</p>${x.why ? `<p class="soft">${esc(x.why)}</p>` : ''}</details>`, B('go', 'Another one', 'go'), { back: 'play' }); play(x.b, 1, who); setTimeout(() => alive(r) && actor(who)?.mood('cheer', 2500), 900);
      } else if (x.k === 'saying') screen(`<p class="soft">A saying</p>${TELL(who, `<div class="row one">${P(x.a, 1, '', who)}${DE(x.de, 'big mid2')}</div><p class="soft">Word for word: ${esc(x.lit)}</p>`, 'think')}<h2>What it means</h2><p>${esc(x.en)}</p>${x.ex ? LINE(x.ex) : ''}`, B('go', 'Another one', 'go'), { back: 'play' }), play(x.a, 1, who);
      else screen(`<p class="soft">A tongue twister</p>${TELL(who, DE(x.de, 'big mid2', 'p') + `<p class="soft">${esc(x.en)}</p>`, 'happy')}<div class="stage">${P(x.a, 1, 'xl', who)}<button class="btn sm" data-play="${x.a}" data-rate=".65" data-who="${who}">Slowly</button></div><p class="soft ctr">Three times in a row without a knot, and you win.</p>`, B('go', 'Another one', 'go'), { back: 'play' });
      await press(); if (!alive(r)) return; score(1); if (++i % list.length === 0) list = shuffle(all);
    }
  },
  async songs() {
    const r = page(); deep(); screen(`<h1>Songs</h1><p class="soft">Old songs that everybody in Germany, Austria and Switzerland knows. Listen, tap words, sing along.</p>${FUN.songs.map((x, i) => item('n' + i, tile('song'), esc(x.title), esc(x.en))).join('')}`, '', { back: 'play' });
    const a = await press(); if (!alive(r)) return; const x = FUN.songs[a.slice(1)]; let on = false;
    screen(`<h1 lang="de">${esc(x.title)}</h1><p class="soft">${esc(x.note)}</p><div class="song">${x.lines.map(l => LINE(l)).join('')}</div>`, B('go', `${ICON.play} Play the melody`, 'go'), { back: 'play' });
    for (; ;) {
      await press(); if (!alive(r)) return; const b = app.querySelector('.foot .go'); if (on) { audio.el.pause(); continue; } on = true; b.innerHTML = `${ICON.stop} Stop`;
      const at = x.lines.flatMap((l, i) => l.t.map(t => [t, i])).sort((a, b) => a[0] - b[0]); let was = -1;
      const tick = setInterval(() => { const t = audio.el.currentTime, i = at.filter(l => l[0] <= t + .15).pop()?.[1] ?? -1; if (i === was) return; was = i; app.querySelectorAll('.song .line').forEach((e, j) => { e.classList.toggle('on', j === i); if (j === i) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }); }, 120);
      play(x.a).then(() => { clearInterval(tick); on = false; if (alive(r) && b.isConnected) { b.innerHTML = `${ICON.play} Play the melody`; app.querySelectorAll('.song .on').forEach(e => e.classList.remove('on')); } });
    }
  },
  async ear() {
    const r = page(), us = [...C.lessons.filter(x => has(`${x.id}.listen`)).map(x => 'l' + x.id), ...C.packs.filter(x => has(`p${x.id}.0`)).map(x => 'p' + x.id)]; deep();
    if (!us.length) return screen(`<div class="ctr">${CH('murmel', 'full', 'sleep')}<h1>Listen while walking</h1><p>Watch your first scene. It then plays here, hands free.</p></div>`, '', { back: 'play', cls: 'mid' });
    screen(`<div class="ctr"><h1>Listen while walking</h1><p class="soft">Your old scenes, one after another. After each line there is a pause, so you can repeat it.</p><div class="cast n2" id="who"></div><p class="big" id="now" lang="de"></p><p class="soft" id="en"></p></div>`, B('play', 'Stop', 'go'), { back: 'play', cls: 'mid' }); clock.on = true;
    while (alive(r)) for (const id of shuffle(us)) {
      let L; try { L = await dataOf(unit(id)); } catch { await sleep(1500); if (!alive(r)) return; continue; }
      for (const l of L.dialogue || L.scene) { if (!alive(r)) return; $('#now').textContent = l.de; $('#en').textContent = l.en; const t0 = Date.now(); await play(l.a, .92, l.s); if (!alive(r)) return; await sleep(Math.max(1000, (Date.now() - t0) * .9)); }
    }
  },
  fixes() { page(); deep(); const f = Object.values(S.fixes).sort((a, b) => b.t - a.t); screen(f.length ? `<h1>My mistakes</h1><p class="soft">They come back in your reviews until they stick.</p>${f.slice(0, 60).map(FIX).join('')}` : `<div class="ctr">${CH('dachs', 'full', 'proud')}<h1>No mistakes yet</h1><p>Mistakes from your writing and conversations are collected here and come back in reviews. Herr Dachs has already sharpened his pencil.</p></div>`, '', { back: 'play', cls: f.length ? '' : 'mid' }); }
};

/* ---------- profile and settings ---------- */
const ABOUT = a => `<textarea id="about" maxlength="600" aria-label="About you" placeholder="I speak English and ... My goal is ...">${esc(a)}</textarea>`;
const PALS = p => `<div class="pals" role="radiogroup" aria-label="Your companion">${WHO.map(w => `<button data-act="w${w}" role="radio" aria-checked="${w === p}" class="${w === p ? 'on' : ''}">${CH(w, 'face')}<b>${NAME[w]}</b></button>`).join('')}</div>`;
NAV.me = async () => {
  const r = page(), c = wordCount(), p = points(), now = title(p), nx = nextTitle(p), cards = C.stations.filter(s => s.card && S.done[`c${s.n}.go`]), rd = C.book.filter(x => has(`b${x.n}.read`)).length; deep();
  screen(`<div class="ctr">${CH(pal(), 'full', 'proud')}<h1 lang="de">${now[1]}</h1><p class="soft">${now[2]}</p></div><div class="trail"><div class="bar"><i style="width:${nx ? (p - now[0]) / (nx[0] - now[0]) * 100 : 100}%"></i></div><span>${nx ? `${nx[0] - p} points to <span lang="de">${nx[1]}</span>` : 'The highest title there is'}</span></div>
  <div class="stats"><div><span class="num">${c.met}</span><span class="soft small">words met</span></div><div><span class="num">${c.stick}</span><span class="soft small">words that stick</span></div><div><span class="num">${rd}</span><span class="soft small">chapters read</span></div></div>
  <h2>Postcards</h2>${cards.length ? `<div class="wall">${cards.map(s => `<button data-act="m${s.n}" aria-label="Postcard from ${esc(s.city)}"><img src="img/${s.pic}" alt=""><span lang="de">${esc(s.city)}</span></button>`).join('')}</div>` : '<p class="soft">Herr Specht writes to you after every station.</p>'}
  <h2>Your companion</h2>${PALS(pal())}<h2>About you</h2><p class="soft">Goes into the prompt you copy into ChatGPT or Claude: other languages, job, goals.</p>${ABOUT(S.settings.about)}
  <p class="soft">${sync.ok ? 'Progress is saved and synced.' : 'Progress is saved on this device. It syncs when you are online.'}</p><p><a class="lnk" href="credits.html">Picture credits</a></p>`, '', { back: 'home' });
  $('#about').addEventListener('input', e => set({ about: e.target.value.trim() }));
  const a = await press(); if (!alive(r)) return; if (a[0] === 'w') { set({ pal: a.slice(1) }); const y = $('.body').scrollTop; NAV.me(); $('.body').scrollTop = y; return; } await postcard(r, C.stations[a.slice(1) - 1], 'me'); if (alive(r)) NAV.me();
};
async function setup() {
  const r = page(); let p = 'pieks', about = S.settings.about || '';
  screen(`<div class="cast n3 intro">${CH('berta', 'full', 'happy')}${CH('pieks', 'full', 'cheer')}${CH('wanda', 'full', 'sly', 'data-flip')}</div><h1 lang="de">Willkommen im Haus!</h1><p>Five neighbours live in one house in Zürich. Herr Specht is renovating it, so all of them have to go. They take the train through Germany, Austria and Switzerland, and you travel with them, from your first word to B2.</p><p class="soft">Ten minutes today and four hours tomorrow is fine. There is no daily target.</p>`, B('go', 'Get on the train', 'go'), { p: [1, 3], first: 1 }); await press(); if (!alive(r)) return;
  for (; ;) { screen(`<h1>Who sits next to you?</h1><p class="soft">You can change this any time.</p>${WHO.map(w => item('w' + w, CH(w, 'face'), NAME[w], esc(PERSON[w][1]), w === p ? TICK : '', w === p ? 'now' : '')).join('')}`, B('go', `Travel with ${NAME[p]}`, 'go'), { p: [2, 3], first: 1 }); const a = await press(); if (!alive(r)) return; if (a === 'go') break; p = a.slice(1); }
  screen(`<h1>Anything the AI should know?</h1><p class="soft">Other languages you speak, your job, your goal. You can leave this empty.</p>${ABOUT(about)}`, B('go', 'Start learning', 'go'), { p: [3, 3], first: 1 }); $('#about').oninput = e => about = e.target.value.trim(); await press(); if (!alive(r)) return;
  set({ pal: p, about }); NAV.home();
}
async function login(msg = '') {
  const r = page(); screen(`<div class="cast n3 intro">${CH('dachs', 'full', 'happy')}${CH('pieks', 'full', 'happy')}${CH('murmel', 'full', 'idle', 'data-flip')}</div><h1>Deutsch Sprint</h1><p>German for life and work, one small step at a time.</p><label for="in">Your passcode</label><input id="in" type="password" autocomplete="current-password" enterkeyhint="go"><p class="soft">You only need it once on this device.</p>${msg ? `<div class="box no" role="alert"><p>${esc(msg)}</p></div>` : ''}`, B('go', 'Open', 'go'), { cls: 'mid' });
  for (; ;) { await press(); if (!alive(r)) return; const v = $('#in').value.trim(); if (v) { localStorage.dsPass = v; return boot(true); } toast('Type your passcode first'); }
}
export async function boot(check) {
  const m = /[#&]k=([^&]+)/.exec(location.hash); if (m) { localStorage.dsPass = decodeURIComponent(m[1]); history.replaceState(null, '', location.pathname); check = true; }
  if (!localStorage.dsPass) return login();
  try { await loadCourse(); } catch (e) { console.error(e); screen(`<div class="ctr">${CH('murmel', 'bust', 'sleep')}<h1>No connection</h1><p>Open the app once with internet. After that, opened lessons also work offline.</p></div>`, B('reload', 'Try again', 'go'), { cls: 'mid' }); await press(); return location.reload(); }
  loadDict(); const fun = load('fun').then(f => FUN = f).catch(() => { });
  try { if (check || !(S.settings.t > 1)) { wait('Opening'); await sync(); if (!sync.ok && !(S.settings.t > 1)) return login('The server did not answer. Check your internet and try again.'); } else sync().then(() => { if (!working && app.querySelector('.today')) NAV.home(); }).catch(() => login('That passcode is no longer valid.')); }
  catch { delete localStorage.dsPass; return login('That passcode is not right. Check for typing mistakes.'); }
  await Promise.race([fun, sleep(900)]); S.settings.t > 1 ? NAV.home() : setup();
}
