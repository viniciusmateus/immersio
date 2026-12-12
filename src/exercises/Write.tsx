import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { say, sfx } from '../lib/audio';
import { rng } from '../lib/plan';
import { checkWritten, sameLetter, type WordMark } from '../lib/score';
import { getSettings } from '../lib/settings';
import type { WriteScreen } from '../types';
import { PhotoCard, SpeakerButton, text, type ExerciseProps } from './shared';

const MAX_TRIES = 3;
const ACCENTS = ['à', 'è', 'é', 'ì', 'ò', 'ù'];
const PROMPTS: Record<WriteScreen['stage'], string> = {
  fill: 'Complete as letras que faltam',
  'see-hear': 'Escreva o que você vê e ouve',
  see: 'Escreva o que você vê',
  hear: 'Escreva o que você ouve',
};

type Feedback = { kind: 'ok' | 'accents' | 'wrong' | 'reveal'; words?: WordMark[] } | null;

/** Which letters are hidden in the "fill" stage: ~40% of each word, never a word's first letter. */
function blanksFor(id: string, phrase: string): Set<number> {
  const rand = rng(`blanks:${id}`);
  const out = new Set<number>();
  for (const m of phrase.matchAll(/\p{L}+/gu)) {
    const w = m[0], at = m.index!;
    if (w.length < 2) continue;
    const pos = Array.from({ length: w.length - 1 }, (_, i) => i + 1);
    const n = Math.max(1, Math.round(w.length * 0.4));
    for (let k = 0; k < n && pos.length; k++) out.add(at + pos.splice(Math.floor(rand() * pos.length), 1)[0]);
  }
  return out;
}

