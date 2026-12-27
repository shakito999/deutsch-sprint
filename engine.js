// Exercises and the session runner. Every exercise returns true, false, or undefined when the learner left.
import { $, S, api, ask, artOf, audio, bare, canWrite, cardOf, cards, diff, due, esc, grade, listen, load, meet, met, mic, norm, one, play, recStart, same, save, score, shuffle, sleep, toast, slip } from './core.js';
import { compare, heard, stt } from './speech.js';
import { ICON } from './icons.js';
import { alive, app, B, CH, DE, actor, face, fine, focusIn, G, gender, INPUT, KEYS, LINE, lookup, P, press, ready, screen, seenIn, send, TELL, verdict, wordsIn, hint } from './ui.js';
/* a gap keeps the full stop, comma or question mark behind it on its own line */
const GAP = '<span class="gap">&nbsp;</span>', GLUE = (gap, rest) => { const m = /^[.,!?]*/.exec(rest)[0]; return `<span class="nb">${gap}${m}</span>${G(rest.slice(m.length))}`; };
const wrote = (t, right) => { const s = right && slip(t, right); return `You wrote: “${esc(t)}”${/[.!?…]$/.test(t) ? '' : '.'}${s ? ` ${s}` : ''}`; };
const near = (ok, t, right) => !ok && t && slip(t, right) ? 'Fast!' : ''; // the same heading for every small slip

export const VOICE = { der: 'dachs', die: 'berta', das: 'murmel' }; // each gender has its own voice and colour
export const owner = w => w.s || VOICE[artOf(w.de)] || 'pieks';
const LONG = t => t.length > 36 ? 'mid2' : '';

/* the card of word i of a unit; a word that another lesson taught first keeps the card of that lesson */
export const keyOf = (w, k) => w.k || k;

/* ---------- why is it der, die or das: endings that really help ---------- */
// [ending, article, text, strong: worth naming when a word breaks the rule]
const RULE = [
  [/(ung|heit|keit|schaft|tät|ion|ik)$/, 'die', 'always die', 1], [/(chen|lein)$/, 'das', 'always das, small things are das', 1], [/(ling|ismus)$/, 'der', 'always der', 1], [/(ment|tum)$/, 'das', 'almost always das', 1],
  [/(ur|ei|enz|anz|ie)$/, 'die', 'usually die'], [/(um|ma|o)$/, 'das', 'usually das'], [/(ist|ant|ent|or|ig|ich)$/, 'der', 'usually der'], [/^(Ge)/, 'das', 'words that start with Ge- are often das'], [/(e)$/, 'die', 'die in about 9 of 10 words', 1], [/(er)$/, 'der', 'often der, and always for men who do a job']];
const NATURE = /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter|Regen|Schnee|Wind|Sturm|Nebel|Hagel|Frost)$/;
export function whyArt(de, many) {
  const a = artOf(de), w = bare(de); if (!a) return ''; if (many) return 'For more than one, “the” is always die.'; if (NATURE.test(w) && a === 'der') return 'Days, months, seasons and weather are der.';
  const hit = RULE.map(([re, x, t, strong]) => ({ m: re.exec(w)?.[1], x, t, strong })).filter(h => h.m), end = m => m === 'Ge' ? 'Ge-' : '-' + m, fits = hit.find(h => h.x === a);
  if (fits) return fits.m === 'Ge' ? 'Words that start with Ge- are often das.' : `${end(fits.m)}: ${fits.t}.`;
  const no = hit.find(h => h.strong); return no ? `An exception: words with ${end(no.m)} are mostly ${no.x}.` : '';
}
/* cut a sentence at a whole word, without regex features old phones lack */
const cutAt = (t, h) => { for (let i = t.indexOf(h); i >= 0; i = t.indexOf(h, i + 1)) if (!/[A-Za-zÄÖÜäöüß]/.test(t[i - 1] || ' ') && !/[A-Za-zÄÖÜäöüß]/.test(t[i + h.length] || ' ')) return [t.slice(0, i), t.slice(i + h.length)]; return null; };

/* ---------- single exercises ---------- */
const opts = (list, cls = '', lang = 'de') => `<div class="opts ${cls}" lang="${lang}">${list.map((t, i) => `<button class="opt" data-act="o${i}">${t}</button>`).join('')}</div>`;
const paint = (good, got) => app.querySelectorAll('.opts .opt').forEach((b, i) => b.classList.add(i === good ? 'ok' : i === got ? 'no' : 'dim'));
const others = (w, pool, f, n) => { const seen = new Set([norm(f(w))]), art = !!artOf(w.de); return shuffle(pool).sort((a, b) => (!!artOf(a.de) === art ? 0 : 1) - (!!artOf(b.de) === art ? 0 : 1)).filter(x => { const k = norm(f(x)); return !seen.has(k) && seen.add(k); }).slice(0, n); };
const info = w => `${w.pl ? `Plural: ${esc(w.pl)}. ` : ''}`;

