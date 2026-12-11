import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXERCISES, NEEDS_MIC } from '../exercises/registry';
import { CheckIcon, CrossIcon, MicIcon } from '../exercises/shared';
import { preload, sfx, stop } from '../lib/audio';
import { findLesson, imageUrl, coverId } from '../lib/course';
import { buildPlan, MODES } from '../lib/plan';
import { addAttempt, clearRun, loadRun, runKey, saveRun } from '../lib/progress';
import { micState, requestMic, setMicState, speechSupported } from '../lib/speech';
import type { LessonMode, ScreenResult } from '../types';
import SettingsPanel, { GearIcon } from './SettingsPanel';

/** Saved run to resume; a finished run starts over (opening "Refazer"/"Revisar" must not land on a full run). */
function resume(key: string, length: number) {
  const run = loadRun(key, length);
  return run && !run.results.every(Boolean) ? run : null;
}

export default function LessonPlayer({ lessonId, mode, onExit }: { lessonId: string; mode: LessonMode; onExit: () => void }) {
  const found = findLesson(lessonId)!;
  const { lesson } = found;
  const wantsMic = speechSupported && MODES.find((m) => m.id === mode)!.needsMic !== false;
  const [mic, setMic] = useState(micState());
  const speech = speechSupported && mic === 'granted';

  const plan = useMemo(() => {
    const p = buildPlan(lesson.id, lesson.concepts, mode, true);
    return speech ? p : p.filter((s) => !NEEDS_MIC.includes(s.kind));
  }, [lesson, mode, speech]);
  const key = runKey(lesson.id, mode) + (speech ? '' : ':nomic');

  const [results, setResults] = useState<(ScreenResult | null)[]>(() => resume(key, plan.length)?.results ?? Array(plan.length).fill(null));
  const [index, setIndex] = useState(() => Math.max(0, results.findIndex((r) => !r)));
  const [paused, setPaused] = useState(false);
  const [showText, setShowText] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nonce, setNonce] = useState(0); // remounts a screen when revisited
  // The learner confirms before moving on: a finished screen waits here for "Continuar".
  const [pending, setPending] = useState<ScreenResult | null>(null);
  const ms = useRef(resume(key, plan.length)?.ms ?? 0);
  const lastTick = useRef(Date.now());

  useEffect(() => {
    const r = resume(key, plan.length)?.results ?? Array(plan.length).fill(null);
    setResults(r);
    setIndex(Math.max(0, r.findIndex((x) => !x)));
  }, [key, plan.length]);
  useEffect(() => preload(lesson.concepts.map((c) => c.id)), [lesson]);
  useEffect(() => () => stop(), []);

  const finished = results.length > 0 && results.every(Boolean) && index >= plan.length;
  const needsMicAsk = wantsMic && mic === 'unknown' && plan.length > 0;

  const record = useCallback(
    (r: ScreenResult) => {
      const next = [...results];
      next[index] = r;
      const now = Date.now();
      ms.current += Math.min(now - lastTick.current, 60000); // idle gaps don't count
      lastTick.current = now;
      saveRun(key, next, ms.current);
      setPending(null);
      setResults(next);
      // Next unanswered screen after this one, else wrap around to any one left (after jumping ahead via the dots).
      let nextIdx = next.findIndex((x, i) => i > index && !x);
      if (nextIdx < 0) nextIdx = next.findIndex((x) => !x);
      if (nextIdx < 0) {
        nextIdx = plan.length;
        sfx.done();
        addAttempt(lesson.id, mode, next, plan.map((s) => s.kind !== 'intro'), ms.current);
      }
      setIndex(nextIdx);
      setNonce((n) => n + 1);
    },
    [index, key, plan, results, lesson.id, mode],
  );

  const onDone = useCallback((r: ScreenResult) => (plan[index]?.kind === 'intro' ? record(r) : setPending(r)), [plan, index, record]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      if (e.key === 'Escape') onExit();
      if (e.key === 'Enter' && pending) (e.preventDefault(), record(pending)); // preventDefault: a focused button must not also click
      if (e.target instanceof HTMLInputElement) return; // typing in a writing exercise
      if (e.key.toLowerCase() === 'p' && !finished) setPaused((p) => !p);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onExit, finished, settingsOpen, pending, record]);

  const screen = plan[index];
  const Exercise = screen ? (EXERCISES[screen.kind] as React.ComponentType<any>) : null;
  // Intro screens only present material: they don't count in the score.
  const graded = results.filter((r, i) => r && plan[i]?.kind !== 'intro') as ScreenResult[];
  const gradedTotal = plan.filter((s) => s.kind !== 'intro').length;
  const correct = graded.filter((r) => !r.skipped && r.wrong === 0).length;
  const wrong = graded.filter((r) => r.wrong > 0 || r.skipped).length;

  return (
    <div className="player">
      <header className="player__top">
        <button className="link-btn" onClick={onExit}>← Sair</button>
        <div className="player__title">
          <span>{lesson.title}</span>
          <small>{MODES.find((m) => m.id === mode)!.label}</small>
        </div>
        <div className="player__score">
          <button className="icon-btn" title="Configurações" aria-label="Configurações" onClick={() => setSettingsOpen(true)}><GearIcon /></button>
          <span className="pill pill--ok"><CheckIcon /> {correct}</span>
          <span className="pill pill--bad"><CrossIcon /> {wrong}</span>
        </div>
      </header>

      <main className="player__main">
        {needsMicAsk ? (
          <div className="modal">
            <div className="modal__icon"><MicIcon /></div>
            <h2>Ativar atividades de fala?</h2>
            <p>Você vai repetir as frases em voz alta e receber nota de pronúncia, palavra por palavra. O áudio é processado pelo reconhecimento de voz do navegador.</p>
            <div className="modal__actions">
              <button className="btn" onClick={() => { setMicState('off'); setMic('off'); }}>Continuar sem fala</button>
              <button className="btn btn--primary" onClick={async () => setMic((await requestMic()) ? 'granted' : 'off')}>Permitir microfone</button>
            </div>
          </div>
        ) : finished ? (
          <div className="done">
            <img className="done__photo" src={imageUrl(coverId(lesson))} alt="" />
            <h2>Lição concluída!</h2>
            <p className="done__score"><b>{Math.round((correct / Math.max(1, gradedTotal)) * 100)}%</b> de acertos de primeira</p>
            <div className="done__stats">
              <span className="pill pill--ok"><CheckIcon /> {correct}</span>
              <span className="pill pill--bad"><CrossIcon /> {wrong}</span>
            </div>
            <div className="modal__actions">
              <button className="btn" onClick={() => { clearRun(key); ms.current = 0; setResults(Array(plan.length).fill(null)); setIndex(0); setNonce((n) => n + 1); }}>Refazer</button>
              <button className="btn btn--primary" onClick={onExit}>Voltar ao curso</button>
            </div>
          </div>
        ) : Exercise && screen ? (
          <div className={`player__screen ${paused ? 'is-paused' : ''}`}>
            <Exercise key={`${index}-${nonce}`} screen={screen} showText={showText} paused={paused || settingsOpen} onDone={onDone} />
            {paused && (
              <button className="paused" onClick={() => setPaused(false)}>
                <span>Pausado</span>
                <small>clique ou aperte P para continuar</small>
              </button>
            )}
          </div>
        ) : null}
      </main>

      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      <footer className="player__bar">
        <div className="player__tools">
          <button className="icon-btn" title="Pausar (P)" aria-label="Pausar" onClick={() => setPaused((p) => !p)} disabled={finished}>
            {paused
              ? <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
              : <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" /></svg>}
          </button>
          <button className={`icon-btn ${showText ? '' : 'is-off'}`} title={showText ? 'Esconder texto' : 'Mostrar texto'} aria-label="Alternar texto" onClick={() => setShowText((s) => !s)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{!showText && <path d="M4 20L20 4" strokeLinecap="round" />}</svg>
          </button>
        </div>
        <div className="track">
          <ol className="track__bar" aria-label="Progresso da lição">
            {plan.map((sc, i) => {
              const r = results[i];
              const st = i === index && !finished ? 'current' : !r ? 'todo' : r.skipped || r.wrong > 0 ? (r.correct ? 'mixed' : 'bad') : 'ok';
              const label = `Tela ${i + 1}${sc.kind === 'intro' ? ' · apresentação' : ''}${st === 'ok' ? ' · certo de primeira' : st === 'mixed' ? ' · certo depois de errar' : st === 'bad' ? ' · errado/pulado' : ''}`;
              return (
                <li key={i} className={`seg seg--${st} ${sc.kind === 'intro' ? 'seg--intro' : ''}`}>
                  <button title={label} aria-label={label} aria-current={st === 'current' ? 'step' : undefined} onClick={() => { setIndex(i); setPending(null); setNonce((n) => n + 1); setPaused(false); }} />
                </li>
              );
            })}
          </ol>
          <span className="track__count">{Math.min(index + 1, plan.length)}<small>/{plan.length}</small></span>
        </div>
        {pending
          ? <button className="btn btn--primary" onClick={() => record(pending)}>Continuar <kbd>Enter</kbd></button>
          : <button className="link-btn" disabled={finished || needsMicAsk} onClick={() => record({ correct: 0, wrong: 0, skipped: true })}>Pular →</button>}
      </footer>
    </div>
  );
}
