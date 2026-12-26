// Why is it "in der Pfanne" when the word is "die Pfanne"? Finds changed articles in a sentence and says why in plain words.
import { artOf, bare, esc, load } from './core.js';
import { CH, dict, hint, sheetWith } from './ui.js';
import { ICON } from './icons.js';
import { TABLE, CASE } from './steps.js';

const set = t => new Set(t.split(' ')), TWO = set('in an auf über unter vor hinter neben zwischen'), DAT = set('mit bei nach von zu aus seit gegenüber außer ab laut gemäß'), ACC = set('für ohne gegen durch um bis'), GEN = set('wegen trotz während statt anstatt innerhalb außerhalb dank');
const JOIN = { im: ['in', 'dem'], am: ['an', 'dem'], zum: ['zu', 'dem'], vom: ['von', 'dem'], beim: ['bei', 'dem'], zur: ['zu', 'der'], ins: ['in', 'das'], ans: ['an', 'das'] };
const DEF = set('der die das den dem des'), EIN = /^(ein|kein|mein|dein|sein|ihr|unser|unsr|euer|eur)(e|en|em|er|es)?$/;
const TIME = /(^|[a-zäöü])(tag|woche|monat|jahr|uhr|stunde|minute|sekunde|moment|augenblick|morgen|vormittag|mittag|abend|nacht|wochenende|frühling|sommer|herbst|winter|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|mittwoch|pause|zeit|urlaub|ferien|zukunft|vergangenheit|anfang|ende|mal|krieg|kindheit|jahrhundert|quartal|jahreswechsel)(e|en|n|s|es)?$/i;
/* after "vor" these say when, after "in" or "auf" they are places */
const EVENT = /(essen|frühstück|arbeit|unterricht|schule|start|operation|spritze|veröffentlichung|prüfung|probe|reise|abfahrt|abflug|konzert|kurs|gespräch|termin|schlafen|sitzung|besprechung|hochzeit|umzug|kauf|unterschrift|abgabe|wahl|feier|fest|spiel|training|auftritt|interview|präsentation|landung|geburt)$/i;
/* neither when nor where: the word belongs to an expression */
const LOOSE = /^(Bedingung|Umgangssprache|Muttersprache|Akzent|Lautsprecher)$/;
/* der words that take -n everywhere except in the learned form (workshop 16) */
const WEAK = /(kollege|experte|riese|affe|bär|hase|junge|kunde|mensch|herr|löwe|student|patient|nachbar|präsident|zeuge|erbe|neffe|bauer|held|prinz|graf|tourist|polizist|journalist|assistent|praktikant|lieferant|kandidat|soldat|architekt|psychologe|biologe|name|gedanke)$/i;
/* verbs that bring their own little word: there "where" and "where to" do not help */
const B0 = s => new RegExp('(^|[^a-zäöüß])(' + s + ')', 'i'), PART = {
  auf: B0('wart(e|en|et|est|ete|eten) |gewartet|freu|hoff(e|en|t|st) |verlass|verlässt|konzentrier|antwort|beantwort|reagier|verzicht|achte|achtet|achten|stolz|neugierig|sauer|wütend|lust |vorbereit|bereite|bezieh|gespannt|eifersüchtig'),
  an: B0('denk|dacht|gedacht|glaub|erinner|gewöhn|arbeite|teilnehm|teilgenommen|nimm|nahm|nehme|schreib|geschrieben|leide|litt|erkenn|zweif|interess|schuld|abhäng'),
  über: B0('freu|sprech|sprich|sprach|gesprochen|rede|lach|ärger|diskut|inform|beschwer|denk|nachgedacht|bericht|erzähl|streit|wunder|aufreg|rege|regt|schreib|schrieb|geschrieben|artikel|buch |film |witz'),
  in: B0('verlieb'), vor: B0('angst|warn|schütz|fürcht|respekt'), unter: B0('leide|litt'),
};

