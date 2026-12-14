import { useState } from 'react';
import { COURSE, coverId, imageUrl } from '../lib/course';
import { MODES } from '../lib/plan';
import type { Profile } from '../lib/profiles';
import { attempts, doneToday } from '../lib/progress';
import { attemptsText } from '../lib/score';
import { useSettings } from '../lib/settings';
import { availableModes, isLocked, LOCKED_HINT, stepInfo, unitLabel } from '../lib/steps';
import { buildQueue, type StudyItem } from '../lib/study';
import type { LessonMode } from '../types';
import BottomNav from './BottomNav';
import Topbar from './Topbar';

const LESSONS = COURSE.units.flatMap((u) => u.lessons);
const GROUPS: { kind: StudyItem['kind']; title: string; hint: string }[] = [
  { kind: 'redo', title: 'Refazer', hint: 'Foram abaixo de 70% de acertos de primeira' },
  { kind: 'review', title: 'Reprise', hint: 'Feitas há alguns dias: fixam melhor com uma revisão' },
  { kind: 'new', title: 'Novo', hint: 'Próximos passos do curso' },
];

export default function Study({ open, profile, onSwitchProfile }: { open: (lessonId: string, mode: LessonMode) => void; profile: Profile; onSwitchProfile: () => void }) {
  const { studyGoal } = useSettings();
  const [extra, setExtra] = useState(0); // "keep going" after the goal is met
  const done = doneToday();
  const left = Math.max(0, studyGoal - done) + extra;
  const queue = buildQueue(LESSONS.map((l) => l.id), availableModes(), stepInfo, Date.now(), Math.max(left, 0));
  const [closed, setClosed] = useState<string[]>([]);
  const [allUnits, setAllUnits] = useState(false);
  const listenOpen = !closed.includes('listen');
  const label = (m: LessonMode) => MODES.find((x) => x.id === m)!.label;

  const repeated = LESSONS.flatMap((l) => MODES.map((m) => attempts(l.id, m.id))).filter((a) => a.length > 1);
  const avg = (f: (a: ReturnType<typeof attempts>) => number) => Math.round(repeated.reduce((n, a) => n + f(a), 0) / repeated.length);
  const doneMain = LESSONS.filter((l) => stepInfo(l.id, 'main').done).length;
  const pct = Math.min(100, Math.round((done / studyGoal) * 100));
  let n = 0;
  // "Ouvir": the unit you're on now (where the next new step is), with the others one tap away.
  const nextNew = queue.find((q) => q.kind === 'new');
  const here = COURSE.units.find((u) => u.lessons.some((l) => l.id === nextNew?.lessonId)) ?? COURSE.units[0];

  return (
    <>
      <Topbar profile={profile} onSwitchProfile={onSwitchProfile} />
      <main className="lessons study" style={{ ['--unit' as string]: '#2f6f62' }}>
        <div className="lessons__bar"><span><small>Estudar</small><b>Sessão de hoje</b></span></div>

        <section className="lsn">
          <div className="goal">
            <div className="goal__row"><b>Meta de hoje</b><span>{done}/{studyGoal} passos</span></div>
            <div className="bar"><div style={{ width: `${pct}%` }} /></div>
            <small>{done >= studyGoal ? 'Meta concluída! Bom trabalho.' : 'Ajuste o tamanho da meta em Configurações (engrenagem).'}</small>
          </div>
        </section>

        <section className="lsn">
          <button className={`lsn__head ${listenOpen ? 'is-open' : ''}`} aria-expanded={listenOpen} onClick={() => setClosed(listenOpen ? [...closed, 'listen'] : closed.filter((k) => k !== 'listen'))}>
            <span>Ouvir<small>Áudio da unidade: frases de todas as lições, misturadas · toca com a tela bloqueada</small></span>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
          </button>
          <div className={`lsn__body ${listenOpen ? 'is-open' : ''}`} inert={!listenOpen}>
            <ul className="mcards">
              {(allUnits ? [here, ...COURSE.units.filter((u) => u !== here)] : [here]).map((u, i) => (
                <li key={u.id} style={{ ['--i' as string]: i }}>
                  <a className="mcard listen-card" href={`#/companion/${u.id}`}>
                    <span className="mcard__icon mcard__icon--photo"><img src={imageUrl(coverId(u.lessons[0]))} alt="" loading="lazy" /></span>
                    <span className="mcard__text">
                      <em>{u === here ? `${unitLabel(COURSE.units.indexOf(u))} · atual` : unitLabel(COURSE.units.indexOf(u))}</em>
                      <b>{u.title}</b>
                      <small>{u.lessons.reduce((n, l) => n + l.concepts.length, 0)} frases · cada uma duas vezes, com tempo para repetir</small>
                    </span>
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden><path d="M8 5.5v13l11-6.5z" /></svg>
                  </a>
                </li>
              ))}
              <li style={{ ['--i' as string]: allUnits ? COURSE.units.length : 1 }}>
                <button className="listen-more" onClick={() => setAllUnits(!allUnits)}>
                  {allUnits ? 'Mostrar só a unidade atual' : `Ouvir outra unidade (${COURSE.units.length - 1})`}
                </button>
              </li>
            </ul>
          </div>
        </section>

        {queue.length === 0 && (
          <section className="lsn">
            <div className="goal">
              <p>{done >= studyGoal ? 'Você bateu a meta de hoje. Quer continuar mesmo assim?' : 'Curso todo concluído. Parabéns!'}</p>
              {done >= studyGoal && <button className="btn btn--primary" onClick={() => setExtra(extra + studyGoal)}>Estudar mais {studyGoal} passos</button>}
            </div>
          </section>
        )}

        {GROUPS.map((g) => {
          const items = queue.filter((q) => q.kind === g.kind);
          if (!items.length) return null;
          const isOpen = !closed.includes(g.kind);
          return (
            <section key={g.kind} className="lsn">
              <button className={`lsn__head ${isOpen ? 'is-open' : ''}`} aria-expanded={isOpen} onClick={() => setClosed(isOpen ? [...closed, g.kind] : closed.filter((k) => k !== g.kind))}>
                <span>{g.title} · {items.length}<small>{g.hint}</small></span>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <div className={`lsn__body ${isOpen ? 'is-open' : ''}`} inert={!isOpen}>
                <ul className="mcards">
                  {items.map((q, i) => {
                    const l = LESSONS.find((x) => x.id === q.lessonId)!;
                    const hist = attemptsText(attempts(q.lessonId, q.mode));
                    const locked = isLocked(q.lessonId, q.mode);
                    const why = locked ? `🔒 ${LOCKED_HINT}` : q.kind === 'redo' ? `Acertou ${q.pct}% de primeira${hist ? ` · ${hist}` : ''}` : q.kind === 'review' ? `Feito há ${q.days} dias` : `${MODES.find((m) => m.id === q.mode)!.hint} · ~10 min`;
                    return (
                      <li key={`${q.lessonId}:${q.mode}`} style={{ ['--i' as string]: i }}>
                        <button className={`mcard ${++n === 1 ? 'is-next' : ''}`} disabled={locked} onClick={() => open(q.lessonId, q.mode)}>
                          <span className="mcard__icon mcard__icon--photo"><img src={imageUrl(coverId(l))} alt="" /></span>
                          <span className="mcard__text">
                            {n === 1 && <em>Comece por aqui</em>}
                            <b>{l.title} · {label(q.mode)}</b>
                            <small>{why}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          );
        })}

        <section className="lsn">
          <div className="goal goal--stats">
            <div><b>{doneMain}<small>/{LESSONS.length}</small></b><span>lições principais concluídas</span></div>
            <div>
              <b>{repeated.length ? `${avg((a) => a[0].pct)}% → ${avg((a) => a[a.length - 1].pct)}%` : '—'}</b>
              <span>{repeated.length ? `acertos de primeira, 1ª vez → última (${repeated.length} passos repetidos)` : 'repita um passo para ver sua evolução'}</span>
            </div>
          </div>
        </section>
      </main>
      <BottomNav active="study" />
    </>
  );
}
