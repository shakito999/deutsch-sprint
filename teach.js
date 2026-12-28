// A lesson of the path: two or three small parts in one go. Each part shows its words and sentences, then a few quick exercises
// with exactly those. At the end everything is typed together. What is on the screens comes from data/tN.json (content/teach).
import { S, artOf, audio, bare, esc, grade, meet, play, save, score, shuffle, sleep, stamp } from './core.js';
import { alive, app, B, CH, DE, G, gender, LINE, P, press, screen, TELL } from './ui.js';
import { ICON } from './icons.js';
import { dragGaps, drags, pairs, session, VOICE } from './engine.js';

/* the word with its ending in colour: the ending is what the rule is about */
const built = w => { const a = artOf(w.de), n = bare(w.de), cut = n.length - w.end.length; return `<span lang="de">${a ? `<span class="art ${a}">${a}</span> ` : ''}<span class="w" data-w="${esc(n)}">${esc(n.slice(0, cut))}${w.end ? `<b class="end ${a}">${esc(w.end)}</b>` : ''}</span></span>`; };
/* things with an order, like the days: a list with the first n places filled */
const row = (L, n = 99) => `<ol class="setl${L.set.wide ? ' wide' : ''}">${L.set.items.map((x, i) => i < n ? `<li><i lang="de"${/^(der|die|das)$/.test(x.short) ? ` class="${x.short}"` : ''}>${esc(x.short)}</i>${P(x.a, 1, '', x.s)}<b lang="de">${L.set.num ? G(x.de) : `<span class="w" data-w="${esc(x.de.replace(/^(der|die|das) /, ''))}">${esc(x.de)}</span>`}</b><small>${esc(x.en)}</small></li>` : `<li class="none"><i lang="de">${esc(x.short)}</i><span></span><small>${esc(x.en)}</small></li>`).join('')}</ol>`;
/* names of letters: tiles that say themselves, with the sound in small (the alphabet page) */
const cols = (n, cls) => n === 7 ? 4 : n === 30 ? 5 : !cls && (n === 2 || n === 4) ? 2 : 0; // full rows, no lone tile
const tiles = (L, of, cls = '') => `<div class="names ${cls}"${cols(of.length, cls) ? ` style="--n:${cols(of.length, cls)}"` : ''}>${of.map(i => L.names[i]).map(x => `<button data-play="${x.a}" data-rate="1" data-who="${x.s}"><b lang="de">${esc(x.de)}</b><span${x.en.length > 6 ? ' class="long"' : ''}>${esc(x.en)}</span></button>`).join('')}</div>`;
/* new words, a few on a screen: picture, word, one sentence with it; the hint opens on a tap */
const words = (L, of) => of.map(i => { const w = L.words[i]; return `<section class="nw"><img src="img/${w.pic}" alt=""><div><p class="w1">${P(w.a, 1, '', w.s)}<span><b>${built(w)}</b><small>${esc(w.en)}</small></span></p><p class="ex">${DE(w.ex_de)}<small>${esc(w.ex_en)}</small></p>${w.tip ? `<details><summary>Good to know</summary><p>${rich(w.tip)}</p></details>` : ''}</div></section>`; }).join('');
/* our own texts: *Tag* is a German word inside an English sentence, and an ending like -ung stays in one piece */
export const rich = t => esc(t).replace(/(^|[*\s])(-[a-zäöü]+)/g, '$1<span class="nb">$2</span>').replace(/\*(.+?)\*/g, '<b lang="de">$1</b>');
const paras = t => t.map(x => `<p>${rich(x)}</p>`).join('');
const arts = (l, who) => `<div class="threes">${l.map(x => `<button class="${x.de}" data-play="${x.a}" data-rate="1" data-who="${x.s}">${who ? CH(x.s, 'bust') : ''}<b lang="de">${x.de}</b></button>`).join('')}</div>`;

