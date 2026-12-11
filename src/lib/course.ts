import it from '../../content/it.json';
import type { Concept, Course, Lesson } from '../types';

export const COURSE = it as Course;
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

export const imageUrl = (id: string) => `${import.meta.env.BASE_URL}img/${LANG}/${id}.jpg`;
export const audioUrl = (id: string, slow = false) => `${import.meta.env.BASE_URL}audio/${LANG}/${id}${slow ? '.slow' : ''}.mp3`;

export const coverId = (l: Lesson) => l.cover ?? l.concepts[0].id;
