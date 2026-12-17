/** A course = the language-neutral structure (content/course.json) + one language's phrases (content/phrases/<lang>.json).
 * Pure: unit-testable in Node. */
import type { Course, CourseStructure, Phrases } from '../types.ts';

/**
 * `ref` = the reference language's phrases (Italian). Which phrases may be options of one question depends on what the
 * pictures show; the rule that finds "the same thing" reads the reference phrase, so every language asks the same questions.
 */
export function buildCourse(s: CourseStructure, p: Phrases, ref: Phrases = p): Course {
  const chunk = new Set(p.chunk ?? []);
  return {
    language: p.language,
    locale: p.locale,
    name: p.name,
    confusable: s.confusable,
    units: s.units.map((u) => ({
      ...u,
      lessons: u.lessons.map((l) => ({
        ...l,
        concepts: l.concepts.map((c) => ({
          id: c.id,
          pt: c.pt,
          text: p.phrases[c.id] ?? '',
          ref: ref.phrases[c.id],
          ...(chunk.has(c.id) ? { chunk: true } : {}),
          ...(c.center !== undefined ? { center: c.center } : {}),
        })),
      })),
    })),
  };
}
