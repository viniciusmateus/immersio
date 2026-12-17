import { useEffect, useState } from 'react';
import { resetProgress } from '../lib/progress';
import { sfx } from '../lib/audio';
import { LEVELS, type Difficulty } from '../lib/score';
import { STUDY_GOALS, updateSettings, useSettings } from '../lib/settings';
import { speechSupported } from '../lib/speech';
import { install, useInstall } from '../lib/install';
import { CREDITS_URL, PRIVACY_URL, TERMS_URL } from '../lib/legal';

export const GearIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

const ORDER: Difficulty[] = ['easy', 'normal', 'hard', 'perfect'];

export default function SettingsPanel({ onClose }: { onClose: () => void }) {
  const s = useSettings();
  const inst = useInstall();
  const goal = STUDY_GOALS.find((g) => g.steps === s.studyGoal) ?? STUDY_GOALS[1];
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation(); // don't also exit the lesson
        onClose();
      }
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, [onClose]);

  return (
    <div className="sheet" onClick={onClose}>
      <div className="settings" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={(e) => e.stopPropagation()}>
        <header className="settings__head">
          <h2 id="settings-title">Configurações</h2>
          <button className="icon-btn" aria-label="Fechar" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </header>

        <section className="settings__group">
          <h3>Exigência da pronúncia</h3>
          <p className="settings__hint">Quanto a sua fala precisa se parecer com a do nativo para passar.</p>
          <div className="slider">
            <input
              type="range" min={0} max={ORDER.length - 1} step={1}
              value={ORDER.indexOf(s.difficulty)}
              aria-label="Exigência da pronúncia"
              aria-valuetext={LEVELS[s.difficulty].label}
              onChange={(e) => updateSettings({ difficulty: ORDER[Number(e.target.value)] })}
            />
            <div className="slider__ticks" aria-hidden>
              {ORDER.map((id) => <span key={id} className={id === s.difficulty ? 'is-on' : ''}>{LEVELS[id].label}</span>)}
            </div>
            <p className="slider__hint"><b>{LEVELS[s.difficulty].label}</b> · mín. {Math.round(LEVELS[s.difficulty].pass * 100)}%<br />{LEVELS[s.difficulty].hint}</p>
          </div>
        </section>

        <section className="settings__group">
          <label className={`toggle ${speechSupported ? '' : 'is-disabled'}`}>
            <span>
              <b>Microfone automático</b>
              <small>Depois que o nativo fala, toca um aviso e o microfone já começa a ouvir. Se errar, ouve de novo e tenta outra vez.</small>
            </span>
            <input
              type="checkbox"
              checked={s.autoMic}
              disabled={!speechSupported}
              onChange={(e) => {
                updateSettings({ autoMic: e.target.checked });
                if (e.target.checked) sfx.cue();
              }}
            />
            <span className="toggle__track" aria-hidden><span /></span>
          </label>
        </section>

        <section className="settings__group">
          <h3>Meta de estudo por dia</h3>
          <p className="settings__hint">Quantos passos de lição a aba Estudar sugere para você hoje.</p>
          <div className="slider">
            <input
              type="range" min={0} max={STUDY_GOALS.length - 1} step={1}
              value={Math.max(0, STUDY_GOALS.findIndex((g) => g.steps === s.studyGoal))}
              aria-label="Meta de estudo por dia"
              aria-valuetext={goal.label}
              onChange={(e) => updateSettings({ studyGoal: STUDY_GOALS[Number(e.target.value)].steps })}
            />
            <div className="slider__ticks" aria-hidden>
              {STUDY_GOALS.map((g) => <span key={g.steps} className={g.steps === s.studyGoal ? 'is-on' : ''}>{g.label}</span>)}
            </div>
            <p className="slider__hint"><b>{goal.label}</b> · {goal.hint}</p>
          </div>
        </section>

        <section className="settings__group">
          <h3>Instalar o app</h3>
          {inst === 'installed' ? (
            <p className="settings__hint">✓ O Immersio já está instalado neste aparelho.</p>
          ) : (
            <>
              <p className="settings__hint">Coloca o Immersio na tela inicial do celular: abre em tela cheia, como um app, e funciona sem internet.</p>
              {inst === 'prompt' ? (
                <button className="btn btn--primary" onClick={install}>Instalar na tela inicial</button>
              ) : inst === 'ios' ? (
                <p className="settings__hint">No Safari, toque em <b>Compartilhar</b> (o quadrado com a seta) e depois em <b>Adicionar à Tela de Início</b>.</p>
              ) : (
                <p className="settings__hint">Abra o menu do navegador (⋮) e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>
              )}
            </>
          )}
        </section>

        <section className="settings__group">
          <h3>Progresso</h3>
          {confirmReset ? (
            <div className="reset">
              <p>Apagar o progresso e o histórico deste perfil? Não dá para desfazer.</p>
              <div>
                <button className="btn" onClick={() => setConfirmReset(false)}>Cancelar</button>
                <button className="btn btn--danger" onClick={() => { resetProgress(); location.hash = '#/'; location.reload(); }}>Apagar tudo</button>
              </div>
            </div>
          ) : (
            <button className="reset-link" onClick={() => setConfirmReset(true)}>Resetar progresso…</button>
          )}
        </section>

        <section className="settings__group">
          <h3>Sobre e privacidade</h3>
          <p className="settings__hint">Seu perfil e seu progresso ficam só neste aparelho. Sem conta, sem anúncios, sem rastreamento.</p>
          <ul className="legal-links">
            <li><a href={PRIVACY_URL} target="_blank" rel="noreferrer">Política de Privacidade</a></li>
            <li><a href={TERMS_URL} target="_blank" rel="noreferrer">Termos de Uso</a></li>
            <li><a href={CREDITS_URL} target="_blank" rel="noreferrer">Créditos das fotos e áudios</a></li>
            <li><a href={`${PRIVACY_URL}#excluir-dados`} target="_blank" rel="noreferrer">Como apagar seus dados</a></li>
          </ul>
        </section>

        <div className="settings__foot">
          <button className="btn btn--primary" onClick={onClose}>Pronto</button>
        </div>
      </div>
    </div>
  );
}
