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
