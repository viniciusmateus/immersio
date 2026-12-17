/**
 * Speech recognition (Web Speech API, Chrome/Edge) + live mic level + a recording of the learner,
 * so they can compare their voice with the native speaker.
 */

type Rec = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onsoundend: (() => void) | null;
};

const Ctor: (new () => Rec) | undefined = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const speechSupported = !!Ctor && !!navigator.mediaDevices?.getUserMedia;

const MIC_KEY = 'immersio.mic';
export type MicState = 'unknown' | 'granted' | 'off';
export const micState = (): MicState => (localStorage.getItem(MIC_KEY) as MicState) || 'unknown';
/** Speaking exercises are in play: the browser can listen and the learner allowed it. */
export const speechOn = () => speechSupported && micState() === 'granted';
export const setMicState = (s: MicState) => localStorage.setItem(MIC_KEY, s);

/**
 * Phones (and some desktops) give the mic to one capture at a time: if we open our own stream for the
 * level meter / recording, the recognizer gets silence. In "exclusive" mode only the recognizer uses the mic.
 */
const EXCLUSIVE_KEY = 'immersio.mic.exclusive';
const isMobile = (): boolean =>
  (navigator as any).userAgentData?.mobile ?? /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
export const micExclusive = (): boolean => localStorage.getItem(EXCLUSIVE_KEY) === '1' || isMobile();
export const setMicExclusive = () => localStorage.setItem(EXCLUSIVE_KEY, '1');

/** Ask for the mic once; remembers the answer. */
export async function requestMic(): Promise<boolean> {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
    setMicState('granted');
    return true;
  } catch {
    setMicState('off');
    return false;
  }
}

export interface ListenResult {
  alternatives: string[];
  recording: Blob | null;
  error?: string;
  /** Loudest mic level seen (0–1): sound reached the meter even if the recognizer heard nothing. */
  peak: number;
}

export interface Listening {
  /** Resolves with the recognizer's alternatives (best first) and a blob of what was said. */
  result: Promise<ListenResult>;
  stop(): void;
  cancel(): void;
}

export function listen(lang: string, onLevel: (v: number) => void, onInterim: (t: string) => void): Listening {
  const exclusive = micExclusive();
  const rec = new Ctor!();
  rec.lang = lang;
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;

  let stream: MediaStream | null = null;
  let raf = 0;
  let ctx: AudioContext | null = null;
  let recorder: MediaRecorder | null = null;
  const chunks: Blob[] = [];
  let cancelled = false;
  let peak = 0;

  const result = new Promise<ListenResult>((resolve) => {
    let alternatives: string[] = [];
    let interim = '';
    let error: string | undefined;
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      if (r.isFinal) {
        alternatives = Array.from(r as ArrayLike<{ transcript: string }>).map((a) => a.transcript.trim()).filter(Boolean);
      } else {
        interim = Array.from(e.results as ArrayLike<any>).map((x) => x[0].transcript).join(' ').trim();
        onInterim(interim);
      }
      if (exclusive) onLevel(0.35 + Math.random() * 0.45); // no meter: pulse with what the recognizer hears
    };
    rec.onerror = (e) => {
      error = e.error; // 'no-speech' | 'not-allowed' | 'network' | 'aborted' | 'audio-capture' ...
      console.warn('[immersio] speech recognition error:', e.error, e.message ?? '');
    };
    rec.onend = () => {
      cancelAnimationFrame(raf);
      const finish = () => {
        stream?.getTracks().forEach((t) => t.stop());
        ctx?.close();
        onLevel(0);
        // Stopped before Chrome finalized the phrase: grade what it had heard so far.
        const heard = alternatives.length ? alternatives : interim ? [interim] : [];
        resolve({ alternatives: cancelled ? [] : heard, recording: chunks.length ? new Blob(chunks, { type: recorder?.mimeType }) : null, error: heard.length ? undefined : error, peak });
      };
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = finish;
        recorder.stop();
      } else finish();
    };
  });

  // Open the meter/recorder only once the recognizer has the mic, so they never race for the device.
  const openMeter = () => navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((s) => {
      if (cancelled) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const v = Math.min(1, Math.sqrt(sum / buf.length) * 4);
        if (v > peak) peak = v;
        onLevel(v);
        raf = requestAnimationFrame(tick);
      };
      tick();
      try {
        recorder = new MediaRecorder(s);
        recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        recorder.start();
      } catch {
        recorder = null;
      }
    })
    .catch(() => {});

  let meterOpened = false;
  const once = () => {
    if (meterOpened || cancelled) return;
    meterOpened = true;
    openMeter();
  };
  if (exclusive) {
    rec.onsoundstart = () => onLevel(0.4);
    rec.onsoundend = () => onLevel(0);
  } else {
    rec.onaudiostart = once;
    setTimeout(once, 800); // fallback if audiostart never fires
  }

  try {
    rec.start();
  } catch (e) {
    console.warn('[immersio] could not start recognition', e);
  }
  return {
    result,
    stop: () => rec.stop(),
    cancel: () => {
      cancelled = true;
      rec.abort();
    },
  };
}
