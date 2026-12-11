import { useEffect, useState } from 'react';
import { say } from '../lib/audio';
import type { IntroScreen } from '../types';
import { PhotoCard, text, type ExerciseProps } from './shared';

/** New material: each picture is narrated in turn and highlighted; then "Continue" unlocks. */
export default function Intro({ screen, showText, paused, onDone }: ExerciseProps<IntroScreen>) {
  const [active, setActive] = useState(-1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (paused) return;
    let alive = true;
    (async () => {
      await new Promise((r) => setTimeout(r, 450));
      for (let i = 0; i < screen.items.length && alive; i++) {
        setActive(i);
        await say(screen.items[i]);
        await new Promise((r) => setTimeout(r, 350));
      }
      if (alive) {
        setActive(-1);
        setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [screen, paused]);

  useEffect(() => {
    if (!ready) return;
    const h = (e: KeyboardEvent) => e.key === 'Enter' && onDone({ correct: 1, wrong: 0 });
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [ready, onDone]);

  return (
    <div className="stage">
      <p className="stage__prompt">Observe e escute</p>
      <div className={`grid grid--${screen.items.length}`}>
        {screen.items.map((id, i) => (
          <div key={id} className={`intro-item ${active === i ? 'is-active' : ''}`}>
            <PhotoCard id={id} caption={showText ? text(id) : ''} />
          </div>
        ))}
      </div>
      <div className="stage__actions">
        <button className="btn btn--primary" disabled={!ready} onClick={() => onDone({ correct: 1, wrong: 0 })}>
          Continuar <kbd>Enter</kbd>
        </button>
      </div>
    </div>
  );
}
