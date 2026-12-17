/** Static legal pages in public/: plain web pages, reachable without the app (Google Play needs a public privacy policy URL). */
const BASE = import.meta.env.BASE_URL;
export const PRIVACY_URL = `${BASE}privacidade.html`;
export const TERMS_URL = `${BASE}termos.html`;
export const CREDITS_URL = `${BASE}creditos.html`;
