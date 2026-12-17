export interface Concept {
  id: string;
  text: string; // phrase in the language being learned
  pt: string; // meaning in Portuguese (only shown on demand)
  /** The reference (Italian) phrase: the "same thing" rule for options reads it, so every language asks the same questions. */
  ref?: string;
  /** Fixed expression or compound name ("Come stai?", "il pronto soccorso"): taught as one piece, may bring several new words. */
  chunk?: boolean;
  /** Where the subject is in the original photo, 0 = left edge, 1 = right edge (build scripts only): the 4:3 crop is centred on it. */
  center?: number;
}

export interface Lesson {
  id: string;
  title: string;
  /** Concept whose photo represents the lesson on cards (default: the first one). */
  cover?: string;
  concepts: Concept[];
}

export interface Unit {
  id: string;
  title: string;
  color: string;
  lessons: Lesson[];
}

/** A course in one language: the structure with that language's phrases (src/lib/build.ts). */
export interface Course {
  language: string;
  locale: string; // BCP-47, used by speech recognition
  name: string;
  units: Unit[];
  /**
   * Concepts whose pictures could be taken for one another without sharing a word ("l'inverno" / "Nevica."):
   * never options of the same question. Same-noun phrases ("un fiore" / "un fiore giallo") are caught automatically.
   */
  confusable?: string[][];
}

/* ---------- Content files ---------- */

/** content/course.json: what every language shares. A concept is a picture and a meaning. */
export interface StructureConcept {
  id: string;
  pt: string;
  /** The person in the picture says the phrase in the first person ("Sono stanco"): their gender, for grammar and voice. */
  speaker?: 'f' | 'm';
  query?: string; // Wikimedia search (scripts/images.py)
  prompt?: string; // generated picture (scripts/generate.py)
  center?: number;
}
export interface CourseStructure {
  units: (Omit<Unit, 'lessons'> & { lessons: (Omit<Lesson, 'concepts'> & { concepts: StructureConcept[] })[] })[];
  confusable?: string[][];
}

/** content/phrases/<lang>.json: one language's phrase for every concept. */
export interface Phrases {
  language: string;
  locale: string;
  name: string;
  voices: string[];
  phrases: Record<string, string>;
  chunk?: string[];
  /** How the voice should read a phrase it would get wrong (loanwords: "il compiùter"). Audio script only. */
  say?: Record<string, string>;
  /** A fixed voice for one phrase. Audio script only. */
  voice?: Record<string, string>;
}

/* ---------- Screens: one per step of a lesson. Add a new kind here + in exercises/registry.ts ---------- */

/** Pictures with captions; the learner just listens (and may repeat). */
export interface IntroScreen { kind: 'intro'; items: string[] }
/** Hear (and maybe read) a phrase, click the matching picture. */
export interface PickImageScreen { kind: 'pick-image'; target: string; options: string[]; hideText?: boolean; /** reading: no voice until the right picture is picked */ silent?: boolean }
/** See one picture, click the matching phrase. */
export interface PickTextScreen { kind: 'pick-text'; target: string; options: string[]; /** hear the phrase (no picture) and choose it written */ listen?: boolean }
/** See a picture + phrase, say it out loud. */
export interface SpeakScreen { kind: 'speak'; target: string; /** say it from the picture alone: no model before, the native voice comes after */ free?: boolean }

/**
 * Type the phrase. Stages get harder: fill in missing letters (picture + audio) -> picture + audio ->
 * picture only -> audio only (dictation).
 */
export type WriteStage = 'fill' | 'see-hear' | 'see' | 'hear';
export interface WriteScreen { kind: 'write'; target: string; stage: WriteStage }

export type Screen = IntroScreen | PickImageScreen | PickTextScreen | SpeakScreen | WriteScreen;
export type ScreenKind = Screen['kind'];

/** Result of one screen: null = not done yet. Intro screens are always "correct". */
export interface ScreenResult { correct: number; wrong: number; skipped?: boolean }

export type LessonMode = 'main' | 'listen' | 'read' | 'write' | 'speak';
