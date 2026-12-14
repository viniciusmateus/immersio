import { useCallback, useEffect, useRef, useState } from 'react';
import { say, sfx, stop as stopAudio } from '../lib/audio';
import { COURSE } from '../lib/course';
import { grade, LEVELS, speakResult, type Grade } from '../lib/score';
import { getSettings, useSettings } from '../lib/settings';
import { listen, micExclusive, setMicExclusive, speechSupported, type Listening } from '../lib/speech';
import type { SpeakScreen } from '../types';
import { MicIcon, PhotoCard, SpeakerButton, text, type ExerciseProps } from './shared';

/** prompt: native speaker playing · cue: "your turn" · listening · graded · idle: waiting for a tap */
type Phase = 'prompt' | 'cue' | 'listening' | 'graded' | 'idle';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Listen to the native speaker, say it, get word-by-word feedback. Passing advances on its own.
 * When the native audio ends a chime + pulsing mic signal "your turn"; with auto-mic on, listening starts by itself.
 * Free (`screen.free`): only the picture, no model first; the learner recalls and says it. The phrase and the native
 * voice come after the answer (or on "Dica", which counts as help).
 */
export default function Speak({ screen, paused, onDone }: ExerciseProps<SpeakScreen>) {
  const settings = useSettings();
  const level = LEVELS[settings.difficulty];
  const [phase, setPhase] = useState<Phase>('prompt');
  const [level01, setLevel] = useState(0);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState<Grade | null>(null);
  const [message, setMessage] = useState('');
  const [mine, setMine] = useState<string | null>(null);
  const tries = useRef(0);
  /** Free screens: the phrase is shown and the model plays only once answered or hinted. */
  const [shown, setShown] = useState(!screen.free);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const hinted = useRef(false);
  const session = useRef<Listening | null>(null);
  const finished = useRef(false);
  /** False once the screen is gone: a late timer must not answer for a screen that isn't there. */
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  /** Bumped to cancel any pending automatic step (prompt → cue → listen). */
  const seq = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const startRef = useRef<(auto: boolean) => void>(() => {});

  const autoOn = () => getSettings().autoMic && speechSupported;

  /** Play the native speaker (unless it just played), then signal the learner's turn (and listen, if auto). */
  const prompt = useCallback(async (justHeard = false) => {
    const my = ++seq.current;
    if (shownRef.current && !justHeard) {
      setPhase('prompt');
      await say(screen.target);
      if (seq.current !== my) return;
    }
    sfx.cue();
    setPhase('cue');
    if (!autoOn()) return;
    await wait(420); // let the chime finish so the recognizer doesn't hear it
    if (seq.current === my) startRef.current(true);
  }, [screen]);

  useEffect(() => {
    if (paused) return;
    // Skipped if something already started the turn (e.g. "Dica" tapped right away): the voice plays once.
    const at = seq.current;
    const t = setTimeout(() => seq.current === at && prompt(), 350);
    return () => {
      clearTimeout(t);
      seq.current++;
      session.current?.cancel();
      stopAudio();
    };
  }, [prompt, paused]);
  useEffect(() => () => void (mine && URL.revokeObjectURL(mine)), [mine]);

  const finish = useCallback(
    (passed: boolean) => {
      if (finished.current) return;
      finished.current = true;
      onDone(speakResult(passed, tries.current, hinted.current));
    },
    [onDone],
  );

  const start = useCallback(async (auto = false) => {
    if (phaseRef.current === 'listening') return session.current?.stop();
    seq.current++;
    stopAudio();
    setMessage('');
    setInterim('');
    setResult(null);
    setPhase('listening');
    const s = listen(COURSE.locale, setLevel, setInterim);
    session.current = s;
    const { alternatives, recording, error, peak } = await s.result;
    if (session.current !== s) return; // cancelled (screen left or paused)
    session.current = null;
    if (recording) setMine(URL.createObjectURL(recording));
    if (!alternatives.length) {
      setPhase('idle');
      // Our meter heard sound but the recognizer got silence: the mic can't be shared on this device.
      if (error === 'no-speech' && peak > 0.15 && !micExclusive()) {
        setMicExclusive();
        setMessage('Ajustei o microfone para o seu aparelho. Toque no microfone e fale de novo.');
        return;
      }
      setMessage(
        auto && error === 'not-allowed' ? 'Toque no microfone para falar.' // some phones only listen after a tap
        : error === 'not-allowed' || error === 'service-not-allowed' ? 'O microfone está bloqueado. Libere-o no cadeado da barra de endereço.'
        : error === 'network' ? 'Sem conexão com o serviço de reconhecimento de voz (use Chrome ou Edge; o Brave não tem).'
        : error === 'audio-capture' ? 'Não consegui acessar o microfone. Verifique se outro app está usando.'
        : error === 'aborted' ? 'O reconhecimento foi interrompido. Toque no microfone e tente de novo.'
        : peak > 0.15 ? 'Captei som, mas o reconhecimento não entendeu. Confira se o microfone padrão do sistema/navegador é o mesmo que você está usando, fale perto e devagar.'
        : 'Não ouvi nada. Toque no microfone e fale a frase.',
      );
      return;
    }
    tries.current++;
    const lv = LEVELS[getSettings().difficulty];
    const g = grade(text(screen.target), alternatives, lv);
    setResult(g);
    setPhase('graded');
    const reveal = !shownRef.current; // free screen: now the native voice, as reward and correction
    if (reveal) setShown(true);
    if (g.pass) {
      sfx.right();
      // Passed: the screen always moves on (a pause or a tap on the speaker must not hold it back).
      // Free screen: the native voice first, but never waiting on it for more than a few seconds.
      if (reveal) {
        await wait(500);
        await Promise.race([say(screen.target), wait(4000)]);
      }
      setTimeout(() => alive.current && finish(true), reveal ? 700 : 1800);
    } else {
      sfx.wrong();
      if (reveal) {
        const my = seq.current;
        await wait(500);
        if (seq.current !== my) return;
        await say(screen.target);
        if (seq.current !== my) return;
      }
      if (tries.current < lv.tries && autoOn()) {
        // Show the red words for a moment, then hear the native again and try once more.
        // A free screen just played the native voice as the correction: straight to "your turn", not a second time.
        const my = seq.current;
        await wait(2200);
        if (seq.current === my) prompt(reveal);
      }
    }
  }, [screen, finish, prompt]);
  startRef.current = start;

  useEffect(() => {
    if (paused) return;
    const h = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!(result?.pass)) start(false);
      }
      if (e.key === 'Enter' && result && !result.pass && tries.current >= level.tries) finish(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [start, paused, result, finish, level]);

  const out = tries.current >= level.tries && result && !result.pass;
  const left = level.tries - tries.current;
  const cue = phase === 'cue';
  const pct = result ? Math.round(result.score * 100) : 0;
  const hint = () => {
    // Auto-mic may already be listening: stop it, the hint comes first.
    const s = session.current;
    session.current = null;
    s?.cancel();
    hinted.current = true;
    setShown(true);
    shownRef.current = true;
    prompt(); // the model now, then the learner's turn
  };

  return (
    <div className="stage stage--split">
      <PhotoCard id={screen.target} big caption={null} />
      <div className="speak">
        <p className="stage__prompt">{shown ? 'Fale a frase' : 'Diga o que você vê'}</p>
        <div className={`speak__phrase ${shown ? '' : 'is-hidden'}`}>
          {!shown ? '?' : result
            ? result.words.map((w, i) => <span key={i} className={w.ok ? 'w-ok' : 'w-bad'}>{w.word} </span>)
            : text(screen.target)}
        </div>
        <div className="speak__listen">
          {shown ? (
            <>
              <SpeakerButton id={screen.target} label="Ouvir o nativo" />
              <SpeakerButton id={screen.target} slow />
            </>
          ) : (
            <button className="btn btn--ghost" onClick={hint}>Dica</button>
          )}
          {mine && (
            <button className="icon-btn" title="Ouvir minha voz" aria-label="Ouvir minha voz" onClick={() => new Audio(mine).play()}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></svg>
            </button>
          )}
        </div>

        {speechSupported ? (
          <>
            <button
              className={`mic ${phase === 'listening' ? 'is-on' : ''} ${cue ? 'is-cue' : ''} ${result?.pass ? 'is-pass' : ''}`}
              style={{ ['--level' as string]: level01 }}
              onClick={() => start(false)}
              disabled={!!result?.pass || !!out}
              aria-label={phase === 'listening' ? 'Parar' : 'Falar'}
            >
              <span className="mic__ring" />
              <MicIcon />
            </button>
            <p className={`speak__status ${cue || (phase === 'listening' && !interim) ? 'is-turn' : ''}`} aria-live="polite">
              {phase === 'listening' ? (interim ? `“${interim}”` : 'Sua vez! Pode falar…')
                : cue ? (settings.autoMic ? 'Sua vez!' : <>Sua vez! Toque no microfone ou aperte <kbd>Espaço</kbd></>)
                : result ? (result.pass ? `Muito bem! ${pct}%` : out ? `Ouvi: “${result.heard}”` : `${pct}% — tente de novo (${left} restante${left === 1 ? '' : 's'})`)
                : phase === 'prompt' ? 'Ouça…'
                : message || <>Toque no microfone ou aperte <kbd>Espaço</kbd></>}
            </p>
            {result && (
              <div className="meter" aria-hidden>
                <div className={`meter__fill ${result.pass ? 'is-pass' : ''}`} style={{ width: `${pct}%` }} />
              </div>
            )}
          </>
        ) : (
          <p className="speak__status">Seu navegador não tem reconhecimento de voz. Use Chrome ou Edge.</p>
        )}

        <div className="stage__actions">
          {(out || !speechSupported) && (
            <button className="btn btn--primary" onClick={() => finish(false)}>Continuar <kbd>Enter</kbd></button>
          )}
        </div>
      </div>
    </div>
  );
}
