// Screens, buttons, characters on the screen, the word sheet and the answer panel.
import { $, api, artOf, ask, audio, bare, clock, esc, grade, load, meet, mic, mOf, norm, play, S, save, say, score, toast, TRACK } from './core.js';
import { ICON } from './icons.js';
import { Puppet } from './cast.js';

export const app = $('#app'), root = document.documentElement;
let run = 0, up = '';
export const begin = () => ++run, alive = r => r === run;
export const NAV = {}; // pages register themselves: name -> function
const TABS = [['home', 'today', 'Today'], ['path', 'path', 'Path'], ['words', 'words', 'Words'], ['grammar', 'cases', 'Grammar'], ['stories', 'story', 'Stories']];

function linkGermanText() {
  for (const element of app.querySelectorAll('[lang="de"]')) {
    if (element.parentElement.closest('[lang="de"]')) continue;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const text = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (parent.closest('[lang]')?.lang === 'de' && !parent.closest('.w, textarea, script, style') && /[A-Za-zÄÖÜäöüß]/.test(node.data)) text.push(node);
    }
    if (!text.length) continue;
    const template = document.createElement('template');
    for (const node of text) {
      template.innerHTML = G(node.data);
      node.replaceWith(template.content.cloneNode(true));
    }
  }
}

/* ---------- one screen ----------
   o: [done, all] for a progress bar, or { p, back, tab, cls, first } */
export function screen(body, foot = '', o = null) {
  if (Date.now() - toast.at > 500) $('#toast').classList.remove('on');
  closeSheet(); if (Array.isArray(o)) o = { p: o }; o ||= {};
  const bar = o.p, pc = bar && Math.round(o.p[0] / o.p[1] * 100);
  const left = o.first ? '<span class="x"></span>' : `<button class="x" data-act="${o.back || 'home'}" aria-label="${o.back ? 'Back' : 'Stop and go home'}">${o.back ? ICON.back : ICON.x}</button>`;
  app.className = `${o.tab ? 'tabbed' : ''} ${o.cls || ''}`; up = o.back || '';
  app.innerHTML = (bar || o.back ? `<header class="top">${left}${bar ? `<div class="bar" role="progressbar" aria-label="Progress" aria-valuenow="${pc}"><i style="width:${screen.pc ?? pc}%"></i></div>` : ''}<span id="end"></span></header>` : '')
    + (o.tab ? '<div class="main">' : '') + `<div class="body"><div class="in">${body}</div></div>` + (foot.startsWith('<div') ? foot : foot ? `<div class="foot">${foot}</div>` : '') + (o.tab ? '</div>' : '')
    + (o.tab ? `<nav class="tabs">${TABS.map(([a, i, t]) => `<button data-act="${a}" ${a === o.tab ? 'aria-current="page"' : ''}>${ICON[i]}<span>${t}</span></button>`).join('')}</nav>` : '');
  if (bar) { const i = app.querySelector('.top .bar i'); i.offsetWidth; i.style.width = pc + '%'; } screen.pc = bar ? pc : undefined;
  linkGermanText(); app.querySelectorAll('textarea:not(.fix)').forEach(grow); mount();
}
export const grow = e => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 4 + 'px'; };
app.addEventListener('input', e => { if (e.target.matches('textarea:not(.fix)')) grow(e.target); });
/* the app always fills exactly the visible area, also with the keyboard open */
const reveal = () => { const e = document.activeElement; if (e?.matches?.('.body input, .body textarea')) e.scrollIntoView({ block: 'center' }); };
const fit = () => { const v = window.visualViewport, h = v ? v.height * v.scale : innerHeight; root.style.setProperty('--vh', h + 'px'); root.style.setProperty('--top', (v && v.scale === 1 ? v.offsetTop : 0) + 'px'); root.classList.toggle('short', h <= 620); root.classList.toggle('kb', h < 480); if (h < 480) reveal(); };
fit(); (window.visualViewport || window).addEventListener('resize', fit); window.visualViewport?.addEventListener('scroll', fit);

/* ---------- characters ----------
   CH('berta', 'bust', 'happy') leaves a place in the page, mount() puts the living figure there */
