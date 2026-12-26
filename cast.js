// The cast: five drawn characters (cast-art.js) that move like puppets. The art shows each head turned a little to the right;
// every point gets a depth, so heads and bodies turn in 3D from there. Arms bend along a curve. Eyes, brows and mouths are drawn live.
import ART from './cast-art.js'
const NS = 'http://www.w3.org/2000/svg', { sin, cos, sqrt, PI, max, min, hypot, abs, random, exp } = Math
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t
const NAVY = '#1a2150', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/* shapes: {c: commands, p: numbers}; only M L C Q Z. A warp puts its result into X and Y */
let X = 0, Y = 0
const memo = new Map()
const S = d => { let s = memo.get(d); if (!s) { s = { c: d.replace(/[^MLCQZ]/g, ''), p: (d.match(/-?\d*\.?\d+/g) || []).map(Number) }; memo.set(d, s) } return s }
const E = (x, y, rx, ry, a = 0) => {
  const k = .5523, q = [[-1, 0], [-1, -k], [-k, -1], [0, -1], [k, -1], [1, -k], [1, 0], [1, k], [k, 1], [0, 1], [-k, 1], [-1, k], [-1, 0]], ca = cos(a), sa = sin(a)
  return { c: 'MCCCCZ', p: q.flatMap(([u, v]) => [x + u * rx * ca - v * ry * sa, y + u * rx * sa + v * ry * ca]) }
}
const NP = { M: 1, L: 1, C: 3, Q: 2, Z: 0 }
const toD = (s, w) => {
  let i = 0, o = ''; const p = s.p
  for (const c of s.c) { o += c; for (let n = NP[c]; n--; i += 2) { if (w) w(p[i], p[i + 1]); else { X = p[i]; Y = p[i + 1] } o += Math.round(X * 10) / 10 + ' ' + Math.round(Y * 10) / 10 + ' ' } }
  return o
}

/* mouth shapes: open, width, teeth */
const VIS = { _: [0, 1, 0], A: [1, 1, .4], E: [.55, 1.12, .9], I: [.36, 1.2, 1], O: [.8, .62, 0], U: [.42, .44, 0], M: [0, .9, 0], F: [.16, .9, 1], L: [.46, .95, .6], S: [.2, 1.08, 1] }
/* what a feeling does to the face and the hands. l is the arm next to the viewer, r the one behind */
const MOOD = {
  idle: { ms: .95, brow: .25 },
  happy: { ms: 1, mo: .85, brow: .6, wave: 1, r: 'up' },
  cheer: { ms: 1, mo: 1.1, brow: .7, es: 1, hop: 1, l: 'up', r: 'up', pitch: -.16, roll: -.06, w: 1.1 },
  think: { ms: -.35, mo: .24, w: .36, brow: .5, one: .5, ba: .4, gx: .35, gy: -.8, roll: .05, r: 'chin' },
  comfort: { ms: .95, mo: .4, w: .85, ba: .75, brow: .25, roll: .09, lid: .12, r: 'out' },
  oops: { ms: -.45, mo: .2, w: .6, ba: 1, brow: .5, gx: -.3, gy: .3, roll: -.07, pitch: .08, sq: .4 },
  wow: { ms: .3, mo: 1, w: .62, brow: 1.1, wide: 1, l: 'side', r: 'out', sq: -.5 },
  listen: { ms: .9, brow: .5, roll: .1, yaw: -.3, r: 'ear' },
  proud: { ms: 1, mo: .3, brow: .2, lid: .22, pitch: -.12, l: 'hip', r: 'hip' },
  sleep: { ms: .75, lid: 1, pitch: .16, roll: .12, sq: .35, slow: 1 },
  sly: { ms: 1, mo: .35, teeth: 1, lid: .25, one: .8, wink: 1, r: 'chin', gx: -.3, roll: .08, yaw: -.1 },
}
const K = { // stiffness, damping
  yaw: [60, 11], pitch: [60, 11], roll: [50, 9], byaw: [30, 9], hop: [150, 15], sq: [170, 13], gx: [260, 28], gy: [260, 28], brow: [140, 15], ba: [120, 16], one: [120, 16], lid: [900, 52], es: [220, 24], wide: [200, 20],
  ms: [130, 16], mo: [260, 30], mw: [260, 30], teeth: [260, 32], lx: [85, 12], ly: [85, 12], rx: [85, 12], ry: [85, 12], sway: [38, 4.5], lift: [38, 4.5], talk: [40, 12]
}

/* Per character. Head: at = where the middle of the chin sits on the body, nose = [x, y, radius, height] of the part that sticks out.
   Eyes: near one first [x, y, rx, ry, brow x, brow y]. sh = shoulders [near, far]; hands in body coordinates (feet = 0) */
