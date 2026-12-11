import { useCallback, useEffect, useRef, useState } from 'react';
import { say, sfx, stop as stopAudio } from '../lib/audio';
import { COURSE } from '../lib/course';
import { grade, type Grade } from '../lib/score';
import { listen, micExclusive, setMicExclusive, speechSupported, type Listening } from '../lib/speech';
import type { SpeakScreen } from '../types';
import { MicIcon, PhotoCard, SpeakerButton, text, type ExerciseProps } from './shared';

const MAX_TRIES = 3;
type Phase = 'idle' | 'listening' | 'graded';

/** Listen to the native speaker, say it, get word-by-word feedback. Passing advances on its own. */
export default function Speak({ screen, paused, onDone }: ExerciseProps<SpeakScreen>) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(0);
  const [interim, setInterim] = useState('');
  const [result, setResult] = useState<Grade | null>(null);
  const [message, setMessage] = useState('');
  const [mine, setMine] = useState<string | null>(null);
  const tries = useRef(0);
  const session = useRef<Listening | null>(null);
  const finished = useRef(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => say(screen.target), 350);
    return () => {
      clearTimeout(t);
      session.current?.cancel();
    };
  }, [screen, paused]);
  useEffect(() => () => void (mine && URL.revokeObjectURL(mine)), [mine]);

  const finish = useCallback(
    (passed: boolean) => {
      if (finished.current) return;
      finished.current = true;
      onDone({ correct: passed ? 1 : 0, wrong: passed ? Math.max(0, tries.current - 1) : tries.current, skipped: false });
    },
    [onDone],
  );

  const start = useCallback(async () => {
    if (phase === 'listening') return session.current?.stop();
    stopAudio();
    setMessage('');
    setInterim('');
    setResult(null);
    setPhase('listening');
    const s = listen(COURSE.locale, setLevel, setInterim);
    session.current = s;
    const { alternatives, recording, error, peak } = await s.result;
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
        error === 'not-allowed' || error === 'service-not-allowed' ? 'O microfone está bloqueado. Libere-o no cadeado da barra de endereço.'
        : error === 'network' ? 'Sem conexão com o serviço de reconhecimento de voz (use Chrome ou Edge; o Brave não tem).'
        : error === 'audio-capture' ? 'Não consegui acessar o microfone. Verifique se outro app está usando.'
        : error === 'aborted' ? 'O reconhecimento foi interrompido. Toque no microfone e tente de novo.'
        : peak > 0.15 ? 'Captei som, mas o reconhecimento não entendeu. Confira se o microfone padrão do sistema/navegador é o mesmo que você está usando, fale perto e devagar.'
        : 'Não ouvi nada. Toque no microfone e fale a frase.',
      );
      return;
    }
    tries.current++;
    const g = grade(text(screen.target), alternatives);
    setResult(g);
    setPhase('graded');
    if (g.pass) {
      sfx.right();
      setTimeout(() => finish(true), 1800);
    } else {
      sfx.wrong();
    }
  }, [phase, screen, finish]);

  useEffect(() => {
    if (paused) return;
    const h = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!(result?.pass)) start();
      }
      if (e.key === 'Enter' && result && !result.pass && tries.current >= MAX_TRIES) finish(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [start, paused, result, finish]);

  const out = tries.current >= MAX_TRIES && result && !result.pass;
  const pct = result ? Math.round(result.score * 100) : 0;

  return (
    <div className="stage stage--split">
      <PhotoCard id={screen.target} big caption={null} />
      <div className="speak">
        <p className="stage__prompt">Fale a frase</p>
        <div className="speak__phrase">
          {result
            ? result.words.map((w, i) => <span key={i} className={w.ok ? 'w-ok' : 'w-bad'}>{w.word} </span>)
            : text(screen.target)}
        </div>
        <div className="speak__listen">
          <SpeakerButton id={screen.target} label="Ouvir o nativo" />
          <SpeakerButton id={screen.target} slow />
          {mine && (
            <button className="icon-btn" title="Ouvir minha voz" aria-label="Ouvir minha voz" onClick={() => new Audio(mine).play()}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></svg>
            </button>
          )}
        </div>

        {speechSupported ? (
          <>
            <button
              className={`mic ${phase === 'listening' ? 'is-on' : ''} ${result?.pass ? 'is-pass' : ''}`}
              style={{ ['--level' as string]: level }}
              onClick={start}
              disabled={!!result?.pass || !!out}
              aria-label={phase === 'listening' ? 'Parar' : 'Falar'}
            >
              <span className="mic__ring" />
              <MicIcon />
            </button>
            <p className="speak__status">
              {phase === 'listening' ? (interim ? `“${interim}”` : 'Ouvindo…')
                : result ? (result.pass ? `Muito bem! ${pct}%` : out ? `Ouvi: “${result.heard}”` : `${pct}% — tente de novo (${MAX_TRIES - tries.current} restante${MAX_TRIES - tries.current === 1 ? '' : 's'})`)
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