export const NAME = { pieks: 'Pieks', dachs: 'Herr Dachs', berta: 'Berta', murmel: 'Murmel', wanda: 'Wanda' }, WHO = Object.keys(NAME);
// Herr Specht and strangers have a voice but no figure, so they are a plain outline
export const CH = (who, crop = 'bust', mood = 'idle', o = '') => !NAME[who] ? `<i class="ch ${crop} anon"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="36" r="19"/><path d="M12 100c2-27 18-39 38-39s36 12 38 39z"/></svg></i>` : `<i class="ch ${crop}" data-cast="${who}" data-crop="${crop}" data-mood="${mood}" ${o}></i>`;
const pool = {}; let stage = [];
function mount() {
  const used = new Set(); stage = [];
  for (const h of app.querySelectorAll('[data-cast]')) {
    const { cast: who, crop, mood, yaw } = h.dataset, flip = 'flip' in h.dataset, k = [who, crop, flip, yaw].join(), set = pool[k] ||= [];
    let p = set.find(p => !used.has(p));
    if (p) p.attach(h); else set.push(p = new Puppet(who, h, { crop, flip, yaw: yaw ? +yaw : undefined }));
    used.add(p); p.hush(); p.rest(mood || 'idle'); stage.push(p);
  }
}
export const actor = who => stage.find(p => !who || p.who === who);
audio.start = (id, who) => { const p = actor(who) || (stage.length === 1 ? stage[0] : null); if (p) p.speak(audio.el, TRACK[id]); };
audio.stop = () => { for (const p of stage) p.hush(); };

/* ---------- small pieces ---------- */
export const B = (act, label, cls = '') => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;
export const P = (id, rate = 1, cls = '', who = '') => id ? `<button class="play ${cls}" data-play="${id}" data-rate="${rate}" data-who="${who}" aria-label="Play${rate < 1 ? ' slowly' : ''}">${ICON.play}</button>` : '';
export const item = (act, lead, title, sub, end = '', cls = '', off = '') => `<button class="item ${cls}" data-act="${act}" ${off}>${lead}<span><b>${title}</b><span class="soft">${sub}</span></span>${end}</button>`;
export const tile = i => `<span class="th">${ICON[i] || i}</span>`, TICK = `<span class="tick">${ICON.check}</span>`;
/* German text in which every word can be tapped */
/* letter teams on the sound screens: no words, so nothing to look up (Ei with a capital is the egg) */
const TEAM = /^(ei|ie|sch|ch|sp|st|eu|äu|qu|ck)$/;
export const G = t => String(t ?? '').split(/([A-Za-zÄÖÜäöüßéàèç]+)/).map((w, k, l) => k % 2 && w[1] && !TEAM.test(w) && !/(^|\s)-$/.test(l[k - 1]) /* -en is an ending, not a word */ ? `<span class="w" data-w="${esc(w)}">${w}</span>` : esc(w)).join('');
export const DE = (t, cls = '', tag = 'span') => `<${tag} class="st ${cls}" lang="de">${G(t)}</${tag}>`;
export const LINE = (x, cls = '') => `<div class="line ${cls}">${P(x.a, 1, '', x.s)}${DE(x.de, 'de')}${x.en ? `<span class="en">${esc(x.en)}</span>` : ''}</div>`;
export const gender = d => { const a = artOf(d); return `<span lang="de">${a ? `<span class="art ${a}">${a}</span> ${esc(d.slice(4))}` : esc(d)}</span>`; };
export const face = (w, cls = '') => w.pic ? `<img class="pic ${cls}" src="img/${w.pic}" alt="">` : `<div class="emo ${cls}" aria-hidden="true">${esc(w.emoji || '💬')}</div>`;
export const wait = (t, p) => screen(`<div class="wait">${CH('murmel', 'bust', 'think')}<p>${t}</p><div class="dots"><i></i><i></i><i></i></div></div>`, '', { p, cls: 'mid' });
/* a character says something: figure on the left, bubble on the right */
export const TELL = (who, html, mood = 'idle', cls = '') => `<div class="tell ${cls}">${CH(who, 'full', mood)}<div class="bub">${html}</div></div>`;
export const fine = matchMedia('(pointer:fine)').matches;
export const focusIn = () => { $('#in')?.focus({ preventScroll: true }); if (root.classList.contains('kb')) reveal(); };
export const KEYB = [...'äöüß'].map(c => `<button data-char="${c}" type="button">${c}</button>`).join(''), KEYS = `<div class="keys" aria-label="German letters">${KEYB}</div>`;
export const FIELD = ph => `<input id="in" type="text" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${ph}" placeholder="${ph}">`;
export const INPUT = (ph = 'Type in German') => FIELD(ph) + KEYS;

