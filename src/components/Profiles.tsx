import { useRef, useState } from 'react';
import Account from './Account';
import { useSession } from '../lib/session';
import { LogoMark } from './Logo';
import Flag from './Flag';
import { languageInfo } from '../lib/languages';
import { currentLanguage } from '../lib/profiles';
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
  const lang = languageInfo(currentLanguage());
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const [account, setAccount] = useState(false);
  const session = useSession();

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Digite seu nome.');
    onEnter(createProfile(name, color, lang.id));
  };

  return (
    <div className="welcome">
      <div className="welcome__card">
        <div className="brand brand--big"><LogoMark size={40} />Immersio</div>
        {creating ? (
          <form onSubmit={create} className="profile-form">
            <h1>{profiles.length ? 'Novo perfil' : `Vamos aprender ${lang.name.toLowerCase()}!`}</h1>
            <p>Como você se chama? Seu progresso fica guardado no seu perfil, só neste aparelho.</p>
            <a className="profile-form__lang" href="#/idiomas">
              <Flag lang={lang.id} size={20} /> Aprendendo <b>{lang.name}</b> <span className="profile-form__change">trocar</span>
            </a>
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
                    <small><Flag lang={p.lang ?? 'it'} size={16} /> {languageInfo(p.lang ?? 'it').name}</small>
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
        <button className="link-btn welcome__import" onClick={() => setAccount(true)}>{session ? `Conta: ${session.user.email}` : 'Entrar na minha conta'}</button>
        <button className="link-btn welcome__import" onClick={() => file.current?.click()}>Restaurar progresso de um arquivo</button>
        {account && <Account onClose={() => setAccount(false)} />}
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
