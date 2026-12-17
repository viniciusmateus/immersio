export interface Concept {
  id: string;
  text: string; // target-language phrase
  /** Translated courses: the base (Italian) phrase. Which phrases may be options of one question depends on the
   * pictures, so it is decided on the base phrases, the same in every language. */
  src?: string;
  pt: string; // translation (only shown on demand)
  query?: string; // image search term (build scripts only)
  prompt?: string; // when set, the picture is generated from this description (scripts/generate.py)
  voice?: string;
  /** What the voice reads when the phrase is a loanword it would say in English ("il compiùter"): audio script only. */
  say?: string;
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
  /** Folder of the pictures (public/img/<images>/), when they are another course's: translated courses share the Italian ones. */
  images?: string;
}

/** A course in another language (content/<lang>.json): the base course's phrases translated, by concept id. */
export interface Translation {
  language: string;
  locale: string;
  name: string;
  voices: string[];
  texts: Record<string, string>;
  /** First-person phrases said by the pictured person: their gender, so the voice matches. */
  speaker?: Record<string, 'f' | 'm'>;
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