/* ---------- waiting for a button ---------- */
let resolver = null;
export const press = () => new Promise(r => resolver = r); // resolves with the pressed data-act
export const send = a => { if (resolver) { const r = resolver; resolver = null; r(a); } };
export function leave() { audio.el.pause(); window.speechSynthesis?.cancel(); if (mic.now) mic.now.stop(); resolver = null; if (clock.on) { clock.on = false; save(); } }
/* the phone's back button closes the word sheet, then returns to the page above instead of closing the app */
export const deep = () => { if (!history.state) history.pushState({ in: 1 }, ''); };
export const out = () => { if (history.state) history.back(); else NAV.home(); };
addEventListener('popstate', () => {
  if (sheet.classList.contains('on')) { closeSheet(); return deep(); }
  if (!NAV.ready?.()) return; const to = NAV[up] && up !== 'home' ? up : 'home'; leave(); if (to !== 'home') deep(); NAV[to]();
});
let held = 0;
app.addEventListener('click', e => {
  if (held) { held = 0; e.preventDefault(); return; }
  const p = e.target.closest('[data-play]'); if (p) { play(p.dataset.play, +p.dataset.rate, p.dataset.who); return; }
  const k = e.target.closest('[data-char]'); if (k) { const i = $('#in'); if (i.disabled) return; i.setRangeText(k.dataset.char, i.selectionStart, i.selectionEnd, 'end'); i.focus(); return; }
  const w = e.target.closest('[data-w]'); if (w && !w.closest('button')) return openWord(w);
  closeSheet();
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const a = b.dataset.act;
  if (NAV[a]) { leave(); if (a === 'home' && history.state) return history.back(); if (a !== 'home') deep(); return NAV[a](); }
  send(a);
});
/* inside answer buttons a tap answers, a long press explains the word */
let hold; const drop = () => clearTimeout(hold);
app.addEventListener('pointerdown', e => { held = 0; const b = e.target.closest('button [data-w]'); drop(); if (b) hold = setTimeout(() => { held = 1; openWord(b); }, 480); });
for (const t of ['pointerup', 'pointercancel', 'pointermove']) app.addEventListener(t, e => { if (t !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) drop(); });
app.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault(); });
app.addEventListener('mousedown', e => { if (e.target.closest('[data-char],.chatbar button')) e.preventDefault(); }); // keeps the keyboard open
addEventListener('keydown', e => {
  if (e.key === 'Escape') return closeSheet();
  if (/^[1-9]$/.test(e.key) && !e.target.closest?.('input,textarea')) { const o = app.querySelectorAll('.opts button:not(:disabled)')[e.key - 1]; if (o) return o.click(); }
  if (e.key !== 'Enter' || e.repeat || e.isComposing || e.target.closest?.('textarea,button,a,summary')) return; const g = app.querySelector('.foot .go'); if (g) { e.preventDefault(); g.click(); }
});

