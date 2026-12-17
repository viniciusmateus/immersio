import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attemptsText, checkWritten, grade, LEVELS, normalize } from '../src/lib/score.ts';
import { buildPlan, writePlan, rng, WRITE_STAGES } from '../src/lib/plan.ts';

test('normalize drops case, accents and apostrophes', () => {
  assert.equal(normalize("L'uomo BEVE, perché!"), 'l uomo beve perche');
});

test('exact and near matches pass, wrong phrase fails', () => {
  assert.ok(grade("L'uomo beve.", ["l'uomo beve"]).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi']).pass);
  assert.ok(!grade('La ragazza legge.', ['il ragazzo corre']).pass);
});

test('best alternative is used and words are marked', () => {
  const g = grade('Il ragazzo corre.', ['il ragazzo cosa', 'il ragazzo corre']);
  assert.equal(g.heard, 'il ragazzo corre');
  assert.deepEqual(g.words.map((w) => w.ok), [true, true, true]);
  const bad = grade('La donna mangia.', ['la donna manda']);
  assert.deepEqual(bad.words.map((w) => w.ok), [true, true, false]);
});

test('difficulty levels: easy forgives, perfect demands every word', () => {
  // "la ragazza leggi": one wrong letter
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.easy).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.normal).pass);
  assert.ok(!grade('La ragazza legge.', ['la ragazza leggi'], LEVELS.perfect).pass);
  assert.ok(grade('La ragazza legge.', ['la ragazza legge'], LEVELS.perfect).pass);
  // missing article: forgiven only on easy
  const g = grade('La donna mangia.', ['donna mangia'], LEVELS.easy);
  assert.ok(g.pass && g.words.every((w) => w.ok));
  assert.ok(!grade('La donna mangia.', ['donna mangia'], LEVELS.hard).pass);
  // way off fails everywhere
  for (const l of Object.values(LEVELS)) assert.ok(!grade('Il ragazzo corre.', ['buongiorno'], l).pass);
});

const concepts = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, text: id, pt: id }));

test('main plan introduces before testing and options always contain the target', () => {
  const plan = buildPlan('L', concepts, 'main', true);
  const introduced = new Set<string>();
  for (const s of plan) {
    if (s.kind === 'intro') s.items.forEach((i) => introduced.add(i));
    if (s.kind === 'pick-image' || s.kind === 'pick-text') {
      assert.ok(introduced.has(s.target), `${s.target} tested before intro`);
      assert.ok(s.options.includes(s.target));
      assert.equal(new Set(s.options).size, s.options.length);
      assert.ok(s.options.length >= 2 && s.options.length <= 4);
    }
    if (s.kind === 'speak') assert.ok(introduced.has(s.target));
  }
  assert.ok(introduced.size === concepts.length);
});

test('plans are deterministic per lesson+mode', () => {
  assert.deepEqual(buildPlan('L', concepts, 'listen', true), buildPlan('L', concepts, 'listen', true));
  assert.ok(buildPlan('L', concepts, 'listen', true).every((s) => (s.kind === 'pick-image' && s.hideText) || (s.kind === 'pick-text' && s.listen)));
});

test('main plan quizzes every concept of each block of 4 right after presenting it', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const plan = buildPlan('L', ids.map((id) => ({ id, text: id, pt: id })), 'main', false);
  // first block: 2 intros, then a pick for each of a..d with the block as options
  const firstPicks = plan.slice(2, 6);
  assert.deepEqual(firstPicks.map((s) => s.kind), ['pick-image', 'pick-image', 'pick-image', 'pick-image']);
  assert.deepEqual(new Set(firstPicks.map((s: any) => s.target)), new Set(['a', 'b', 'c', 'd']));
  for (const s of firstPicks as any[]) assert.deepEqual(new Set(s.options), new Set(['a', 'b', 'c', 'd']));
});

test('write plan: every concept climbs all stages in order, phrases take turns', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  for (const seed of ['x', 'y', 'z', 'w', 'q', 'L1', 'u3l2:write']) {
  const plan = writePlan(ids, rng(seed)) as any[];
  assert.equal(plan.length, ids.length * WRITE_STAGES.length);
  for (const id of ids) assert.deepEqual(plan.filter((s) => s.target === id).map((s) => s.stage), WRITE_STAGES);
  for (let i = 1; i < plan.length; i++) assert.ok(!plan.slice(Math.max(0, i - 4), i).some((s) => s.target === plan[i].target), seed);
  }
});

