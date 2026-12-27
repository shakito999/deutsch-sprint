// A taught lesson. First calm screens where nothing is asked, then practice with exactly those words and rules.
// What is on the screens comes from data/tN.json (content/teach), so the next lesson of this kind needs no new code.
import { S, artOf, audio, bare, esc, meet, play, save, shuffle, sleep, stamp } from './core.js';
import { alive, app, B, CH, DE, G, gender, LINE, P, press, screen, TELL } from './ui.js';
import { ICON } from './icons.js';
import { dragGaps, drags, pairs, session, VOICE } from './engine.js';

/* the word with its ending in colour: the ending is what the rule is about */
const built = w => { const a = artOf(w.de), n = bare(w.de), cut = n.length - w.end.length; return `<span lang="de">${a ? `<span class="art ${a}">${a}</span> ` : ''}<span class="w" data-w="${esc(n)}">${esc(n.slice(0, cut))}${w.end ? `<b class="end ${a}">${esc(w.end)}</b>` : ''}</span></span>`; };
/* one of the three kinds with its rule and its words; every word can be heard */
const kind = (L, x) => `<section class="kind ${x.art}"><h2>${CH(VOICE[x.art], 'face')}<span class="art ${x.art}" lang="de">${x.art}</span> <span>${rich(x.name)}</span></h2>${x.words.map(i => { const w = L.words[i]; return `<div class="kw"><img src="img/${w.pic}" alt="">${P(w.a, 1, '', w.s)}<p><b>${built(w)}</b><small>${esc(w.en)}</small></p></div>`; }).join('')}</section>`;
/* things with an order, like the days: a list with the first n places filled */
const row = (L, n = 99) => `<ol class="setl${L.set.wide ? ' wide' : ''}">${L.set.items.map((x, i) => i < n ? `<li><i lang="de"${/^(der|die|das)$/.test(x.short) ? ` class="${x.short}"` : ''}>${esc(x.short)}</i>${P(x.a, 1, '', x.s)}<b lang="de">${L.set.num ? G(x.de) : `<span class="w" data-w="${esc(x.de.replace(/^(der|die|das) /, ''))}">${esc(x.de)}</span>`}</b><small>${esc(x.en)}</small></li>` : `<li class="none"><i lang="de">${esc(x.short)}</i><span></span><small>${esc(x.en)}</small></li>`).join('')}</ol>`;
/* a letter and its sound: a word with the plain letter, a word with the dots, the letter in colour */
const lit = (x, l) => { const i = x.de.lastIndexOf(l); return `<span class="w" lang="de" data-w="${esc(x.de)}">${esc(x.de.slice(0, i))}<b class="lt">${esc(l)}</b>${esc(x.de.slice(i + l.length))}</span>`; };
const duo = u => `<div class="box vs">${u.words.map(x => `<div class="kw"><i lang="de" class="l${x.l.length}${x.l === u.l ? ' on' : ''}">${esc(x.l)}</i>${P(x.a, 1, '', x.s)}<p><b>${lit(x, x.l)}</b><small>${esc(x.en)}</small></p></div>`).join('')}</div>`;
const letters = l => `<div class="threes snd3">${l.map(u => { const x = u.words.find(y => y.l === u.l); return `<button data-play="${x.a}" data-rate="1" data-who="${x.s}"><b lang="de">${esc(u.l)}</b><span lang="de">${esc(x.de)}</span></button>`; }).join('')}</div>`;
/* names of letters: tiles that say themselves, with the sound in small */
const cols = (n, cls) => n === 7 ? 4 : n === 30 ? 5 : !cls && (n === 2 || n === 4) ? 2 : 0; // full rows, no lone tile
const tiles = (L, of, cls = '') => `<div class="names ${cls}"${cols(of.length, cls) ? ` style="--n:${cols(of.length, cls)}"` : ''}>${of.map(i => L.names[i]).map(x => `<button data-play="${x.a}" data-rate="1" data-who="${x.s}"><b lang="de">${esc(x.de)}</b><span${x.en.length > 6 ? ' class="long"' : ''}>${esc(x.en)}</span></button>`).join('')}</div>`;
/* everything the lesson taught, on one page */
const sum = L => (L.names ? [0, 1].map(v => tiles(L, !v && L.grid || L.teach.filter(x => x.k === 'names' && !x.wide === !v).flatMap(x => x.of), v ? 'wide' : 'mini')).join('') : '') + (L.sounds ? letters(L.sounds) : '') + L.rules.map(u => kind(L, u)).join('') + (L.set ? row(L) : '') + L.words.filter((w, i) => !L.rules.some(u => u.words.includes(i)) && !L.set?.items.some(x => bare(x.de) === bare(w.de))).map(w => LINE({ a: w.a, de: w.de, en: w.en, s: w.s })).join('') + (L.lines || []).filter(x => !x.once).map(x => LINE(x)).join('');
/* our own texts: *Tag* is a German word inside an English sentence, and an ending like -ung stays in one piece */
export const rich = t => esc(t).replace(/(^|[*\s])(-[a-zäöü]+)/g, '$1<span class="nb">$2</span>').replace(/\*(.+?)\*/g, '<b lang="de">$1</b>');
const paras = t => t.map(x => `<p>${rich(x)}</p>`).join('');
const arts = (l, who) => `<div class="threes">${l.map(x => `<button class="${x.de}" data-play="${x.a}" data-rate="1" data-who="${x.s}">${who ? CH(x.s, 'bust') : ''}<b lang="de">${x.de}</b></button>`).join('')}</div>`;

