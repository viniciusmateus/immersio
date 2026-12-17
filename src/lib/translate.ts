/** Builds a course in another language from the base course and its translation. Pure: unit-testable in Node. */
import type { Course, Translation } from '../types.ts';

export function translateCourse(base: Course, t: Translation): Course {
  return {
    ...base,
    language: t.language,
    locale: t.locale,
    name: t.name,
    images: base.images ?? base.language,
    units: base.units.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => ({
        ...l,
        concepts: l.concepts.map(({ voice: _voice, ...c }) => ({ ...c, text: t.texts[c.id] ?? c.text, src: c.src ?? c.text })),
      })),
    })),
  };
}
