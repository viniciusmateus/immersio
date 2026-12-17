import { audioUrl, concept, COURSE } from './course';

let current: HTMLAudioElement | null = null;
/** Ends the `say()` still waiting on `current`: a paused recording never fires `ended`, so whoever awaited it would hang. */
let release: (() => void) | null = null;
const cache = new Map<string, HTMLAudioElement>();

function el(src: string) {
  let a = cache.get(src);
  if (!a) {
    a = new Audio(src);
    a.preload = 'auto';
    cache.set(src, a);
  }
  return a;
}

/** Warm the cache so the first click plays instantly. */
export function preload(ids: string[]) {
  for (const id of ids) el(audioUrl(id));
}

export function stop() {
  release?.();
  if (current) {
    current.pause();
    current.currentTime = 0;
  }
  speechSynthesis?.cancel();
}

/** Plays a concept's native recording; falls back to the browser voice if the file is missing. Resolves when done
 * (or `early` seconds before the end: the recordings close with a little silence). */
export function say(id: string, slow = false, early = 0): Promise<void> {
  stop();
  const a = el(audioUrl(id, slow));
  current = a;
  return new Promise((resolve) => {
    const done = () => {
      a.removeEventListener('ended', done);
      a.removeEventListener('error', fail);
      a.removeEventListener('timeupdate', tick);
      if (release === done) release = null;
      resolve();
    };
    const fail = () => {
      a.removeEventListener('ended', done);
      a.removeEventListener('error', fail);
      a.removeEventListener('timeupdate', tick);
      if (release === done) release = null;
      const u = new SpeechSynthesisUtterance(concept(id).text);
      u.lang = COURSE.locale;
      u.rate = slow ? 0.6 : 0.95;
      u.onend = u.onerror = () => resolve();
      speechSynthesis.speak(u);
    };
    const tick = () => {
      if (early && a.duration && a.currentTime >= a.duration - early) done();
    };
    if (early) a.addEventListener('timeupdate', tick);
    a.addEventListener('ended', done);
    release = done;
    a.addEventListener('error', fail);
    a.currentTime = 0;
    a.play().catch(() => resolve()); // autoplay blocked: the replay button is still there
  });
}

/* ---------- feedback sounds, synthesized (no files) ---------- */
let ctx: AudioContext | null = null;
function tone(freqs: number[], dur: number, type: OscillatorType, gain = 0.12) {
  ctx ??= new AudioContext();
  const t0 = ctx.currentTime;
  freqs.forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = type;
    o.frequency.value = f;
    const start = t0 + i * dur * 0.6;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(ctx!.destination);
    o.start(start);
    o.stop(start + dur + 0.02);
  });
}
export const sfx = {
  right: () => tone([660, 990], 0.22, 'sine'),
  wrong: () => tone([220, 180], 0.2, 'triangle', 0.1),
  done: () => tone([523, 659, 784, 1047], 0.25, 'sine'),
  /** "Your turn": short bright rising chime. */
  cue: () => tone([784, 1175], 0.16, 'sine', 0.1),
};
