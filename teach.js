// A taught lesson. First calm screens where nothing is asked, then practice with exactly those words and rules.
// What is on the screens comes from data/tN.json (content/teach), so the next lesson of this kind needs no new code.
import { S, artOf, audio, bare, esc, meet, play, save, shuffle, sleep, stamp } from './core.js';
import { alive, app, B, CH, DE, gender, LINE, P, press, screen, TELL } from './ui.js';
import { drags, pairs, session, VOICE } from './engine.js';

/* the word with its ending in colour: the ending is what the rule is about */
const built = w => { const a = artOf(w.de), n = bare(w.de), cut = n.length - w.end.length; return `<span lang="de"><span class="art ${a}">${a}</span> <span class="w" data-w="${esc(n)}">${esc(n.slice(0, cut))}${w.end ? `<b class="end ${a}">${esc(w.end)}</b>` : ''}</span></span>`; };
/* one of the three kinds with its rule and its words; every word can be heard */
const kind = (L, x) => `<section class="kind ${x.art}"><h2>${CH(VOICE[x.art], 'face')}<span class="art ${x.art}" lang="de">${x.art}</span> <span>${rich(x.name)}</span></h2>${x.words.map(i => { const w = L.words[i]; return `<div class="kw"><img src="img/${w.pic}" alt="">${P(w.a, 1, '', w.s)}<p><b>${built(w)}</b><small>${esc(w.en)}</small></p></div>`; }).join('')}</section>`;
/* our own texts: *Tag* is a German word inside an English sentence, and an ending like -ung stays in one piece */
export const rich = t => esc(t).replace(/(^|\s)(-[a-zäöü]+)/g, '$1<span class="nb">$2</span>').replace(/\*(.+?)\*/g, '<b lang="de">$1</b>');
const paras = t => t.map(x => `<p>${rich(x)}</p>`).join('');
const arts = (l, who) => `<div class="threes">${l.map(x => `<button class="${x.de}" data-play="${x.a}" data-rate="1" data-who="${x.s}">${who ? CH(x.s, 'bust') : ''}<b lang="de">${x.de}</b></button>`).join('')}</div>`;

/* every kind of teaching screen: what it shows, and what is heard by itself */
const SHOW = {
  tell: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}`, []],
  three: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}${arts(x.arts)}`, x.arts],
  colours: (L, x) => [`<h1>${rich(x.h)}</h1>${arts(x.arts, 1)}${paras(x.t)}`, x.arts],
  line: (L, x) => [`<h1>${rich(x.h)}</h1>${TELL(x.s, paras(x.t))}<div class="box">${LINE(x.line)}</div><p>${rich(x.after)}</p>`, [x.line]],
  rule: (L, x) => { const u = L.rules[x.r]; return [`<h1>${rich(x.h)}</h1><p class="sign ${u.art}">${CH(VOICE[u.art], 'bust', 'happy')}<span><b lang="de">${u.art}</b>${rich(u.name)}</span></p>${paras(x.t)}`, []]; },
  word: (L, x) => { const w = L.words[x.w], u = L.rules.find(y => y.words.includes(x.w)); return [`<div class="meet"><p class="rt ${u.art}"><span class="art ${u.art}" lang="de">${u.art}</span> ${rich(u.name)}</p><img class="pic" src="img/${w.pic}" alt=""><div class="row one">${P(w.a, 1, '', w.s)}<span class="big">${built(w)}</span></div><p class="en2">${esc(w.en)}</p><p>${rich(w.tip)}</p></div>${TELL(w.s, LINE({ a: w.xa, de: w.ex_de, en: w.ex_en, s: w.s }))}${w.say ? `<p class="soft">${esc(w.say)}</p>` : ''}`, [{ a: w.a, s: w.s }, { a: w.xa, s: w.s }]]; },
  group: (L, x) => [`<h1>${rich(x.h)}</h1>${kind(L, L.rules[x.r])}<p>${rich(L.rules[x.r].short.replace(/^It (is|ends in) (.+), so it is (.+)\.$/, (_, v, y, z) => `${v === 'is' ? `Is it ${y}?` : `Does it end in ${y}?`} Then it is *${z}*.`))}</p>`, L.rules[x.r].words.map(i => L.words[i])],
  all: (L, x) => [`<h1>${rich(x.h)}</h1>${paras(x.t)}${L.rules.map(u => kind(L, u)).join('')}`, []]
};
let turn = 0;
/* the German of a screen is spoken by itself, one piece after the other */
async function speak(r, list) { const my = ++turn; await sleep(350); for (const x of list) { if (!alive(r) || my !== turn) return; const b = app.querySelector(`[data-play="${x.a}"]`); b?.classList.add('now'); await play(x.a, 1, x.s); b?.classList.remove('now'); await sleep(450); } }
const hush = () => { turn++; audio.el.pause(); };

export async function teach(r, L, u) {
  const kn = `${u.id}.place`, n = L.teach.length; let i = Math.min(S.done[kn]?.n || 0, n - 1), far = i;
  while (i < n) {
    const x = L.teach[i], [html, heard] = SHOW[x.k](L, x); screen(html, B('go', i ? 'Go on' : 'Start', 'go') + (i ? B('prev', 'One back', 'quiet') : ''), { p: [i, n], cls: 'teach' }); speak(r, heard);
    const a = await press(); hush(); if (!alive(r)) return;
    if (a === 'prev') { i--; continue; } if (x.k === 'word' && i >= far) meet(`w:${u.id}.${x.w}`, 1);
    i++; far = Math.max(far, i); S.done[kn] = stamp({ n: i < n ? i : 0 }); save();
  }
  return { say: `You met ${L.words.length} words and ${L.rules.length} rules. Now you play with exactly those.` };
}
export async function practice(r, L, u) {
  const ws = L.words.map((w, i) => ({ w, k: `w:${u.id}.${i}` })), mix = []; // one of each kind in turn, so that every screen has all three
  for (let j = 0; mix.length < ws.length; j++) for (const x of L.rules) if (x.words[j] !== undefined) mix.push(ws[x.words[j]]);
  const half = Math.ceil(mix.length / 2), one = mix.slice(0, half), two = mix.slice(half), pool = L.words, sort = help => ({ t: 'sort', ws: L.words, ks: ws.map(x => x.k), rules: L.rules, help });
  if (Date.now() - (S.done[`${u.id}.teach`]?.t || 0) > 9e5) { screen(`<h1>Here they are again</h1><p>Take your time and listen. Then you practise exactly these.</p>${L.rules.map(x => kind(L, x)).join('')}`, B('go', 'Practise', 'go'), { p: [0, 10], cls: 'teach' }); await press(); hush(); if (!alive(r)) return; }
  const it = [pairs(one, 0, 'Connect word and meaning'), pairs(two, 0, 'Now the other ones'), sort(1), ...L.rules.map(x => ({ t: 'ear', ...ws[x.words[Math.random() * x.words.length | 0]], pool })), sort(0), drags(shuffle(one), 1), drags(shuffle(two), 1), pairs(shuffle(ws), 1)];
  return await session(r, it) && { say: `${L.words.length} words and ${L.rules.length} rules, and you used all of them.` };
}
