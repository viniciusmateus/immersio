import structure from '../../content/course.json';
import italian from '../../content/phrases/it.json';
import type { Concept, Course, CourseStructure, Lesson, Phrases } from '../types';
import type { PlanContext } from './plan';
import { conflictRule } from './similar';
import { buildCourse } from './build';
import { currentLanguage } from './profiles';
import IMAGE_VERSIONS from 'virtual:image-versions';

/** Phrases of the other languages: loaded only for the language being studied (one small file each). */
const phrases = import.meta.glob<Phrases>(['../../content/phrases/*.json', '!../../content/phrases/it.json'], { import: 'default' });
const lang = currentLanguage();
const load = phrases[`../../content/phrases/${lang}.json`];
const ref = italian as Phrases;

/** The course in the current language, fixed for the page's lifetime: switching language reloads the app. */
export const COURSE: Course = buildCourse(structure as CourseStructure, load ? await load() : ref, ref);
const LANG = COURSE.language;

const byId = new Map<string, Concept>();
for (const u of COURSE.units) for (const l of u.lessons) for (const c of l.concepts) byId.set(c.id, c);

export function concept(id: string): Concept {
  const c = byId.get(id);
  if (!c) throw new Error(`Unknown concept ${id}`);
  return c;
}

export function findLesson(id: string): { lesson: Lesson; unitIndex: number; lessonIndex: number } | null {
  for (const [ui, u] of COURSE.units.entries()) {
    const li = u.lessons.findIndex((l) => l.id === id);
    if (li >= 0) return { lesson: u.lessons[li], unitIndex: ui, lessonIndex: li };
  }
  return null;
}

/** Versioned by content (?v=…): a photo replaced in a deploy is fetched anew instead of shown from the cache. */
/** Pictures are the same in every language (one folder, public/img/it/, its old name kept so caches and credits stay valid). */
export const imageUrl = (id: string) => `${import.meta.env.BASE_URL}img/it/${id}.jpg${IMAGE_VERSIONS[id] ? `?v=${IMAGE_VERSIONS[id]}` : ''}`;
export const audioUrl = (id: string, slow = false) => `${import.meta.env.BASE_URL}audio/${LANG}/${id}${slow ? '.slow' : ''}.mp3`;

export const coverId = (l: Lesson) => l.cover ?? l.concepts[0].id;

const conflicts = conflictRule(COURSE.confusable);
const lessons = COURSE.units.flatMap((u) => u.lessons);

/** Options rules for a lesson; borrowed distractors come from the nearest lessons, earlier ones first. */
export function planContext(lessonId: string): PlanContext {
  const i = lessons.findIndex((l) => l.id === lessonId);
  const near = [...lessons.slice(0, i).reverse(), ...lessons.slice(i + 1)];
  return { conflicts, reserve: near.flatMap((l) => l.concepts) };
}
