import { useEffect, useRef, useState } from 'react';
import { COURSE } from '../lib/course';
import { deleteProfile, exportProfile, setProfileLanguage, type Profile } from '../lib/profiles';
import { LANGUAGES, isLanguage } from '../lib/languages';
import { Avatar } from './Profiles';
import SettingsPanel, { GearIcon } from './SettingsPanel';

/** Logo, language, settings and profile: shown on every screen except inside a lesson. */
export default function Topbar({ profile, onSwitchProfile }: { profile: Profile; onSwitchProfile: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <>
      <header className="topbar">
        <div className="brand"><span className="brand__mark" />Immersio</div>
        <div className="topbar__right">
          <label className="topbar__lang" title="Idioma do curso">
            <span className="sr-only">Idioma do curso</span>
            <select
              value={COURSE.language}
              onChange={(e) => {
                if (!isLanguage(e.target.value)) return;
                setProfileLanguage(profile.id, e.target.value);
                location.hash = '#/';
                location.reload();
              }}
            >
              {LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.flag} {l.name}</option>)}
            </select>
          </label>
          <button className="icon-btn" title="Configurações" aria-label="Configurações" onClick={() => setSettingsOpen(true)}><GearIcon /></button>
          <ProfileMenu profile={profile} onSwitch={onSwitchProfile} />
        </div>
      </header>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </>
  );
}

function ProfileMenu({ profile, onSwitch }: { profile: Profile; onSwitch: () => void }) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && (setOpen(false), setConfirmDelete(false));
    const k = (e: KeyboardEvent) => e.key === 'Escape' && (setOpen(false), setConfirmDelete(false));
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => {
      document.removeEventListener('mousedown', h);
      document.removeEventListener('keydown', k);
    };
  }, [open]);

  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(exportProfile(profile.id));
    a.download = `immersio-${profile.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setOpen(false);
  };

  return (
    <div className="pmenu" ref={ref}>
      <button className="pmenu__btn" aria-haspopup="menu" aria-expanded={open} title={profile.name} onClick={() => setOpen((o) => !o)}>
        <Avatar p={profile} size={34} />
      </button>
      {open && (
        <div className="pmenu__list" role="menu">
          <div className="pmenu__who"><Avatar p={profile} size={40} /><b>{profile.name}</b></div>
          {confirmDelete ? (
            <div className="pmenu__confirm">
              <p>Excluir <b>{profile.name}</b> e todo o progresso deste perfil? Isso não pode ser desfeito.</p>
              <div>
                <button className="btn" onClick={() => setConfirmDelete(false)}>Cancelar</button>
                <button className="btn btn--danger" onClick={() => (deleteProfile(profile.id), onSwitch())}>Excluir</button>
              </div>
            </div>
          ) : (
            <>
              <button role="menuitem" onClick={onSwitch}>Trocar de perfil</button>
              <button role="menuitem" onClick={download}>Exportar progresso (backup)</button>
              <button role="menuitem" className="is-danger" onClick={() => setConfirmDelete(true)}>Excluir perfil…</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
