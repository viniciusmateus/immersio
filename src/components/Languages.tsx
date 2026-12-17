import { LANGUAGES, setDeviceLanguage, type LanguageId } from '../lib/languages';
import { currentLanguage, lessonsStarted, setProfileLanguage, type Profile } from '../lib/profiles';
import { LogoMark } from './Logo';
import Flag from './Flag';

/**
 * "Qual idioma você quer aprender?": the first screen on a new device, and the language screen later (#/idiomas).
 * The choice is remembered on the device and in the profile; each language keeps its own progress.
 */
export default function Languages({ profile, onBack }: { profile: Profile | null; onBack?: () => void }) {
  const current = currentLanguage();
  const choose = (id: LanguageId) => {
    if (profile) setProfileLanguage(profile.id, id);
    else setDeviceLanguage(id);
    location.hash = '#/';
    location.reload(); // the course of another language is loaded at start
  };
  return (
    <div className="welcome">
      <div className="welcome__card languages">
        <LogoMark size={56} />
        <h1>{profile ? 'Qual idioma você quer estudar?' : 'Qual idioma você quer aprender?'}</h1>
        <p>{profile ? 'Seu progresso em cada idioma fica guardado: dá para trocar quando quiser.' : 'Aprenda vendo fotos, ouvindo nativos e falando. Sem tradução, como uma criança aprende.'}</p>
        <ul className="languages__list">
          {LANGUAGES.map((l) => {
            const n = profile ? lessonsStarted(profile.id, l.id) : 0;
            const on = !!profile && l.id === current;
            return (
              <li key={l.id}>
                <button className={`language ${on ? 'is-on' : ''}`} onClick={() => (on ? onBack?.() : choose(l.id))} aria-current={on || undefined}>
                  <span className="language__flag"><Flag lang={l.id} size={36} /></span>
                  <span className="language__text">
                    <b>{l.name}</b>
                    <i lang={l.id}>{l.sample}</i>
                  </span>
                  <span className="language__state">{on ? 'Estudando' : n ? `${n} ${n === 1 ? 'lição' : 'lições'}` : ''}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {onBack && <button className="link-btn languages__back" onClick={onBack}>Voltar</button>}
      </div>
    </div>
  );
}
