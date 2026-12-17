import { useState } from 'react';
import { COURSE } from '../lib/course';
import { MODES } from '../lib/plan';
import type { Profile } from '../lib/profiles';
import { attempts } from '../lib/progress';
import { isLocked, lessonSummary, LOCKED_HINT, SEL_LESSON, SEL_UNIT as SEL, unitLabel } from '../lib/steps';
import BottomNav from './BottomNav';
import { attemptsText } from '../lib/score';
import { speechSupported } from '../lib/speech';
import type { LessonMode } from '../types';
import Topbar from './Topbar';
import { CREDITS_URL, PRIVACY_URL, TERMS_URL } from '../lib/legal';

const ICONS: Record<LessonMode, React.ReactElement> = {
  main: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" /></svg>,
  listen: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>,
  read: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" /></svg>,
  write: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" /><path d="M14.5 7.5l2 2" /></svg>,
  speak: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>,
};


/** First lesson whose main mode isn't finished: where "Continue" goes. */
function nextLesson(): { ui: number; li: number } {
  for (const [ui, u] of COURSE.units.entries())
    for (const [li, l] of u.lessons.entries()) if (!lessonSummary(l.id, 'main').done) return { ui, li };
  return { ui: 0, li: 0 };
}

/** Where the suggested path points in a lesson: first step not done, or a done one that went under 70%. */
function trailStep(lessonId: string): { id: LessonMode; redo: boolean } | null {
  for (const m of MODES) {
    if (m.needsMic && !speechSupported) continue;
    if (!lessonSummary(lessonId, m.id).done) return { id: m.id, redo: false };
    const list = attempts(lessonId, m.id);
    if (list.length && list[list.length - 1].pct < 70) return { id: m.id, redo: true };
  }
  return null;
}


export default function Home({ profile, open, onSwitchProfile }: { profile: Profile; open: (lessonId: string, mode: LessonMode) => void; onSwitchProfile: () => void }) {
  const next = nextLesson();
  const [ui] = useState(() => {
    const saved = Number(sessionStorage.getItem(SEL));
    return Number.isInteger(saved) && saved >= 0 && saved < COURSE.units.length && sessionStorage.getItem(SEL) !== null ? saved : next.ui;
  });
  const unit = COURSE.units[ui];
  // The lesson you were working in stays open when you come back; otherwise the next one in the course.
  const [openLesson, setOpenLessonState] = useState(() => {
    const saved = unit.lessons.findIndex((l) => l.id === sessionStorage.getItem(SEL_LESSON));
    return saved >= 0 ? saved : ui === next.ui ? next.li : 0;
  });
  const setOpenLesson = (li: number) => {
    setOpenLessonState(li);
    if (li >= 0) sessionStorage.setItem(SEL_LESSON, unit.lessons[li].id);
    else sessionStorage.removeItem(SEL_LESSON);
  };

  return (
    <div className="home">
      <Topbar profile={profile} onSwitchProfile={onSwitchProfile} />
      <main className="lessons" style={{ ['--unit' as string]: unit.color }}>
        <div className="lessons__bar">
          <a href="#/units" aria-label="Voltar às unidades"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6" /></svg></a>
          <span><small>{unitLabel(ui)}</small><b>{unit.title}</b></span>
        </div>
        {unit.lessons.map((lesson, li) => {
          const isOpen = li === openLesson;
          const step = trailStep(lesson.id);
          return (
            <section key={lesson.id} className="lsn">
              <button className={`lsn__head ${isOpen ? 'is-open' : ''}`} aria-expanded={isOpen} onClick={() => setOpenLesson(isOpen ? -1 : li)}>
                <span>Lição {li + 1}{lessonSummary(lesson.id, 'main').done ? ' ✓' : ''}<small>{lesson.title}</small></span>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <div className={`lsn__body ${isOpen ? 'is-open' : ''}`} inert={!isOpen}>
                <ul className="mcards">
                  {MODES.map((m, n) => {
                    const locked = isLocked(lesson.id, m.id);
                    const disabled = (m.needsMic && !speechSupported) || locked;
                    const sm = lessonSummary(lesson.id, m.id);
                    const isNext = step?.id === m.id;
                    const hist = attemptsText(attempts(lesson.id, m.id));
                    return (
                      <li key={m.id} style={{ ['--i' as string]: n }}>
                        <button className={`mcard ${sm.done ? 'is-done' : ''} ${isNext ? 'is-next' : ''}`} disabled={disabled} onClick={() => (sessionStorage.setItem(SEL_LESSON, lesson.id), open(lesson.id, m.id))}>
                          <span className="mcard__icon">{ICONS[m.id]}</span>
                          <span className="mcard__text">
                            {isNext && <em>{step!.redo ? 'Revisar' : 'Próximo passo'}</em>}
                            <b>{n + 1}. {m.label}</b>
                            <small>{locked ? `🔒 ${LOCKED_HINT}` : sm.started && !sm.done ? `${sm.pct}% · em andamento` : sm.done ? `Concluído${hist ? ` · ${hist}` : ''}` : `${m.hint} · ~10 min`}</small>
                            {sm.started && !sm.done && <span className="bar"><span style={{ width: `${sm.pct}%` }} /></span>}
                          </span>
                          {sm.done && <span className="mcard__check"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          );
        })}
        <footer className="home__foot">
          Fotos: Wikimedia Commons (licenças livres) e algumas geradas por IA · Vozes sintéticas · <a href={CREDITS_URL} target="_blank" rel="noreferrer">Créditos</a> · <a href={PRIVACY_URL} target="_blank" rel="noreferrer">Privacidade</a> · <a href={TERMS_URL} target="_blank" rel="noreferrer">Termos</a>
        </footer>
      </main>
      <BottomNav active="lesson" />
    </div>
  );
}
