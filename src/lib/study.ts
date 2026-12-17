import type { LessonMode } from '../types';

export interface StepInfo { done: boolean; last?: { pct: number; at: number } }
export interface StudyItem { lessonId: string; mode: LessonMode; kind: 'redo' | 'review' | 'new'; pct?: number; days?: number }

const DAY = 86400000;
export const REDO_BELOW = 70;
const REVIEW_AFTER_DAYS = 3;

/**
 * Today's suggested session, in order: redo what went badly (under REDO_BELOW), a quick reprise of what was done
 * a few days ago, then the next new steps of the course. It only suggests; nothing is locked.
 */
export function buildQueue(lessonIds: string[], modes: LessonMode[], info: (lessonId: string, mode: LessonMode) => StepInfo, now = Date.now(), max = 5): StudyItem[] {
  const cap = Math.max(2, Math.floor(max / 3)); // redo and reprise each take up to a third of the session
  const redo: StudyItem[] = [];
  const review: StudyItem[] = [];
  const fresh: StudyItem[] = [];
  for (const lessonId of lessonIds) {
    for (const mode of modes) {
      const s = info(lessonId, mode);
      if (!s.done) {
        if (fresh.length < max) fresh.push({ lessonId, mode, kind: 'new' });
      } else if (s.last && s.last.pct < REDO_BELOW) redo.push({ lessonId, mode, kind: 'redo', pct: s.last.pct });
      else if (s.last && mode === 'main' && now - s.last.at >= REVIEW_AFTER_DAYS * DAY) review.push({ lessonId, mode: 'read', kind: 'review', days: Math.floor((now - s.last.at) / DAY) });
    }
  }
  redo.sort((a, b) => a.pct! - b.pct!);
  review.sort((a, b) => b.days! - a.days!);
  return [...redo.slice(0, cap), ...review.slice(0, cap), ...fresh].slice(0, max);
}
