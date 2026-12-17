/** Languages the app teaches. Each one is content/phrases/<id>.json + public/audio/<id>/ (see tests/languages.test.ts). */
export const LANGUAGES = [
  { id: 'it', name: 'Italiano', flag: '🇮🇹', hello: 'Ciao!', sample: 'Buongiorno! Come stai?' },
  { id: 'en', name: 'Inglês', flag: '🇺🇸', hello: 'Hi!', sample: 'Good morning! How are you?' },
  { id: 'es', name: 'Espanhol', flag: '🇲🇽', hello: '¡Hola!', sample: '¡Buenos días! ¿Cómo estás?' },
  { id: 'fr', name: 'Francês', flag: '🇫🇷', hello: 'Salut !', sample: 'Bonjour ! Comment ça va ?' },
  { id: 'de', name: 'Alemão', flag: '🇩🇪', hello: 'Hallo!', sample: 'Guten Morgen! Wie geht es dir?' },
] as const;

export type LanguageId = (typeof LANGUAGES)[number]['id'];
export const BASE_LANGUAGE: LanguageId = 'it';
export const isLanguage = (x: unknown): x is LanguageId => LANGUAGES.some((l) => l.id === x);
export const languageInfo = (id: string) => LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];

/** The language chosen on this device (first screen), remembered so it isn't asked again. */
const DEVICE_KEY = 'immersio.lang';
export function deviceLanguage(): LanguageId | null {
  const l = localStorage.getItem(DEVICE_KEY);
  return isLanguage(l) ? l : null;
}
export const setDeviceLanguage = (l: LanguageId) => localStorage.setItem(DEVICE_KEY, l);