test('written answers: case/punctuation free, accents warned, strict mode', () => {
  assert.equal(checkWritten("L'uomo beve.", "l'uomo beve").status, 'ok');
  assert.equal(checkWritten("L'uomo beve.", "l’uomo  beve!").status, 'ok');
  assert.equal(checkWritten('Pioverà.', 'piovera').status, 'accents');
  assert.equal(checkWritten('Pioverà.', 'piovera', true).status, 'wrong');
  const w = checkWritten('La donna mangia.', 'la dona mangia');
  assert.equal(w.status, 'wrong');
  assert.deepEqual(w.words.map((x) => x.ok), [true, false, true]);
});

test('attemptsText shows the last three results and the time change', () => {
  assert.equal(attemptsText([{ pct: 60, ms: 300000 }, { pct: 85, ms: 120000 }]), '60% → 85% · 3 min mais rápido');
  assert.equal(attemptsText([]), '');
});

test('study queue: redo first, then reprise, then new steps', async () => {
  const { buildQueue } = await import('../src/lib/study.ts');
  const now = 10 * 86400000;
  const info = (l: string, m: string) =>
    l === 'a' ? { done: true, last: { pct: 50, at: now } } : l === 'b' ? { done: true, last: { pct: 95, at: now - 5 * 86400000 } } : { done: false };
  const q = buildQueue(['a', 'b', 'c'], ['main', 'read'], info as never, now);
  assert.deepEqual(q.map((x) => `${x.kind}:${x.lessonId}:${x.mode}`), ['redo:a:main', 'redo:a:read', 'review:b:read', 'new:c:main', 'new:c:read']);
});

test('study queue grows with the goal and caps redo/reprise at a third', async () => {
  const { buildQueue } = await import('../src/lib/study.ts');
  const ids = Array.from({ length: 12 }, (_, i) => `l${i}`);
  const info = () => ({ done: false });
  assert.equal(buildQueue(ids, ['main', 'read'], info as never, 0, 3).length, 3);
  assert.equal(buildQueue(ids, ['main', 'read'], info as never, 0, 16).length, 16);
  const bad = () => ({ done: true, last: { pct: 10, at: 0 } });
  assert.equal(buildQueue(ids, ['main'], bad as never, 0, 6).filter((x) => x.kind === 'redo').length, 2);
});

// Course order: a phrase may bring at most one word the learner hasn't met yet (fixed expressions marked
// "chunk" are taught whole). Stops "una macchina rossa" showing up before "macchina" or "rosso" were taught.
test('every phrase brings at most one new word', async () => {
  const { loadCourse } = await import('./load.ts');
  const course = loadCourse('it');
  const FUNC = new Set(("il lo la i gli le l un uno una del della dei delle degli dello al alla ai alle allo agli nel nella nei nelle sul sulla sui sulle col " +
    "di a da in con su per tra fra e ed o ma non che è sono sei siamo siete ho hai ha abbiamo avete hanno c ci si mi ti li ne io tu lui lei noi voi loro " +
    "mio mia tuo tua suo sua nostro nostra questo questa quello quella molto molti molte").split(' '));
  const words = (t: string) => (t.toLowerCase().replace(/’/g, "'").match(/[a-zàèéìòù]+/g) ?? []).filter((w) => !FUNC.has(w));
  const stem = (w: string) => (w.length > 3 && /[aeiouàèéìòù]$/.test(w) ? w.slice(0, -1) : w).slice(0, 5);
  const known = new Set<string>();
  const bad: string[] = [];
  for (const u of course.units) for (const l of u.lessons) for (const c of l.concepts) {
    const ws = words(c.text);
    const fresh = ws.filter((w) => !known.has(stem(w)));
    if (ws.length > 1 && fresh.length > 1 && !c.chunk) bad.push(`${l.id} ${c.id}: ${fresh.join(', ')}`);
    ws.forEach((w) => known.add(stem(w)));
  }
  assert.deepEqual(bad, []);
});

test('right answer changes position from one screen to the next', async () => {
  const { loadCourse } = await import('./load.ts');
  const course = loadCourse('it');
  for (const u of course.units) for (const l of u.lessons) for (const mode of ['main', 'read', 'listen'] as const) {
    let prev = -1;
    for (const s of buildPlan(l.id, l.concepts, mode, true) as { target: string; options?: string[] }[]) {
      if (!s.options || s.options.length < 4) continue;
      const pos = s.options.indexOf(s.target);
      assert.ok(pos >= 0 && new Set(s.options).size === s.options.length);
      assert.notEqual(pos, prev, `${l.id} ${mode}: same position twice in a row`);
      prev = pos;
    }
  }
});