/* ---------- dictionary and word sheet ---------- */
let DICT = { L: [], F: {} }; export const dict = () => DICT;
export const loadDict = () => load('dict').then(d => DICT = d).catch(() => { });
const PRE = /^(ab|an|auf|aus|bei|ein|fest|heim|her|hin|los|mit|nach|nieder|um|vor|weg|weiter|zu|zurück|zusammen|kaputt|hinaus|hinein|heraus|herein|herunter|hinunter|vorbei|fort|herum|hervor|empor|durch|über|unter|statt|teil|bereit|kennen|dar)$/;
/* entries for a word: { de, en, pl, a, k }; "rufe ... an" finds anrufen from both halves */
export function lookup(word, sentence = '') {
  const l = word.toLowerCase(), hit = w => (DICT.F[w.toLowerCase()] || []).map(i => DICT.L[i]), out = [], near = sentence.split(/[^A-Za-zÄÖÜäöüßéàèç]+/).filter(Boolean);
  const join = (p, v) => { for (const e of hit(v)) if (/n$/.test(e[0]) && !artOf(e[0])) if (bare(e[0]).startsWith(p) && !v.toLowerCase().startsWith(p)) out.push(e); else out.push(...hit(p + bare(e[0])).filter(x => norm(bare(x[0])) === norm(p + bare(e[0])))); };
  if (PRE.test(l)) near.forEach(v => v !== word && join(l, v)); else near.forEach(p => PRE.test(p) && p !== word && join(p, word));
  out.push(...hit(word)); if (word[0] !== l[0] && near[0] !== word) out.sort((a, b) => !!artOf(b[0]) - !!artOf(a[0])); // capital letter inside a sentence: noun first
  if (l === 'sie') { const she = word === 'sie' || near[0] === word && /t$/.test(near[1] || ''); out.sort((x, y) => (y[0] === (she ? 'sie' : 'Sie')) - (x[0] === (she ? 'sie' : 'Sie'))); } // sie = she, Sie = you; Sie ist ... at the start is she
  if (!out.length) { // numbers are built, not listed: achtunddreißig = thirty-eight, and a piece like achtund in front of a gap shows its parts
    const m = /^(ein|zwei|drei|vier|fünf|sechs|sieben|acht|neun)?und(zwanzig|dreißig|dreissig|vierzig|fünfzig|sechzig|siebzig|achtzig|neunzig)?$/.exec(l);
    if (m) { const p = [m[1] === 'ein' ? 'eins' : m[1], 'und', m[2]?.replace('ss', 'ß')].map(w => w && hit(w)[0]); if (m[1] && m[2] && p[0] && p[2]) out.push([word, `${p[2][1]}-${p[0][1]}`]); out.push(...p.filter(Boolean)); }
  }
  return [...new Set(out)].slice(0, 4).map(([de, en, pl, a, k, note]) => ({ de, en, pl, a, k, note }));
}
/* the cards of all words in a German text, and one more meeting for each of them */
export const wordsIn = t => { const o = new Set(); for (const w of String(t || '').split(/[^A-Za-zÄÖÜäöüß]+/)) { const l = DICT.F[w.toLowerCase()]?.map(i => DICT.L[i]).filter(x => x[4]); if (l?.length) o.add((l.find(x => S.cards[x[4]]) || l[0])[4]); } return [...o]; };
export const seenIn = (t, but = []) => wordsIn(t).forEach(k => but.includes(k) || meet(k));
/* may a whole sentence be written from memory? only when every word in it is an old friend */
export const ready = (t, min = 10) => { const l = wordsIn(t); return !!l.length && l.every(k => S.cards[k] ? mOf(S.cards[k]) >= min : !!S.done[k.slice(2).replace(/\.\d+$/, '') + '.words']); };
const sheet = document.createElement('div'); sheet.id = 'sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Word'); document.body.append(sheet);
export function closeSheet() { sheet.classList.remove('on', 'tall'); app.querySelector('.w.on')?.classList.remove('on'); }
const mineKey = w => w.k || 'd:' + bare(w.de).toLowerCase();
function openWord(el) {
  const word = el.dataset.w, st = el.closest('.st'), sentence = st ? st.textContent : el.parentElement.textContent; let L = lookup(word, sentence);
  const own = openWord.gloss?.[word.toLowerCase()]; if (own && !L.some(x => x.en === own)) L = L.length ? [{ ...L[0], en: own }, ...L.slice(1)] : [{ de: word, en: own }];
  app.querySelectorAll('.w.on').forEach(x => x.classList.remove('on')); el.classList.add('on');
  const row = (w, i) => `<div class="ent"><button class="play" data-s="${i}" aria-label="Hear it">${ICON.play}</button><p><b>${gender(w.de)}</b>${w.pl ? ` <span class="soft">${esc(w.pl)}</span>` : ''}<br>${esc(w.en)}${w.note ? `<br><span class="soft small">${esc(w.note)}</span>` : ''}</p>${S.cards[mineKey(w)] ? `<span class="tick" title="In your words">${ICON.check}</span>` : `<button class="btn sm" data-add="${i}">Keep</button>`}</div>`;
  sheet.innerHTML = `<div class="grip"></div>${L.length ? L.map(row).join('') : `<div class="ent"><button class="play" data-s="-1" aria-label="Hear it">${ICON.play}</button><p><b lang="de">${esc(word)}</b><br><span class="soft">Not in the dictionary yet. Ask below.</span></p></div>`}${hint.note(sentence, { w: word, de: L[0]?.de })}<p class="why" hidden></p><div class="row"><button class="btn sm" data-why>Explain it here</button>${st && sentence.includes(' ') ? `<button class="btn sm" data-sen>${ICON.play} Sentence</button>` : ''}${st?.dataset.en ? '<button class="btn sm" data-eng>In English</button>' : ''}</div>`;
  const line = st?.closest('.line')?.querySelector('[data-play]') || (st?.dataset.a ? { dataset: { play: st.dataset.a } } : null);
  const hear = w => w?.a ? play(w.a) : say(w ? w.de.replace(/ \(.*\)/, '') : word);
  sheet.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) return void hear(L[b.dataset.s]);
    if ('sen' in b.dataset) return void (line ? play(line.dataset.play, .85) : say(sentence));
    if (b.dataset.add) { const w = L[b.dataset.add]; grade(mineKey(w), false, { ...(w.k ? {} : { de: w.de, en: w.en, pl: w.pl || undefined }) }); b.outerHTML = TICK; toast('It will come back in your reviews.'); return; }
    if ('eng' in b.dataset) { const o = sheet.querySelector('.why'); o.hidden = false; o.textContent = st.dataset.en; b.remove(); return; }
    if ('why' in b.dataset) {
      const o = sheet.querySelector('.why'); b.disabled = true; o.hidden = false; o.textContent = 'Looking at the sentence ...';
      try { const j = await ask('You help a German learner who tapped a word in a sentence. Reply with JSON only: {"meaning":"what the word means in this sentence, a few English words","form":"one short plain English sentence: why it has this form here (case, tense, plural, separable verb ...), no jargon without an explanation"}', `Sentence: ${sentence}\nWord: ${word}`, 700); o.innerHTML = `<b>${esc(j.meaning)}.</b> ${esc(j.form)}`; }
      catch { o.textContent = navigator.onLine ? 'The AI did not answer. Try again in a moment.' : 'You are offline. This needs internet.'; b.disabled = false; }
    }
  };
  sheet.setAttribute('aria-label', 'Word'); sheet.classList.remove('tall'); sheet.classList.add('on'); hear(L[0]);
  requestAnimationFrame(() => { const r = el.getBoundingClientRect(), t = sheet.getBoundingClientRect().top - 12; if (r.bottom > t) $('.body')?.scrollBy({ top: r.bottom - t + 20, behavior: 'smooth' }); });
}
/* notes about changed articles come from forms.js */
export const hint = { note: () => '' };
/* anything longer to read, over the page: the exercise below stays where it is */
export function sheetWith(html, label) {
  sheet.setAttribute('aria-label', label); sheet.innerHTML = `<div class="grip"></div><div class="read">${html}</div><button class="btn go" data-shut>Got it, back</button>`; sheet.classList.add('on', 'tall'); sheet.scrollTop = 0;
  sheet.querySelectorAll('[data-cast]').forEach(h => new Puppet(h.dataset.cast, h, { crop: h.dataset.crop }));
  sheet.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('shut' in b.dataset) return closeSheet(); if (b.dataset.play) play(b.dataset.play, 1, b.dataset.who); };
}
export const gloss = g => openWord.gloss = g; // words of the story that is open

