import { COURSE, imageUrl, coverId } from '../lib/course';
import { MODES } from '../lib/plan';
import { attempts } from '../lib/progress';
import { attemptsText } from '../lib/score';
import type { Profile } from '../lib/profiles';
import BottomNav from './BottomNav';
import Topbar from './Topbar';
import { availableModes, stepInfo } from '../lib/steps';
import { buildQueue } from '../lib/study';
import type { LessonMode } from '../types';

const LESSONS = COURSE.units.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.title })));
const KIND = { redo: 'Refazer', review: 'Reprise', new: 'Novo' } as const;

export default function Study({ open, profile, onSwitchProfile }: { open: (lessonId: string, mode: LessonMode) => void; profile: Profile; onSwitchProfile: () => void }) {
  const info = stepInfo;
  const queue = buildQueue(LESSONS.map((l) => l.id), availableModes(), info);
  const label = (m: LessonMode) => MODES.find((x) => x.id === m)!.label;

  // Progress: for everything done more than once, first attempt vs latest.
  const repeated = LESSONS.flatMap((l) => MODES.map((m) => attempts(l.id, m.id))).filter((a) => a.length > 1);
  const avg = (f: (a: ReturnType<typeof attempts>) => number) => Math.round(repeated.reduce((n, a) => n + f(a), 0) / repeated.length);
  const doneMain = LESSONS.filter((l) => info(l.id, 'main').done).length;

  return (
    <>
    <Topbar profile={profile} onSwitchProfile={onSwitchProfile} />
    <div className="study">
      <div className="study__head">
        <div>
          <small>Estudar</small>
          <h1>Sua sessão de hoje</h1>
          <p>Sugestões em ordem: o que precisa de reforço, uma reprise e os próximos passos. Você pode seguir a ordem ou escolher.</p>
        </div>
        {queue[0] && <button className="btn btn--primary" onClick={() => open(queue[0].lessonId, queue[0].mode)}>Começar</button>}
      </div>

      {queue.length === 0 ? <p className="study__empty">Curso todo concluído. Parabéns!</p> : (
        <ol className="study__list">
          {queue.map((q, i) => {
            const l = LESSONS.find((x) => x.id === q.lessonId)!;
            const meta = q.kind === 'redo' ? `Acertou ${q.pct}% de primeira. Vale refazer antes de avançar.` : q.kind === 'review' ? `Feito há ${q.days} dias. Uma reprise rápida fixa melhor.` : 'Próximo passo do curso.';
            return (
              <li key={`${q.lessonId}:${q.mode}`} className={`study__item study__item--${q.kind}`}>
                <img src={imageUrl(coverId(l))} alt="" />
                <div>
                  <b>{i + 1}. {l.title} · {label(q.mode)} <span className="tag">{KIND[q.kind]}</span></b>
                  <small>{l.unit}</small>
                  <span>{meta}</span>
                </div>
                <button className={`btn ${i === 0 ? 'btn--primary' : ''}`} onClick={() => open(q.lessonId, q.mode)}>{q.kind === 'redo' ? 'Refazer' : 'Abrir'}</button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="study__stats">
        <div><b>{doneMain}<small>/{LESSONS.length}</small></b><span>lições principais concluídas</span></div>
        <div>
          <b>{repeated.length ? `${avg((a) => a[0].pct)}% → ${avg((a) => a[a.length - 1].pct)}%` : '—'}</b>
          <span>{repeated.length ? `acertos de primeira: 1ª vez → última vez (${repeated.length} passos repetidos)` : 'repita um passo para ver sua evolução'}</span>
        </div>
      </div>
      <p className="study__trend">{(() => { const t = repeated.map((a) => attemptsText(a)).slice(0, 3); return t.length ? `Exemplos: ${t.join('  ·  ')}` : ''; })()}</p>
      <BottomNav active="study" />
    </div>
    </>
  );
}
