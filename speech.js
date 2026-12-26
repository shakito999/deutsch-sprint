// Speech check on the device itself: Whisper runs in a worker, nothing is sent anywhere.
import { listen, norm, samples, toast } from './core.js';
import { alive, B, CH, press, screen } from './ui.js';

const MB = 95; let W, id = 0; const jobs = {};
function closeWorker(error) {
  W?.terminate(); W = null;
  for (const k in jobs) { jobs[k][1](error); delete jobs[k]; }
}
function worker() {
  if (W) return W; W = new Worker('stt/worker.js', { type: 'module' });
  W.onmessage = ({ data: d }) => { if (d.p) return stt.step?.(d); const j = jobs[d.id]; delete jobs[d.id]; if (d.error) console.warn('speech check:', d.error); d.error ? j?.[1](new Error(d.error)) : j?.[0](d.text); };
  W.onerror = () => closeWorker(new Error('Speech worker stopped')); return W;
}
const job = (m, x) => new Promise((ok, no) => {
  const n = ++id; jobs[n] = [ok, no];
  try { worker().postMessage({ id: n, ...m }, x || []); } catch (error) { delete jobs[n]; no(error); }
});

export const stt = {
  on: () => localStorage.dsStt === '1',
  /* fetched once, kept on the device. Returns true when it is ready */
  async get(r, p) {
    screen(`<div class="ctr">${CH('pieks', 'full', 'happy')}<h1>Let the app hear you</h1><p>It checks which words were clear, in a few seconds and without internet. Your voice stays on this device.</p><p class="soft">It needs one download of ${MB} MB, so Wi-Fi is best.</p></div>`, B('go', 'Download it', 'go') + B('no', 'Not now'), { p, cls: 'mid' });
    if (await press() !== 'go' || !alive(r)) return false;
    screen(`<div class="ctr">${CH('pieks', 'full', 'listen')}<h1>Getting the ears ready</h1><div class="bar load" role="progressbar" aria-label="Download"><i style="width:0"></i></div><p class="soft" id="mb">Starting</p></div>`, B('no', 'Stop', 'quiet'), { p, cls: 'mid' });
    const got = {}; stt.step = d => { got[d.f] = d.p; const n = Object.values(got).reduce((a, b) => a + b, 0) / 1e6, i = document.querySelector('.bar.load i'); if (i) { i.style.width = Math.min(100, n / 77 * 100) + '%'; document.querySelector('#mb').textContent = n < 76 ? `${Math.round(n)} of about ${MB} MB` : 'Almost ready'; } };
    const ok = await Promise.race([job({ load: 1 }).then(() => 1, () => 0), press().then(() => 2)]); stt.step = null;
    if (ok !== 1) closeWorker(new Error('Download did not finish'));
    if (!alive(r)) return false;
    if (ok === 1) { localStorage.dsStt = '1'; return true; } if (!ok) toast('The download did not finish. Try again with a better connection.'); return false;
  },
  warm: () => { if (stt.on()) job({ load: 1 }).catch(() => { }); }
};
/* what was said, as text. Empty when the recording is silent */
export async function heard(blob) {
  const f = new Float32Array(await samples(blob)); let top = 0; for (let i = 0; i < f.length; i += 7) top = Math.max(top, Math.abs(f[i])); if (top < .012 || f.length < 3200) return '';
  const timer = setTimeout(() => closeWorker(new Error('Speech check timed out')), 45000);
  try { return (await job({ f }, [f.buffer])).trim(); } finally { clearTimeout(timer); }
}

/* free speech as text: on the device when it is ready, else the AI on the server */
export const said = async blob => stt.on() ? heard(blob) : (await listen(blob)).heard;

/* ---------- which words of the target were heard ---------- */
const ONES = 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn'.split(' '), TENS = 'x x zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig'.split(' ');
const num = n => n < 20 ? ONES[n] : n < 100 ? (n % 10 ? (n % 10 === 1 ? 'ein' : ONES[n % 10]) + 'und' : '') + TENS[n / 10 | 0] : n < 1000 ? (n < 200 ? 'ein' : ONES[n / 100 | 0]) + 'hundert' + (n % 100 ? num(n % 100) : '') : String(n);
const plain = t => norm(t.replace(/(\d+)[.:](\d\d)\b/g, '$1 Uhr $2').replace(/\d+/g, n => ` ${num(+n)} `).replace(/€/g, ' Euro ').replace(/%/g, ' Prozent '));
const dist = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
/* each target word looks for the most similar piece near its place in what was heard; word borders do not matter */
export function compare(target, text) {
  const words = target.replace(/\s+/g, ' ').trim().split(' ').map(w => ({ w, n: plain(w).replace(/ /g, '') })), h = plain(text).replace(/ /g, ''); if (!h) return { level: 'none', words: [] };
  let at = 0; for (const x of words) {
    if (!x.n) { x.ok = true; continue; } let best = 9, end = at;
    for (let i = Math.max(0, at - 2); i <= Math.min(h.length, at + x.n.length + 6); i++) for (let l = Math.max(1, x.n.length - 2); l <= x.n.length + 2 && i + l <= h.length; l++) { const d = dist(x.n, h.slice(i, i + l)) / x.n.length + Math.abs(i - at) * .004; if (d < best) { best = d; end = i + l; } }
    x.ok = best <= (x.n.length < 4 ? .34 : .36); at = x.ok ? end : Math.min(h.length, at + x.n.length);
  }
  const l = words.filter(x => x.n), share = l.filter(x => x.ok).length / l.length; return { level: share >= .85 ? 'clear' : share >= .5 ? 'almost' : 'again', words };
}
