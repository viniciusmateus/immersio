import { useCallback, useEffect, useRef, useState } from 'react';
import { say, sfx } from '../lib/audio';
import type { PickImageScreen } from '../types';
import { PhotoCard, SpeakerButton, text, useNumberKeys, type ExerciseProps, type Mark } from './shared';

/** Hear the phrase, click its picture. A wrong click is marked and counts, but the learner keeps trying. */
export default function PickImage({ screen, showText, paused, onDone }: ExerciseProps<PickImageScreen>) {
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [solved, setSolved] = useState(false);
  const wrong = useRef(0);
  // The pictures wake up only after the phrase has been heard in full.
  const [ready, setReady] = useState(!!screen.silent);

  useEffect(() => {
    if (paused || screen.silent) return; // reading: the eyes do the work, the voice comes after the right answer
    let live = true;
    const t = setTimeout(() => say(screen.target, false, 0.5).then(() => live && setReady(true)), 350);
    const safety = setTimeout(() => live && setReady(true), 9000); // never stuck if the audio never ends
    return () => {
      live = false;
      clearTimeout(t);
      clearTimeout(safety);
    };
  }, [screen, paused]);

  const pick = useCallback(
    (i: number) => {
      const id = screen.options[i];
      if (!ready || solved || marks[id]) return;
      if (id === screen.target) {
        sfx.right();
        setSolved(true);
        setMarks((m) => {
          const all: Record<string, Mark> = {};
          screen.options.forEach((o) => (all[o] = o === id ? 'right' : m[o] ? 'wrong' : 'dim'));
          return all;
        });
        // Next screen as soon as the phrase has been said once more (plus the pause set in Configurações).
        const t0 = Date.now();
        say(id).then(() => setTimeout(() => onDone({ correct: 1, wrong: wrong.current }), Math.max(0, 500 - (Date.now() - t0))));
      } else {
        sfx.wrong();
        wrong.current++;
        setMarks((m) => ({ ...m, [id]: 'wrong' }));
      }
    },
    [ready, screen, solved, marks, onDone],
  );
  useNumberKeys(screen.options.length, pick, !paused);

  const hide = !screen.silent && (screen.hideText || !showText); // reading always shows the phrase
  return (
    <div className="stage stage--pick">
      <div className="prompt-bar">
        {/* reading: the buttons keep their place (no jump) but stay hidden until the right answer */}
        <span className={`prompt-bar__btn ${screen.silent && !solved ? 'is-hidden' : ''}`} inert={screen.silent && !solved}><SpeakerButton id={screen.target} /></span>
        <span className={`prompt-bar__text ${hide && !solved ? 'is-hidden' : ''}`}>{hide && !solved ? (ready ? 'Escute e escolha' : 'Escute…') : text(screen.target)}</span>
        <span className={`prompt-bar__btn ${screen.silent && !solved ? 'is-hidden' : ''}`} inert={screen.silent && !solved}><SpeakerButton id={screen.target} slow /></span>
      </div>
      <div className={`grid grid--${screen.options.length} ${ready ? '' : 'is-waiting'}`} aria-busy={!ready}>
        {screen.options.map((id, i) => (
          <PhotoCard key={id} id={id} index={i} mark={marks[id]} onClick={() => pick(i)} caption={null} />
        ))}
      </div>
    </div>
  );
}
