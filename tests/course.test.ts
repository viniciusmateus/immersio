// Checks over the WHOLE course (every lesson, every mode): what a learner could otherwise only find by playing it all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { buildPlan } from '../src/lib/plan.ts';
import { conflictRule, shareNoun } from '../src/lib/similar.ts';
import type { Concept, Course, LessonMode, Screen } from '../src/types.ts';

const course: Course = JSON.parse(readFileSync(new URL('../content/it.json', import.meta.url), 'utf8'));
const lessons = course.units.flatMap((u) => u.lessons);
const conflicts = conflictRule(course.confusable);
const byId = new Map(lessons.flatMap((l) => l.concepts).map((c) => [c.id, c]));
const c = (id: string) => byId.get(id)!;
// same as planContext() in src/lib/course.ts (which needs Vite to load)
const ctx = (i: number) => ({ conflicts, reserve: [...lessons.slice(0, i).reverse(), ...lessons.slice(i + 1)].flatMap((l) => l.concepts) });
const MODES: LessonMode[] = ['main', 'listen', 'read', 'speak'];
const plans = lessons.flatMap((l, i) => MODES.map((mode) => ({ l, mode, plan: buildPlan(l.id, l.concepts, mode, true, ctx(i)) })));
type Pick = Extract<Screen, { options: string[] }>;
const picks = (plan: Screen[]) => plan.filter((s): s is Pick => 'options' in s);

test('every picture/phrase question has exactly 4 options', () => {
  const bad = plans.flatMap(({ l, mode, plan }) => picks(plan).filter((s) => s.options.length !== 4).map((s) => `${l.id} ${mode} ${s.target}: ${s.options.length}`));
  assert.deepEqual(bad, []);
});

test('no option could also fit the picture or phrase asked (un fiore / un fiore giallo)', () => {
  const bad = new Set<string>();
  for (const { l, mode, plan } of plans)
    for (const s of picks(plan))
      for (const o of s.options) if (o !== s.target && conflicts(c(s.target), c(o))) bad.add(`${l.id} ${mode}: ${s.target} x ${o}`);
  assert.deepEqual([...bad], []);
});

test('the automatic rule catches same-noun look-alikes and keeps clean contrasts', () => {
  const k = (a: string, b: string) => conflicts(c(a), c(b));
  assert.ok(k('un-fiore', 'fiore-giallo'));
  assert.ok(k('macchina', 'macchina-rossa'));
  assert.ok(k('uomo', 'uomo-beve'));
  assert.ok(k('cane', 'due-cani'));
  assert.ok(k('cane-grande', 'cane-salta'));
  assert.ok(!k('cane-grande', 'cane-piccolo'));
  assert.ok(!k('uomo-beve', 'uomo-legge'));
  assert.ok(!k('ragazzo', 'ragazza'));
  assert.ok(!k('gatto', 'cane'));
  assert.ok(k('due-mele', 'quattro-mele')); // four apples are also many apples
  assert.ok(k('treno-merci', 'treno-arriva'));
  assert.ok(k('capelli-lunghi', 'capelli-rossi'));
  assert.ok(!k('capelli-biondi', 'capelli-rossi'));
});

test('the same question never comes back within 3 questions', () => {
  const bad: string[] = [];
  for (const { l, mode, plan } of plans) {
    const qs = picks(plan).map((s) => s.target);
    qs.forEach((t, i) => i > 0 && qs.slice(Math.max(0, i - 2), i).includes(t) && bad.push(`${l.id} ${mode} #${i} ${t}`));
  }
  assert.deepEqual(bad, []);
});

test('questions about the same thing ("un cane grande", "Il cane salta.") are not back to back', () => {
  const bad: string[] = [];
  for (const { l, mode, plan } of plans) {
    const qs = picks(plan).map((s) => s.target);
    qs.forEach((t, i) => i > 0 && shareNoun(c(qs[i - 1]), c(t)) && bad.push(`${l.id} ${mode} #${i} ${qs[i - 1]} -> ${t}`));
  }
  assert.deepEqual(bad, []);
});

test('each concept is asked about evenly in listening and reading', () => {
  for (const { l, mode, plan } of plans) {
    if (mode !== 'listen' && mode !== 'read') continue;
    const n = new Map<string, number>();
    for (const s of picks(plan)) n.set(s.target, (n.get(s.target) ?? 0) + 1);
    assert.deepEqual(new Set(n.values()), new Set([2]), `${l.id} ${mode}`);
    assert.equal(n.size, l.concepts.length);
  }
});

test('every concept has its own photo and audio (no photo used for two phrases)', () => {
  const seen = new Map<string, string>();
  const dup: string[] = [];
  for (const id of byId.keys()) {
    const h = createHash('sha1').update(readFileSync(new URL(`../public/img/${course.language}/${id}.jpg`, import.meta.url))).digest('hex');
    if (seen.has(h)) dup.push(`${seen.get(h)} = ${id}`);
    else seen.set(h, id);
    for (const s of ['', '.slow']) readFileSync(new URL(`../public/audio/${course.language}/${id}${s}.mp3`, import.meta.url));
  }
  assert.deepEqual(dup, []);
});

test('confusable groups and photo centres are valid', () => {
  for (const g of course.confusable ?? []) for (const id of g) assert.ok(byId.has(id), `unknown id in confusable: ${id}`);
  for (const x of byId.values() as Iterable<Concept>) if (x.center !== undefined) assert.ok(x.center >= 0 && x.center <= 1, x.id);
});

