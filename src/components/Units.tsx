import { COURSE, imageUrl, coverId } from '../lib/course';
import { SEL_UNIT, unitDone, unitLabel, unitPct } from '../lib/steps';
import type { Profile } from '../lib/profiles';
import BottomNav from './BottomNav';
import Topbar from './Topbar';

export default function Units({ profile, onSwitchProfile }: { profile: Profile; onSwitchProfile: () => void }) {
  const current = Number(sessionStorage.getItem(SEL_UNIT));
  return (
    <>
    <Topbar profile={profile} onSwitchProfile={onSwitchProfile} />
    <div className="page page--units">
      <h1 className="page__title">Unidades</h1>
      <ul className="ucards">
        {COURSE.units.map((u, i) => {
          const pct = unitPct(u);
          return (
            <li key={u.id} style={{ ['--unit' as string]: u.color }}>
              <a className={`ucard ${i === current ? 'is-current' : ''}`} href="#/" onClick={() => sessionStorage.setItem(SEL_UNIT, String(i))}>
                <img draggable={false} src={imageUrl(coverId(u.lessons[0]))} alt="" loading="lazy" />
                <span className="ucard__num">{u.id === 'u0' ? '★' : i}</span>
                <small>{unitLabel(i)}</small>
                <b>{u.title}</b>
              </a>
              <div className="ucard__progress">
                <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                <span><b>{pct}%</b> · {unitDone(u)}/{u.lessons.length} lições</span>
              </div>
              <a className="ucard__listen" href={`#/companion/${u.id}`}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>
                Ouvir a unidade
              </a>
            </li>
          );
        })}
      </ul>
      <BottomNav active="units" />
    </div>
    </>
  );
}
