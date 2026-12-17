import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/cloud';
import { syncNow } from '../lib/sync';
import { PRIVACY_URL, TERMS_URL } from '../lib/legal';

type Mode = 'in' | 'up' | 'reset';
const here = () => `${location.origin}${import.meta.env.BASE_URL}`;

const explain = (m: string) =>
  /invalid login/i.test(m) ? 'E-mail ou senha incorretos.'
  : /already registered/i.test(m) ? 'Este e-mail já tem conta. Entre com a senha.'
  : /at least|weak|password/i.test(m) ? 'A senha precisa ter pelo menos 6 caracteres.'
  : /email not confirmed/i.test(m) ? 'Confirme seu e-mail pelo link que enviamos.'
  : /rate limit|too many/i.test(m) ? 'Muitas tentativas. Espere um pouco e tente de novo.'
  : 'Não deu certo. Veja a conexão e tente de novo.';

/** Sign in / create an account / sync status. The app works without an account; an account keeps the progress safe and shared between devices. */
export default function Account({ onClose }: { onClose: () => void }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopImmediatePropagation(), onClose());
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onClose]);

  /** Runs `job`, shows its error, and after a successful sign-in brings the cloud profiles in (and reloads if anything came). */
  const attempt = async (job: () => Promise<string | void>, after?: 'sync') => {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      const msg = await job();
      if (msg) setInfo(msg);
      if (after === 'sync' && (await syncNow())) location.reload();
    } catch (e) {
      setError(explain(e instanceof Error ? e.message : ''));
    } finally {
      setBusy(false);
    }
  };
  const ok = <T extends { error: { message: string } | null }>(r: T) => {
    if (r.error) throw new Error(r.error.message);
    return r;
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'reset') return attempt(async () => (ok(await supabase.auth.resetPasswordForEmail(email, { redirectTo: here() })), 'Enviamos um link para criar uma nova senha.'));
    if (mode === 'up')
      return attempt(async () => {
        const r = ok(await supabase.auth.signUp({ email, password, options: { emailRedirectTo: here() } }));
        if (!r.data.session) return 'Quase lá: abra o link que enviamos para o seu e-mail e depois entre aqui.';
        await syncNow();
      }, 'sync');
    return attempt(async () => void ok(await supabase.auth.signInWithPassword({ email, password })), 'sync');
  };

  return (
    <div className="sheet" onClick={onClose}>
      <div className="settings" role="dialog" aria-modal="true" aria-labelledby="account-title" onClick={(e) => e.stopPropagation()}>
        <header className="settings__head">
          <h2 id="account-title">Conta</h2>
          <button className="icon-btn" aria-label="Fechar" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </header>

        {session === undefined ? null : session ? (
          <section className="settings__group">
            <p className="settings__hint">Você está conectado como <b>{session.user.email}</b>. Seu progresso é guardado na conta e aparece em qualquer aparelho em que você entrar.</p>
            {error && <p className="form-error">{error}</p>}
            {info && <p className="settings__hint">{info}</p>}
            <div className="settings__foot">
              <button className="btn" disabled={busy} onClick={() => attempt(async () => ((await syncNow()) ? location.reload() : 'Tudo sincronizado.'))}>Sincronizar agora</button>
              <button className="btn" disabled={busy} onClick={() => attempt(async () => void ok(await supabase.auth.signOut()))}>Sair da conta</button>
            </div>
          </section>
        ) : (
          <form className="settings__group" onSubmit={submit}>
            <p className="settings__hint">
              {mode === 'reset' ? 'Digite seu e-mail para receber um link de nova senha.' : 'Entre para guardar o progresso na nuvem e usar em outros aparelhos. É opcional: sem conta, tudo continua neste aparelho.'}
            </p>
            {mode !== 'reset' && (
              <>
                <button type="button" className="btn btn--google" disabled={busy} onClick={() => attempt(async () => void ok(await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here() } })))}>
                  Continuar com o Google
                </button>
                <p className="account__or">ou com e-mail</p>
              </>
            )}
            <label className="field">
              <span>E-mail</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {mode !== 'reset' && (
              <label className="field">
                <span>Senha</span>
                <input type="password" required minLength={6} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
            )}
            {error && <p className="form-error">{error}</p>}
            {info && <p className="settings__hint">{info}</p>}
            <div className="modal__actions">
              <button className="btn btn--primary" disabled={busy}>{mode === 'in' ? 'Entrar' : mode === 'up' ? 'Criar conta' : 'Enviar link'}</button>
            </div>
            <p className="account__links">
              {mode === 'in' ? <button type="button" className="link-btn" onClick={() => setMode('up')}>Criar uma conta</button> : <button type="button" className="link-btn" onClick={() => setMode('in')}>Já tenho conta</button>}
              {mode === 'in' && <button type="button" className="link-btn" onClick={() => setMode('reset')}>Esqueci a senha</button>}
            </p>
            <p className="profile-form__legal">
              Ao criar uma conta, você concorda com os <a href={TERMS_URL} target="_blank" rel="noreferrer">Termos de Uso</a> e a <a href={PRIVACY_URL} target="_blank" rel="noreferrer">Política de Privacidade</a>.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
