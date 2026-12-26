// Exercises and the session runner. Every exercise returns true, false, or undefined when the learner left.
import { $, S, api, ask, artOf, audio, bare, cardOf, diff, due, esc, grade, listen, load, mic, norm, one, play, recStart, same, save, score, shuffle, sleep, toast } from './core.js';
import { ICON } from './icons.js';
import { alive, app, B, CH, DE, actor, face, fine, focusIn, G, gender, INPUT, KEYS, LINE, lookup, P, press, screen, TELL, verdict } from './ui.js';

export const VOICE = { der: 'dachs', die: 'berta', das: 'murmel' }; // each gender has its own voice and colour
export const owner = w => w.s || VOICE[artOf(w.de)] || 'pieks';
const LONG = t => t.length > 42 ? 'mid2' : '';

/* ---------- why is it der, die or das: endings that really help ---------- */
// [ending, article, text, strong: worth naming when a word breaks the rule]
const RULE = [
  [/(ung|heit|keit|schaft|tät|ion|ik)$/, 'die', 'always die', 1], [/(chen|lein)$/, 'das', 'always das, small things are das', 1], [/(ling|ismus)$/, 'der', 'always der', 1], [/(ment|tum)$/, 'das', 'almost always das', 1],
  [/(ur|ei|enz|anz|ie)$/, 'die', 'usually die'], [/(um|ma|o)$/, 'das', 'usually das'], [/(ist|ant|ent|or|ig|ich)$/, 'der', 'usually der'], [/^(Ge)/, 'das', 'words that start with Ge- are often das'], [/(e)$/, 'die', 'die in about 9 of 10 words', 1], [/(er)$/, 'der', 'often der, and always for men who do a job']];