/* every kind of teaching piece: what it shows, what is heard by itself, and the words that are new on it */
const SHOW = {
  tell: (L, x) => [`<h1>${rich(x.h)}</h1>${x.pic ? `<img class="pic" src="img/${x.pic}" alt="">` : ''}${TELL(x.s, paras(x.t))}`, []],
  three: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}${arts(x.arts)}`, x.arts],
  colours: (L, x) => [`<h1>${rich(x.h)}</h1>${arts(x.arts, 1)}${paras(x.t)}`, x.arts],
  line: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}<div class="box">${LINE(x.line)}</div><p>${rich(x.after)}</p>`, [x.line]],
  rule: (L, x) => { const u = L.rules[x.r]; return [`<h1>${rich(x.h)}</h1><p class="sign ${u.art}">${CH(VOICE[u.art], 'bust', 'happy')}<span><b lang="de">${u.art}</b>${rich(u.name)}</span></p>${paras(x.t)}${words(L, u.words)}`, u.words.map(i => L.words[i]), u.words]; },
  set: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}${row(L, x.n)}`, L.set.items.slice(0, x.n)],
  lines: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}<div class="box">${x.of.map(i => LINE(L.lines[i])).join('')}</div>`, x.of.map(i => L.lines[i])]
};
/* l in pieces of n at most, all about the same size */
const pieces = (l, n) => { const out = [], k = Math.ceil(l.length / n); for (let i = 0, j = k; j; j--) { const m = Math.ceil((l.length - i) / j); out.push(l.slice(i, i += m)); } return out; };
/* the screens of one part: its words, then its sentences and explanations, two pieces on a screen when both are short */
export function screensOf(L) {
  const T = L.teach, at = T.findIndex(x => x.k === 'word' || x.k === 'rule'), w = L.rules.length ? [] : T.filter(x => x.k === 'word').map(x => x.w), out = [];
  const size = x => 2 + (x.of?.length || (x.k === 'set' ? L.set.items.length : 1)), join = l => {
    for (let i = 0; i < l.length; i++) {
      const [html, heard, own = []] = SHOW[l[i].k](L, l[i]), y = l[i + 1];
      if (y && !own.length && y.k !== 'rule' && size(l[i]) + size(y) <= 9) { const [h2, more] = SHOW[y.k](L, y); out.push({ html: html + h2.replace('<h1>', '<h2 class="nx">').replace('</h1>', '</h2>'), heard: [...heard, ...more], own }); i++; } else out.push({ html, heard, own });
    }
  };
  join(T.slice(0, Math.max(at, 0)).filter(x => SHOW[x.k]));
  for (const [i, of] of pieces(w, 4).entries()) out.push({ html: `<h1 lang="de">${esc(L.title_de)}</h1>${i ? '' : `<p class="soft">${esc(L.title_en)}</p>`}${words(L, of)}`, heard: of.map(i => L.words[i]), own: of });
  join(T.slice(Math.max(at, 0)).filter(x => SHOW[x.k]));
  return out;
}
let turn = 0;
/* the German of a screen is spoken by itself, one piece after the other */
async function speak(r, list, els) { const my = ++turn; await sleep(350); for (const [i, x] of list.entries()) { if (!alive(r) || my !== turn) return; const b = els ? els[i] : app.querySelector(`[data-play="${x.a}"]`); b?.classList.add('now'); await play(x.a, 1, x.s); b?.classList.remove('now'); await sleep(els ? 120 : 450); } }
const hush = () => { turn++; audio.el.pause(); };
/* the alphabet, to look up: every letter says its name, and your own name is read letter by letter.
   The name stays on this screen: nothing is saved or sent. A letter with a foreign mark is read as the plain one */
export const abc = L => `<h1>The alphabet</h1><p class="soft">Tap a letter to hear its name.</p>${tiles(L, L.grid)}<h2>Spell your name</h2><input id="nm" type="text" maxlength="18" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your name" placeholder="Your name"><div id="sp"></div>`;
export function ownName(r, L) {
  const inp = app.querySelector('#nm'), box = app.querySelector('#sp'); let l = [];
  const hear = () => { hush(); speak(r, l, box.querySelectorAll('.names button')); }, at = c => { const u = c === 'ß' ? c : c.toUpperCase(), f = y => L.names.findIndex(z => z.de === y); return f(u) >= 0 ? f(u) : f(u.normalize('NFD')[0]); };
  inp.oninput = () => {
    hush(); const t = [...inp.value.normalize('NFC')].filter(c => /\p{L}/u.test(c)), of = t.map(at).filter(i => i >= 0); l = of.map(i => L.names[i]);
    const other = [...new Set(t.filter(c => at(c) >= 0).map(c => [c === 'ß' ? c : c.toUpperCase(), L.names[at(c)].de]).filter(([a, b]) => a !== b).map(([a, b]) => `<b>${a}</b> is read as <b>${b}</b>`))].join(', '); // Å has no German name
    box.innerHTML = (of.length < t.length ? '<p>Please use the letters A to Z.</p>' : '') + (other ? `<p>${other}.</p>` : '') + (l.length ? `${tiles(L, of, 'mini')}<button class="btn">${ICON.play} Hear my name spelled</button>` : ''); const b = box.querySelector('.btn'); if (b) b.onclick = hear;
  };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); inp.blur(); if (l.length) hear(); } }; // Enter reads the name, it does not leave the screen
}

