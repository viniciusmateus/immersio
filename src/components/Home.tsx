import { useState } from 'react';
import { COURSE, imageUrl } from '../lib/course';
import { MODES } from '../lib/plan';
import { runKey, summary } from '../lib/progress';
import { micState, speechSupported } from '../lib/speech';
import type { LessonMode } from '../types';
import SettingsPanel, { GearIcon } from './SettingsPanel';

const ICONS: Record<LessonMode, React.ReactElement> = {
  main: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 3l9 5-9 5-9-5z" /><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" /></svg>,
  listen: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>,
  read: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" /></svg>,
  speak: <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>,
};

export default function Home({ open }: { open: (lessonId: string, mode: LessonMode) => void }) {
  const unit = COURSE.units[0];
  const [tab, setTab] = useState(() => {
    const i = unit.lessons.findIndex((l) => !summary(runKey(l.id, 'main')).done && !summary(runKey(l.id, 'main') + ':nomic').done);
    return i < 0 ? 0 : i;
  });
  const lesson = unit.lessons[tab];
  const noMic = !speechSupported || micState() === 'off';
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="home">
      <header className="topbar">
        <div className="brand"><span className="brand__mark" />Immersio</div>
        <div className="topbar__right">
          <div className="topbar__lang">{COURSE.name}</div>
          <button className="icon-btn" title="Configurações" aria-label="Configurações" onClick={() => setSettingsOpen(true)}><GearIcon /></button>
        </div>
      </header>

      <section className="unit">
        <div className="unit__hero" style={{ ['--unit' as string]: unit.color }}>
          <div>
            <small>Unidade 1</small>
            <h1>{unit.title}</h1>
            <p>{lesson.title}</p>
          </div>
          <div className="unit__collage">
            {lesson.concepts.slice(0, 3).map((c) => <img key={c.id} src={imageUrl(c.id)} alt="" />)}
          </div>
        </div>
        <nav className="unit__tabs">
          {unit.lessons.map((l, i) => (
            <button key={l.id} className={i === tab ? 'is-active' : ''} onClick={() => setTab(i)}>Lição {i + 1}</button>
          ))}
        </nav>
        <ul className="modes">
          {MODES.map((m) => {
            const disabled = m.needsMic && !speechSupported;
            const s = summary(runKey(lesson.id, m.id) + (noMic && m.id === 'main' ? ':nomic' : ''));
            return (
              <li key={m.id} className={`mode ${s.done ? 'is-done' : ''} ${disabled ? 'is-disabled' : ''}`}>
                <span className="mode__icon">{ICONS[m.id]}</span>
                <div className="mode__name">
                  <b>{m.label}</b>
                  <small>{m.hint}</small>
                </div>
                <div className="mode__progress">
                  <div className="mode__meta">{s.started ? <><b>{s.pct}%</b> · {s.done ? 'Concluído' : 'Em andamento'}</> : <span>~10 min</span>}</div>
                  <div className="bar"><div style={{ width: `${s.pct}%` }} /></div>
                </div>
                <button className={`btn ${s.started && !s.done ? 'btn--primary' : s.done ? 'btn--ghost' : ''}`} disabled={disabled} onClick={() => open(lesson.id, m.id)}>
                  {s.done ? 'Revisar' : s.started ? 'Continuar' : 'Iniciar'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <footer className="home__foot">
        Fotos: Wikimedia Commons (licenças livres) · <a href={`${import.meta.env.BASE_URL}img/${COURSE.language}/credits.json`} target="_blank" rel="noreferrer">créditos</a> · Vozes neurais geradas
      </footer>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
