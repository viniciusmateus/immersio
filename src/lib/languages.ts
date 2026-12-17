/** Courses the app offers. Italian is the base course (content/it.json); the others translate its phrases (content/<id>.json). */
export const LANGUAGES = [
  { id: 'it', name: 'Italiano', flag: '🇮🇹' },
  { id: 'en', name: 'Inglês', flag: '🇺🇸' },
  { id: 'es', name: 'Espanhol', flag: '🇲🇽' },
  { id: 'fr', name: 'Francês', flag: '🇫🇷' },
  { id: 'de', name: 'Alemão', flag: '🇩🇪' },
] as const;

export type LanguageId = (typeof LANGUAGES)[number]['id'];
export const BASE_LANGUAGE: LanguageId = 'it';
export const isLanguage = (x: unknown): x is LanguageId => LANGUAGES.some((l) => l.id === x);