const NATURE = /^(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Frühling|Sommer|Herbst|Winter|Regen|Schnee|Wind|Sturm|Nebel|Hagel|Frost)$/;
export function whyArt(de) {
  const a = artOf(de), w = bare(de); if (!a) return ''; if (NATURE.test(w) && a === 'der') return 'Days, months, seasons and weather are der.';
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
    screen(`<div class="meet">${face(w)}<div class="row one">${P(w.a, 1, '', who)}<span class="big">${gender(w.de)}</span></div><p class="en2">${esc(w.en)}${w.pl ? `<span class="soft"> plural ${esc(w.pl)}</span>` : ''}</p>${w.forms ? `<div class="row one forms">${P(w.fa, 1, 'sm', who)}${DE(w.forms)}</div>` : ''}${w.note ? `<p class="why">${esc(w.note)}</p>` : ''}</div>${TELL(who, LINE({ a: w.xa, de: w.ex_de, en: w.ex_en, s: who }))}`, B('go', 'Next', 'go'), p);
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
  async ear(r, p, { w, pool }) {
    const l = shuffle([w, ...others(w, pool, x => x.de, 3)]), good = l.indexOf(w), who = owner(w); play(w.a, 1, who);
    screen(`<h2 class="ask">What do you hear?</h2><div class="stage">${CH(who, 'full')}${P(w.a, 1, 'xl', who)}</div>${opts(l.map(x => gender(x.de)), 'two')}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got);
    await verdict(got === good, { right: gender(w.de), en: w.en, a: w.a, who }); return alive(r) ? got === good : undefined;
  },
  /* five pairs */
  async match(r, p, { ws }) {
    const L = shuffle(ws), R = shuffle(ws); let sel = null, left = ws.length, miss = 0;
    screen(`<h2 class="ask">Find the pairs</h2><div class="pairs"><div>${L.map((w, i) => `<button class="opt" data-act="l${i}">${gender(w.de)}</button>`).join('')}</div><div>${R.map((w, i) => `<button class="opt" data-act="r${i}"><span>${w.emoji ? esc(w.emoji) + ' ' : ''}${esc(w.en)}</span></button>`).join('')}</div></div>`, '', p);
    while (left) {
      const a = await press(); if (!alive(r)) return; const b = app.querySelector(`[data-act=${a}]`), w = (a[0] === 'l' ? L : R)[a.slice(1)];
      if (a[0] === 'l') play(w.a);
      if (!sel || sel.a[0] === a[0]) { sel?.b.classList.remove('sel'); if (sel?.a === a) sel = null; else { sel = { a, b, w }; b.classList.add('sel'); } continue; }
      const ok = sel.w === w; for (const y of [b, sel.b]) { y.classList.remove('sel'); if (ok) { y.classList.add('ok'); y.disabled = true; } else { y.classList.remove('bad'); y.offsetWidth; y.classList.add('bad'); } }
      if (ok) { left--; if (a[0] === 'r') play(w.a); } else miss++; sel = null;
    }
    await sleep(250); if (!alive(r)) return; await verdict(true, { pts: 2, note: miss ? 'Geschafft!' : 'Fehlerfrei!' }); return alive(r) || undefined;
  },
  /* der, die or das */
  async article(r, p, { w }) {
    const a = artOf(w.de), who = VOICE[a], n = bare(w.de);
    screen(`<h2 class="ask">der, die or das?</h2>${face(w, 'mini')}<p class="big ctr" lang="de"><span class="gap">&nbsp;</span> ${esc(n)}</p><p class="soft ctr">${esc(w.en)}</p><div class="opts arts" lang="de">${['der', 'die', 'das'].map(x => `<button class="opt ${x}" data-act="${x}">${CH(VOICE[x], 'face')}<b>${x}</b></button>`).join('')}</div>`, '', p);
    const got = await press(); if (!alive(r)) return; paint(['der', 'die', 'das'].indexOf(a), ['der', 'die', 'das'].indexOf(got));
    await verdict(got === a, { right: gender(w.de), en: w.en, why: whyArt(w.de), a: w.a, who }); return alive(r) ? got === a : undefined;
  },
  /* put the letters together */
  async letters(r, p, { w }) {
    const word = bare(w.de), L = [...word].map((c, i) => ({ c, i })).filter(x => x.c !== ' '), mix = shuffle(L); let put = []; const who = owner(w);
    const draw = () => { $('.ans2').innerHTML = `${artOf(w.de) ? `<span class="art ${artOf(w.de)}">${artOf(w.de)}</span> ` : ''}${[...word].map((c, i) => { if (c === ' ') return ' '; const k = word.slice(0, i).replace(/ /g, '').length; return put[k] ? `<button data-act="u${k}">${put[k].c}</button>` : '<i></i>'; }).join('')}`; app.querySelectorAll('.lets button').forEach((b, i) => b.disabled = put.includes(mix[i])); };
    screen(`<h2 class="ask">Spell “${esc(w.en)}”</h2>${face(w, 'mini')}<p class="ans2" lang="de"></p><div class="lets" lang="de">${mix.map((x, i) => `<button data-act="k${i}">${x.c}</button>`).join('')}</div>`, B('hint', 'Hear it', 'quiet'), p); draw();
    while (put.length < L.length) { const a = await press(); if (!alive(r)) return; if (a === 'hint') { play(w.a, .85, who); continue; } if (a[0] === 'u') put.splice(+a.slice(1), 1); else put.push(mix[a.slice(1)]); draw(); }
    const t = put.map(x => x.c).join(''), ok = t === word.replace(/ /g, ''); $('.ans2').classList.add(ok ? 'ok' : 'no');
    await verdict(ok, { right: gender(w.de), en: w.en, a: w.a, who, pts: 2 }); return alive(r) ? ok : undefined;
  },
  /* type it from memory */
  async type(r, p, { w, k }) {
    const who = owner(w), fx = w.fix;
    screen(fx ? `<h2 class="ask">Repair this sentence</h2>${TELL('pieks', DE(fx.wrong, 'big'), 'think')}${INPUT('Write it correctly')}` : `<h2 class="ask">Write it in German</h2>${face(w, 'mini')}<p class="big ctr">${esc(w.en)}</p>${INPUT()}`, B('show', 'Check', 'go'), p); focusIn();
    await press(); if (!alive(r)) return; const t = $('#in').value.trim(), d = w.de.replace(/ \(.*\)$/, ''), a = artOf(d), ok = same(t, d) || (!!w.alts && same(t, ...w.alts)), noArt = !ok && a && same(t.replace(/^(der|die|das) /i, ''), d.slice(4));
    const umlaut = ok && norm(t) === norm(d) && t.toLowerCase() !== d.toLowerCase() && /[äöüß]/i.test(d) && !/[äöüß]/i.test(t);
    const g = await verdict(ok, { right: ok || !t || fx ? (fx ? G(d) : gender(d)) : gender(d), en: fx ? '' : w.en, why: (fx ? esc(fx.why) : noArt ? `The word is right. It is <b>${a}</b>. ${whyArt(d)}` : t && !ok ? `You wrote: “${esc(t)}”. ${info(w)}` : umlaut ? 'Watch the dots: the spelling is above.' : info(w)), a: w.a, who, pts: 3, note: noArt ? 'Fast! Nur der Artikel' : t ? '' : 'So heißt es' }, ok || !t ? '' : B('knew', 'I knew it, only a typing slip', 'quiet'));
    return alive(r) ? ok || g === 'knew' : undefined;
  },
  /* the word is missing in its sentence; choose or type */
  async gap(r, p, { w, pool, typed }) {
    const h = w.hit?.[0], parts = h && w.hit.length === 1 && cutAt(w.ex_de, h); if (!parts) return X.type(r, p, { w });
    const who = owner(w), q = `${G(parts[0])}<span class="gap">&nbsp;</span>${G(parts[1])}`, top = `<h2 class="ask">Which word is missing?</h2>${TELL(who, `<p class="st big ${LONG(w.ex_de)}" lang="de">${q}</p><p class="soft">${esc(w.ex_en)}</p>`)}`; let ok, t;
    if (typed) { screen(top + INPUT('Missing word'), B('go', 'Check', 'go'), p); focusIn(); await press(); if (!alive(r)) return; t = $('#in').value.trim(); ok = same(t, h, w.ex_de) || same(t, bare(w.de)); }
    else { const l = shuffle([h, ...others(w, pool.filter(x => x.hit?.length === 1), x => x.hit[0], 3).map(x => x.hit[0])]); screen(top + opts(l.map(esc), 'two'), '', p); const g = +(await press()).slice(1); if (!alive(r)) return; t = l[g]; ok = t === h; paint(l.indexOf(h), g); }
    $('.gap').outerHTML = `<b class="fill">${esc(h)}</b>`; await verdict(ok, { right: gender(w.de), en: w.en, why: ok || !t ? '' : `Here it is <b lang="de">${esc(h)}</b>.`, a: w.xa, who, pts: typed ? 3 : 2 }); return alive(r) ? ok : undefined;
  },
  /* word tiles in the right order. q: { de, en, alts, a, s } */
  async order(r, p, { q }) {
    const words = q.de.split(' '), mix = shuffle(words.map((_, j) => j)); let put = []; const who = q.s || 'pieks', tl = j => `<button data-act="t${j}" lang="de">${esc(words[j])}</button>`;
    screen(`<h2 class="ask">Put the words in order</h2>${TELL(who, `<p class="big ${LONG(q.en)}">${esc(q.en)}</p>`)}<div class="tiles ans"></div><div class="tiles bank"></div>`, B('go', 'Check', 'go'), p);
    const draw = () => { $('.ans').innerHTML = put.map(tl).join(''); $('.bank').innerHTML = mix.map(j => put.includes(j) ? `<span class="used">${esc(words[j])}</span>` : tl(j)).join(''); app.querySelector('.foot .go').disabled = put.length < words.length; };
    for (; ;) { draw(); const a = await press(); if (!alive(r)) return; if (a === 'go') break; const j = +a.slice(1); put = put.includes(j) ? put.filter(x => x !== j) : [...put, j]; }
    const t = put.map(j => words[j]).join(' '); return judge(r, q, t, 2, who);
  },
  /* translate by typing */
  async write(r, p, { q }) {
    const who = q.s || 'pieks'; screen(`<h2 class="ask">Say this in German</h2>${TELL(who, `<p class="big ${LONG(q.en)}">${esc(q.en)}</p>`)}${INPUT()}`, B('go', 'Check', 'go') + B('hint', 'Give me the words', 'quiet'), p); focusIn();
    const a = await press(); if (!alive(r)) return; if (a === 'hint') return X.order(r, p, { q }); return judge(r, q, $('#in').value.trim(), 3, who);
  },
  /* write what you hear */
  async hear(r, p, { q }) {
    const who = q.s || 'berta'; play(q.a, 1, who); screen(`<h2 class="ask">Write what you hear</h2><div class="stage">${CH(who, 'full')}${P(q.a, 1, 'xl', who)}<button class="btn sm" data-play="${q.a}" data-rate=".7" data-who="${who}">Slowly</button></div>${INPUT('Write the sentence')}`, B('go', 'Check', 'go'), p); if (fine) focusIn();
    await press(); if (!alive(r)) return; const t = $('#in').value.trim(), ok = same(t, q.de);
    await verdict(ok, { right: ok || !t ? G(q.de) : diff(t, q.de), en: q.en || '', why: ok || !t ? '' : `You wrote: “${esc(t)}”. The underlined words are the ones to listen for.`, a: q.a, who, pts: 3 }); return alive(r) ? ok : undefined;
  },
  /* a missing piece with typed answer. q: { text, answer, en, a, why, pick } */
  async cloze(r, p, { q, n }) {
    if (n && q.help && !q.pick) q = { ...q, pick: q.help, ask: 'Once more: which one fits?' };
    const who = q.s || 'dachs', full = q.text.replace('___', q.answer), [x, y] = q.text.split('___'), top = `<h2 class="ask">${q.ask || 'Fill the gap'}</h2>${TELL(who, `<p class="st big ${LONG(full)}" lang="de">${G(x)}<span class="gap">&nbsp;</span>${G(y)}</p><p class="soft">${esc(q.en)}</p>`)}`; let t, ok;
    if (q.pick) { const l = q.keep ? q.pick : shuffle(q.pick); screen(top + opts(l.map(o => esc(o)), l.length > 4 || (l.length === 3 && l.every(o => o.length < 9)) ? 'three' : l.length === 3 ? '' : 'two'), '', p); const g = +(await press()).slice(1); if (!alive(r)) return; t = l[g]; ok = t === q.answer; paint(l.indexOf(q.answer), g); }
    else { screen(top + INPUT('Missing word'), B('go', 'Check', 'go') + (q.help ? B('hint', 'Show me choices', 'quiet') : ''), p); focusIn(); const g = await press(); if (!alive(r)) return; if (g === 'hint') return X.cloze(r, p, { q: { ...q, pick: q.help } }); t = $('#in').value.trim(); ok = same(t, q.answer, full, ...(q.alts || [])); }
    $('.gap').outerHTML = `<b class="fill">${esc(q.answer)}</b>`; const ask = !ok && t && !q.why, a = await verdict(ok, { right: `<span lang="de">${esc(full)}</span>`, why: `${ok || !t || q.pick ? '' : `You wrote: “${esc(t)}”. `}${q.why || ''}`, a: q.a, who, pts: 2 }, ask ? WHYBTN : ''); if (!alive(r)) return;
    if (a !== 'why') return ok; const fineToo = await whyMine(r, { en: `${q.en} Fill the gap: ${q.text}`, de: full }, q.text.replace('___', t)); return alive(r) ? ok || fineToo : undefined;
  },
  /* a question with answers, first one is right. q: { q, a, de } */
  async quiz(r, p, { q }) {
    const l = shuffle(q.a), good = l.indexOf(q.a[0]), de = q.de ? 'de' : 'en'; screen(`<h2 class="ask">${q.top || 'What happened?'}</h2>${q.s ? TELL(q.s, q.de ? DE(q.q, 'big', 'p') : `<p class="big">${esc(q.q)}</p>`, 'think') : q.de ? DE(q.q, 'big', 'p') : `<p class="big">${esc(q.q)}</p>`}${opts(l.map(t => q.de ? `<span>${G(t)}</span>` : `<span>${esc(t)}</span>`), '', de)}`, '', p);
    const got = +(await press()).slice(1); if (!alive(r)) return; paint(good, got); await verdict(got === good, { right: `<span lang="${de}">${esc(q.a[0])}</span>`, why: esc(q.why || '') }); return alive(r) ? got === good : undefined;
  },
  /* repeat a sentence aloud. q: { de, en, a, s, top } */
  async say(r, p, { q }) {
    let blob, url, note = ''; const who = q.s || 'wanda'; play(q.a, 1, who);
    for (; ;) {
      const on = !!mic.now;
      screen(`<h2 class="ask">${q.top || 'Say it'}</h2>${TELL(who, `${DE(q.de, 'big ' + LONG(q.de), 'p')}<p class="soft">${esc(q.en || '')}</p>`, on ? 'listen' : 'idle')}<div class="stage">${P(q.a, 1, '', who)}<button class="play xl rec ${on ? 'on' : ''}" data-act="rec" aria-label="${on ? 'Stop recording' : 'Record yourself'}">${on ? ICON.stop : ICON.mic}</button>${url && !on ? `<button class="play" data-act="mine" aria-label="Hear myself">${ICON.listen}</button>` : '<span class="play ghost"></span>'}</div><p class="soft ctr">${on ? 'Recording. Tap the square when you finish.' : url ? 'Left is the original, right is you.' : 'Listen, then tap the microphone and copy the melody. Quiet is fine.'}</p>${note}`, B('go', 'Next', 'go') + (blob && !on ? B('check', 'Check my pronunciation') : ''), p); if (note) $('.body').scrollTop = 1e6;
      const a = await press(); if (!alive(r)) return;
      if (a === 'go') { if (mic.now) await mic.now.stop(); if (blob) score(2); return true; }
      if (a === 'rec') { audio.el.pause(); try { if (mic.now) { blob = await mic.now.stop(); url = URL.createObjectURL(blob); note = ''; } else { note = ''; await recStart(); } } catch { note = '<div class="box no"><p><b>The microphone is blocked.</b> Allow it in the browser settings for this page, or do this step later.</p></div>'; } }
      if (a === 'mine') new Audio(url).play();
      if (a === 'check') { const c = app.querySelector('[data-act=check]'); c.disabled = true; c.textContent = 'Listening ...'; try { const j = await listen(blob, q.de), ok = j.verdict === 'clear'; if (ok) actor()?.mood('cheer', 2500); note = `<div class="box ${ok ? 'ok' : 'no'}"><p><b>${{ clear: 'Clear. A German speaker would understand you.', almost: 'Almost there.', again: 'Try it once more.' }[j.verdict] || 'Checked.'}</b> I heard: ${esc(j.heard)}</p>${j.tip ? `<p>${esc(j.tip)}</p>` : ''}</div>`; } catch { note = '<div class="box no"><p><b>The AI did not answer.</b> Play yourself back and compare with the original.</p></div>'; } }
      if (!alive(r)) return;
    }
  }
};
/* a whole sentence: right, or show the differences and offer an explanation */
async function judge(r, q, t, pts, who) {
  const ok = same(t, q.de, ...(q.alts || [])), alts = q.alts?.length ? `Also fine: <span lang="de">${q.alts.map(esc).join(' / ')}</span>` : '';
  let a = await verdict(ok, { right: ok || !t ? G(q.de) : diff(t, q.de), en: q.en, why: ok || !t ? alts : `You wrote: “${esc(t)}”. ${alts}`, a: q.a, who, pts, note: t ? '' : 'So heißt es' }, ok || !t ? '' : WHYBTN); if (!alive(r)) return;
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
  if (w.fix) return { t: 'type', w, k }; const b = S.cards[k]?.b || 0, big = pool.length > 3, h = w.hit?.length === 1;
  const c = b < 2 ? [big && 'choose', big && 'pick', big && w.a && 'ear', artOf(w.de) && 'article'] : b === 2 ? [spell(w) && 'letters', big && h && pool.filter(x => x.hit?.length === 1).length > 3 && 'gap', artOf(w.de) && 'article'] : ['type', h && 'gapt', spell(w) && b < 4 && 'letters'];
  const l = c.filter(Boolean), t = one(l.length > 1 ? l.filter(x => x !== last) : l) || 'type'; return t === 'gapt' ? { t: 'gap', typed: true, w, k, pool } : { t, w, k, pool };
}
/* items: [{ t, k?, ...data }]. Wrong ones come back at the end until they are right (at most twice) */
export async function session(r, items, { from = 0, all = 0, graded = true, onAnswer } = {}) {
  const q = items.map(x => ({ ...x, n: 0 })), N = () => Math.max(all, from + q.length); let i = 0, good = 0;
  while (i < q.length) {
    const x = q[i], ok = await X[x.t](r, [from + i, N()], x); if (!alive(r) || ok === undefined) return;
    if (x.t !== 'meet') { if (graded && x.k && !x.n) grade(x.k, ok); if (!x.n) { onAnswer?.(x, ok); if (ok) good++; } if (!ok && x.n < 2 && x.again !== false) q.splice(Math.min(i + 4, q.length), 0, { ...x, n: x.n + 1 }); }
    i++;
  }
  save(); return { good, n: items.filter(x => x.t !== 'meet').length };
}
/* cards that are due, each with an exercise that fits how well it sits */
export async function review(r, n = 20) {
  const ks = due().slice(0, n), ws = []; for (const k of ks) { try { const w = await cardOf(k); if (w) ws.push([w, k]); else grade(k, true); } catch { } } if (!alive(r)) return;
  const pool = ws.map(x => x[0]).filter(w => !w.fix && w.en); if (pool.length < 8) for (const [, k] of ws) { const u = /^w:([^.]+)/.exec(k)?.[1]; if (u) { pool.push(...(await load(u)).words); break; } }
  let last = ''; const it = []; const easy = ws.filter(([w, k]) => (S.cards[k]?.b || 0) < 2 && w.en && !w.fix);
  for (const [w, k] of ws) { const x = task(w, k, pool, last); last = x.t; it.push(x); }
  if (easy.length >= 5) it.unshift({ t: 'match', ws: easy.slice(0, 5).map(x => x[0]) });
  return it.length ? session(r, it) : { good: 0, n: 0 };
}
