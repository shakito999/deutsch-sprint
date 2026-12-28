// The course: stations, their items, what is done and what comes next.
// Item ids: k4 lesson (two or three parts t1, t2 in one go), l5 old scene lesson, p3 word pack, b7 book chapter, s4 fairy tale, g2 case workshop, c3 station check, eA1 exam
import { S, cards, day, due, fold, load, save, stamp } from './core.js';

export let C = { lessons: [], teach: [], go: [], tales: [], packs: [], book: [], cases: [], exams: [], stations: [] };
export const LEVELS = ['A1', 'A2', 'B1', 'B2'];
export const STEPS = [['listen', 'Watch the scene'], ['words', 'Learn the words'], ['pattern', 'The grammar in it'], ['build', 'Build sentences'], ['speak', 'Say it out loud'], ['write', 'Write something real'], ['talk', 'Have a conversation']];
export const ALOUD = ['speak', 'talk'];
const TALE = [['read', 'Read the story'], ['words', 'Learn the new words'], ['tr', 'Translate it']], units = {};
export async function loadCourse() {
  C = await load('course'); fold(C.same);
  const add = (id, u) => units[id] = { id, kind: id[0], n: id.slice(1), ...u };
  for (const x of C.lessons) add('l' + x.id, { title: x.title_de, en: x.title_en, level: x.level, pic: x.pic, cast: x.cast, steps: STEPS.map(([s, t]) => ({ k: `${x.id}.${s}`, s, t })) });
  for (const x of C.packs) add('p' + x.id, { title: x.title_de, en: x.title_en, level: x.level, emoji: x.emoji, pic: x.pic, cast: x.cast, words: x.n, steps: [...Array(x.rounds)].map((_, i) => ({ k: `p${x.id}.${i + 1}`, s: 'round', i, t: `Words ${i * 6 + 1} to ${i + 1 === x.rounds ? x.n : i * 6 + 6}` })).concat({ k: `p${x.id}.0`, s: 'scene', t: 'The scene' }) });
  for (const x of C.tales) add(x.id, { title: x.title_de, en: x.title_en, level: x.level, pic: x.pic, words: x.n, after: x.after, steps: TALE.map(([s, t]) => ({ k: `${x.id}.${s}`, s, t })) });
  for (const x of C.book) add('b' + x.n, { title: x.title_de, en: x.title_en, level: x.level, pic: x.pic, words: x.w, steps: [{ k: `b${x.n}.read`, s: 'read', t: 'Read the chapter' }, { k: `b${x.n}.words`, s: 'words', t: 'Keep the best words' }] });
  for (const x of C.teach || []) add(x.id, { title: x.title_de, en: x.title_en, level: x.level, cast: x.cast, words: x.n, rules: x.rules, icon: x.icon, steps: [] }); // a part, not on the path itself
  for (const x of C.go || []) { const p = x.of.map(t => units[t]); add(x.id, { title: x.title_de, en: x.title_en, level: p[0].level, cast: [...new Set(p.flatMap(y => y.cast || []))], icon: p.find(y => y.icon)?.icon || 'cases', words: p.reduce((n, y) => n + y.words, 0), of: x.of, steps: p.map((y, i) => ({ k: `${y.id}.practice`, s: 'pack', t: i ? `Go on: ${y.words} new words` : `${p.reduce((n, z) => n + z.words, 0)} new words` })) }); }
  for (const x of C.cases) add('g' + x.id, { title: x.title_de, en: x.title_en, level: x.level, icon: 'cases', steps: [{ k: `g${x.id}.go`, s: 'case', t: 'Work it out' }] });
  for (const s of C.stations) {
    s.items = s.items.filter(i => units[i] || i[0] === 'c' || (i[0] === 'e' && C.exams.some(x => x.level === i.slice(1)))); s.id = s.n;
    for (const i of s.items) { if (i[0] === 'c') add(i, { title: `Fahrkartenkontrolle`, en: `Ten quick tasks from ${s.city}`, level: s.level, icon: 'test', steps: [{ k: `${i}.go`, s: 'check', t: 'Ten quick tasks' }] }); if (i[0] === 'e') add(i, { title: `${i.slice(1)} exam`, en: `Listening, reading, writing, speaking`, level: s.level, icon: 'exam', steps: C.exams.filter(x => x.level === i.slice(1)).map(x => ({ k: `${i}.${x.n}`, s: 'exam', n: x.n, t: `Exam ${x.n}` })) }); units[i].station = s; }
  }
}
export const unit = id => units[id];
export const has = k => !!S.done[k] && !S.done[k].skip, handled = k => !!S.done[k] || !!S.later[k]?.open;
export const closed = id => id[0] === 'e' ? units[id].steps.some(x => handled(x.k)) || !units[id].steps.length : units[id].steps.every(x => handled(x.k)); // nothing left to do now
export const full = id => units[id].steps.every(x => has(x.k)), begun = id => units[id].steps.some(x => has(x.k));
const flat = () => C.stations.flatMap(s => s.items);
export const spot = () => flat().find(i => !closed(i)) || flat().at(-1); // where the learner is on the path
export const station = () => units[spot()].station;
export const lessonNow = () => (C.lessons.find(x => !closed('l' + x.id)) || C.lessons.at(-1)).id;
export const level = () => C.lessons[lessonNow() - 1].level;
export const waiting = () => Object.entries(S.later).filter(([, v]) => v.open).map(([k]) => k);
export const low = () => S.settings.low === day();
/* a task is one sitting: { type, id, step } */
export const taskOf = (id, step) => ({ type: 'unit', id, step: step || units[id].steps.find(x => !handled(x.k)) || units[id].steps[0] });
export const laterTask = k => { const [l, s] = k.split('.'), u = units['l' + l]; return taskOf(u.id, u.steps.find(x => x.s === s)); };
export function next() {
  const d = due(); if (d.length >= 8 && next.last !== 'review') return { type: 'review', n: Math.min(d.length, low() ? 8 : 20) };
  const heavy = i => low() && /^[ce]/.test(i), i = flat().find(i => !closed(i) && !heavy(i)); if (i) return taskOf(i);
  const w = waiting(); if (w.length) return laterTask(w[0]);
  if (d.length) return { type: 'review', n: Math.min(d.length, 20) };
  const t = C.tales.find(x => !closed(x.id)); return t ? taskOf(t.id) : { type: 'free' };
}
export const canSkip = id => id[0] !== 'l' && id[0] !== 'b';
export function skip(id) { for (const x of units[id].steps) if (!S.done[x.k]) S.done[x.k] = stamp({ skip: 1 }); save(); }
export const pic = u => u.pic ? `img/${u.pic}` : '';
/* honest numbers */
export const wordCount = () => { const c = cards().filter(([k]) => k[0] === 'w' || k[0] === 'd'); return { met: c.length, stick: c.filter(([, x]) => x.b > 2).length }; };
