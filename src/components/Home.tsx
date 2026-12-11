import { useEffect, useRef, useState } from 'react';
import { COURSE, imageUrl } from '../lib/course';
import { MODES } from '../lib/plan';
import { deleteProfile, exportProfile, type Profile } from '../lib/profiles';
import { attempts, runKey, summary } from '../lib/progress';
import { attemptsText } from '../lib/score';
import { micState, speechSupported } from '../lib/speech';
import type { LessonMode, Unit } from '../types';
import { Avatar } from './Profiles';
import Study from './Study';
import SettingsPanel, { GearIcon } from './SettingsPanel';

const ICONS: Record<LessonMode, React.ReactElement> = {
  main: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" /></svg>,
  listen: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>,
  read: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" /></svg>,
  write: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" /><path d="M14.5 7.5l2 2" /></svg>,
  speak: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>,
};

const noMic = () => !speechSupported || micState() === 'off';
const lessonSummary = (lessonId: string, mode: LessonMode) => summary(runKey(lessonId, mode) + (noMic() && mode === 'main' ? ':nomic' : ''));
const unitPct = (u: Unit) => Math.round(u.lessons.reduce((n, l) => n + lessonSummary(l.id, 'main').pct, 0) / u.lessons.length);
const unitLabel = (i: number) => (COURSE.units[i].id === 'u0' ? 'Introdução' : `Unidade ${COURSE.units[0].id === 'u0' ? i : i + 1}`);

/** First lesson whose main mode isn't finished: where "Continue" goes. */
function nextLesson(): { ui: number; li: number } {
  for (const [ui, u] of COURSE.units.entries())
    for (const [li, l] of u.lessons.entries()) if (!lessonSummary(l.id, 'main').done) return { ui, li };
  return { ui: 0, li: 0 };
}

