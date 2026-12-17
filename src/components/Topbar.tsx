import { useEffect, useRef, useState } from 'react';
import { COURSE } from '../lib/course';
import { deleteProfile, exportProfile, type Profile } from '../lib/profiles';
import { languageInfo, type LanguageId } from '../lib/languages';
import Flag from './Flag';
import Logo from './Logo';
import { Avatar } from './Profiles';
import Account from './Account';
import SettingsPanel, { GearIcon } from './SettingsPanel';

/** Logo, language, settings and profile: shown on every screen except inside a lesson. */
export default function Topbar({ profile, onSwitchProfile }: { profile: Profile; onSwitchProfile: () => void }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <>
      <header className="topbar">
        <Logo />
        <div className="topbar__right">
          <a className="topbar__lang" href="#/idiomas" title="Trocar de idioma">
            <Flag lang={COURSE.language as LanguageId} size={20} /> {COURSE.name}
          </a>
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
  const [account, setAccount] = useState(false);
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
              <button role="menuitem" onClick={() => (setAccount(true), setOpen(false))}>Conta e sincronização</button>
              <button role="menuitem" onClick={download}>Exportar progresso (backup)</button>
              <button role="menuitem" className="is-danger" onClick={() => setConfirmDelete(true)}>Excluir perfil…</button>
            </>
          )}
        </div>
      )}
      {account && <Account onClose={() => setAccount(false)} />}
    </div>
  );
}
