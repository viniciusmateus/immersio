import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXERCISES } from '../exercises/registry';
import { CheckIcon, CrossIcon, MicIcon } from '../exercises/shared';
import { preload, sfx, stop } from '../lib/audio';
import { imagesReady, isDecoded, loadImage, screenImages } from '../lib/images';
import { findLesson, imageUrl, coverId, planContext } from '../lib/course';
import { lessonPlan, MODES } from '../lib/plan';
import { addAttempt, clearRun, loadRun, runKey, saveRun } from '../lib/progress';
import { ADVANCE_DELAY } from '../lib/settings';
import { micState, requestMic, setMicState, speechSupported } from '../lib/speech';
import type { LessonMode, Screen, ScreenResult } from '../types';
import SettingsPanel, { GearIcon } from './SettingsPanel';
import { PRIVACY_URL } from '../lib/legal';

/** Saved run to resume; a finished run starts over (opening "Refazer"/"Revisar" must not land on a full run). */
function resume(key: string, plan: Screen[]) {
  const run = loadRun(key, plan);
  return run && !run.results.every(Boolean) ? run : null;
}

const KIND_LABEL: Record<string, string> = {
  intro: 'apresentação', 'pick-image': 'escolher imagem', 'pick-text': 'escolher frase', speak: 'falar', write: 'escrever',
};