/* practice written down in the lesson file: each kind makes one or more exercises */
const pickOf = l => l[Math.random() * l.length | 0];
const MAKE = {
  pairs: (L, x, ws) => pairs(shuffle(x.w.map(i => x.num ? { ...ws[i], w: { ...ws[i].w, en: L.set.items.find(y => y.de === ws[i].w.de).short } } : ws[i])), x.ear, x.top), // num: the digits instead of the English word
  baskets: (L, x, ws) => ({ t: 'sort', ws: x.w.map(i => ({ ...ws[i].w, ga: L.baskets.a[ws[i].w.de] })), ks: x.w.map(i => ws[i].k), rules: L.baskets.rules, help: x.help, top: x.top }), // der Tisch goes to ein, die Lampe to eine
  row: (L, x) => ({ t: 'row', set: L.set, help: x.help, top: x.top, ks: L.set.items.map(y => `w:${y.card}`) }),
  when: (L, x, ws) => { const y = L.when[pickOf(x.of)], w = ws[y.w].w; return { t: 'quiz', k: ws[y.w].k, q: { top: y.top || 'What do you say?', q: y.q, pic: y.pic, a: [w.de, ...y.no.map(i => ws[i].w.de)], da: 1, mean: Object.fromEntries(y.no.map(i => ws[i].w).filter(z => z.en !== w.en).map(z => [z.de, z.en])), ...(y.full && { de: 1, full: y.full }), en: y.en || w.en, xa: y.a || w.a, s: w.s, why: y.why } }; },
  build: (L, x) => { const { alts, ...q } = L.lines[pickOf(x.of)]; if (alts && q.altnote) q.altnote = `Also fine: ${alts.join(' / ')} ${q.altnote}`; return { t: 'order', q }; }, // put a sentence of the lesson together, word by word; other right sentences (alts) need other tiles
  /* the end of a lesson is typed: a gap, a word, a sentence, all used before in the same practice */
  fill: (L, x) => ({ t: 'cloze', q: L.gaps[pickOf(x.of)] }),
  type: (L, x, ws) => ({ t: 'type', ...ws[pickOf(x.of)] }),
  write: (L, x) => { const { why, ...q } = L.lines[pickOf(x.of)]; return { t: 'write', q }; }, // why explains a wrong order, not a typing slip
  talk: (L, x) => x.of.map(([a, b]) => { const { why, ...q } = L.lines[b]; return { t: 'write', q: { ...q, said: L.lines[a] } }; }), // a conversation: the other person speaks, you type your answer
  read: L => [{ t: 'read', story: L.story }, ...L.story.ask.map(y => ({ t: 'quiz', q: { top: 'What happened in the story?', de: 1, da: 1, q: y.q, en: y.en, a: y.a, why: y.why } }))],
  gaps: (L, x) => dragGaps(shuffle(x.of.map(i => L.gaps[i])), x.help, x.top)
};
/* a part with rules and no list of its own: pairs, sorting, sentences */
const byRules = (L, ws) => {
  const mix = []; // one of each kind in turn, so that every screen has all three
  for (let j = 0; mix.length < ws.length && j < ws.length; j++) for (const x of L.rules) if (x.words[j] !== undefined) mix.push(ws[x.words[j]]);
  const half = Math.ceil(mix.length / 2), one = mix.slice(0, half), two = mix.slice(half);
  return [pairs(one, 0, 'Connect German and English'), pairs(two, 0, 'Now the other ones'), { t: 'sort', ws: L.words, ks: ws.map(x => x.k), rules: L.rules, help: 1 }, drags(shuffle(one), 1), drags(shuffle(two), 1)];
};
const make = (L, l) => { const ws = [...L.words.map((w, i) => ({ w, k: `w:${L.id}.${i}` })), ...(L.old || []).map(w => ({ w, k: w.k }))]; return l ? l.flatMap(x => MAKE[x.k](L, x, ws)) : byRules(L, ws.slice(0, L.words.length)); }; // words of an earlier part join in after the own ones
const did = (id, s) => { S.done[`${id}.${s}`] = stamp({}); };
/* one lesson. LS: the data of its parts, u.steps: one step for each part, st: where to begin. A part counts when its quick exercises are done, the last one when everything was typed */
export async function pack(r, LS, u, st) {
  const from = Math.max(0, u.steps.indexOf(st)), end = `${u.id}.end`, l = LS.slice(from), typed = LS.flatMap(L => make(L, L.end)).sort((a, b) => !!a.q?.said - !!b.q?.said || (a.q?.said ? 0 : (a.t === 'write') - (b.t === 'write') || (a.q?.de.length || 0) - (b.q?.de.length || 0))); // words first, then sentences from short to long, a conversation last and in its order
  const parts = l.map(L => ({ L, sc: screensOf(L), tap: make(L, L.practice) })), all = parts.reduce((n, x) => n + x.sc.length + x.tap.length, typed.length); let pos = 0;
  if (S.done[end]?.n && l.length === 1) pos = all - typed.length; // stopped before the typing: go on there
  else for (const [i, { L, sc, tap }] of parts.entries()) {
    for (let j = 0; j < sc.length;) {
      const first = !i && !j, x = sc[j]; screen(x.html, B('go', 'Go on', 'go') + (j ? B('prev', 'One back', 'quiet') : first ? B('test', 'I know these', 'quiet') : ''), { p: [pos + j, all], cls: 'teach' }); speak(r, x.heard);
      const a = await press(); hush(); if (!alive(r)) return;
      if (a === 'prev') { j--; continue; }
      if (a === 'test') { const ok = await known(r, l); if (!alive(r) || ok === undefined) return; if (ok) return ok; continue; }
      for (const w of x.own) meet(`w:${L.id}.${w}`, 1); j++;
    }
    did(L.id, 'teach'); save(); pos += sc.length;
    if (!await session(r, tap, { from: pos, all, flat: 1 })) return; pos += tap.length;
    if (i < parts.length - 1) { did(L.id, 'practice'); score(5); } else S.done[end] = stamp({ n: 1 }); save();
  }
  const s = await session(r, typed, { from: pos, all, flat: 1 }); if (!s) return; did(LS.at(-1).id, 'practice'); S.done[end] = stamp({ n: 0 }); save();
  const n = LS.reduce((n, L) => n + L.words.length, 0), w = typed.filter(x => x.t === 'write').length; return { say: `${n} new words are in your cards${w ? `, and you wrote ${w} whole sentences` : ''}.` };
}
/* you know it already: a few words and sentences to type. Four of five right, and the lesson is done */
async function known(r, l) {
  const it = l.flatMap(L => { const e = make(L, L.end), w = e.filter(x => x.t === 'write' && !x.q.said), y = e.filter(x => x.t === 'type'); return w.length ? [y[0], w[0], ...(w.length > 1 ? [w.at(-1)] : [])] : y.slice(0, 3); }).map(x => ({ ...x, again: false }));
  const s = await session(r, it, { graded: false }); if (!s) return;
  if (s.good / s.n >= .8) { for (const L of l) { L.words.forEach((w, i) => { const k = `w:${L.id}.${i}`; meet(k, 1); grade(k, true); }); did(L.id, 'teach'); did(L.id, 'practice'); } save(); return { say: `${s.good} of ${s.n} right. You know this one, so its words only come back in your reviews.` }; }
  screen(`<div class="ctr">${CH('pieks', 'bust', 'happy')}<h1>${s.good} of ${s.n} right</h1><p>Something here is still new for you, so take the lesson. It is short.</p></div>`, B('go', 'Start the lesson', 'go'), { cls: 'mid' }); await press(); return alive(r) ? false : undefined;
}
/* one part to look things up: everything it taught on one page */
export const page = L => screensOf(L).map((x, i) => i ? x.html.replace('<h1', '<h2').replace('</h1>', '</h2>') : x.html).join('');
export const drill = async (r, L) => { const s = await session(r, make(L, L.practice)); return s && { got: s.good, n: s.n }; };
