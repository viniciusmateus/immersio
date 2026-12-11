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
};

const Ctor: (new () => Rec) | undefined = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const speechSupported = !!Ctor && !!navigator.mediaDevices?.getUserMedia;

const MIC_KEY = 'immersio.mic';
export type MicState = 'unknown' | 'granted' | 'off';
export const micState = (): MicState => (localStorage.getItem(MIC_KEY) as MicState) || 'unknown';
export const setMicState = (s: MicState) => localStorage.setItem(MIC_KEY, s);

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

export interface Listening {
  /** Resolves with the recognizer's alternatives (best first) and a blob of what was said. */
  result: Promise<{ alternatives: string[]; recording: Blob | null; error?: string }>;
  stop(): void;
  cancel(): void;
}

export function listen(lang: string, onLevel: (v: number) => void, onInterim: (t: string) => void): Listening {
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

  const result = new Promise<{ alternatives: string[]; recording: Blob | null; error?: string }>((resolve) => {
    let alternatives: string[] = [];
    let error: string | undefined;
    rec.onresult = (e) => {
      const r = e.results[e.results.length - 1];
      if (r.isFinal) {
        alternatives = Array.from(r as ArrayLike<{ transcript: string }>).map((a) => a.transcript.trim());
      } else {
        onInterim(Array.from(e.results as ArrayLike<any>).map((x) => x[0].transcript).join(' '));
      }
    };
    rec.onerror = (e) => {
      error = e.error; // 'no-speech' | 'not-allowed' | 'network' | 'aborted' ...
    };
    rec.onend = () => {
      cancelAnimationFrame(raf);
      const finish = () => {
        stream?.getTracks().forEach((t) => t.stop());
        ctx?.close();
        onLevel(0);
        resolve({ alternatives: cancelled ? [] : alternatives, recording: chunks.length ? new Blob(chunks, { type: recorder?.mimeType }) : null, error });
      };
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = finish;
        recorder.stop();
      } else finish();
    };
  });

  navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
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
        onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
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

  rec.start();
  return {
    result,
    stop: () => rec.stop(),
    cancel: () => {
      cancelled = true;
      rec.abort();
    },
  };
}
