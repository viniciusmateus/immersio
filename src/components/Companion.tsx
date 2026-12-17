import { useEffect, useRef, useState } from 'react';
import { stop as stopLessonAudio } from '../lib/audio';
import { COURSE, concept, imageUrl } from '../lib/course';
import { markAt, marksUrl, randomStart, trackUrl, type Mark } from '../lib/companion';

const BASE = import.meta.env.BASE_URL;
const LANG = COURSE.language;

/**
 * Audio companion of a unit: all its phrases, mixed across its lessons, each said twice with room to repeat, looping forever.
 * One <audio loop> file, so it keeps going with the screen off; lock-screen controls via Media Session.
 */
export default function Companion({ unitId, onExit }: { unitId: string; onExit: () => void }) {
  const unit = COURSE.units.find((u) => u.id === unitId) ?? COURSE.units[0];
  const audio = useRef<HTMLAudioElement>(null);
  const [marks, setMarks] = useState<Mark[] | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    stopLessonAudio();
    fetch(marksUrl(BASE, LANG, unit.id)).then((r) => r.json()).then(setMarks).catch(() => setMarks([]));
  }, [unit.id]);

  const current = marks?.[index] ? concept(marks[index].id) : unit.lessons[0].concepts[0];

  // Lock screen / notification: the phrase playing and play/pause.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.text,
      artist: `Immersio · ${unit.title}`,
      artwork: [{ src: new URL(imageUrl(current.id), location.href).href, sizes: '960x720', type: 'image/jpeg' }],
    });
  }, [current.id, unit.title]);
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.setActionHandler('play', () => audio.current?.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.current?.pause());
    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.playbackState = 'none';
    };
  }, []);
  // The lock screen shows the right button (play or pause) even when the browser can't tell on its own.
  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);

  const started = useRef(false);
  const toggle = () => {
    const a = audio.current!;
    if (!marks) return;
    // The phrases are already mixed across the unit's lessons; each session also begins at a random one.
    if (!started.current) {
      started.current = true;
      a.currentTime = randomStart(marks);
      setIndex(Math.max(0, markAt(marks, a.currentTime)));
    }
    if (a.paused) a.play().catch(() => setPlaying(false));
    else a.pause();
  };

  return (
    <div className="page companion" style={{ ['--unit' as string]: unit.color }}>
      <header className="companion__top">
        <button className="btn btn--ghost" onClick={onExit} aria-label="Voltar">← Voltar</button>
        <span>Ouvir a unidade</span>
      </header>
      <h1 className="companion__title">{unit.title}</h1>
      <figure className="companion__card">
        <img src={imageUrl(current.id)} alt="" draggable={false} />
        <figcaption lang={COURSE.locale}>{current.text}</figcaption>
      </figure>
      <audio
        ref={audio}
        src={marks ? trackUrl(BASE, LANG, unit.id, marks) : undefined}
        loop
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const i = markAt(marks ?? [], e.currentTarget.currentTime);
          if (i >= 0 && i !== index) setIndex(i);
        }}
      />
      <button className={`companion__play ${playing ? 'is-on' : ''}`} onClick={toggle} aria-label={playing ? 'Pausar' : 'Tocar'}>
        {playing ? (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
        )}
      </button>
      <p className="companion__hint">
        Toca sem parar as frases de todas as lições da unidade, misturadas, cada uma duas vezes, com tempo para repetir em voz alta. Pode bloquear a tela e fazer outras coisas.
      </p>
    </div>
  );
}