export const X = {
  /* a new word: hear it, see it, see it used */
  async meet(r, p, { w }) {
    const who = owner(w); play(w.a, 1, who);
    screen(`<div class="meet">${face(w)}<div class="row one">${P(w.a, 1, '', who)}<span class="big">${gender(w.de)}</span></div><p class="en2">${esc(w.en)}${w.pl ? `<span class="soft"> plural ${esc(w.pl)}</span>` : ''}</p>${w.forms ? `<div class="row one forms">${P(w.fa, 1, 'sm', who)}${DE(w.forms)}</div>` : ''}${w.note ? `<p class="why">${esc(w.note)}</p>` : ''}</div>${TELL(who, LINE({ a: w.xa, de: w.ex_de, en: w.ex_en, s: who }))}${hint.note(w.ex_de, { w: w.hit?.[0] || bare(w.de), de: w.de })}`, B('go', 'Next', 'go'), p);
    await press(); return alive(r) || undefined;
  },
  /* hear and read German, choose the meaning */
  async choose(r, p, { w, pool }) {
    const l = shuffle([w, ...others(w, pool, x => x.en, 3)]), good = l.indexOf(w), who = owner(w); play(w.a, 1, who);
    screen(`<h2 class="ask">What does it mean?</h2>${TELL(who, `<div class="row one">${P(w.a, 1, '', who)}<span class="big">${gender(w.de)}</span></div>`)}${opts(l.map(x => `<span>${esc(x.en)}</span>`), '', 'en')}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got);
    await verdict(got === good, { right: gender(w.de), en: w.en, why: got === good ? '' : `You chose “${esc(l[got].en)}”, that is ${esc(l[got].de)}.`, a: w.a, who }); return alive(r) ? got === good : undefined;
  },
  /* see the picture and the meaning, choose the German word */
  async pick(r, p, { w, pool }) {
    const l = shuffle([w, ...others(w, pool, x => x.de, 3)]), good = l.indexOf(w), who = owner(w);
    screen(`<h2 class="ask">Which one is “${esc(w.en)}”?</h2>${face(w, 'mini')}${opts(l.map(x => gender(x.de)), 'two')}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got);
    await verdict(got === good, { right: gender(w.de), en: w.en, why: got === good ? '' : `${esc(l[got].de)} means “${esc(l[got].en)}”.`, a: w.a, who }); return alive(r) ? got === good : undefined;
  },
  /* hear a word, choose what it was */
  async ear(r, p, { w, pool, top, why, abc }) {
    const l = shuffle([w, ...others(w, pool, x => x.de, 3)]), good = l.indexOf(w), who = owner(w); play(w.a, 1, who);
    screen(`<h2 class="ask">${top || 'What do you hear?'}</h2><div class="stage">${CH(who, 'full')}${P(w.a, 1, 'xl', who)}</div>${opts(l.map(x => gender(x.de)), (l.length !== 3 ? 'two' : !abc && l.some(x => x.de.split(' ').some(y => y.length > 9)) ? '' : 'three') + (abc ? ' abc' : ''))}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got);
    await verdict(got === good, { right: gender(w.de), en: w.en, a: w.a, who, why: got === good || !why ? '' : why(l[got]) }); return alive(r) ? got === good : undefined;
  },
  /* hear a word, choose the letter (or letters, like ei) missing in it. at: the place, a: the letters to choose from, the right one first */
  async letter(r, p, { w, at, a, why }) {
    const l = shuffle(a), good = l.indexOf(a[0]), who = owner(w); play(w.a, 1, who);
    screen(`<h2 class="ask">Which ${a[0][1] ? 'letters' : 'letter'} do you hear?</h2><div class="stage">${CH(who, 'full')}${P(w.a, 1, 'xl', who)}</div><p class="big ctr hole" lang="de">${esc(w.de.slice(0, at))}<span class="gap">&nbsp;</span>${esc(w.de.slice(at + a[0].length))}</p>${opts(l.map(x => `<span>${esc(x)}</span>`), 'three')}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got); $('.hole .gap').outerHTML = `<b class="fill">${esc(a[0])}</b>`;
    await verdict(got === good, { right: `<span lang="de">${esc(w.de)}</span>`, en: w.en, a: w.a, who, why: esc(why || '') }); return alive(r) ? got === good : undefined;
  },
  /* connect the pairs: German and meaning, or with ear: sound and word */
  async match(r, p, { ws, ear, top, abc }) {
    const L = shuffle(ws), R = shuffle(ws); let sel = null, left = ws.length, miss = 0;
    screen(`<h2 class="ask">${top || (ear ? 'Tap a sound, then the word you hear' : 'Connect the pairs')}</h2><div class="pairs ${ear ? 'byear' : ''}${abc ? ' abc' : ''}"><div>${L.map((w, i) => `<button class="opt" data-act="l${i}" ${ear ? `aria-label="Sound ${i + 1}"` : ''}>${ear ? ICON.listen : gender(w.de)}</button>`).join('')}</div><div>${R.map((w, i) => `<button class="opt" data-act="r${i}">${ear ? `${gender(w.de)}${w.en ? `<small>${esc(w.en)}</small>` : ''}` : `<span>${w.emoji ? esc(w.emoji) + ' ' : ''}${esc(w.en)}</span>`}</button>`).join('')}</div></div>`, '', p);
    while (left) {
      const a = await press(); if (!alive(r)) return; const b = app.querySelector(`[data-act=${a}]`), w = (a[0] === 'l' ? L : R)[a.slice(1)];
      if (a[0] === 'l') play(w.a);
      if (!sel || sel.a[0] === a[0]) { sel?.b.classList.remove('sel'); if (sel?.a === a) sel = null; else { sel = { a, b, w }; b.classList.add('sel'); } continue; }
      const ok = sel.w === w; for (const y of [b, sel.b]) { y.classList.remove('sel'); if (ok) { y.classList.add('ok'); y.disabled = true; } else { y.classList.remove('bad'); y.offsetWidth; y.classList.add('bad'); } }
      if (ok) left--; else miss++; sel = null;
    }
    await sleep(250); if (!alive(r)) return; await verdict(true, { pts: 2, note: miss ? 'Geschafft!' : 'Fehlerfrei!' }); return alive(r) || undefined;
  },
  /* drag every word to its place, or tap the word and then the place. rows: [{ html, text, say, a, s }], text is the word that belongs there */
  async drag(r, p, { rows, top, help }) {
    const chips = shuffle(rows.map((x, i) => i)), free = new Set(rows.map((_, i) => i)); let sel = -1, miss = 0;
    screen(`<h2 class="ask">${top || 'Drag each word to its place'}</h2>${help ? `<p class="aid"><small>For help</small><span lang="de">${help.map(t => `<b>${esc(t)}</b>`).join(' ')}</span></p>` : ''}<div class="rows">${rows.map((x, i) => `<div class="drow">${x.html.replace(/___([.,!?]*)/, (_, m) => GLUE(`<button class="slot" data-act="s${i}" aria-label="Empty place ${i + 1}"></button>`, m))}</div>`).join('')}</div>`, `<div class="foot chipbar"><div class="tiles" lang="de">${chips.map(j => `<button class="chip" data-act="c${j}">${rows[j].say || esc(rows[j].text)}</button>`).join('')}</div></div>`, p);
    const pick = j => { sel = j; app.querySelectorAll('.chip').forEach(b => b.classList.toggle('sel', b.dataset.act === 'c' + j)); }; app.querySelectorAll('.chip').forEach(b => pull(b));
    while (free.size) {
      const a = await press(); if (!alive(r)) return; let j = sel, i;
      if (a[0] === 'c') { j = +a.slice(1); if (sel === j) pick(-1); else { pick(j); if (rows[j].wa) play(rows[j].wa, 1, rows[j].s); } continue; }
      if (a[0] === 'd') [j, i] = a.slice(1).split('.').map(Number); else i = +a.slice(1); if (!free.has(i)) continue; if (j < 0) { toast('Take a word from below first'); continue; }
      const slot = app.querySelector(`[data-act=s${i}]`), chip = app.querySelector(`[data-act=c${j}]`);
      if (rows[j].text === rows[i].text) { free.delete(i); slot.outerHTML = `<b class="fill">${rows[j].say || esc(rows[j].text)}</b>`; chip.disabled = true; chip.classList.add('gone'); pick(-1); play(rows[i].a, 1, rows[i].s); }
      else { miss++; slot.classList.remove('bad'); slot.offsetWidth; slot.classList.add('bad'); pick(-1); }
    }
    await sleep(500); if (!alive(r)) return; await verdict(true, { pts: 2, note: miss ? 'Geschafft!' : 'Fehlerfrei!' }); return alive(r) || undefined;
  },
  /* one word after the other goes into the basket of its little word: tap the basket or drag the word there. A wrong basket shows the rule.
     A basket with of (['der','das']) is for another little word, like ein: with help the word shows its article, and in the basket it says "ein Tisch" (w.ga).
     A basket with names (['der Tisch', …]) lists its words itself, like ist for one and sind for more than one; without help the English is hidden, so the end of the word decides. Four baskets (the seasons) stand two and two, each with a picture (pic) */
  async sort(r, p, { ws, rules, help, top }) {
    const of = x => x.of || [x.art], own = !!rules[0].names, goes = (x, w) => own ? x.names.includes(w.de) : of(x).includes(artOf(w.de)); let miss = 0; screen(`<h2 class="ask">${top || (help ? 'Which basket is it?' : 'The same again, without the rules')}</h2><div class="basks${{ 2: ' two', 4: ' four' }[rules.length] || ''}">${rules.map(x => `<button class="slot bask ${x.art}" data-act="s${x.art}"><span class="who">${x.pic ? `<img src="img/${x.pic}" alt="">` : (x.who || of(x).map(g => VOICE[g])).map(c => CH(c, 'face')).join('')}</span><b lang="de">${x.art}</b>${help ? `<small>${esc(x.name).replace(/-\w+/, '<span class="nb">$&</span>')}</small>` : ''}<span class="got" lang="de"></span></button>`).join('')}</div><p class="tipl" aria-live="polite">${help ? 'Tap the right basket, or drag the word into it.' : ''}</p>`, '<div class="foot chipbar"></div>', p);
    const tip = app.querySelector('.tipl'), bar = app.querySelector('.chipbar');
    for (const w of shuffle(ws)) {
      const x = rules.find(y => goes(y, w)), a = x.art, n = bare(w.de), to = app.querySelector(`[data-act=s${a}]`); bar.innerHTML = `<button class="chip card1" data-act="c0">${help && w.pic ? `<img src="img/${w.pic}" alt="">` : ''}<span><b lang="de">${(x.of || own) && help ? gender(w.de) : esc(n)}</b>${own && !help ? '' : `<small>${esc(w.en)}</small>`}</span></button>`; pull(bar.firstChild);
      for (; ;) {
        const g = await press(); if (!alive(r)) return; if (g[0] === 'c') { tip.textContent = 'Now tap its basket.'; continue; }
        const got = g[0] === 'd' ? g.split('.')[1] : g.slice(1), b = app.querySelector(`[data-act=s${got}]`); app.querySelectorAll('.bask').forEach(y => y.classList.remove('bad', 'look'));
        if (got === a) { to.querySelector('.got').insertAdjacentHTML('beforeend', `<i>${x.of ? `${a} ` : ''}${esc(n)}</i>`); tip.textContent = ''; play(w.ga || w.a, 1, owner(w)); break; }
        miss++; b.offsetWidth; b.classList.add('bad'); to.classList.add('look'); tip.innerHTML = own && artOf(w.de) === a ? `<b lang="de">${esc(n)}</b> goes with <b lang="de">${a}</b>: ${gender(w.de)}.` : own ? `${gender(w.de)}${x.pic ? ' is one of the' : ':'} ${esc(x.name)}, so it is <b lang="de">${a}</b>.` : x.of ? `It is ${gender(w.de)}, so it is <b lang="de">${a} ${esc(n)}</b>.` : `<b lang="de">${esc(n)}</b>: ${esc(x.short.replace(/^I/, 'i')).replace(/-\w+/, '<span class="nb">$&</span>').replace(/(\w+)\.$/, '<b lang="de">$1</b>.')}`;
      }
    }
    bar.innerHTML = ''; await sleep(900); if (!alive(r)) return; await verdict(true, { pts: 3, note: miss ? 'Geschafft!' : 'Fehlerfrei!' }); return alive(r) || undefined;
  },
  /* der, die or das */
  async article(r, p, { w }) {
    const a = artOf(w.de), who = VOICE[a], n = bare(w.de);
    screen(`<h2 class="ask">der, die or das?</h2>${face(w, 'mini')}<p class="big ctr" lang="de"><span class="gap">&nbsp;</span> ${esc(n)}</p><p class="soft ctr">${esc(w.en)}</p><div class="opts arts" lang="de">${['der', 'die', 'das'].map(x => `<button class="opt ${x}" data-act="${x}">${CH(VOICE[x], 'face')}<b>${x}</b></button>`).join('')}</div>`, '', p);
    const got = await press(); if (!alive(r)) return; paint(['der', 'die', 'das'].indexOf(a), ['der', 'die', 'das'].indexOf(got));
    await verdict(got === a, { right: gender(w.de), en: w.en, why: whyArt(w.de, w.many), a: w.a, who }); return alive(r) ? got === a : undefined;
  },
  /* put the letters together; with top: hear a name spelled and tap its letters, more: letters that do not belong to it */
  async letters(r, p, { w, top, more = [] }) {
    const word = top ? w.de.toUpperCase() : bare(w.de), L = [...word].map((c, i) => ({ c, i })).filter(x => x.c !== ' '), mix = shuffle([...L, ...more.map(c => ({ c }))]); let put = []; const who = owner(w);
    const draw = () => { $('.ans2').innerHTML = `${artOf(w.de) ? `<span class="art ${artOf(w.de)}">${artOf(w.de)}</span> ` : ''}${[...word].map((c, i) => { if (c === ' ') return ' '; const k = word.slice(0, i).replace(/ /g, '').length; return put[k] ? `<button data-act="u${k}">${put[k].c}</button>` : '<i></i>'; }).join('')}`; app.querySelectorAll('.lets button').forEach((b, i) => b.disabled = put.includes(mix[i])); };
    if (top) play(w.a, 1, who);
    screen(`${top ? `<h2 class="ask">${top}</h2><div class="stage">${CH(who, 'full')}${P(w.a, 1, 'xl', who)}</div>` : `<h2 class="ask">Spell “${esc(w.en)}”</h2>${face(w, 'mini')}`}<p class="ans2" lang="de"></p><div class="lets" lang="de">${mix.map((x, i) => `<button data-act="k${i}">${x.c}</button>`).join('')}</div>`, top ? '' : B('hint', 'Hear it', 'quiet'), p); draw();
    while (put.length < L.length) { const a = await press(); if (!alive(r)) return; if (a === 'hint') { play(w.a, .85, who); continue; } if (a[0] === 'u') put.splice(+a.slice(1), 1); else put.push(mix[a.slice(1)]); draw(); }
    const t = put.map(x => x.c).join(''), ok = t === word.replace(/ /g, ''); $('.ans2').classList.add(ok ? 'ok' : 'no');
    await verdict(ok, { right: gender(w.de), en: w.en, a: w.a, who, pts: 2, why: ok || !top ? '' : `You tapped ${esc([...t].join(', '))}.` }); return alive(r) ? ok : undefined;
  },
  /* type it from memory */
  async type(r, p, { w, k }) {
    const who = owner(w), fx = w.fix;
    screen(fx ? `<h2 class="ask">Repair this sentence</h2>${TELL('pieks', DE(fx.wrong, 'big'), 'think')}${INPUT('Write it correctly')}` : `<h2 class="ask">Write it in German</h2>${face(w, 'mini')}<p class="big ctr">${esc(w.en)}</p>${INPUT(artOf(w.de) ? 'Start with der, die or das' : undefined)}`, B('show', 'Check', 'go'), p); focusIn();
    await press(); if (!alive(r)) return; const t = $('#in').value.trim(), d = w.de.replace(/ \(.*\)$/, ''), a = artOf(d), ok = same(t, d) || (!!w.alts && same(t, ...w.alts)), noArt = !ok && a && same(t.replace(/^(der|die|das) /i, ''), d.slice(4));
    const umlaut = ok && norm(t) === norm(d) && t.toLowerCase() !== d.toLowerCase() && /[äöüß]/i.test(d) && !/[äöüß]/i.test(t);
    const g = await verdict(ok, { right: ok || !t || fx ? (fx ? G(d) : gender(d)) : gender(d), en: fx ? '' : w.en, why: (fx ? esc(fx.why) : noArt ? `The word is right. It is <b>${a}</b>. ${whyArt(d, w.many)}` : t && !ok ? `${wrote(t, d)} ${info(w)}` : umlaut ? /[äöü]/i.test(d) ? `${[...new Set(d.toLowerCase().match(/[äöü]/g))].map(c => `${norm(c)} for ${c}`).join(' and ')} is fine if your keyboard has no dots. The usual spelling is above.` : 'With ss it is right too. That is how people write it in Switzerland.' : info(w)), a: w.a, who, pts: 3, note: noArt ? 'Fast! Nur der Artikel' : t ? near(ok, t, d) : 'So heißt es' }, ok || !t ? '' : B('knew', 'I knew it, only a typing slip', 'quiet'));
    return alive(r) ? ok || g === 'knew' : undefined;
  },
  /* the word is missing in its sentence; choose or type */
  async gap(r, p, { w, pool, typed }) {
    const h = w.hit?.[0], parts = h && w.hit.length === 1 && cutAt(w.ex_de, h); if (!parts) return X.type(r, p, { w });
    const who = owner(w), q = `${G(parts[0])}${GLUE(GAP, parts[1])}`, top = `<h2 class="ask">Which word is missing?</h2>${TELL(who, `<p class="st big ${LONG(w.ex_de)}" lang="de">${q}</p><p class="soft">${esc(w.ex_en)}</p>`)}`; let ok, t;
    if (typed) { screen(top + INPUT('Missing word'), B('go', 'Check', 'go'), p); focusIn(); await press(); if (!alive(r)) return; t = $('#in').value.trim(); ok = same(t, h, w.ex_de) || same(t, bare(w.de)); }
    else { const l = shuffle([h, ...others(w, pool.filter(x => x.hit?.length === 1), x => x.hit[0], 3).map(x => x.hit[0])]); screen(top + opts(l.map(esc), 'two'), '', p); const g = +(await press()).slice(1); if (!alive(r)) return; t = l[g]; ok = t === h; paint(l.indexOf(h), g); }
    $('.gap').outerHTML = `<b class="fill">${esc(h)}</b>`; await verdict(ok, { right: gender(w.de), en: w.en, why: ok || !t ? '' : `Here it is <b lang="de">${esc(h)}</b>.`, tail: hint.note(w.ex_de, { w: h, de: w.de }), a: w.xa, who, pts: typed ? 3 : 2 }); return alive(r) ? ok : undefined;
  },
  /* word tiles in the right order. q: { de, en, alts, a, s } */
  /* put a row in order: tap the next one, or drag any of them to its place */
  async row(r, p, { set, help, top }) {
    const l = set.items, free = new Set(l.keys()); let miss = 0;
    screen(`<h2 class="ask">${top}</h2><ol class="setl play1${set.wide ? ' wide' : ''}">${l.map((x, i) => `<li class="slot" data-act="s${i}"><i lang="de">${help || set.num ? esc(x.short) : i + 1}</i><b lang="de"></b><small>${help ? esc(x.en) : ''}</small></li>`).join('')}</ol><p class="tipl" aria-live="polite">${set.ask || 'Tap the first one, then the next.'}</p>`, `<div class="foot chipbar"><div class="tiles" lang="de">${shuffle([...l.keys()]).map(j => `<button class="chip" data-act="c${j}">${esc(l[j].de)}</button>`).join('')}</div></div>`, p);
    const tip = app.querySelector('.tipl'), at = i => app.querySelector(`[data-act=s${i}]`); app.querySelectorAll('.chip').forEach(b => pull(b)); at(0).classList.add('now');
    while (free.size) {
      const a = await press(); if (!alive(r)) return; if (a[0] === 's') continue; const now = Math.min(...free), [j, i] = a[0] === 'd' ? a.slice(1).split('.').map(Number) : [+a.slice(1), now], c = app.querySelector(`[data-act=c${j}]`);
      c.classList.remove('bad'); if (i !== j) { miss++; c.offsetWidth; c.classList.add('bad'); tip.innerHTML = now ? `After <b lang="de">${esc(l[now - 1].de)}</b> comes <b lang="de">${esc(l[now].de)}</b>.` : set.first.replace(/\*(.+?)\*/g, '<b lang="de">$1</b>'); continue; }
      free.delete(j); const li = at(j); li.classList.add('full'); li.querySelector('b').textContent = l[j].de; li.querySelector('small').textContent = l[j].en; c.disabled = true; c.classList.add('gone'); tip.textContent = ''; play(l[j].a, 1, l[j].s);
      app.querySelector('.setl .now')?.classList.remove('now'); if (free.size) { const x = at(Math.min(...free)); x.classList.add('now'); x.scrollIntoView({ block: 'nearest' }); }
    }
    await sleep(900); if (!alive(r)) return; await verdict(true, { pts: 3, note: miss ? 'Geschafft!' : 'Fehlerfrei!' }); return alive(r) || undefined;
  },
  async order(r, p, { q, ear, extra = [] }) {
    const words = [...q.de.split(' '), ...extra], deal = () => { const m = shuffle(words.map((_, j) => j)); if (m.every((j, i) => words[j] === words[i])) m.push(m.shift()); return m; }; /* never handed out in the right order */ let put = [], mix = deal(); const who = q.s || 'pieks', tl = j => `<button data-act="t${j}" lang="de">${esc(words[j])}</button>`;
    if (ear) play(q.a, 1, who);
    screen(`<h2 class="ask">${ear ? 'Tap what you hear' : q.wrong ? 'Repair this sentence' : 'Put the words in order'}</h2>${ear ? `<div class="stage">${CH(who, 'full')}${P(q.a, 1, 'xl', who)}<button class="btn sm" data-play="${q.a}" data-rate=".7" data-who="${who}">Slowly</button></div>` : TELL(who, q.wrong ? DE(q.wrong, 'big ' + LONG(q.wrong)) : `<p class="big ${LONG(q.en)}">${esc(q.en)}</p>`)}<div class="tiles ans"></div><div class="tiles bank"></div>`, B('go', 'Check', 'go'), p);
    const draw = () => { $('.ans').innerHTML = put.map(tl).join(''); $('.bank').innerHTML = mix.map(j => put.includes(j) ? `<span class="used">${esc(words[j])}</span>` : tl(j)).join(''); app.querySelector('.foot .go').disabled = put.length < (extra.length ? 1 : words.length); };
    const body = app.querySelector('.body'); draw(); for (let n = 0; n < 20 && body.scrollHeight > body.clientHeight + 4; n++) { mix = deal(); draw(); } // an unlucky order needs one more line and hides the last tile on a small phone
    for (; ;) { draw(); const a = await press(); if (!alive(r)) return; if (a === 'go') break; const j = +a.slice(1); put = put.includes(j) ? put.filter(x => x !== j) : [...put, j]; }
    const t = put.map(j => words[j]).join(' '); return judge(r, q, t, 2, who);
  },
  /* translate by typing */
  async write(r, p, { q }) {
    const who = q.s || 'pieks'; screen(`<h2 class="ask">Write this in German</h2>${TELL(who, `<p class="big ${LONG(q.en)}">${esc(q.en)}</p>`)}${INPUT()}`, B('go', 'Check', 'go') + B('hint', 'Give me the words', 'quiet'), p); focusIn();
    const a = await press(); if (!alive(r)) return; if (a === 'hint') return X.order(r, p, { q }); return judge(r, q, $('#in').value.trim(), 3, who);
  },
  /* write what you hear */
  async hear(r, p, { q }) {
    const who = q.s || 'berta'; play(q.a, 1, who); screen(`<h2 class="ask">Write what you hear</h2><div class="stage">${CH(who, 'full')}${P(q.a, 1, 'xl', who)}<button class="btn sm" data-play="${q.a}" data-rate=".7" data-who="${who}">Slowly</button></div>${INPUT('Write the sentence')}`, B('go', 'Check', 'go'), p); if (fine) focusIn();
    await press(); if (!alive(r)) return; const t = $('#in').value.trim(), ok = same(t, q.de);
    await verdict(ok, { right: ok || !t ? G(q.de) : diff(t, q.de), en: q.en || '', why: ok || !t ? '' : `${wrote(t)} The underlined words are the ones to listen for.`, a: q.a, who, pts: 3 }); return alive(r) ? ok : undefined;
  },
  /* a missing piece with typed answer. q: { text, answer, en, a, why, pick } */
  async cloze(r, p, { q, n }) {
    if (n && q.help && !q.pick) q = { ...q, pick: q.help, ask: 'Once more: which one fits?' };
    const who = q.s || 'dachs', full = q.text.replace('___', q.answer), [x, y] = q.text.split('___'), one = !q.text.includes(' '), /* a gap inside one word: it stays on one line */ top = `<h2 class="ask">${q.ask || 'Fill the gap'}</h2>${TELL(who, `<p class="st big ${one ? 'mid2' : LONG(full)}" lang="de">${one ? `<span class="nb">${G(x)}${GAP}${G(y)}</span>` : G(x) + GLUE(GAP, y)}</p><p class="soft">${esc(q.en)}</p>`)}`; let t, ok;
    if (q.pick) { const l = q.keep ? q.pick : shuffle(q.pick); screen(top + opts(l.map(o => esc(o)), l.length > 4 || (l.length === 3 && l.every(o => o.length < 9)) ? 'three' : l.length === 3 ? '' : 'two'), '', p); const g = +(await press()).slice(1); if (!alive(r)) return; t = l[g]; ok = t === q.answer; paint(l.indexOf(q.answer), g); }
    else { screen(top + INPUT(q.answer.includes(' ') ? `The ${q.answer.split(' ').length} missing words` : 'Missing word'), B('go', 'Check', 'go') + (q.help ? B('hint', 'Show me choices', 'quiet') : ''), p); focusIn(); const g = await press(); if (!alive(r)) return; if (g === 'hint') return X.cloze(r, p, { q: { ...q, pick: q.help } }); t = $('#in').value.trim(); ok = same(t, q.answer, full, ...(q.alts || [])); }
    $('.gap').outerHTML = `<b class="fill">${esc(q.answer)}</b>`; const ask = !ok && t && !q.why, a = await verdict(ok, { right: `<span lang="de">${esc(full)}</span>`, why: `${ok || !t || q.pick ? '' : `${wrote(t, q.answer)} `}${q.why || ''}`, a: q.a, who, pts: 2, note: q.pick ? '' : near(ok, t, q.answer) }, ask ? WHYBTN : ''); if (!alive(r)) return;
    if (a !== 'why') return ok; const fineToo = await whyMine(r, { en: `${q.en} Fill the gap: ${q.text}`, de: full }, q.text.replace('___', t)); return alive(r) ? ok || fineToo : undefined;
  },
  /* a question with answers, first one is right. q: { q, a, de }, da: English question with German answers, pic: a picture above it */
  async quiz(r, p, { q }) {
    const l = shuffle(q.a), good = l.indexOf(q.a[0]), de = q.de || q.da ? 'de' : 'en', hole = h => h.replace(/___([.,!?]*)/, (_, m) => GLUE(GAP, m)); screen(`<h2 class="ask${q.da ? ' qs' : ''}">${q.top || 'What happened?'}</h2>${q.pic ? `<img class="pic qp" src="img/${q.pic}" alt="">` : ''}${q.s ? TELL(q.s, q.de ? hole(DE(q.q, 'big', 'p')) : `<p class="big">${esc(q.q)}</p>`, 'think', q.full ? 'gapq' : '') : q.de ? DE(q.q, 'big', 'p') : `<p class="big">${esc(q.q)}</p>`}${q.strip ? STRIP(q.strip) : ''}${opts(l.map(t => q.de || q.da ? `<span>${G(t)}</span>` : `<span>${esc(t)}</span>`), '', de)}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got); if (q.full && $('.gap')) $('.gap').outerHTML = `<b class="fill">${esc(q.q.startsWith('___') ? q.a[0][0].toUpperCase() + q.a[0].slice(1) : q.a[0])}</b>`; await verdict(got === good, { right: `<span lang="${de}">${esc(q.full || q.a[0])}</span>`, en: (q.full || q.da) && q.en, a: q.xa, who: q.s, why: `${got !== good && q.mean?.[l[got]] ? `You chose <b lang="de">${esc(l[got])}</b>${q.mean[l[got]] === l[got] ? '' : `: ${esc(q.mean[l[got]])}`}. ` : ''}${esc(q.why || '')}` }); return alive(r) ? got === good : undefined;
  },
  /* repeat a sentence aloud. q: { de, en, a, s, top } */
  async say(r, p, { q }) {
    let blob, url, note = '', look = 0; const who = q.s || 'wanda'; play(q.a, 1, who);
    for (; ;) {
      const on = !!mic.now;
      screen(`<h2 class="ask">${q.top || 'Say it'}</h2>${TELL(who, `${DE(q.de, 'big ' + LONG(q.de), 'p')}<p class="soft">${esc(q.en || '')}</p>`, on ? 'listen' : 'idle')}<div class="stage">${P(q.a, 1, '', who)}<button class="play xl rec ${on ? 'on' : ''}" data-act="rec" aria-label="${on ? 'Stop recording' : 'Record yourself'}">${on ? ICON.stop : ICON.mic}</button>${url && !on ? `<button class="play" data-act="mine" aria-label="Hear myself">${ICON.listen}</button>` : '<span class="play ghost"></span>'}</div><p class="soft ctr">${on ? 'Recording. Tap the square when you finish.' : url ? 'Left is the original, right is you.' : 'Listen, then tap the microphone and copy the melody. Quiet is fine.'}</p><div id="heard" aria-live="polite">${note}</div>`, B('go', 'Next', 'go') + (blob && !on && look !== 2 ? stt.on() ? look ? B('tip', 'Give me a tip on the sound') : '' : B('get', 'Check if I was understood') : ''), p); if (note) $('.body').scrollTop = 1e6;
      if (blob && !on && !look && stt.on()) { const b = blob; look = 1; $('#heard').innerHTML = '<p class="soft ctr">Checking what you said ...</p>'; heard(b).then(t => { const c = compare(q.de, t); if (c.level === 'clear') actor()?.mood('cheer', 2500); note = HEARD(c, t); }, () => { note = '<div class="box no"><p><b>I could not check this one.</b> Play yourself back and compare with the original.</p></div>'; }).then(() => { if (alive(r) && blob === b && !mic.now) send('again'); }); }
      const a = await press(); if (!alive(r)) return;
      if (a === 'go') { if (mic.now) await mic.now.stop(); if (blob) score(2); return true; }
      if (a === 'rec') { audio.el.pause(); try { if (mic.now) { blob = await mic.now.stop(); url = URL.createObjectURL(blob); note = ''; look = 0; } else { note = ''; await recStart(); } } catch { note = '<div class="box no"><p><b>The microphone is blocked.</b> Allow it in the browser settings for this page, or do this step later.</p></div>'; } }
      if (a === 'mine') new Audio(url).play();
      if (a === 'get') { if (!await stt.get(r, p)) { if (!alive(r)) return; note = '<p class="soft ctr">The checker is not on this device yet. You can go on without it.</p>'; } }
      if (a === 'tip') { const c = app.querySelector('[data-act=tip]'); c.disabled = true; look = 2; c.textContent = 'Listening closely, up to 40 seconds'; const j = await Promise.race([listen(blob, q.de).catch(() => null), press().then(x => ({ x }))]); if (!alive(r)) return; if (j?.x === 'go') { score(2); return true; } note += j?.x ? '' : j ? `<div class="box"><p>${esc(j.tip || 'Nothing to improve here. It sounds clear.')}</p></div>` : '<div class="box no"><p><b>No tip this time.</b> The AI did not answer.</p></div>'; }
      if (!alive(r)) return;
    }
  }
};
/* a whole sentence: right, or show the differences and offer an explanation */
async function judge(r, q, t, pts, who) {
  const ok = same(t, q.de, ...(q.alts || [])), mine = ok && !same(t, q.de) && q.alts.find(x => same(t, x)), alts = (mine ? `Yours is right too: <span lang="de">${esc(mine)}</span>` : q.alts?.length ? `Also fine: <span lang="de">${q.alts.map(esc).join(' / ')}</span>` : '') + (q.altnote ? ` ${esc(q.altnote)}` : '');
  let a = await verdict(ok, { right: ok || !t ? G(q.de) : diff(t, q.de), en: q.en, why: ok || !t ? alts : `${wrote(t, q.de)} ${q.why || alts}`, a: q.a, who, pts, note: t ? near(ok, t, q.de) : 'So heißt es' }, ok || !t || q.why ? '' : WHYBTN); if (!alive(r)) return;
  if (a !== 'why') return ok; const fineToo = await whyMine(r, q, t); return alive(r) ? ok || fineToo : undefined;
}
const WHYBTN = B('why', 'Why is mine wrong?', 'quiet');
async function whyMine(r, q, t) {
  const o = app.querySelector('.foot .why'); app.querySelector('[data-act=why]').remove(); o.textContent = 'Looking at your sentence ...'; press.w = press(); let m, fineToo;
  try { const j = await ask('You help a German learner. Only point out real mistakes. Ignore punctuation and missing umlauts. Reply with JSON only: {"alsoCorrect":true|false,"why":"at most 2 short, plain English sentences"}', `Task: ${q.en}\nExpected: ${q.de}\nLearner wrote: ${t}`); fineToo = j.alsoCorrect; m = fineToo ? `Yours is fine too. ${j.why}` : j.why; } catch { m = 'The AI did not answer. Compare the underlined words.'; }
  if (alive(r) && o.isConnected) o.textContent = m; await press.w; return !!fineToo;
}

/* ---------- a word climbs: recognise, spell, use, write from memory ---------- */
const spell = w => { const b = bare(w.de); return b.length >= 3 && b.length <= 12 && !/[^A-Za-zÄÖÜäöüß]/.test(b); };
export function task(w, k, pool, last = '') {
  const m = met(k); if (w.fix) return m >= 5 ? { t: 'type', w, k } : m % 2 || w.de.split(' ').length < 3 ? { t: 'quiz', k, q: { top: 'Which one is right?', q: '', a: [w.fix.right, w.fix.wrong], de: 1, why: w.fix.why } } : { t: 'order', k, q: { de: w.de, en: '', wrong: w.fix.wrong } };
  const big = pool.length > 3, h = w.hit?.length === 1, n = w.ex_de?.split(' ').length, art = m > 1 && artOf(w.de) && 'article', gap = big && h && pool.filter(x => x.hit?.length === 1).length > 3 && 'gap', b = S.cards[k]?.b || 0;
  const c = canWrite(k, w.de) ? ['type', h && 'gapt', spell(w) && b < 4 && 'letters'] : m < 5 ? ['choose', big && 'pick', art] : m < 8 ? [big && 'pick', gap, art] : [spell(w) && 'letters', gap, art, n > 2 && n < 9 && 'exo'];
  const l = c.filter(Boolean), t = one(l.length > 1 ? l.filter(x => x !== last) : l) || 'choose'; if (t === 'exo') return { t: 'order', k, q: { de: w.ex_de, en: w.ex_en, a: w.xa, s: owner(w) } }; return t === 'gapt' ? { t: 'gap', typed: true, w, k, pool } : { t, w, k, pool };
}
/* several words on one screen. ws: [{ w, k }] */
/* what was taught, small and in sight, while it is still new */
const STRIP = l => `<p class="strip" lang="de">${l.map(t => `<i>${esc(t)}</i>`).join('')}</p>`;
export const pairs = (ws, ear, top) => ({ t: 'match', ear: ear && ws.every(x => x.w.a), top, ws: ws.slice(0, 5).map(x => x.w), ks: ws.slice(0, 5).map(x => x.k) });
export const drags = (ws, sentences) => {
  const l = ws.slice(0, 5), s = sentences && l.filter(x => x.w.hit?.length === 1 && x.w.ex_de.length < 48 && cutAt(x.w.ex_de, x.w.hit[0])); const G2 = t => esc(t);
  if (s?.length > 2) return { t: 'drag', top: 'Drag the words into the sentences', ks: s.map(x => x.k), rows: s.map(({ w }) => { const [a, b] = cutAt(w.ex_de, w.hit[0]); return { html: `<p lang="de">${G2(a)}___${G2(b)}<small lang="en">${esc(w.ex_en)}</small></p>`, text: w.hit[0], a: w.xa, wa: w.a, s: owner(w) }; }) };
  return { t: 'drag', ks: l.map(x => x.k), rows: l.map(({ w }) => ({ html: `${face(w, 'mini')}<p class="en1">${esc(w.en)}</p>___`, text: w.de, say: gender(w.de), a: w.a, wa: w.a, s: owner(w) })) };
};
/* gap sentences of a pattern as one drag screen */
export const dragGaps = (qs, help, top) => ({ t: 'drag', help, top: top || 'Drag the words into the sentences', rows: qs.map(q => { const [a, b] = q.text.split('___'); return { html: `<p lang="de">${esc(a)}___${esc(b)}<small lang="en">${esc(q.en)}</small></p>`, text: q.answer, a: q.a, s: q.s, de: q.text.replace('___', q.answer) }; }) });
/* learned words that were met least, for a warm-up and for the games */
export async function weakest(n, not = '') { const ks = shuffle(cards().map(([k]) => k).filter(k => k[0] === 'w' && !(not && k.startsWith(`w:${not}.`)))).sort((a, b) => met(a) - met(b)).slice(0, n), o = []; for (const k of ks) try { const w = await cardOf(k); if (w?.en && !o.some(x => norm(x.w.en) === norm(w.en) || x.w.de === w.de)) o.push({ w, k }); } catch { } return o; }
/* a sentence to write when all its words are old friends, else tiles */
export const line = q => ready(q.de) ? { t: 'write', q } : { t: 'order', q };
export const byEar = (q, all) => { if (ready(q.de)) return { t: 'hear', q }; const has = norm(q.de).split(' '), ex = [...new Set(shuffle(all).filter(x => x !== q).flatMap(x => x.de.replace(/[.,!?…“„"]/g, '').split(' ')).filter(w => w && !has.includes(norm(w))))]; return { t: 'order', ear: 1, q, extra: ex.slice(0, 2) }; };
const HEARD = (c, t) => `<div class="box ${c.level === 'clear' ? 'ok' : 'no'}"><p><b>${{ clear: 'Clear. You were understood.', almost: 'Almost there.', again: 'Try it once more.', none: 'I heard nothing.' }[c.level]}</b> ${c.level === 'none' ? 'Come a little closer to the microphone.' : c.level === 'clear' ? '' : 'The underlined words were not clear yet.'}</p>${c.level === 'none' ? '' : `<p class="big mid2" lang="de">${c.words.map(x => x.ok ? esc(x.w) : `<mark>${esc(x.w)}</mark>`).join(' ')}</p>${c.level === 'clear' ? '' : `<p class="soft">Understood as: <span lang="de">${esc(t)}</span></p>`}`}</div>`;
/* drag with a finger or the mouse; a short tap stays a tap */
function pull(b) {
  let x0, y0, g = null; const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY - 14) || document.elementFromPoint(e.clientX, e.clientY); return el?.closest('.slot') || el?.closest('.drow')?.querySelector('.slot'); };
  const end = e => { if (!g) return; const s = e.type === 'pointerup' && at(e); g.remove(); g = null; b.classList.remove('up'); app.querySelectorAll('.slot.over').forEach(s => s.classList.remove('over')); b.dataset.moved = 1; setTimeout(() => delete b.dataset.moved, 60); if (s) send(`d${b.dataset.act.slice(1)}.${s.dataset.act.slice(1)}`); };
  b.addEventListener('pointerdown', e => { if (b.disabled) return; x0 = e.clientX; y0 = e.clientY; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => { if (x0 === undefined || !b.hasPointerCapture(e.pointerId)) return; if (!g) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 8) return; g = b.cloneNode(true); g.className = 'chip fly'; g.style.width = b.offsetWidth + 'px'; delete g.dataset.act; document.body.append(g); b.classList.add('up'); } g.style.transform = `translate(${e.clientX - b.offsetWidth / 2}px,${e.clientY - b.offsetHeight / 2 - 14}px)`; const s = at(e); app.querySelectorAll('.slot').forEach(y => y.classList.toggle('over', y === s)); });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, end); b.addEventListener('click', e => { if (b.dataset.moved) e.stopPropagation(); });
}
/* every exercise is a meeting with all words in it */
function count(x) { const own = x.ks || (x.k ? [x.k] : []); own.forEach(k => meet(k, k[0] === 'w')); seenIn(x.w && !x.w.fix && /meet|gap/.test(x.t) ? x.w.ex_de : x.q?.de && x.q.de !== 1 && !x.q.a?.map ? x.q.de : x.q?.text ? x.q.text.replace('___', x.q.answer) : x.rows?.some(y => y.de) ? x.rows.map(y => y.de).join(' ') : '', own); }
/* items: [{ t, k?, ...data }]. Wrong ones come back at the end until they are right (at most twice) */
export async function session(r, items, { from = 0, all = 0, graded = true, onAnswer } = {}) {
  const q = items.map(x => ({ ...x, n: 0 })), N = () => Math.max(all, from + q.length); let i = 0, good = 0;
  while (i < q.length) {
    const x = q[i], ok = await X[x.t](r, [from + i, N()], x); if (!alive(r) || ok === undefined) return;
    count(x); if (x.t === 'meet') save(); else { if (graded && x.k && !x.n) grade(x.k, ok); if (!x.n) { onAnswer?.(x, ok); if (ok) good++; } if (!ok && x.n < 2 && x.again !== false) q.splice(Math.min(i + 4, q.length), 0, { ...x, n: x.n + 1 }); }
    i++;
  }
  save(); return { good, n: items.filter(x => x.t !== 'meet').length };
}
/* cards that are due, each with an exercise that fits how well it sits */
export async function review(r, n = 20) {
  const ks = due().slice(0, n), ws = []; for (const k of ks) { try { const w = await cardOf(k); if (!w) grade(k, true); else if (w.fix || !ws.some(x => !x[0].fix && norm(x[0].de) === norm(w.de))) ws.push([w, k]); /* a word of two units: once per round */ } catch { } } if (!alive(r)) return;
  const pool = ws.map(x => x[0]).filter(w => !w.fix && w.en); if (pool.length < 8) for (const [, k] of ws) { const u = /^w:([^.]+)/.exec(k)?.[1]; if (u) { pool.push(...(await load(u)).words.filter((w, i) => S.cards[keyOf(w, `w:${u}.${i}`)])); break; } } if (pool.length < 8) pool.push(...(await weakest(8)).map(x => x.w)); if (!alive(r)) return; // wrong answers are only words that were taught
  let last = ''; const it = [], easy = ws.filter(([w, k]) => met(k) < 12 && w.en && !w.fix).map(([w, k]) => ({ w, k }));
  for (const [w, k] of ws) { const x = task(w, k, pool, last); last = x.t; it.push(x); }
  if (easy.length > 2) it.unshift(pairs(easy)); if (easy.length > 7) it.splice(it.length >> 1, 0, pairs(easy.slice(5))); if (easy.length > 4) it.push(drags(shuffle(easy), 1));
  return it.length ? session(r, it) : { good: 0, n: 0 };
}