export default function Write({ screen, paused, onDone }: ExerciseProps<WriteScreen>) {
  const phrase = text(screen.target);
  const { stage } = screen;
  const strict = getSettings().difficulty === 'perfect';
  const blanks = useMemo(() => (stage === 'fill' ? blanksFor(screen.target, phrase) : new Set<number>()), [stage, screen.target, phrase]);
  const order = useMemo(() => [...blanks].sort((a, b) => a - b), [blanks]);
  const [value, setValue] = useState('');
  const [letters, setLetters] = useState<Record<number, string>>({});
  const [badLetters, setBadLetters] = useState<Set<number>>(new Set());
  const [feedback, setFeedback] = useState<Feedback>(null);
  const wrong = useRef(0);
  const done = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxes = useRef<Map<number, HTMLInputElement>>(new Map());
  const lastFocus = useRef<HTMLInputElement | null>(null);
  const audio = stage !== 'see';
  const solved = feedback?.kind === 'ok' || feedback?.kind === 'accents';
  const [typing, setTyping] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Phone keyboard: keep what you type in view (the photo shrinks while typing). */
  const onFocusIn = () => {
    setTyping(true);
    setTimeout(() => panelRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }), 350);
  };
  const onFocusOut = (e: React.FocusEvent) => {
    if (!panelRef.current?.contains(e.relatedTarget as Node)) setTyping(false);
  };

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => {
      if (audio) say(screen.target);
      const first = stage === 'fill' ? boxes.current.get([...blanks].sort((a, b) => a - b)[0]) : inputRef.current;
      first?.focus();
    }, 350);
    return () => clearTimeout(t);
  }, [screen, paused, audio, stage, blanks]);

  const finish = useCallback(
    (correct: boolean) => {
      if (done.current) return;
      done.current = true;
      onDone({ correct: correct ? 1 : 0, wrong: wrong.current });
    },
    [onDone],
  );

  const check = useCallback(() => {
    if (solved || feedback?.kind === 'reveal') return;
    let status: 'ok' | 'accents' | 'wrong';
    let words: WordMark[] | undefined;
    if (stage === 'fill') {
      const bad = new Set<number>();
      let accents = false;
      for (const i of blanks) {
        const typed = letters[i] ?? '';
        if (!sameLetter(typed, phrase[i], strict)) bad.add(i);
        else if (typed.toLowerCase() !== phrase[i].toLowerCase()) accents = true;
      }
      setBadLetters(bad);
      status = bad.size ? 'wrong' : accents ? 'accents' : 'ok';
      // Straight to the first wrong letter, selected: typing replaces it.
      const firstBad = order.find((i) => bad.has(i));
      if (firstBad !== undefined && wrong.current + 1 < MAX_TRIES) requestAnimationFrame(() => boxes.current.get(firstBad)?.select());
    } else {
      if (!value.trim()) return;
      const r = checkWritten(phrase, value, strict);
      status = r.status;
      words = r.words;
    }
    if (status === 'wrong') {
      sfx.wrong();
      wrong.current++;
      if (wrong.current >= MAX_TRIES) {
        setFeedback({ kind: 'reveal' });
        say(screen.target);
      } else setFeedback({ kind: 'wrong', words });
      return;
    }
    sfx.right();
    setFeedback({ kind: status, words });
    say(screen.target);
    setTimeout(() => finish(true), status === 'accents' ? 2200 : 1400);
  }, [solved, feedback, stage, blanks, order, letters, phrase, strict, value, screen.target, finish]);

  useEffect(() => {
    if (paused) return;
    const h = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (feedback?.kind === 'reveal') finish(false);
      else check();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [paused, check, feedback, finish]);

  /** Inserts an accented letter where the learner is typing. */
  const insert = (ch: string) => {
    if (stage === 'fill') {
      const el = lastFocus.current;
      const i = el ? Number(el.dataset.i) : NaN;
      if (Number.isNaN(i)) return;
      setLetters((l) => ({ ...l, [i]: ch }));
      focusNext(i);
      return;
    }
    const el = inputRef.current!;
    const a = el.selectionStart ?? value.length, b = el.selectionEnd ?? value.length;
    const v = value.slice(0, a) + ch + value.slice(b);
    setValue(v);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + 1, a + 1);
    });
  };

  const focusNext = (i: number) => {
    const n = order[order.indexOf(i) + 1];
    if (n !== undefined) boxes.current.get(n)?.select();
  };
  const focusPrev = (i: number) => {
    const p = order[order.indexOf(i) - 1];
    if (p !== undefined) boxes.current.get(p)?.select();
  };

  const locked = solved || feedback?.kind === 'reveal';
  const hint = phrase.replace(/\p{L}/gu, '_');

  return (
    <div className={`stage ${stage === 'hear' ? '' : 'stage--split'} write ${typing ? 'is-typing' : ''}`}>
      {stage === 'hear' ? null : <PhotoCard id={screen.target} big caption={null} />}
      <div className="write__panel" ref={panelRef} onFocus={onFocusIn} onBlur={onFocusOut}>
        <p className="stage__prompt">{PROMPTS[stage]}</p>
        {audio && (
          <div className={`speak__listen ${stage === 'hear' ? 'write__ear' : ''}`}>
            <SpeakerButton id={screen.target} label="Ouvir" />
            <SpeakerButton id={screen.target} slow />
          </div>
        )}

        {stage === 'fill' ? (
          <div className={`fill ${solved ? 'is-ok' : ''}`} aria-label="Frase com letras faltando">
            {[...phrase].map((ch, i) =>
              blanks.has(i) ? (
                <input
                  key={i}
                  data-i={i}
                  ref={(el) => void (el ? boxes.current.set(i, el) : boxes.current.delete(i))}
                  className={`fill__box ${badLetters.has(i) ? 'is-bad' : ''}`}
                  value={feedback?.kind === 'reveal' ? phrase[i] : letters[i] ?? ''}
                  maxLength={2}
                  disabled={locked}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label={`Letra ${order.indexOf(i) + 1}`}
                  onFocus={(e) => {
                    lastFocus.current = e.currentTarget;
                    e.currentTarget.select(); // a tap on a filled box: the next letter replaces it
                  }}
                  onClick={(e) => e.currentTarget.select()}
                  onChange={(e) => {
                    // Keep the letter just typed, wherever the phone put the cursor.
                    const old = letters[i] ?? '';
                    const chars = [...e.target.value];
                    const v = chars.length > 1 ? (chars.find((c) => c !== old) ?? chars[chars.length - 1]) : (chars[0] ?? '');
                    setLetters((l) => ({ ...l, [i]: v }));
                    setBadLetters((b) => (b.has(i) ? new Set([...b].filter((x) => x !== i)) : b));
                    if (v) focusNext(i);
                  }}
                  onBeforeInput={(e) => {
                    // Android keyboards often send no Backspace key: an empty box going back.
                    if ((e.nativeEvent as InputEvent).inputType === 'deleteContentBackward' && !letters[i]) focusPrev(i);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !letters[i]) (e.preventDefault(), focusPrev(i));
                    if (e.key === 'ArrowLeft') focusPrev(i);
                    if (e.key === 'ArrowRight') focusNext(i);
                  }}
                />
              ) : (
                <span key={i} className={ch === ' ' ? 'fill__space' : 'fill__ch'}>{ch}</span>
              ),
            )}
          </div>
        ) : (
          <div className="write__field">
            <input
              ref={inputRef}
              className={`write__input ${feedback?.kind === 'wrong' ? 'is-bad' : ''} ${solved ? 'is-ok' : ''}`}
              value={feedback?.kind === 'reveal' ? phrase : value}
              onChange={(e) => {
                setValue(e.target.value);
                if (feedback?.kind === 'wrong') setFeedback(null);
              }}
              disabled={locked}
              placeholder={hint}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Sua resposta"
            />
          </div>
        )}

        {!locked && (
          <div className="accents" aria-label="Letras com acento">
            {ACCENTS.map((a) => (
              <button key={a} className="accents__key" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(a)}>{a}</button>
            ))}
          </div>
        )}

        <p className={`write__status ${feedback ? `is-${feedback.kind}` : ''}`} aria-live="polite">
          {feedback?.kind === 'ok' && 'Perfeito!'}
          {feedback?.kind === 'accents' && <>Quase perfeito — atenção aos acentos: <b>{phrase}</b></>}
          {feedback?.kind === 'wrong' && (
            feedback.words
              ? <>Confira as palavras em vermelho: {feedback.words.map((w, i) => <span key={i} className={w.ok ? 'w-ok' : 'w-bad'}>{w.word} </span>)} <small>({MAX_TRIES - wrong.current} restante{MAX_TRIES - wrong.current === 1 ? '' : 's'})</small></>
              : <>Algumas letras não estão certas. <small>({MAX_TRIES - wrong.current} restante{MAX_TRIES - wrong.current === 1 ? '' : 's'})</small></>
          )}
          {feedback?.kind === 'reveal' && <>A resposta era: <b>{phrase}</b></>}
        </p>

        <div className="stage__actions">
          {feedback?.kind === 'reveal' ? (
            <button className="btn btn--primary" onClick={() => finish(false)}>Continuar <kbd>Enter</kbd></button>
          ) : (
            <button className="btn btn--primary" disabled={solved} onClick={check}>Verificar <kbd>Enter</kbd></button>
          )}
        </div>
      </div>
    </div>
  );
}