const CAST = {
  pieks: { name: 'Pieks', full: '-205 -456 456 476', bust: '-95 -440 300 285', face: '-60 -432 262 250',
    at: [70, -186], nose: [70, -88, 62, 46], line: '#1a2150', brow: '#7a3219', skin: '#ffdfc0', blush: '#ff9c86',
    eyes: [[14, -98, 19, 23, 6, -134], [63, -112, 15.5, 21.5, 64, -147]], mouth: { x: 57, y: -62, w: 17, h: 25, a: -.12 }, cheeks: [[-10, -66, 14, 9], [92, -72, 7, 7]],
    sh: [[46, -178], [128, -176]], arm: .56, under: '#6f3017', up: [214, -238], hands: { l: [92, -128], r: [188, -200] }, sway: (x, y) => x < -20 ? [clamp((-20 - x) / 120, 0, 1) * 14, clamp((-20 - x) / 120, 0, 1) * 18] : null,
    mood: { idle: { palm: 1, ba: .3 }, happy: { ba: .15 } } },
  dachs: { name: 'Herr Dachs', full: '-230 -512 456 532', bust: '-125 -488 290 275', face: '-115 -486 262 250', swap: 1, prop: 'stamp',
    at: [10, -272], nose: [84, -52, 50, 52], line: '#1a2150', brow: '#f7e6d6', skin: '#2f2a2c', shut: '#f7e6d6',
    eyes: [[-2, -108, 17, 18, -6, -142], [69, -120, 13, 17, 66, -151]], mouth: { x: 14, y: -44, w: 17, h: 22, a: .12 }, glasses: 1,
    sh: [[-74, -238], [80, -238]], arm: .82, under: '#1f1c20', hands: { l: [-98, -112], r: [128, -226] },
    mood: { idle: { one: .4, ms: 1 }, happy: { one: .4 }, think: { one: 1 } } },
  berta: { name: 'Berta', full: '-204 -528 432 548', bust: '-150 -508 300 285', face: '-138 -508 282 268',
    at: [-4, -277], nose: [66, -84, 58, 40], line: '#1a2150', brow: '#7a3b24', skin: '#f3c9b6', lash: 1, blush: '#ff9c93',
    eyes: [[-7, -108, 18, 21, -10, -142], [49, -127, 14.5, 19, 50, -156]], mouth: { x: 74, y: -44, w: 21, h: 32, a: -.2 }, cheeks: [[-22, -72, 14, 9]],
    sh: [[-74, -226], [88, -222]], arm: .84, under: '#e3c4a6', hands: { l: [-146, -160], r: [162, -168] }, chinAt: [78, -268], sway: (x, y) => y > -200 && y < -40 && (x < -60 || x > 60) ? [clamp((y + 200) / 130, 0, 1) * 13 * clamp((abs(x) - 60) / 40, 0, 1), 0] : null,
    mood: { idle: { mo: .45, palm: 1 }, happy: { mo: 1 }, proud: { mo: 1.05, es: 1, l: 'heart', r: 'out' }, comfort: { l: 'heart' } } },
  murmel: { name: 'Murmel', full: '-210 -480 396 500', bust: '-165 -452 290 275', face: '-158 -452 250 238', prop: 'mug',
    at: [-34, -276], noseTo: [-32, 14], nose: [28, -82, 58, 38], under: '#c67a22', line: '#5a2f18', brow: '#8a4a1c', skin: '#cf8128', teeth: 1, blush: '#f3703f',
    eyes: [[-19, -114, 18, 21, -22, -147], [60, -120, 15.5, 20.5, 60, -152]], mouth: { x: 27, y: -58, w: 23, h: 28, a: -.03 }, cheeks: [[-42, -78, 14, 9], [84, -82, 11, 9]],
    sh: [[-92, -200], [40, -200]], arm: .76, hands: { l: [-56, -142], r: [10, -142] }, layer: /^#0/, both: 1, sway: (x, y) => x > 30 && y > -240 ? [clamp((y + 240) / 200, 0, 1) ** 2 * clamp((x - 30) / 25, 0, 1) * 24, 0] : null,
    mood: { idle: { lid: .16 }, happy: { es: 0 }, sleep: { ms: .9 } } },
  wanda: { name: 'Wanda', full: '-248 -494 494 514', bust: '-150 -486 290 275', face: '-140 -484 270 256',
    at: [-14, -262], nose: [64, -48, 52, 46], line: '#1a2150', brow: '#6a5f63', skin: '#4a444a', shut: '#f7e6d6',
    eyes: [[-6, -78, 17.5, 18, -14, -124], [64, -92, 14, 17, 70, -134]], mouth: { x: 32, y: -30, w: 19, h: 23, a: -.1 },
    sh: [[-84, -222], [68, -226]], arm: .9, under: '#d18a06', hands: { l: [-52, -118], r: [156, -196] }, sway: (x, y) => x > 88 && y > -160 ? [clamp((x - 88) / 60, 0, 1) * 22, clamp((x - 88) / 60, 0, 1) * 10] : y > -190 && y < -40 ? [clamp((y + 190) / 130, 0, 1) * 7 * clamp(abs(x) / 60 - .4, 0, 1), 0] : null,
    mood: { idle: { teeth: 1, mo: .3, one: .4, lid: .1, palm: 1 }, happy: { teeth: 1 } } },
}
for (const n in CAST) { const a = ART[n], c = CAST[n]; for (const k of ['head', 'body', 'fist', 'palm']) a[k] = a[k].map(([f, d]) => ({ f, ...S(d) })); c.art = a; memo.clear()
  for (const k of ['fist', 'palm']) a[k] = a[k].filter((p, i) => !i || p.p.length > 60) // creases do not survive bending
  if (c.noseTo) { const z = a.head.find(p => p.f === '#59341d'); z.p = z.p.map((v, i) => v + c.noseTo[i % 2]) }
  if (c.sway) for (const s of a.body) { s.w = new Float32Array(s.p.length); for (let i = 0; i < s.p.length; i += 2) { const q = c.sway(s.p[i], s.p[i + 1]); if (q) { s.w[i] = q[0]; s.w[i + 1] = q[1] } } } }