test('reading mode: pictures are chosen in silence', () => {
  const concepts = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, text: id, pt: id }));
  const plan = buildPlan('t', concepts, 'read', true) as { kind: string; silent?: boolean }[];
  assert.ok(plan.filter((s) => s.kind === 'pick-image').every((s) => s.silent));
});

test('speaking result: a hint counts as help, a first-try pass with no hint is clean', async () => {
  const { speakResult } = await import('../src/lib/score.ts');
  assert.deepEqual(speakResult(true, 1, false), { correct: 1, wrong: 0, skipped: false });
  assert.deepEqual(speakResult(true, 1, true), { correct: 1, wrong: 1, skipped: false });
  assert.deepEqual(speakResult(true, 3, false), { correct: 1, wrong: 2, skipped: false });
  assert.deepEqual(speakResult(false, 3, false), { correct: 0, wrong: 3, skipped: false });
  assert.deepEqual(speakResult(false, 0, true), { correct: 0, wrong: 1, skipped: false });
});

test('companion: the phrase playing at a given time', async () => {
  const { markAt } = await import('../src/lib/companion.ts');
  const marks = [{ id: 'a', start: 0 }, { id: 'b', start: 9.2 }, { id: 'c', start: 18.5 }];
  assert.equal(markAt(marks, 0), 0);
  assert.equal(markAt(marks, 9.19), 0);
  assert.equal(markAt(marks, 9.2), 1);
  assert.equal(markAt(marks, 100), 2);
  assert.equal(markAt([], 3), -1);
});

test('companion: what to download to listen offline (track, timings, every picture)', async () => {
  const { offlineUrls, trackUrl } = await import('../src/lib/companion.ts');
  const unit = { id: 'u1', title: 'U', color: '#000', lessons: [{ id: 'l', title: 'L', concepts: [{ id: 'a', text: 'a', pt: 'a' }, { id: 'b', text: 'b', pt: 'b' }] }] };
  assert.deepEqual(offlineUrls(unit as never, '/immersio/', 'it', [], (id) => `/immersio/img/it/${id}.jpg`), [
    trackUrl('/immersio/', 'it', 'u1', []),
    '/immersio/audio/it/unit-u1.json',
    '/immersio/img/it/a.jpg',
    '/immersio/img/it/b.jpg',
  ]);
});

test('companion: the track URL changes whenever the unit track changes (no stale audio from the cache)', async () => {
  const { trackUrl } = await import('../src/lib/companion.ts');
  const a = [{ id: 'a', start: 0 }, { id: 'b', start: 9.2 }];
  const b = [{ id: 'a', start: 0 }, { id: 'b', start: 9.2 }, { id: 'c', start: 18.4 }];
  assert.match(trackUrl('/immersio/', 'it', 'u1', a), /^\/immersio\/audio\/it\/unit-u1\.mp3\?v=\w+$/);
  assert.equal(trackUrl('/x/', 'it', 'u1', a), trackUrl('/x/', 'it', 'u1', [...a]));
  assert.notEqual(trackUrl('/x/', 'it', 'u1', a), trackUrl('/x/', 'it', 'u1', b));
});

test('companion: each play starts at a random phrase (the start of that phrase, never mid-word)', async () => {
  const { randomStart } = await import('../src/lib/companion.ts');
  const marks = [{ id: 'a', start: 0 }, { id: 'b', start: 7.5 }, { id: 'c', start: 15.1 }];
  assert.equal(randomStart(marks, () => 0), 0);
  assert.equal(randomStart(marks, () => 0.5), 7.5);
  assert.equal(randomStart(marks, () => 0.99), 15.1);
  assert.equal(randomStart([], () => 0.5), 0);
});

test('install: what the settings offer (installed, one-tap install, iPhone steps, or the browser menu)', async () => {
  const { installState } = await import('../src/lib/installState.ts');
  assert.equal(installState({ standalone: true, canPrompt: true, ios: false }), 'installed');
  assert.equal(installState({ standalone: false, canPrompt: true, ios: false }), 'prompt');
  assert.equal(installState({ standalone: false, canPrompt: false, ios: true }), 'ios');
  assert.equal(installState({ standalone: false, canPrompt: false, ios: false }), 'menu');
});

test('companion: the service worker and the page use the same media cache', async () => {
  const { MEDIA_CACHE } = await import('../src/lib/companion.ts');
  const { readFileSync } = await import('node:fs');
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  assert.match(sw, new RegExp(`const MEDIA = '${MEDIA_CACHE}'`));
});