export default function LessonPlayer({ lessonId, mode, onExit }: { lessonId: string; mode: LessonMode; onExit: () => void }) {
  const found = findLesson(lessonId)!;
  const { lesson } = found;
  const wantsMic = speechSupported && MODES.find((m) => m.id === mode)!.needsMic !== false;
  const [mic, setMic] = useState(micState());
  const speech = speechSupported && mic === 'granted';

  const plan = useMemo(() => lessonPlan(lesson.id, lesson.concepts, mode, speech, planContext(lesson.id)), [lesson, mode, speech]);
  const key = runKey(lesson.id, mode) + (speech ? '' : ':nomic');

  const [results, setResults] = useState<(ScreenResult | null)[]>(() => resume(key, plan)?.results ?? Array(plan.length).fill(null));
  const [index, setIndex] = useState(() => Math.max(0, results.findIndex((r) => !r)));
  const [paused, setPaused] = useState(false);
  const [showText, setShowText] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nonce, setNonce] = useState(0); // remounts a screen when revisited
  // The learner confirms before moving on: a finished screen waits here for "Continuar".
  const [pending, setPending] = useState<ScreenResult | null>(null);
  const ms = useRef(resume(key, plan)?.ms ?? 0);
  const lastTick = useRef(Date.now());

  useEffect(() => {
    const r = resume(key, plan)?.results ?? Array(plan.length).fill(null);
    setResults(r);
    setIndex(Math.max(0, r.findIndex((x) => !x)));
  }, [key, plan]);
  useEffect(() => preload(lesson.concepts.map((c) => c.id)), [lesson]);
  // Photos: the whole lesson starts loading at once; each screen opens only when its own pictures are decoded.
  useEffect(() => void lesson.concepts.forEach((c) => loadImage(c.id)), [lesson]);
  useEffect(() => () => stop(), []);
  // Keep the phone screen on during a lesson (speaking exercises have no taps for a while). Re-asked when the tab comes back.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* battery saver or unsupported: the phone just sleeps as usual */ }
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      document.removeEventListener('visibilitychange', ask);
      lock?.release().catch(() => {});
    };
  }, []);

  const finished = results.length > 0 && results.every(Boolean) && index >= plan.length;
  const needsMicAsk = wantsMic && mic === 'unknown' && plan.length > 0;

  const record = useCallback(
    (r: ScreenResult) => {
      const next = [...results];
      next[index] = r;
      const now = Date.now();
      ms.current += Math.min(now - lastTick.current, 60000); // idle gaps don't count
      lastTick.current = now;
      saveRun(key, next, ms.current, plan);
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

  // After a correct answer, move on by itself (the "Continuar" button fills up meanwhile); pausing holds it.
  const autoAdvance = !!pending && pending.correct > 0 && !pending.skipped && !paused && !settingsOpen;
  useEffect(() => {
    if (!autoAdvance || !pending) return;
    const t = setTimeout(() => record(pending), ADVANCE_DELAY * 1000);
    return () => clearTimeout(t);
  }, [autoAdvance, pending, record]);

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
  const screenKey = `${index}-${nonce}`;
  const [shownKey, setShownKey] = useState('');
  useEffect(() => {
    let live = true;
    imagesReady(screenImages(plan[index])).then(() => live && setShownKey(screenKey));
    screenImages(plan[index + 1]).forEach(loadImage); // and the next one, first in line
    return () => void (live = false);
  }, [screenKey, plan, index]);
  const imagesIn = shownKey === screenKey || screenImages(screen).every(isDecoded);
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
            <p>Você vai repetir as frases em voz alta e receber nota de pronúncia, palavra por palavra.</p>
            <p className="modal__fine">Para isso, o Immersio usa o microfone só durante as atividades de fala. O áudio é enviado ao serviço de reconhecimento de voz do Google, que o transforma em texto para dar a nota. O Immersio não guarda nem recebe sua voz: a gravação para comparar com o nativo fica só na memória do aparelho e some ao sair do exercício. <a href={PRIVACY_URL + '#dados'} target="_blank" rel="noreferrer">Política de Privacidade</a></p>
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
        ) : null}
        {paused && !finished && !needsMicAsk && (
          <div className="pause" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <h2 id="pause-title">Pausado</h2>
            <p className="pause__hint">Escolha uma tela para ir até ela, ou continue de onde parou.</p>
            <ol className="pause__grid" aria-label="Telas da lição">
              {plan.map((sc, i) => {
                const r = results[i];
                const st = i === index ? 'current' : !r ? 'todo' : r.skipped || r.wrong > 0 ? (r.correct ? 'mixed' : 'bad') : 'ok';
                const label = `Tela ${i + 1} · ${KIND_LABEL[sc.kind]}${st === 'ok' ? ' · certo de primeira' : st === 'mixed' ? ' · certo depois de errar' : st === 'bad' ? ' · errado/pulado' : st === 'current' ? ' · atual' : ''}`;
                return (
                  <li key={i}>
                    <button className={`step step--${st}`} title={label} aria-label={label} aria-current={st === 'current' ? 'step' : undefined}
                      onClick={() => { setIndex(i); setPending(null); setNonce((n) => n + 1); setPaused(false); }}>
                      {i + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="pause__legend" aria-hidden>
              <span><i className="step--ok" />certo</span><span><i className="step--mixed" />depois de errar</span><span><i className="step--bad" />errado/pulado</span>
            </div>
            <div className="pause__actions">
              <button className="btn" onClick={() => { setPaused(false); record(pending ?? { correct: 0, wrong: 0, skipped: true }); }}>Pular esta tela</button>
              <button className="btn btn--primary" onClick={() => setPaused(false)}>Continuar <kbd>P</kbd></button>
            </div>
          </div>
        )}
        {!needsMicAsk && !finished && Exercise && screen && !imagesIn ? <div className="player__loading" aria-label="Carregando" /> : null}
        {!needsMicAsk && !finished && Exercise && screen && imagesIn ? (
          <div className="player__screen" hidden={paused}>
            <Exercise key={`${index}-${nonce}`} screen={screen} showText={showText} paused={paused || settingsOpen} onDone={onDone} />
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
        <span className="counter" aria-label={`Tela ${Math.min(index + 1, plan.length)} de ${plan.length}`}>
          {Math.min(index + 1, plan.length)}<small>/{plan.length}</small>
        </span>
        {pending && !autoAdvance
          ? <button className="btn btn--primary" onClick={() => record(pending)}>Continuar <kbd>Enter</kbd></button>
          : <span aria-hidden />}
      </footer>
    </div>
  );
}