/* ---------- answer panel ----------
   The question stays where it is, the foot turns into the answer. Resolves with the pressed button. */
const YES = ['Genau!', 'Richtig!', 'Sehr gut!', 'Stimmt!', 'Super!', 'Perfekt!', 'Na klar!'], NO = ['Noch nicht', 'Knapp daneben']; // Fast! = only a letter or two is off, see near() in engine.js
const SAYS = { 'Genau!': 'Exactly!', 'Richtig!': 'Correct!', 'Sehr gut!': 'Very good!', 'Stimmt!': "That's right!", 'Na klar!': 'Of course!', 'Fast!': 'Almost!', 'Noch nicht': 'Not yet', 'Knapp daneben': 'Just missed', 'Geschafft!': 'Done!', 'Fehlerfrei!': 'No mistakes!', 'So heißt es': "That's how you say it", 'Fast! Nur der Artikel': 'Almost! Only the article', 'Wir werden sehen': 'We will see' };
export function verdict(ok, { right = '', en = '', why = '', a, who, pts = 1, note, tail = '' } = {}, more = '') {
  const head = note || (ok ? YES : NO)[Math.random() * (ok ? YES : NO).length | 0], f = app.querySelector('.foot') || app.appendChild(Object.assign(document.createElement('div'), { className: 'foot' }));
  app.querySelectorAll('.body button[data-act], .body input, .body textarea').forEach(b => b.disabled = true); document.activeElement?.blur?.();
  f.className = `foot panel ${ok ? 'ok' : 'no'}`; f.setAttribute('role', 'status');
  f.innerHTML = `<div class="vd">${ok ? ICON.check : ICON.again}<b><span lang="de">${head}</span>${SAYS[head] ? `<small>${SAYS[head]}</small>` : ''}</b>${ok && pts ? `<span class="pt">+${pts}</span>` : ''}</div>${right ? `<div class="ans">${P(a, 1, '', who)}<p>${right}${en ? `<span class="soft">${esc(en)}</span>` : ''}</p></div>` : ''}${why ? `<p class="why">${why}</p>` : ''}${tail}<button class="btn go" data-act="go">Continue</button>${more}`;
  const c = actor(who) || actor(); if (c) { c.mood(ok ? 'happy' : 'comfort', 2600); ok ? c.hop() : c.nod(); }
  if (ok) score(pts); if (a) play(a, 1, who);
  return press();
}
