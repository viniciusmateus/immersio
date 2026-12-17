import { useRef, useState } from 'react';
import { LANGUAGES, type LanguageId } from '../lib/languages';
import { PRIVACY_URL, TERMS_URL } from '../lib/legal';
import { COLORS, createProfile, importProfile, listProfiles, switchProfile, type Profile } from '../lib/profiles';

export function Avatar({ p, size = 40 }: { p: Pick<Profile, 'name' | 'color'>; size?: number }) {
  return (
    <span className="avatar" style={{ background: p.color, width: size, height: size, fontSize: size * 0.42 }} aria-hidden>
      {(p.name.trim()[0] || '?').toUpperCase()}
    </span>
  );
}

/** Who is studying? Pick a profile, create one, or restore a backup. */
export default function Profiles({ onEnter }: { onEnter: (p: Profile) => void }) {
  const profiles = listProfiles();
  const [creating, setCreating] = useState(profiles.length === 0);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[profiles.length % COLORS.length]);
  const [lang, setLang] = useState<LanguageId>('it');
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Digite seu nome.');
    onEnter(createProfile(name, color, lang));
  };

  return (
    <div className="welcome">
      <div className="welcome__card">
        <div className="brand brand--big"><span className="brand__mark" />Immersio</div>
        {creating ? (
          <form onSubmit={create} className="profile-form">
            <h1>{profiles.length ? 'Novo perfil' : 'Bem-vindo! Que idioma vamos aprender?'}</h1>
            <p>Crie um perfil: seu progresso e suas configurações ficam guardados nele, só neste aparelho. Dá para trocar de idioma depois, e o progresso de cada um fica separado.</p>
            <div className="field">
              <span>Idioma</span>
              <div className="langs" role="radiogroup" aria-label="Idioma do curso">
                {LANGUAGES.map((l) => (
                  <button key={l.id} type="button" role="radio" aria-checked={l.id === lang} className={`lang-chip ${l.id === lang ? 'is-on' : ''}`} onClick={() => setLang(l.id)}>
                    <span aria-hidden>{l.flag}</span> {l.name}
                  </button>
                ))}
              </div>
            </div>
            <label className="field">
              <span>Seu nome</span>
              <input autoFocus value={name} maxLength={30} onChange={(e) => (setName(e.target.value), setError(''))} placeholder="Ex.: Ana" />
            </label>
            <div className="field">
              <span>Cor</span>
              <div className="swatches" role="radiogroup" aria-label="Cor do perfil">
                {COLORS.map((c) => (
                  <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={c} className={`swatch ${c === color ? 'is-on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
                ))}
              </div>
            </div>
            <div className="profile-form__preview">
              <Avatar p={{ name: name || '?', color }} size={48} />
              <b>{name || 'Seu nome'}</b>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal__actions">
              {profiles.length > 0 && <button type="button" className="btn" onClick={() => setCreating(false)}>Voltar</button>}
              <button className="btn btn--primary">Começar</button>
            </div>
            <p className="profile-form__legal">
              Ao começar, você concorda com os <a href={TERMS_URL} target="_blank" rel="noreferrer">Termos de Uso</a> e a <a href={PRIVACY_URL} target="_blank" rel="noreferrer">Política de Privacidade</a>.
            </p>
          </form>
        ) : (
          <>
            <h1>Quem está estudando?</h1>
            <ul className="profiles">
              {profiles.map((p) => (
                <li key={p.id}>
                  <button className="profile-tile" onClick={() => (switchProfile(p.id), onEnter(p))}>
                    <Avatar p={p} size={64} />
                    <b>{p.name}</b>
                  </button>
                </li>
              ))}
              <li>
                <button className="profile-tile profile-tile--new" onClick={() => setCreating(true)}>
                  <span className="avatar avatar--new" aria-hidden>+</span>
                  <b>Novo perfil</b>
                </button>
              </li>
            </ul>
          </>
        )}
        <button className="link-btn welcome__import" onClick={() => file.current?.click()}>Restaurar progresso de um arquivo</button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              onEnter(importProfile(await f.text()));
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Não consegui ler o arquivo.');
              setCreating(true);
            }
          }}
        />
      </div>
    </div>
  );
}