/** Ladder step of a question: 1 recognise (hear -> picture), 2 read, 3 produce (speak without a model, or write from the picture). */
const step = (s: Screen): number => {
  if (s.kind === 'pick-image') return s.silent ? 2 : 1;
  if (s.kind === 'pick-text') return 2;
  if (s.kind === 'speak') return s.free ? 3 : 0;
  if (s.kind === 'write') return s.stage === 'see' ? 3 : 0;
  return -1;
};

for (const speech of [true, false])
  test(`main lesson: each phrase climbs recognise -> read -> produce once, no repeated type (speech: ${speech})`, () => {
    const bad: string[] = [];
    lessons.forEach((l, i) => {
      const plan = buildPlan(l.id, l.concepts, 'main', speech, ctx(i));
      for (const x of l.concepts) {
        const steps = plan.filter((s) => 'target' in s && s.target === x.id).map(step);
        if (steps.join() !== '1,2,3') bad.push(`${l.id} ${x.id}: ${steps.join()}`);
      }
      for (const s of plan) if (s.kind === 'speak' && !speech) bad.push(`${l.id}: speak without mic`);
      for (let k = 1; k < plan.length; k++) if (plan[k].kind === 'speak' && plan[k - 1].kind === 'intro') bad.push(`${l.id}: speak right after intro`);
    });
    assert.deepEqual(bad.slice(0, 10), []);
  });

test('main lesson: no phrase is asked again within the next 2 questions, whatever the exercise', () => {
  const bad: string[] = [];
  lessons.forEach((l, i) => {
    const qs = buildPlan(l.id, l.concepts, 'main', true, ctx(i)).filter((s) => 'target' in s).map((s) => (s as { target: string }).target);
    qs.forEach((t, k) => k > 0 && qs.slice(Math.max(0, k - 2), k).includes(t) && bad.push(`${l.id} #${k} ${t}`));
  });
  assert.deepEqual(bad.slice(0, 10), []);
});

test('practice modes never repeat the same exercise for a phrase', () => {
  const kind = (s: Screen) =>
    s.kind === 'pick-image' ? (s.silent ? 'read-image' : 'hear-image') : s.kind === 'pick-text' ? (s.listen ? 'hear-text' : 'read-text') : s.kind === 'speak' ? (s.free ? 'free' : 'repeat') : s.kind;
  const bad: string[] = [];
  for (const { l, mode, plan } of plans) {
    if (mode === 'main' || mode === 'write') continue;
    const seen = new Set<string>();
    for (const s of plan) {
      if (!('target' in s)) continue;
      const k = `${s.target}/${kind(s)}`;
      if (seen.has(k)) bad.push(`${l.id} ${mode} ${k}`);
      seen.add(k);
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test('listening: a round of hear -> picture, then a round of hear -> phrase', () => {
  for (const { l, mode, plan } of plans) {
    if (mode !== 'listen') continue;
    const n = l.concepts.length;
    assert.ok(plan.slice(0, n).every((s) => s.kind === 'pick-image' && s.hideText), l.id);
    assert.ok(plan.slice(n).every((s) => s.kind === 'pick-text' && s.listen), l.id);
  }
});

test('every unit has a companion track: all its phrases mixed across lessons, each twice, with pauses, timed', () => {
  const audio = new URL('../public/audio/it/', import.meta.url);
  for (const u of course.units) {
    const marks: { id: string; start: number }[] = JSON.parse(readFileSync(new URL(`unit-${u.id}.json`, audio), 'utf8'));
    const inOrder = u.lessons.flatMap((l) => l.concepts.map((x) => x.id));
    assert.deepEqual([...marks.map((m) => m.id)].sort(), [...inOrder].sort(), `${u.id}: every phrase once`);
    assert.notDeepEqual(marks.map((m) => m.id), inOrder, `${u.id}: shuffled, not in lesson order`);
    const lessonOf = new Map(u.lessons.flatMap((l) => l.concepts.map((x) => [x.id, l.id] as const)));
    const same = marks.filter((m, i) => i && lessonOf.get(m.id) === lessonOf.get(marks[i - 1].id)).length;
    if (u.lessons.length > 1) assert.ok(same <= marks.length / 10, `${u.id}: lessons mixed (${same} neighbours from the same lesson)`);
    assert.equal(marks[0].start, 0);
    marks.forEach((m, i) => i && assert.ok(m.start - marks[i - 1].start > 6, `${u.id} ${m.id}: phrase, 2.5 s, phrase, 3 s`));
    const mp3 = readFileSync(new URL(`unit-${u.id}.mp3`, audio));
    assert.equal(mp3.readUInt16BE(0) & 0xffe0, 0xffe0, `${u.id}: starts with an MP3 frame`);
  }
});

test('without a microphone, the lesson played still has every phrase reach "produce" (written from the picture)', async () => {
  const { lessonPlan } = await import('../src/lib/plan.ts');
  lessons.forEach((l, i) => {
    const plan = lessonPlan(l.id, l.concepts, 'main', false, ctx(i));
    assert.ok(!plan.some((s) => s.kind === 'speak'), l.id);
    assert.equal(plan.filter((s) => s.kind === 'write' && s.stage === 'see').length, l.concepts.length, l.id);
  });
});

test('writing practice takes turns: no phrase back within 4 screens, no stuck "un topo, un gatto, un topo..." loop', () => {
  const bad: string[] = [];
  lessons.forEach((l, i) => {
    const qs = buildPlan(l.id, l.concepts, 'write', true, ctx(i)).map((s) => (s as { target: string }).target);
    qs.forEach((t, k) => k > 0 && qs.slice(Math.max(0, k - 4), k).includes(t) && bad.push(`${l.id} #${k} ${t}`));
  });
  assert.deepEqual(bad, []);
});