const lemma = (w, base) => { const L = dict().F[w.toLowerCase()]?.map(i => dict().L[i]).filter(x => artOf(x[0])) || []; return L.find(x => base && x[0] === base) || (L.length && L.every(x => artOf(x[0]) === artOf(L[0][0])) ? L[0] : null); };
const TURN = (a, b) => `<b class="art ${a}" lang="de">${a}</b> turns into <b lang="de">${b}</b>`;
/* every noun whose article is not the learned one: { noun, base, shown, why, id: workshop } */
export function shifts(sentence, only) {
  const T = [...String(sentence).matchAll(/[A-Za-zÄÖÜäöüß]+|[^A-Za-zÄÖÜäöüß\s]+/g)].map(m => m[0]), out = [];
  T.forEach((w, i) => {
    if (!/^[A-ZÄÖÜ]/.test(w) || only && w.toLowerCase() !== only.w.toLowerCase()) return; const e = lemma(w, only?.de); if (!e) return; const g = artOf(e[0]), sg = bare(e[0]), pl = bare(e[2] || '');
    let j = i - 1; while (j >= 0 && i - j < 4 && /^[a-zäöüß]+(e|en|er|es|em)$/.test(T[j]) && !DEF.has(T[j]) && !JOIN[T[j]] && !EIN.test(T[j]) && !TWO.has(T[j]) && !DAT.has(T[j]) && !ACC.has(T[j])) j--;
    if (j < 0 || T[j - 1] === ',') return; const raw = T[j], a0 = raw.toLowerCase(), joined = JOIN[a0], m = a0.match(EIN); let a = joined ? joined[1] : a0; if (!joined && !DEF.has(a) && !m) return;
    const p = joined ? joined[0] : T[j - 1]?.toLowerCase(), before = T[j - 1] || '', many = pl && w === pl && w !== sg, manyN = pl && w === pl + 'n' && w !== sg, stem = m?.[1] === 'eur' ? 'euer' : m?.[1], end = m?.[2] || '', B = m ? stem + (g === 'die' ? 'e' : '') : g; if (m && a0 === B) return; if (!m && a === B) return;
    const prep = [TWO, DAT, ACC, GEN].some(s => s.has(p)) ? p : '', q = `<b lang="de">${esc(prep)}</b>`, short = joined && a !== 'das' ? `<b lang="de">${a0}</b> is short for <b lang="de">${joined.join(' ')}</b>. ` : '', stay = `It is still a <b class="art ${g}" lang="de">${g}</b> word.`, f = m ? end : a.slice(1).replace('ie', 'e').replace('as', 'es'), to = joined ? a : a0, turn = TURN(B, to), one = !(many || manyN); let why, id;
    const whole = T.join(' '), time = TIME.test(sg) || prep === 'vor' && EVENT.test(sg), part = TWO.has(prep) && !time && (LOOSE.test(w) || PART[prep]?.test(whole.replaceAll(w, ''))), weak = g === 'der' && w !== sg && WEAK.test(sg) && (f === 'em' || f === 'es' || f === 'en' && !DAT.has(prep) && (stem === 'ein' || !/(helf|hilf|dank|gib|geb|zeig|antwort|gefall|gefäll|folg)/i.test(whole)));
    if (weak) return void out.push({ noun: w, base: B, shown: a0, why: `${turn}, and this word takes an extra -n as well. A small group of der words does that.`, id: 16, it: e[0] });
    if (!one || f === 'e' && g !== 'die') {
      if (f === 'e') { why = `More than one. In the plural every word takes <b lang="de">${m ? stem + 'e' : 'die'}</b>, also the der and das words.`; id = 1; }
      else if (f === 'en') { why = `${prep ? `More than one, and ${q} wants <b lang="de">${to}</b> then.` : `More than one, and they get something. In the plural that is <b lang="de">${to}</b>.`} The noun ends in -n too.`; id = prep ? DAT.has(prep) ? 6 : 8 : 7; }
      else if (f === 'er') { why = `More than one, and it means “of ${m ? stem === 'kein' ? 'no' : 'my, your ...' : 'the'}”.`; id = 14; } else return;
      return void out.push({ noun: w, base: B, shown: a0, why: `${why}`, id, it: e[0] });
    }
    const dat = f === 'em' || f === 'er' && g === 'die', acc = f === 'en' && g === 'der';
    if (f === 'es' && g !== 'die' && a0 !== 'das' || dat && GEN.has(prep)) { why = `${GEN.has(prep) ? `After ${q}, ` : `It means “of ${m ? 'a, of my ...' : 'the'}”, so `}${turn}.`; id = 14; }
    else if (dat && f === 'er' && !prep && /^[A-ZÄÖÜ]/.test(before) && j > 1) { why = `It means “of ${m ? 'a, of my ...' : 'the'}”, so ${turn}.`; id = 14; }
    else if (dat && TWO.has(prep)) { why = part ? `Here ${q} belongs to the rest of the sentence, and it asks for this form: ${turn}.` : `${short}After ${q}, when it says <b>${time ? 'when' : 'where'}</b>, ${turn}.`; id = 8; }
    else if (dat && DAT.has(prep)) { why = `${short}After ${q} this always happens: ${turn}.`; id = 6; }
    else if (dat && !prep && T[i + 1] === 'nach') { why = `<b lang="de">nach</b> stands behind its noun here and still does its job: ${turn}.`; id = 6; }
    else if (dat && !prep) { why = /(folg|unterlieg|gehör|pass|gefall|gefäll|schmeck|fehl|glaub|vertrau|zuhör|begegn|ähnel|ähnlich)/i.test(whole) ? `This verb always asks for this form: ${turn}.` : `This is the one who gets something, or who is helped. Then ${turn}.`; id = 7; }
    else if (acc && TWO.has(prep)) { why = part ? `Here ${q} belongs to the rest of the sentence, and it asks for this form: ${turn}.` : `After ${q}, when it says <b>where to</b>, ${turn}.`; id = 8; }
    else if (acc && ACC.has(prep)) { why = `After ${q} this always happens: ${turn}.`; id = m ? 4 : 3; }
    else if (acc && !prep) { why = time ? `It says when or how long. Then ${turn}.` : /es gibt|gibt es/i.test(whole) ? `After <b lang="de">es gibt</b> this always happens: ${turn}.` : `Somebody does something with it: it is seen, bought, needed. Then ${turn}.`; id = m ? 4 : 3; }
    else return;
    out.push({ noun: w, base: B, shown: a0, why: `${why} ${stay}`, id, it: e[0] });
  });
  return out;
}
/* the note under an answer: one line and a way into the short lesson */
export const NOTE = hint.note = (sentence, only) => { const w = only?.w?.toLowerCase(), little = DEF.has(w) || JOIN[w] || EIN.test(w || ''), x = little ? shifts(sentence).find(x => x.shown === w) : shifts(sentence, only)[0]; return x ? `<div class="whyart"><p><b>Why <span lang="de">${esc(x.shown)}</span>?</b> ${x.why}</p><button class="btn sm" type="button" data-short="${x.id}">Show me the short lesson</button></div>` : ''; };

/* a short lesson: the idea, the table, five sentences. For reading, nothing is asked */
export function LESSON(L, h = 'h2') {
  const T = CASE[L.id], fill = q => { const [a, b] = q.text.split('___'); return `<div class="line"><button class="play" data-play="${q.a}" data-rate="1" data-who="${q.s || 'dachs'}" aria-label="Play">${ICON.play}</button><span class="st de" lang="de">${esc(a)}<b class="fill">${esc(q.answer)}</b>${esc(b)}</span><span class="en">${esc(q.en)}${q.why ? `<br><span class="soft">${esc(q.why)}</span>` : ''}</span></div>`; };
  return `<${h} lang="de">${esc(L.title_de)}</${h}><p class="soft">${esc(L.title_en)}</p>${L.intro.map(x => `<div class="say1">${CH(x.s, 'face')}<p>${esc(x.t)}</p></div>`).join('')}${T ? TABLE(...T) : ''}${L.items.slice(0, 5).map(fill).join('')}`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-short]'); if (!b) return; e.stopPropagation(); b.disabled = true;
  try { sheetWith(LESSON(await load('g' + b.dataset.short)), 'Short lesson'); } catch { b.textContent = 'This needs internet the first time.'; } b.disabled = false;
}, true);
