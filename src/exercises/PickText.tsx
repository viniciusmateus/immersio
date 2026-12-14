import { useCallback, useEffect, useRef, useState } from 'react';
import { say, sfx } from '../lib/audio';
import type { PickTextScreen } from '../types';
import { PhotoCard, SpeakerButton, text, useNumberKeys, type ExerciseProps } from './shared';

/** One picture, four phrases: choose the one that describes it. `listen`: no picture, hear the phrase and choose it written. */
export default function PickText({ screen, paused, onDone }: ExerciseProps<PickTextScreen>) {
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const wrong = useRef(0);

  useEffect(() => {
    if (paused || !screen.listen) return;
    const t = setTimeout(() => say(screen.target), 350);
    return () => clearTimeout(t);
  }, [screen, paused]);

  const pick = useCallback(
    (i: number) => {
      const id = screen.options[i];
      if (solved || wrongIds.includes(id)) return;
      if (id === screen.target) {
        sfx.right();
        setSolved(true);
        // Next screen as soon as the phrase has been said once more (plus the pause set in Configurações).
        const t0 = Date.now();
        say(id).then(() => setTimeout(() => onDone({ correct: 1, wrong: wrong.current }), Math.max(0, 500 - (Date.now() - t0))));
      } else {
        sfx.wrong();
        wrong.current++;
        setWrongIds((w) => [...w, id]);
      }
    },
    [screen, solved, wrongIds, onDone],
  );
  useNumberKeys(screen.options.length, pick, !paused);

  return (
    <div className="stage stage--split">
      {screen.listen && !solved ? (
        <div className="listen-only">
          <SpeakerButton id={screen.target} label="Ouvir de novo" />
          <SpeakerButton id={screen.target} slow />
        </div>
      ) : (
        <PhotoCard id={screen.target} big caption={null} mark={solved ? 'right' : null} />
      )}
      <div className="choices">
        <p className="stage__prompt">{screen.listen ? 'Qual frase você ouviu?' : 'Qual frase descreve a imagem?'}</p>
        {screen.options.map((id, i) => {
          const state = solved && id === screen.target ? 'right' : wrongIds.includes(id) ? 'wrong' : solved ? 'dim' : '';
          return (
            <button key={id} className={`choice ${state && `choice--${state}`}`} onClick={() => pick(i)}>
              <kbd>{i + 1}</kbd>
              <span>{text(id)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
