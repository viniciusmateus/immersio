import { useEffect, useRef } from 'react';
import { COURSE, imageUrl } from '../lib/course';
import { SEL_UNIT, unitDone, unitLabel, unitPct } from '../lib/steps';
import BottomNav from './BottomNav';

export default function Units() {
  const current = Number(sessionStorage.getItem(SEL_UNIT));
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { (list.current?.children[current] as HTMLElement | undefined)?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [current]);
  return (
    <div className="page page--units">
      <h1 className="page__title">Unidades</h1>
      <ul className="ucards" ref={list}>
        {COURSE.units.map((u, i) => {
          const pct = unitPct(u);
          return (
            <li key={u.id} style={{ ['--unit' as string]: u.color }}>
              <a className={`ucard ${i === current ? 'is-current' : ''}`} href="#/" onClick={() => sessionStorage.setItem(SEL_UNIT, String(i))}>
                <img draggable={false} src={imageUrl(u.lessons[0].concepts[0].id)} alt="" loading="lazy" />
                <span className="ucard__num">{u.id === 'u0' ? '★' : i}</span>
                <small>{unitLabel(i)}</small>
                <b>{u.title}</b>
              </a>
              <div className="ucard__progress">
                <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                <span><b>{pct}%</b> · {unitDone(u)}/{u.lessons.length} lições</span>
              </div>
            </li>
          );
        })}
      </ul>
      <BottomNav active="units" />
    </div>
  );
}
