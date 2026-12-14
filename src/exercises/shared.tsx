import { useEffect, useRef, useState } from 'react';
import { concept, imageUrl } from '../lib/course';
import { say } from '../lib/audio';
import type { Screen, ScreenResult } from '../types';

export interface ExerciseProps<S extends Screen = Screen> {
  screen: S;
  showText: boolean;
  paused: boolean;
  /** Call once when the screen is finished. */
  onDone: (r: ScreenResult) => void;
}

export function SpeakerButton({ id, slow = false, label }: { id: string; slow?: boolean; label?: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <button
      className={`icon-btn ${playing ? 'is-playing' : ''}`}
      aria-label={label ?? (slow ? 'Ouvir devagar' : 'Ouvir')}
      title={label ?? (slow ? 'Ouvir devagar' : 'Ouvir')}
      onClick={(e) => {
        e.stopPropagation();
        setPlaying(true);
        say(id, slow).finally(() => setPlaying(false));
      }}
    >
      {slow ? <TurtleIcon /> : <PlayIcon />}
    </button>
  );
}

export type Mark = 'right' | 'wrong' | 'dim' | null;

export function PhotoCard({
  id, caption, onClick, mark, audio = true, big = false, index,
}: { id: string; caption?: string | null; onClick?: () => void; mark?: Mark; audio?: boolean; big?: boolean; index?: number }) {
  const [loaded, setLoaded] = useState(false);
  const img = useFocus(concept(id).focus);
  return (
    <div
      className={`card ${onClick ? 'card--clickable' : ''} ${mark ? `card--${mark}` : ''} ${big ? 'card--big' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => onClick && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
    >
      {caption !== null && caption !== undefined && (
        <div className="card__caption">
          <span>{caption}</span>
          {audio && <SpeakerButton id={id} />}
        </div>
      )}
      <div className={`card__photo ${loaded ? 'is-loaded' : ''}`}>
        <img ref={img} src={imageUrl(id)} alt="" draggable={false} onLoad={() => setLoaded(true)} />
        {index !== undefined && <kbd className="card__key">{index + 1}</kbd>}
        {mark === 'right' && <span className="card__badge card__badge--right"><CheckIcon /></span>}
        {mark === 'wrong' && <span className="card__badge card__badge--wrong"><CrossIcon /></span>}
      </div>
    </div>
  );
}

/**
 * Narrow cards (phones) show only the middle of a photo. `focus` says where the subject is (0 = left, 1 = right):
 * the visible part is slid so the subject sits in the middle of the card.
 */
function useFocus(focus = 0.5) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || focus === 0.5) return;
    const place = () => {
      const { clientWidth: w, clientHeight: h, naturalWidth: nw, naturalHeight: nh } = el;
      if (!w || !h || !nw || !nh) return;
      const shown = w / h / (nw / nh); // part of the photo's width that fits in the card
      const x = shown >= 1 ? 0.5 : Math.min(1, Math.max(0, (focus - shown / 2) / (1 - shown)));
      el.style.objectPosition = `${(x * 100).toFixed(1)}% 50%`;
    };
    const ro = new ResizeObserver(place);
    ro.observe(el);
    el.addEventListener('load', place);
    place();
    return () => (ro.disconnect(), el.removeEventListener('load', place));
  }, [focus]);
  return ref;
}

/** Number keys 1..n pick an option. */
export function useNumberKeys(n: number, pick: (i: number) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = Number(e.key);
      if (k >= 1 && k <= n) pick(k - 1);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [n, pick, enabled]);
}

export const text = (id: string) => concept(id).text;

/* ---------- icons ---------- */
export const PlayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10 8.2v7.6l6-3.8z" fill="currentColor" /></svg>
);
export const TurtleIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 15c0-4 3.5-7 8-7s8 3 8 7H4z" /><path d="M20 13.5h1.5a1.5 1.5 0 0 0 0-3H20M7 15l-1 3M17 15l1 3M9 9.5l1.5 5.5M15 9.5l-1.5 5.5" /></svg>
);
export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const CrossIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
);
export const MicIcon = () => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" /></svg>
);
