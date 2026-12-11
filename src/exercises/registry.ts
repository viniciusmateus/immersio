import type { ComponentType } from 'react';
import type { Screen, ScreenKind } from '../types';
import Intro from './Intro';
import PickImage from './PickImage';
import PickText from './PickText';
import Speak from './Speak';
import Write from './Write';
import type { ExerciseProps } from './shared';

/**
 * Every screen kind -> the component that plays it.
 * New lesson type: add its interface to `Screen` in types.ts, write the component, register it here,
 * and emit it from a plan in lib/plan.ts.
 */
export const EXERCISES: { [K in ScreenKind]: ComponentType<ExerciseProps<Extract<Screen, { kind: K }>>> } = {
  intro: Intro,
  'pick-image': PickImage,
  'pick-text': PickText,
  speak: Speak,
  write: Write,
};

/** Screens that need a microphone (dropped when the learner continues without speech). */
export const NEEDS_MIC: ScreenKind[] = ['speak'];