/** Suggestion, not a lock: if the last finished lesson went badly (<70% right first try), offer to redo it before moving on. */
function reviewSuggestion(next: { ui: number; li: number }): { lessonId: string; pct: number } | null {
  const all = COURSE.units.flatMap((u) => u.lessons);
  const at = all.findIndex((l) => l.id === COURSE.units[next.ui].lessons[next.li].id);
  const prev = all.slice(0, at).reverse().find((l) => lessonSummary(l.id, 'main').done);
  const list = prev ? attempts(prev.id, 'main') : [];
  const last = list[list.length - 1];
  return prev && last && last.pct < 70 ? { lessonId: prev.id, pct: last.pct } : null;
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

const SEL = 'immersio.ui.unit';
const VIEW = 'immersio.ui.view';

export default function Home({ profile, open, onSwitchProfile }: { profile: Profile; open: (lessonId: string, mode: LessonMode) => void; onSwitchProfile: () => void }) {
  const next = nextLesson();
  const [view, setView] = useState<'course' | 'study'>(() => (sessionStorage.getItem(VIEW) === 'study' ? 'study' : 'course'));
  const pickView = (v: 'course' | 'study') => (sessionStorage.setItem(VIEW, v), setView(v));
  const [ui, setUi] = useState(() => {
    const saved = Number(sessionStorage.getItem(SEL));
    return Number.isInteger(saved) && saved >= 0 && saved < COURSE.units.length && sessionStorage.getItem(SEL) !== null ? saved : next.ui;
  });
  const unit = COURSE.units[ui];
  const [tab, setTab] = useState(() => (ui === next.ui ? next.li : 0));
  const lesson = unit.lessons[Math.min(tab, unit.lessons.length - 1)];
  const [settingsOpen, setSettingsOpen] = useState(false);
  const activeUnit = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    sessionStorage.setItem(SEL, String(ui));
  }, [ui]);
  useEffect(() => {
    activeUnit.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [ui]);

  const pickUnit = (i: number) => {
    setUi(i);
    setTab(i === next.ui ? next.li : 0);
  };
  const review = reviewSuggestion(next);
  const nextL = review ? COURSE.units.flatMap((u) => u.lessons).find((l) => l.id === review.lessonId)! : COURSE.units[next.ui].lessons[next.li];

  return (
    <div className="home">
      <header className="topbar">
        <div className="brand"><span className="brand__mark" />Immersio</div>
        <nav className="topbar__tabs" aria-label="Seções">
          <button className={view === 'course' ? 'is-active' : ''} onClick={() => pickView('course')}>Curso</button>
          <button className={view === 'study' ? 'is-active' : ''} onClick={() => pickView('study')}>Estudar</button>
        </nav>
        <div className="topbar__right">
          <div className="topbar__lang">{COURSE.name}</div>
          <button className="icon-btn" title="Configurações" aria-label="Configurações" onClick={() => setSettingsOpen(true)}><GearIcon /></button>
          <ProfileMenu profile={profile} onSwitch={onSwitchProfile} />
        </div>
      </header>

      {view === 'study' ? (
        <Study
          open={open}
          modes={MODES.filter((m) => !(m.needsMic && !speechSupported)).map((m) => m.id)}
          info={(id, m) => { const list = attempts(id, m); return { done: lessonSummary(id, m).done, last: list[list.length - 1] }; }}
        />
      ) : (
      <div className="home__body">
        <nav className="units" aria-label="Unidades do curso">
          <button className="continue" onClick={() => open(nextL.id, 'main')}>
            <img src={imageUrl(nextL.concepts[0].id)} alt="" />
            <span>
              <small>{review ? `Revisar antes de avançar · acertou ${review.pct}% de primeira` : 'Continuar'}</small>
              <b>{review ? nextL.title : `${unitLabel(next.ui)} · ${nextL.title}`}</b>
            </span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <ol>
            {COURSE.units.map((u, i) => {
              const pct = unitPct(u);
              return (
                <li key={u.id}>
                  <button ref={i === ui ? activeUnit : undefined} className={`unit-item ${i === ui ? 'is-active' : ''} ${pct === 100 ? 'is-done' : ''}`} style={{ ['--unit' as string]: u.color }} onClick={() => pickUnit(i)}>
                    <span className="unit-item__num">{u.id === 'u0' ? '★' : i}</span>
                    <span className="unit-item__text">
                      <small>{unitLabel(i)}</small>
                      <b>{u.title}</b>
                      <span className="unit-item__bar"><span style={{ width: `${pct}%` }} /></span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <section className="unit">
          <div className="unit__hero" style={{ ['--unit' as string]: unit.color }}>
            <div>
              <small>{unitLabel(ui)}</small>
              <h1>{unit.title}</h1>
              <p>{lesson.title}</p>
            </div>
            <div className="unit__collage">
              {lesson.concepts.slice(0, 3).map((c) => <img key={c.id} src={imageUrl(c.id)} alt="" />)}
            </div>
          </div>
          {unit.lessons.length > 1 && (
            <nav className="unit__tabs">
              {unit.lessons.map((l, i) => (
                <button key={l.id} className={l.id === lesson.id ? 'is-active' : ''} onClick={() => setTab(i)}>
                  Lição {i + 1}{lessonSummary(l.id, 'main').done ? ' ✓' : ''}
                </button>
              ))}
            </nav>
          )}
          <p className="trail-hint"><b>Trilha sugerida:</b> siga os passos na ordem. Quem erra bastante é levado a revisar antes de avançar, mas você pode abrir qualquer passo.</p>
          <ul className="modes">
            {MODES.map((m, n) => {
              const step = trailStep(lesson.id);
              const isNext = step?.id === m.id;
              const disabled = m.needsMic && !speechSupported;
              const s = lessonSummary(lesson.id, m.id);
              return (
                <li key={m.id} className={`mode ${s.done ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${disabled ? 'is-disabled' : ''}`}>
                  <span className="mode__icon">{ICONS[m.id]}</span>
                  <div className="mode__name">
                    <b>{n + 1}. {m.label}{isNext && <span className="tag">{step!.redo ? 'Revisar' : 'Próximo passo'}</span>}</b>
                    <small>{m.hint}</small>
                  </div>
                  <div className="mode__progress">
                    <div className="mode__meta">{s.started ? <><b>{s.pct}%</b> · {s.done ? 'Concluído' : 'Em andamento'}</> : <span>~10 min</span>}</div>
                    {attempts(lesson.id, m.id).length > 0 && <div className="mode__meta">{attemptsText(attempts(lesson.id, m.id))}</div>}
                    <div className="bar"><div style={{ width: `${s.pct}%` }} /></div>
                  </div>
                  <button className={`btn ${isNext || (s.started && !s.done) ? 'btn--primary' : s.done ? 'btn--ghost' : ''}`} disabled={disabled} onClick={() => open(lesson.id, m.id)}>
                    {isNext && step!.redo ? 'Refazer' : s.done ? 'Revisar' : s.started ? 'Continuar' : 'Iniciar'}
                  </button>
                </li>
              );
            })}
          </ul>
          <footer className="home__foot">
            Fotos: Wikimedia Commons (licenças livres) · <a href={`${import.meta.env.BASE_URL}img/${COURSE.language}/credits.json`} target="_blank" rel="noreferrer">créditos</a> · Vozes neurais geradas
          </footer>
        </section>
      </div>
      )}
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function ProfileMenu({ profile, onSwitch }: { profile: Profile; onSwitch: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && (setOpen(false), setConfirmDelete(false));
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (setOpen(false), setConfirmDelete(false));
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [open]);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(exportProfile(profile.id));
    a.download = `immersio-${profile.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setOpen(false);
  };

  return (
    <div className="pmenu" ref={ref}>
      <button className="pmenu__btn" aria-haspopup="menu" aria-expanded={open} title={profile.name} onClick={() => setOpen((o) => !o)}>
        <Avatar p={profile} size={34} />
      </button>
      {open && (
        <div className="pmenu__list" role="menu">
          <div className="pmenu__who"><Avatar p={profile} size={40} /><b>{profile.name}</b></div>
          {confirmDelete ? (
            <div className="pmenu__confirm">
              <p>Excluir <b>{profile.name}</b> e todo o progresso deste perfil? Isso não pode ser desfeito.</p>
              <div>
                <button className="btn" onClick={() => setConfirmDelete(false)}>Cancelar</button>
                <button className="btn btn--danger" onClick={() => (deleteProfile(profile.id), onSwitch())}>Excluir</button>
              </div>
            </div>
          ) : (
            <>
              <button role="menuitem" onClick={onSwitch}>Trocar de perfil</button>
              <button role="menuitem" onClick={download}>Exportar progresso (backup)</button>
              <button role="menuitem" className="is-danger" onClick={() => setConfirmDelete(true)}>Excluir perfil…</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
