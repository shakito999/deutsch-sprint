// The word box: a dictionary of everything learned, and two games with these words.
import { $, S, bare, cardOf, esc, load, meet, met, norm, play, save, score, shuffle, sleep, WRITE } from './core.js';
import { ICON } from './icons.js';
import { alive, app, B, begin, CH, deep, dict, gender, hint, press, screen } from './ui.js';
import { drags, owner, pairs, session, task, weakest } from './engine.js';

/* ---------- the dictionary: every learned word from A to Z ---------- */
const KIND = [['all', 'All'], ['new', 'New'], ['grow', 'Growing'], ['can', 'I can write it']], kind = m => m >= WRITE ? 'can' : m < 5 ? 'new' : 'grow', low = t => bare(t).toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
export function mine() {
  const o = [], seen = new Set(); for (const [de, en, pl, a, k] of dict().L) if (k && S.cards[k] && !seen.has(k)) { seen.add(k); o.push({ de, en, pl, a, k }); }
  for (const [k, c] of Object.entries(S.cards)) if (k[0] === 'd' && c.de) o.push({ de: c.de, en: c.en, pl: c.pl, a: c.a, k });
  return o.map(x => ({ ...x, m: met(x.k), s: low(x.de) })).sort((a, b) => a.s < b.s ? -1 : 1);
}
export async function book(start, next) {
  const r = begin(), all = mine(); deep(); let f = 'all', q = '', n = 60, open = -1, ex = '';
  if (!all.length) { screen(`<div class="ctr">${CH('pieks', 'full', 'happy')}<h1>Your dictionary is empty</h1><p>Every word you learn lands here by itself, with its sound and its meaning.</p></div>`, B('go', 'Learn the first words', 'go'), { back: 'words', cls: 'mid' }); await press(); if (alive(r)) start(next()); return; }
  const num = k => k === 'all' ? all.length : all.filter(x => kind(x.m) === k).length;
  const list = () => {
    const t = norm(q), l = all.map((x, i) => ({ ...x, i })).filter(x => (f === 'all' || kind(x.m) === f) && (!t || norm(x.de).includes(t) || norm(x.en).includes(t))); let head = '';
    return (l.length ? l.slice(0, n).map(x => { const h = x.s[0]?.toUpperCase(), top = h !== head ? `<h2 class="az">${head = h}</h2>` : ''; const d = Math.min(x.m, WRITE); return `${top}<div class="ent"><button class="play" data-act="h${x.i}" aria-label="Hear it">${ICON.play}</button><button class="dw" data-act="o${x.i}" aria-expanded="${open === x.i}"><b>${gender(x.de)}</b>${x.pl ? ` <span class="soft">${esc(x.pl)}</span>` : ''}<br>${esc(x.en)}</button><span class="mt ${kind(x.m)}" role="img" aria-label="Met ${x.m} times">${x.m >= WRITE ? ICON.check : `<i style="height:${d / WRITE * 100}%"></i>`}</span></div>${open === x.i ? `<div class="dex">${ex}</div>` : ''}`; }).join('') : '<p class="soft">No word here yet.</p>') + (l.length > n ? B('more', `Show more of ${l.length}`) : '');
  };
  const draw = () => { $('#list').innerHTML = list(); app.querySelectorAll('.chips [data-act]').forEach(b => { const on = b.dataset.act === 'f' + f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  screen(`<h1>My dictionary</h1><p class="soft">Every word you learned. You are asked to write a word after you met it about ${WRITE} times.</p><div class="find">${ICON.search}<input id="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Search your words" placeholder="Search your words"></div><div class="chips">${KIND.map(([k, t]) => `<button data-act="f${k}">${t} <span class="soft">${num(k)}</span></button>`).join('')}</div><div id="list"></div>`, B('pairs', 'Connect these words', 'go') + B('weak', 'Practise the newest'), { back: 'words' });
  $('#q').oninput = e => { q = e.target.value.trim(); n = 60; draw(); }; draw();
  for (; ;) {
    const a = await press(); if (!alive(r)) return; const x = all[+a.slice(1)];
    if (a === 'pairs') return start({ run: connect }); if (a === 'weak') return start({ run: shaky }); if (a === 'more') n += 100;
    else if (a[0] === 'f') { f = a.slice(1); n = 60; open = -1; } else if (a[0] === 'h') { play(x.a); continue; }
    else if (a[0] === 'o') {
      if (open === x.i || open === +a.slice(1)) open = -1; else { open = +a.slice(1); ex = ''; let w = null; try { w = await cardOf(x.k); } catch { } if (!alive(r)) return; const m = x.m;
        ex = `${w?.ex_de ? `<p><span class="st" lang="de" data-a="${w.xa || ''}">${esc(w.ex_de)}</span><br><span class="soft">${esc(w.ex_en || '')}</span></p>${hint.note(w.ex_de, { w: w.hit?.[0] || bare(w.de), de: w.de })}` : ''}<p class="soft small">${m >= WRITE ? `Met ${m} times. You write this one from memory now.` : `Met ${m} ${m === 1 ? 'time' : 'times'}. ${WRITE - m} more until you write it.`}</p>`; play(x.a); }
    }
    draw();
  }
}
async function shaky(r) {
  const l = await weakest(12); if (!alive(r)) return; const pool = l.map(x => x.w), it = []; let last = ''; if (l.length > 2) it.push(pairs(l));
  for (const x of l) { const t = task(x.w, x.k, pool, last); last = t.t; it.push(t); } if (l.length > 7) it.push(pairs(l.slice(5), 1)); if (l.length > 4) it.push(drags(shuffle(l), 1));
  const s = await session(r, it); return s && { got: s.good, n: s.n };
}

/* words for the games: mostly the ones met least, some old friends. Before the first lesson the words of lesson 1 */
async function box(n) {
  const l = await weakest(Math.ceil(n * 1.5)); if (l.length >= 6) return shuffle(l).slice(0, n);
  const W = (await load('1')).words.map((w, i) => ({ w, k: `w:1.${i}` })); return [...l, ...shuffle(W.filter(x => !l.some(y => y.k === x.k)))].slice(0, n);
}
const label = (x, side) => side ? `<span>${x.w.emoji ? esc(x.w.emoji) + ' ' : ''}${esc(x.w.en)}</span>` : gender(x.w.de);

/* connect the pairs: five on the board, a found pair makes room for the next one */
export async function connect(r) {
  const all = await box(20); if (!alive(r)) return; const rows = Math.min(5, all.length), bag = all.slice(rows), side = [shuffle(all.slice(0, rows)), shuffle(all.slice(0, rows))]; let sel = null, left = all.length, miss = 0; const N = left;
  screen(`<h2 class="ask">Connect the pairs</h2><div class="pairs live">${side.map((s, j) => `<div>${s.map((x, i) => `<button class="opt" data-act="${'lr'[j]}${i}">${label(x, j)}</button>`).join('')}</div>`).join('')}</div>`, B('stop', 'Enough for now', 'quiet'), [0, N]);
  const free = [[], []];
  while (left) {
    const a = await press(); if (!alive(r)) return; if (a === 'stop') { save(); return N - left ? { good: Math.max(0, N - left - miss), n: N - left } : undefined; }
    const j = a[0] === 'l' ? 0 : 1, i = +a.slice(1), b = app.querySelector(`[data-act=${a}]`), x = side[j][i]; if (!j) play(x.w.a, 1, owner(x.w));
    if (!sel || sel.j === j) { sel?.b.classList.remove('sel'); if (sel?.b === b) sel = null; else { sel = { j, i, b, x }; b.classList.add('sel'); } continue; }
    const ok = sel.x === x || sel.x.w.en === x.w.en && sel.x.w.de === x.w.de, two = [[j, i, b], [sel.j, sel.i, sel.b]]; sel = null;
    for (const [, , y] of two) { y.classList.remove('sel', 'bad'); if (ok) { y.classList.add('ok'); y.disabled = true; } else { y.offsetWidth; y.classList.add('bad'); } }
    if (!ok) { miss++; continue; } left--; meet(x.k); score(1); if (j) play(x.w.a, 1, owner(x.w)); $('.top .bar i').style.width = (N - left) / N * 100 + '%';
    for (const [j, i, y] of two) free[j].push([i, y]);
    /* new words come two at a time, so the board does not give the pair away */
    if (free[0].length > 1 || left <= rows && bag.length) { const m = Math.min(free[0].length, bag.length), nw = bag.splice(0, m); await sleep(350); if (!alive(r)) return; [0, 1].forEach(j => { const slots = free[j].splice(0, m); shuffle(nw).forEach((x, t) => { const [i, y] = slots[t]; side[j][i] = x; y.innerHTML = label(x, j); y.classList.remove('ok', 'sel'); y.classList.add('new'); y.disabled = false; setTimeout(() => y.classList.remove('new'), 400); }); }); }
  }
  save(); await sleep(400); return alive(r) ? { good: Math.max(0, N - miss), n: N } : undefined;
}
/* memory: six words and their meanings, face down */
export async function memory(r) {
  const l = (await box(6)); if (!alive(r)) return; const C = shuffle(l.flatMap(x => [{ x, side: 0 }, { x, side: 1 }])); let up = [], left = l.length, tries = 0;
  screen(`<h2 class="ask">Find the word and its meaning</h2><div class="memo">${C.map((c, i) => `<button class="mc" data-act="m${i}" aria-label="Card ${i + 1}"><span class="bk">${CH('pieks', 'face')}</span><span class="fr">${label(c.x, c.side)}</span></button>`).join('')}</div>`, B('stop', 'Enough for now', 'quiet'), [0, l.length]);
  const el = i => app.querySelector(`[data-act=m${i}]`), flip = (i, on) => { el(i).classList.toggle('up', on); el(i).setAttribute('aria-label', on ? el(i).querySelector('.fr').textContent : `Card ${i + 1}`); };
  while (left) {
    const a = await press(); if (!alive(r)) return; if (a === 'stop') { save(); return; } const i = +a.slice(1); if (up.length === 2) { up.forEach(y => flip(y, 0)); up = []; } if (up.includes(i) || el(i).classList.contains('ok')) continue;
    flip(i, 1); up.push(i); if (!C[i].side) play(C[i].x.w.a, 1, owner(C[i].x.w)); if (up.length < 2) continue; tries++;
    const [p, q] = up.map(y => C[y]); if (p.x !== q.x) continue; /* two wrong cards stay open until the next tap: no hurry */
    up.forEach(y => { el(y).classList.add('ok'); el(y).disabled = true; }); up = []; left--; meet(p.x.k); score(2); if (C[i].side) play(p.x.w.a, 1, owner(p.x.w)); $('.top .bar i').style.width = (l.length - left) / l.length * 100 + '%';
  }
  save(); await sleep(900); return alive(r) ? { say: `All six pairs in ${tries} tries.` } : undefined;
}