let uid = 0
class Puppet {
  constructor(who, host, o = {}) {
    this.who = who; this.c = CAST[who]; this.o = o; this.id = 'c' + (++uid); this.t = random() * 9; this.mood_ = 'idle'; this.since = this.t
    this.svg = document.createElementNS(NS, 'svg'); this.svg.setAttribute('viewBox', o.crop === 'face' ? this.c.face : o.crop === 'bust' ? this.c.bust : this.c.full); this.svg.setAttribute('class', 'cast'); this.svg.setAttribute('aria-hidden', 'true')
    this.defs = this.svg.appendChild(document.createElementNS(NS, 'defs')); this.g = this.svg.appendChild(document.createElementNS(NS, 'g')); if (o.flip) { const [x, , w] = this.svg.getAttribute('viewBox').split(' ').map(Number); this.g.setAttribute('transform', `translate(${2 * x + w} 0) scale(-1 1)`) }
    this.paths = []; this.clips = {}; this.v = {}; for (const k in K) this.v[k] = { x: 0, v: 0, to: 0 }
    this.blink = 1 + random() * 3; this.glance = 2 + random() * 3; this.look = null; this.aim(); for (const k in this.v) this.v[k].x = this.v[k].to
    host.appendChild(this.svg); this.draw(); all.add(this); wake()
  }
  /* move to another place; it keeps its pose, so a new screen does not make it jump */
  attach(host) { host.appendChild(this.svg); this.seen = 0; all.add(this); wake(); return this }
  mood(m, ms = 0) { this.mood_ = MOOD[m] ? m : 'idle'; clearTimeout(this.mt); if (ms) this.mt = setTimeout(() => { this.mood_ = this.o.rest || 'idle' }, ms); this.since = this.t; wake(); return this }
  rest(m) { this.o.rest = m; return this.mood(m) }
  nod() { this.v.pitch.v += 3; this.v.sq.v += 2; return this }
  hop() { this.v.hop.v -= 620; this.v.sq.v -= 6; return this }
  shake() { this.shakeT = this.t; return this }
  /* look at a point of the page */
  lookAt(x, y) { const b = this.svg.getBoundingClientRect(); this.look = { x: clamp((x - b.left - b.width / 2) / 260, -1, 1) * (this.o.flip ? -1 : 1), y: clamp((y - b.top - b.height * .35) / 260, -1, 1), until: this.t + 1.6 }; wake() }
  /* audio element + track (one letter per 50 ms) */
  speak(audio, track) { this.audio = audio; this.track = track || null; this.v.talk.to = 1; wake() }
  hush() { this.audio = null; this.v.talk.to = 0 }
  gesture(k) { // which place a hand goes to: name -> point
    const c = this.c, m = MOOD[this.mood_], own = c.mood?.[this.mood_] || {}; let q = own[k] ?? m[k]
    if (c.swap && !m.hop && !own[k]) { if (k === 'r') q = null; else q = m.r ?? q; if (q === 'up') q = 'side' }
    if (c.both && k === 'l' && !m.hop) q = null
    if (!q && c.both && k === 'r' && !this.armFree) q = null
    const i = k === 'l' ? 0 : 1, s = i ? 1 : -1, [x, y] = c.sh[i], L = c.art.fistbox[1] * c.arm, at = c.at
    const P = { up: c.up && i ? c.up : [x + s * L * .62, y - L * .72], out: [x + s * L * .84, y - L * .22], side: [x + s * L * .78, y - L * .3], hip: [x + s * L * .22, y + L * .66], chin: c.chinAt || [at[0] + c.mouth.x - 8, at[1] + 8], heart: [c.at[0] + 26, y + 44], ear: [x + s * L * .5, y - L * .62] }
    return { q, p: P[q] || c.hands[k], rest: !P[q] }
  }
  aim() {
    const m = MOOD[this.mood_], v = this.v, t = this.t, c = this.c, talk = v.talk.x, q = calm() ? 0 : 1, own = c.mood?.[this.mood_] || {}
    const g = k => own[k] ?? m[k] ?? 0
    const drift = q * (sin(t * .7) * .05 + sin(t * 1.63 + 1) * .03), chat = q * talk
    let yaw = (this.o.yaw ?? .5) - .5 + g('yaw') + drift + chat * (sin(t * 2.3) * .11 + sin(t * 4.1) * .04), pitch = g('pitch') + q * sin(t * .9 + 2) * .022 + chat * (sin(t * 5.2) * .055 + sin(t * 3.1) * .035), gx = g('gx') + (this.gz || 0), gy = g('gy')
    if (this.look) { if (t > this.look.until) this.look = null; else { yaw = mix(yaw, this.look.x * .5 - .2, .75); pitch = mix(pitch, this.look.y * .28, .8); gx = this.look.x * .7; gy = this.look.y * .6 } }
    if (this.shakeT != null) { const s = t - this.shakeT; if (s < .7) yaw += sin(s * 22) * .28 * (1 - s / .7); else this.shakeT = null }
    yaw = clamp(yaw, -.62, .26); v.yaw.to = yaw; v.byaw.to = yaw * .5; v.pitch.to = pitch; v.roll.to = g('roll') + q * sin(t * .55) * .02 + chat * sin(t * 2.9) * .035
    v.gx.to = gx; v.gy.to = gy; v.brow.to = g('brow') + chat * max(0, sin(t * 3.3)) * .45; v.ba.to = g('ba'); v.one.to = g('one'); v.es.to = g('es'); v.wide.to = g('wide')
    v.lid.to = this.closed > t ? 1 : g('lid')
    v.sq.to = g('sq') * .06 + q * sin(t * (m.slow ? 1.1 : 1.9)) * (m.slow ? .02 : .01); if (m.hop && q && v.hop.x > -2 && v.hop.v > -5 && t > (this.nextHop || 0)) { v.hop.v = -560; v.sq.v = -4; this.nextHop = t + .62 }
    let tr = null
    if (this.audio) { if (this.audio.ended || (this.audio.paused && this.audio.currentTime > .05)) this.hush(); else if (!this.audio.paused) tr = VIS[this.track ? this.track[(this.audio.currentTime + .03) * 20 | 0] || '_' : 'MAEOLIASE_AUE'[(t * 9 | 0) % 13]] }
    if (tr) { v.mo.to = tr[0]; v.mw.to = tr[1]; v.teeth.to = tr[2]; v.ms.to = max(.45, g('ms') * .75) } else { v.mo.to = g('mo'); v.mw.to = own.w ?? m.w ?? 1; v.teeth.to = g('teeth'); v.ms.to = g('ms') }
    this.armFree = !!m.r || m.hop
    for (const [k, side] of [['l', -1], ['r', 1]]) {
      const h = this.gesture(k), w = t - this.since; let [x, y] = h.p; const holds = c.both && (k === 'l' || !this.armFree)
      if (m.wave && (h.q === 'up' || (c.swap && k === 'r'))) { x += sin(w * 9) * 11 * q; y -= abs(sin(w * 9)) * 4 }
      if (chat > .05 && h.rest && !holds) { x += side * chat * (8 + 8 * sin(t * 2.7 + side)); y -= chat * (14 + 13 * sin(t * 3.4 + side * 2)) }
      v[k + 'x'].to = x; v[k + 'y'].to = y + q * sin(t * 1.9 + side) * 1.6
    }
    v.sway.to = -v.yaw.v * .05 - v.rx.v * .0003 + q * sin(t * 1.3) * .05; v.lift.to = v.hop.v * .0016 + v.pitch.v * .04
  }
  step(dt) {
    this.t += dt; const t = this.t
    if (t > this.blink) { this.closed = t + .11; this.blink = t + (random() < .18 ? .28 : 2 + random() * 3.6) }
    if (t > this.glance) { this.gz = random() < .55 ? 0 : (random() - .5) * .9; this.glance = t + 1.2 + random() * 3 }
    this.aim()
    for (const k in K) { const s = this.v[k], [a, b] = K[k]; s.v += ((s.to - s.x) * a - s.v * b) * dt; s.x += s.v * dt }
    if (this.v.hop.x > 0) { if (this.v.hop.v > 120) this.v.sq.v += this.v.hop.v * .011; this.v.hop.x = 0; this.v.hop.v = 0 }
  }
  draw() {
    const v = this.v, V = k => v[k].x, c = this.c, A = c.art, me = this, m = MOOD[this.mood_], own = c.mood?.[this.mood_] || {}; this.n = 0
    const sx = 1 + V('sq'), sy = 1 - V('sq'), hop = V('hop')
    const root = (x, y) => { X = x * sx; Y = y * sy + hop }
    // body: a shallow bulge that turns half as far as the head
    const bw = A.bodybox[0] / 2, bs = sin(V('byaw')), bc = cos(V('byaw')), body = (x, y) => { const u = x / bw; root(x * bc + bs * 46 * (1 - u * u), y) }
    // head: a ball with a snout
    const hw = A.headbox[0] / 2, hh = A.headbox[1] / 2, yw = V('yaw'), cy = cos(yw), ss = sin(yw), q = V('pitch'), cp = cos(q), sp = sin(q), cr = cos(V('roll')), sr = sin(V('roll')), rz = hw * .82, nx = c.nose[0], ny = c.nose[1], nr = 1 / (c.nose[2] * c.nose[2] * .5), nh = c.nose[3], [ax, ay] = c.at, piv = ay - 14
    const head = (lift = 0) => (x, y) => {
      const u = x / hw, w = (y + hh) / hh, z = rz * max(-.3, 1 - u * u - w * w * .8) + nh * exp(-((x - nx) ** 2 + (y - ny) ** 2) * nr) + lift
      const x1 = (x - 4) * cy + z * ss + 4, z1 = z * cy - (x - 4) * ss, y1 = (y + hh) * cp + z1 * sp - hh, k = 1 + (z1 - z) * .0006, px = x1 * k, py = y1 * k + 14
      root(ax + px * cr - py * sr + bs * 40, piv + px * sr + py * cr)
    }
    const H = head()
    this.f(`M ${-86 * clamp(1 + hop / 160, .4, 1)} 0 L ${96 * clamp(1 + hop / 160, .4, 1)} 0`, null, null, { s: NAVY, sw: 13, o: .12 })
    const arms = {}; for (const k of ['l', 'r']) {
      const g = this.gesture(k), i = k === 'l' ? 0 : 1; body(...c.sh[i]); const x = X, y = Y; body(V(k + 'x'), V(k + 'y')); arms[k] = this.arm(k, x, y, X, Y, (g.q && g.q !== 'heart' && g.q !== 'chin' && g.q !== 'hip' || (g.rest && own.palm && k === 'r')) && !(k === 'r' && c.prop === 'stamp'), g)
      arms[k].front = k === 'l' || g.q === 'chin' || g.q === 'heart' || (c.both && g.rest)
    }
    const armR = () => { if (c.prop === 'stamp') this.stamp(arms.r); arms.r.draw() }
    if (!arms.r.front) armR()
    const sw = V('sway') * 1.6, li = V('lift')
    const near = c.layer && !m.hop, far = near && arms.r.front && arms.r.g.rest; let done = 0
    for (const s of A.body) { if (near && !done && c.layer.test(s.f)) { done = 1; arms.l.draw(1); if (far) arms.r.draw(1) } this.f(s, s.f, s.w ? null : body, { sway: s.w && [s.w, sw, li, body] }) }
    if (this.who === 'wanda') { const w = (x, y) => body(62 + x, -190 + y); this.f('M 0 -8 L 0 0 L 6 3', null, w, { s: NAVY, sw: 2.6 }) }
    if (c.both && !m.hop) { this.mug(arms); arms.l.draw(0, 1); if (far) arms.r.draw(0, 1) }
    else if (!this.over(arms.l)) arms.l.draw(1)
    if (arms.r.front && !far && !this.over(arms.r)) arms.r.draw(1)
    for (const s of A.head) this.f(s, s.f, H)
    this.face(H, head, V)
    if (this.over(arms.l)) arms.l.draw(1); if (arms.r.front && this.over(arms.r)) arms.r.draw(1)
    for (let i = this.n; i < this.paths.length; i++) if (this.paths[i].d) { this.paths[i].el.setAttribute('d', ''); this.paths[i].d = '' }
  }
  over(a) { return a.g.q === 'chin' || a.g.q === 'ear' }
  /* one path; keeps the elements and only writes what changed */
  f(shape, fill, w, o = {}) {
    let e = this.paths[this.n++], s = typeof shape === 'string' ? S(shape) : shape
    if (!e) { e = { el: this.g.appendChild(document.createElementNS(NS, 'path')) }; e.el.setAttribute('stroke-linejoin', 'round'); e.el.setAttribute('stroke-linecap', 'round'); this.paths.push(e) }
    if (o.sway) { const [k, sw, li, b] = o.sway, p = s.p; let i = 0; w = (x, y) => { b(x + k[i] * sw, y + k[i + 1] * li); i += 2 } }
    const a = { d: toD(s, w), fill: fill || 'none', stroke: o.s || 'none', 'stroke-width': o.sw || 0, 'clip-path': o.clip ? `url(#${this.id}${o.clip})` : 'none', opacity: o.o ?? 1 }
    for (const k in a) if (e[k] !== a[k]) { e[k] = a[k]; e.el.setAttribute(k, a[k]) }
  }
  clip(name, s, w) {
    let e = this.clips[name]
    if (!e) { const c = document.createElementNS(NS, 'clipPath'); c.id = this.id + name; e = c.appendChild(document.createElementNS(NS, 'path')); this.defs.appendChild(c); this.clips[name] = e }
    e.setAttribute('d', toD(s, w))
  }
  /* eyes with lids and gaze, brows, cheeks, glasses, mouth */
  face(H, head, V) {
    const c = this.c, m = MOOD[this.mood_], F = head(3), turn = clamp(-V('yaw'), 0, .6)
    if (c.cheeks) for (const [x, y, a, b] of c.cheeks) this.f(E(x, y, a, b), c.blush, H, { o: .5 })
    c.eyes.forEach(([x, y, rx, ry, bx, by], i) => {
      if (i) rx *= 1 + turn * .22; rx *= 1 + .08 * V('wide'); ry *= 1 + .12 * V('wide')
      let L = clamp(V('lid'), 0, 1), M = clamp(V('es'), 0, 1); if (m.wink && i) M = 1
      const top = -ry + (1.35 * L + .65 * L ** 4) * ry, bot = ry - M * 1.6 * ry, shut = bot - top < ry * .5, k = .5523, n = 'e' + i
      if (shut) { const s = M > .5 ? -1 : 1, yy = y + (M > .5 ? 4 : 5), r = rx * .98; this.f({ c: 'MC', p: [x - r, yy - s * -4 * (s > 0 ? -1 : 1), x - r * .55, yy + s * 11, x + r * .55, yy + s * 11, x + r, yy - s * -4 * (s > 0 ? -1 : 1)] }, null, F, { s: c.shut || c.line, sw: 5.6 }); if (c.lash && s > 0) for (const z of [-1, -.45]) this.f({ c: 'ML', p: [x + r * z, yy + (z < -.9 ? 0 : 7), x + r * z - 7, yy + (z < -.9 ? 4 : 14)] }, null, F, { s: c.line, sw: 4 }) }
      else {
        const eye = E(x, y, rx, ry); this.clip(n, eye, F); this.f(eye, '#fff', F)
        const px = x + V('gx') * rx * .3 + rx * .06, py = y + V('gy') * ry * .32 + ry * .04, a = rx * .79, b = ry * .77
        this.f(E(px, py, a, b), NAVY, F, { clip: n }); this.f(E(px + a * .3, py - b * .38, a * .36, b * .34), '#fff', F, { clip: n }); this.f(E(px - a * .34, py + b * .42, a * .17, b * .16), '#fff', F, { clip: n, o: .85 })
        if (L > .05) { const l = y + top; this.f({ c: 'MLCLZ', p: [x - rx - 3, y - ry - 4, x + rx + 3, y - ry - 4, x + rx + 3, l + 3, x, l - 3, x - rx - 3, l + 3, x - rx - 3, l + 3].slice(0, 12) }, c.skin, F, { clip: n }); this.f({ c: 'MQ', p: [x - rx * sqrt(max(0, 1 - (top / ry) ** 2)) - 1, l + 2, x, l - 4, x + rx * sqrt(max(0, 1 - (top / ry) ** 2)) + 1, l + 2] }, null, F, { s: c.shut ? '#17132a' : c.line, sw: 3.6 }) }
        if (M > .05) this.f(E(x, y + ry * (2.05 - M * .9), rx * 1.5, ry), c.skin, F, { clip: n })
        if (c.lash) { const d = i ? 1 : -1, r1 = rx + 1, r2 = ry + 1, l = y + max(top, -ry); this.f({ c: 'MQQ', p: [x + d * r1, max(l, y - r2 * .1), x + d * r1 * .96, max(l - 1, y - r2 * .82), x + d * r1 * .3, max(l - 1, y - r2 * .97), x - d * r1 * .3, max(l - 1, y - r2 * 1.04), x - d * r1 * .62, max(l + 1, y - r2 * .78)] }, null, F, { s: c.line, sw: 4.4 }); for (const [z, w] of [[.98, -.2], [.86, -.56]]) this.f({ c: 'ML', p: [x + d * r1 * z, max(l, y + r2 * w), x + d * (r1 * z + 8), max(l, y + r2 * w) - 5 + w * 5] }, null, F, { s: c.line, sw: 3.8 }) }
      }
      const s = i ? 1 : -1, up = V('brow') * 7 + (i ? V('one') * 7 : 0), a = V('ba') * 6, w = i ? 9 : 11, yy = by - up + 5
      this.f({ c: 'MQ', p: [bx - s * w, yy - a + 2, bx, yy - 7 - a * .3, bx + s * w, yy + a * .7 + 3] }, null, F, { s: c.brow, sw: 6 })
    })
    if (c.glasses) { const G = head(12), LN = '#2b3a63'; for (const [x0, y0, x1, y1, d] of [[14, -88, 58, -96, 27], [74, -99, 109, -105, 23]]) { const l = { c: 'MLCCZ', p: [x0, y0, x1, y1, x1 + 1, y1 + d * .7, (x0 + x1) / 2 + 9, (y0 + y1) / 2 + d, (x0 + x1) / 2, (y0 + y1) / 2 + d, (x0 + x1) / 2 - 11, (y0 + y1) / 2 + d, x0, y0 + d * .7, x0, y0] }; this.f(l, '#bcd9ea', G, { o: .72 }); this.f(l, null, G, { s: LN, sw: 3.4 }) } this.f('M 58 -95 Q 66 -103 74 -98', null, G, { s: LN, sw: 3.4 }); this.f('M 14 -88 L -44 -104', null, H, { s: LN, sw: 3 }) }
    this.mouth(H, V)
  }
  mouth(H, V) {
    const c = this.c, o = c.mouth, s = V('ms'), op = max(0, V('mo')), w = o.w * V('mw') * (1 + max(0, s) * .12), ca = cos(o.a), sa = sin(o.a), R = (x, y) => H(o.x + x * ca - y * sa, o.y + x * sa + y * ca)
    if (c.teeth) this.f('M 0 -20 L 0 -8', null, R, { s: c.line, sw: 3.6 })
    const front = y => { this.f({ c: 'MLCCZ', p: [-8.5, y, 8.5, y, 8.5, y + 9, 8, y + 15, 4, y + 15, 0, y + 15, -8.5, y + 17, -8.5, y] }, '#fff', R); this.f({ c: 'ML', p: [0, y + 2, 0, y + 14] }, null, R, { s: '#dccbb8', sw: 1.6 }) }
    if (op < .09) {
      const e = -6 * s
      if (c.teeth) { front(1); this.f({ c: 'MCC', p: [-w, e, -w * .8, 7 * s, -w * .2, 7 * s, 0, -2, w * .2, 7 * s, w * .8, 7 * s, w, e] }, null, R, { s: c.line, sw: 4.2 }) }
      else { this.f({ c: 'MC', p: [-w, e, -w * .55, 8 * s, w * .55, 8 * s, w, e] }, null, R, { s: c.line, sw: 4.6 }); if (s > .5) this.f({ c: 'MQ', p: [-w - 4, e + 1.5, -w - .5, e - .5, -w + 1, e - 4.5] }, null, R, { s: c.line, sw: 3.6 }) }
      return
    }
    const e = -5 * max(0, s), t = mix(-op * o.h * .5, 1.5, clamp(s * 1.6, 0, 1)), b = op * o.h * mix(.6, 1, clamp(s * 1.5, 0, 1)), k = w * mix(.62, .82, clamp(s, 0, 1))
    const M = { c: 'MCCCZ', p: [-w, e, -w * .55, t, w * .55, t, w, e, w * 1.04, e + b * .62, k * .62, b, 0, b, -k * .62, b, -w * 1.04, e + b * .62, -w, e] }
    this.clip('m', M, R); this.f(M, '#861b31', R, { s: '#861b31', sw: 2.4 })
    this.f(E(w * .06, b * 1.02, w * .72, max(4, b * .42)), '#ff7b86', R, { clip: 'm' })
    if (c.teeth) front(t - 1); else if (V('teeth') > .12) this.f(E(0, t - 1, w * .92, 2 + min(b * .5, 7) * V('teeth')), '#fff', R, { clip: 'm' })
  }
  /* an arm: the straight drawn arm is laid along a curve from the shoulder to the hand */
  arm(k, sx, sy, hx, hy, open, g) {
    const c = this.c, A = c.art, s = k === 'l' ? -1 : 1, name = open ? 'palm' : 'fist', [aw, ah] = A[name + 'box'], z = c.arm, j = A.fistbox[0] * .42, L = (A.fistbox[1] - j - A.fistbox[0] * .36), len = L * z
    const dx = hx - sx, dy = hy - sy, d = max(1, hypot(dx, dy)), l = max(len, d * 1.01) / 2, e = sqrt(max(0, l * l - d * d / 4)), nx = -dy / d, ny = dx / d, e1 = e * clamp((s * nx * .8 + ny * .7) * 5, -1, 1)
    const qx = sx + dx / 2 + nx * e1 * 1.5, qy = sy + dy / 2 + ny * e1 * 1.5, flip = (hy < sy - 20 ? 1 : -1) * s, U = .76
    const at = u => { const w = 1 - u; return [w * w * sx + 2 * w * u * qx + u * u * hx, w * w * sy + 2 * w * u * qy + u * u * hy, 2 * w * (qx - sx) + 2 * u * (hx - qx), 2 * w * (qy - sy) + 2 * u * (hy - qy)] }
    const W = (x, y) => { let u = (y + ah - j) / L, ex = 0; if (u < 0) { ex = u * len; u = 0 } else if (u > U) { ex = (u - U) * len; u = U } const [px, py, tx, ty] = at(u), n = hypot(tx, ty) || 1, a = tx / n, b = ty / n, q = x * z * flip; X = px + a * ex + b * q; Y = py + b * ex - a * q }
    const o = at(U), n = hypot(o[2], o[3]) || 1, ex = (1 - U) * len
    return { g, x: o[0] + o[2] / n * ex, y: o[1] + o[3] / n * ex, a: Math.atan2(o[3], o[2]), draw: (edge, paw) => { if (paw) { for (const p of A[name].slice(1)) this.f(p, p.f, W); return } if (edge) this.f(A[name][0], c.under, (x, y) => { W(x, y); X -= 1; Y += 3.5 }, { s: c.under, sw: 3 }); for (const p of A[name]) this.f(p, p.f, W) } }
  }
  stamp(A) {
    const a = .1 + (A.a + .5) * .12, ca = cos(a), sa = sin(a), w = (x, y) => { X = A.x + 6 + x * ca - (y - 14) * sa; Y = A.y + x * sa + (y - 14) * ca }
    this.f('M -36 -20 C -36 -30 36 -30 36 -20 L 36 0 C 36 12 -36 12 -36 0 Z', '#a85a24', w); this.f(E(0, -20, 36, 10), '#d58038', w); this.f('M -11 -20 C -6 -34 -8 -40 -8 -46 L 8 -46 C 8 -40 6 -34 11 -20 Z', '#bd6a2b', w); this.f(E(0, -56, 21, 20), '#d58038', w); this.f(E(-7, -63, 7, 5), '#efaa6c', w)
  }
  mug(A) {
    const both = !this.armFree, x = both ? (A.l.x + A.r.x) / 2 : A.l.x + 27, y = (both ? (A.l.y + A.r.y) / 2 : A.l.y) - 2, w = (a, b) => { X = x + a; Y = y + b }
    this.f('M -27 -27 L 27 -27 L 24 22 C 22 31 -22 31 -24 22 Z', '#fdf0df', w); this.f('M 9 -27 L 27 -27 L 24 22 C 22 30 8 30 5 29 Z', '#f0dcc4', w); this.f(E(0, -27, 27, 7), '#e8d2b8', w); this.f(E(0, -26.5, 22, 4.6), '#6d3a20', w)
    if (!calm()) for (const i of [0, 1]) { const u = (this.t * .32 + i * .5) % 1, a = -7 + i * 14; this.f({ c: 'MC', p: [a, -36 - u * 24, a + 10, -46 - u * 24, a - 10, -54 - u * 28, a + 3, -66 - u * 32] }, null, w, { s: '#fff', sw: 5.5, o: .8 * sin(u * PI) }) }
  }
}

/* one clock for everybody, 60 pictures a second at most while somebody talks, else 30; sleeps when nobody is on screen */
const all = new Set(); let raf = 0, last = 0
const tick = now => {
  raf = 0; const gap = now - last; if (gap < 28 && ![...all].some(p => p.audio)) return wake()
  const dt = min(.05, gap / 1000 || .016); last = now
  for (const p of all) {
    if (p.svg.isConnected) p.seen = 1; else if (p.seen) { all.delete(p); continue }
    const b = p.svg.getBoundingClientRect(); if (b.bottom < -50 || b.top > innerHeight + 50) continue
    for (let r = dt; r > 0; r -= .0125) p.step(min(r, .0125)); p.draw()
  }
  if (all.size && !document.hidden) wake()
}
const wake = () => { if (!raf) raf = requestAnimationFrame(tick) }
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake() })
  addEventListener('pointerdown', e => { for (const p of all) if (p.o.watch !== false) p.lookAt(e.clientX, e.clientY) }, { passive: true })
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') for (const p of all) if (p.o.watch !== false && !p.audio) p.lookAt(e.clientX, e.clientY) }, { passive: true })
}
export { Puppet, CAST, MOOD, VIS }