/* every kind of teaching screen: what it shows, and what is heard by itself */
const SHOW = {
  tell: (L, x) => [`<h1>${rich(x.h)}</h1>${x.pic ? `<img class="pic" src="img/${x.pic}" alt="">` : ''}${TELL(x.s, paras(x.t))}`, []],
  three: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}${arts(x.arts)}`, x.arts],
  colours: (L, x) => [`<h1>${rich(x.h)}</h1>${arts(x.arts, 1)}${paras(x.t)}`, x.arts],
  line: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}<div class="box">${LINE(x.line)}</div><p>${rich(x.after)}</p>`, [x.line]],
  rule: (L, x) => { const u = L.rules[x.r]; return [`<h1>${rich(x.h)}</h1><p class="sign ${u.art}">${CH(VOICE[u.art], 'bust', 'happy')}<span><b lang="de">${u.art}</b>${rich(u.name)}</span></p>${paras(x.t)}`, []]; },
  word: (L, x) => { const w = L.words[x.w], u = L.rules.find(y => y.words.includes(x.w)); const g = artOf(w.de); return [`<div class="meet"><p class="rt ${g || ''}">${g ? `<span class="art ${g}" lang="de">${g}</span> ` : ''}${rich(u?.name || w.label)}</p><img class="pic" src="img/${w.pic}" alt=""><div class="row one">${P(w.a, 1, '', w.s)}<span class="big">${built(w)}</span></div><p class="en2">${esc(w.en)}${w.say ? `<small class="snd">${esc(w.say)}</small>` : ''}</p><p>${rich(w.tip)}</p></div>${TELL(w.s, LINE({ a: w.xa, de: w.ex_de, en: w.ex_en, s: w.s }))}`, [{ a: w.a, s: w.s }, { a: w.xa, s: w.s }]]; },
  sound: (L, x) => { const u = L.sounds[x.i]; return [`<h1>${rich(u.h)}</h1><div class="mouth"><img src="img/${u.pic}" alt=""><div>${paras(u.t)}</div></div>${duo(u)}`, u.words]; },
  names: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}${tiles(L, x.of, x.wide ? 'wide' : '')}`, x.of.map(i => L.names[i])],
  spell: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}<input id="nm" type="text" maxlength="18" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your name" placeholder="Your name"><div id="sp"></div>`, []],
  group: (L, x) => [`<h1>${rich(x.h)}</h1>${kind(L, L.rules[x.r])}<p>${rich(L.rules[x.r].short.replace(/^It (is|ends in) (.+), so it is (.+)\.$/, (_, v, y, z) => `${v === 'is' ? `Is it ${y}?` : `Does it end in ${y}?`} Then it is *${z}*.`))}</p>`, L.rules[x.r].words.map(i => L.words[i])],
  all: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}${sum(L)}`, []],
  set: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}${row(L, x.n)}`, L.set.items.slice(0, x.n)],
  lines: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}<div class="box">${x.of.map(i => LINE(L.lines[i])).join('')}</div>`, x.of.map(i => L.lines[i])]
};
let turn = 0;
/* the German of a screen is spoken by itself, one piece after the other */
async function speak(r, list, els) { const my = ++turn; await sleep(350); for (const [i, x] of list.entries()) { if (!alive(r) || my !== turn) return; const b = els ? els[i] : app.querySelector(`[data-play="${x.a}"]`); b?.classList.add('now'); await play(x.a, 1, x.s); b?.classList.remove('now'); await sleep(els ? 120 : 450); } }
const hush = () => { turn++; audio.el.pause(); };
/* your own name, letter by letter. It stays on this screen: nothing is saved or sent. A letter with a foreign mark is read as the plain one */
function ownName(r, L) {
  const inp = app.querySelector('#nm'), box = app.querySelector('#sp'); let l = [];
  const hear = () => { hush(); speak(r, l, box.querySelectorAll('.names button')); }, at = c => { const u = c === 'ß' ? c : c.toUpperCase(), f = y => L.names.findIndex(z => z.de === y); return f(u) >= 0 ? f(u) : f(u.normalize('NFD')[0]); };
  inp.oninput = () => {
    hush(); const t = [...inp.value.normalize('NFC')].filter(c => /\p{L}/u.test(c)), of = t.map(at).filter(i => i >= 0); l = of.map(i => L.names[i]);
    const other = [...new Set(t.filter(c => at(c) >= 0).map(c => [c === 'ß' ? c : c.toUpperCase(), L.names[at(c)].de]).filter(([a, b]) => a !== b).map(([a, b]) => `<b>${a}</b> is read as <b>${b}</b>`))].join(', '); // Å has no German name
    box.innerHTML = (of.length < t.length ? '<p>Please use the letters A to Z.</p>' : '') + (other ? `<p>${other}.</p>` : '') + (l.length ? `${tiles(L, of, 'mini')}<button class="btn">${ICON.play} Hear my name spelled</button>` : ''); const b = box.querySelector('.btn'); if (b) b.onclick = hear;
  };
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); inp.blur(); if (l.length) hear(); } }; // Enter reads the name, it does not leave the screen
}

export async function teach(r, L, u) {
  const kn = `${u.id}.place`, n = L.teach.length; let i = Math.min(S.done[kn]?.n || 0, n - 1), far = i;
  while (i < n) {
    const x = L.teach[i], [html, heard] = SHOW[x.k](L, x); screen(html, B('go', i ? 'Go on' : 'Start', 'go') + (i ? B('prev', 'One back', 'quiet') : ''), { p: [i, n], cls: 'teach' }); speak(r, heard); if (x.k === 'spell') ownName(r, L);
    const a = await press(); hush(); if (!alive(r)) return;
    if (a === 'prev') { i--; continue; } if (x.k === 'word' && i >= far) meet(`w:${u.id}.${x.w}`, 1);
    i++; far = Math.max(far, i); S.done[kn] = stamp({ n: i < n ? i : 0 }); save();
  }
  return { say: L.met || `You met ${L.words.length} words and ${L.rules.length} rules. Now you play with exactly those.` };
}
/* practice written down in the lesson file: each kind makes one or more exercises */
const pickOf = l => l[Math.random() * l.length | 0];
const MAKE = {
  pairs: (L, x, ws) => pairs(shuffle(x.w.map(i => x.num ? { ...ws[i], w: { ...ws[i].w, en: L.set.items.find(y => y.de === ws[i].w.de).short } } : ws[i])), x.ear, x.top), // num: the digits instead of the English word
  ear: (L, x, ws) => ({ t: 'ear', ...ws[pickOf(x.w)], pool: x.pool ? x.pool.map(i => ws[i].w) : L.words }),
  /* names of letters by ear: connect sound and letter, with the sound written small only when hint is set; or choose the one you hear */
  names: (L, x) => ({ t: 'match', ear: 1, abc: 1, top: x.top || 'Tap a sound, then its letter', ws: x.of.map(i => x.hint ? L.names[i] : { ...L.names[i], en: '' }) }), // no word cards, so nothing to count
  name: (L, x) => ({ t: 'ear', abc: 1, w: L.names[pickOf(x.of)], pool: x.pool.map(i => L.names[i]), top: x.top || 'Which letter do you hear?', why: g => `<span class="cmp">${P(g.a, 1, '', g.s)}<span>You chose <b lang="de">${esc(g.de)}</b><small>${esc(g.en)}</small></span></span>` }),
  spelled: (L, x) => ({ t: 'letters', w: L.names[pickOf(x.of)], more: x.more, top: x.top || 'Listen, then tap the letters' }), // a name read letter by letter
  baskets: (L, x, ws) => ({ t: 'sort', ws: x.w.map(i => ({ ...ws[i].w, ga: L.baskets.a[ws[i].w.de] })), ks: x.w.map(i => ws[i].k), rules: L.baskets.rules, help: x.help, top: x.top }), // der Tisch goes to ein, die Lampe to eine
  letter: (L, x, ws) => { const y = L.letters[pickOf(x.of)]; return { t: 'letter', ...ws[y.w], at: y.at, a: y.a, why: y.why }; },
  row: (L, x) => ({ t: 'row', set: L.set, help: x.help, top: x.top, ks: L.set.items.map(y => `w:${y.card}`) }),
  when: (L, x, ws) => { const y = L.when[pickOf(x.of)], w = ws[y.w].w; return { t: 'quiz', k: ws[y.w].k, q: { top: y.top || 'What do you say?', q: y.q, pic: y.pic, a: [w.de, ...y.no.map(i => ws[i].w.de)], da: 1, mean: Object.fromEntries(y.no.map(i => ws[i].w).filter(z => z.en !== w.en).map(z => [z.de, z.en])), ...(y.full && { de: 1, full: y.full }), en: y.en || w.en, xa: y.a || w.a, s: w.s, why: y.why } }; },
  build: (L, x) => { const { alts, ...q } = L.lines[pickOf(x.of)]; if (alts && q.altnote) q.altnote = `Also fine: ${alts.join(' / ')} ${q.altnote}`; return { t: 'order', q }; }, // put a sentence of the lesson together, word by word; other right sentences (alts) need other tiles
  /* the end of a lesson is typed: a gap, a word, a sentence, all used before in the same practice */
  fill: (L, x) => ({ t: 'cloze', q: L.gaps[pickOf(x.of)] }),
  type: (L, x, ws) => ({ t: 'type', ...ws[pickOf(x.of)] }),
  write: (L, x) => { const { why, ...q } = L.lines[pickOf(x.of)]; return { t: 'write', q }; }, // why explains a wrong order, not a typing slip
  gaps: (L, x) => dragGaps(shuffle(x.of.map(i => L.gaps[i])), x.help, x.top),
  next: (L, x) => { // what comes after it: with the row in sight, or from memory
    const l = L.set.items, i = Math.random() * l.length | 0, j = (i + 1) % l.length, no = shuffle(l.filter((y, z) => z !== i && z !== j)).slice(0, 2), f = (t, k) => t.replace('{0}', l[i][k]).replace('{1}', l[j][k]);
    return { t: 'quiz', k: `w:${l[j].card}`, q: { top: 'Which word is missing?', q: f(L.next.de, 'de').replace(new RegExp(`${l[j].de}(?!.*${l[j].de})`), '___'), a: [l[j].de, ...no.map(y => y.de)], de: 1, s: L.next.s, full: f(L.next.de, 'de'), en: f(L.next.en, 'en'), xa: L.next.of[i].xa, strip: x.help && l.map(y => y.short) } };
  }
};
/* a lesson with rules and no list of its own: pairs, sorting with and without help, sentences */
const byRules = (L, ws) => {
  const mix = []; // one of each kind in turn, so that every screen has all three
  for (let j = 0; mix.length < ws.length && j < ws.length; j++) for (const x of L.rules) if (x.words[j] !== undefined) mix.push(ws[x.words[j]]);
  const half = Math.ceil(mix.length / 2), one = mix.slice(0, half), two = mix.slice(half), sort = help => ({ t: 'sort', ws: L.words, ks: ws.map(x => x.k), rules: L.rules, help });
  return [pairs(one, 0, 'Connect word and meaning'), pairs(two, 0, 'Now the other ones'), sort(1), sort(0), drags(shuffle(one), 1), drags(shuffle(two), 1), ...L.rules.map(x => ({ t: 'type', ...ws[pickOf(x.words)] }))]; // at the end one word of each rule is typed
};
export async function practice(r, L, u) {
  const own = L.words.map((w, i) => ({ w, k: `w:${u.id}.${i}` })), ws = [...own, ...(L.old || []).map(w => ({ w, k: w.k }))]; // words of an earlier lesson join in after the own ones
  if (Date.now() - (S.done[`${u.id}.teach`]?.t || 0) > 9e5) { screen(`<h1>Here they are again</h1><p>Take your time and listen. Then you practise exactly these.</p>${sum(L)}`, B('go', 'Practise', 'go'), { p: [0, 10], cls: 'teach' }); await press(); hush(); if (!alive(r)) return; }
  const it = L.practice ? L.practice.flatMap(x => MAKE[x.k](L, x, ws)) : byRules(L, own);
  return await session(r, it) && { say: L.used || `${L.words.length} words and ${L.rules.length} rules, and you used all of them.` };
}
