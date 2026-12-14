export type InstallState = 'installed' | 'prompt' | 'ios' | 'menu';

/** What "Instalar o app" can offer here: already installed, the browser's one-tap install, Safari's steps, or the menu. */
export function installState(s: { standalone: boolean; canPrompt: boolean; ios: boolean }): InstallState {
  if (s.standalone) return 'installed';
  if (s.canPrompt) return 'prompt';
  return s.ios ? 'ios' : 'menu';
}
