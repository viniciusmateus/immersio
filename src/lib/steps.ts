import { COURSE } from './course';
import type { Unit } from '../types';
import { attempts, runKey, summary } from './progress';
import { MODES } from './plan';
import { micState, speechSupported } from './speech';
import type { StepInfo } from './study';
import type { LessonMode } from '../types';

const noMic = () => !speechSupported || micState() === 'off';
export const lessonSummary = (lessonId: string, mode: LessonMode) => summary(runKey(lessonId, mode) + (noMic() && mode === 'main' ? ':nomic' : ''));
export const stepInfo = (lessonId: string, mode: LessonMode): StepInfo => {
  const list = attempts(lessonId, mode);
  return { done: lessonSummary(lessonId, mode).done, last: list[list.length - 1] };
};
export const availableModes = (): LessonMode[] => MODES.filter((m) => !(m.needsMic && !speechSupported)).map((m) => m.id);

export const SEL_UNIT = 'immersio.ui.unit';
export const SEL_LESSON = 'immersio.ui.lesson';
export const unitLabel = (i: number) => (COURSE.units[i].id === 'u0' ? 'Introdução' : `Unidade ${COURSE.units[0].id === 'u0' ? i : i + 1}`);
export const unitPct = (u: Unit) => Math.round(u.lessons.reduce((n, l) => n + lessonSummary(l.id, 'main').pct, 0) / u.lessons.length);
export const unitDone = (u: Unit) => u.lessons.filter((l) => lessonSummary(l.id, 'main').done).length;
/** The other steps reinforce what the main lesson teaches: they open only after it is done. */
export const isLocked = (lessonId: string, mode: LessonMode) => mode !== 'main' && !lessonSummary(lessonId, 'main').done;
export const LOCKED_HINT = 'Faça a lição principal primeiro';
