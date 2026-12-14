import { useSyncExternalStore } from 'react';
import { installState } from './installState';

interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

// Chrome/Edge/Samsung offer install once, early: keep the event so the button in Configurações can use it later.
let deferred: InstallPrompt | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as InstallPrompt;
  changed();
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  installed = true;
  changed();
});

const standalone = () => installed || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const snapshot = () => installState({ standalone: standalone(), canPrompt: !!deferred, ios });

export const useInstall = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), snapshot);

export async function install() {
  if (!deferred) return;
  await deferred.prompt();
  await deferred.userChoice;
  deferred = null; // the browser gives one prompt per event
  changed();
}
