import type { ReactNode } from 'react';

/** A section that opens and closes: `head` is the always-visible title, `children` the body. */
export default function Fold({ head, open, onToggle, children }: { head: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section className="lsn">
      <button className={`lsn__head ${open ? 'is-open' : ''}`} aria-expanded={open} onClick={onToggle}>
        <span>{head}</span>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <div className={`lsn__body ${open ? 'is-open' : ''}`} inert={!open}>
        {children}
      </div>
    </section>
  );
}
