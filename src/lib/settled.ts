import { AppState } from 'react-native';

// Resolves once the app is open, in front and done with its first frames, plus a short pause.
// Native SDKs that need the Android screen (Google's consent form, Google Play Billing) must not start
// during app start-up: on the first launch after installing or updating they crashed the app (null pointer).
let once: Promise<void> | null = null;
export function settled(): Promise<void> {
  const active = () =>
    AppState.currentState === 'active'
      ? Promise.resolve()
      : new Promise<void>((res) => {
          const sub = AppState.addEventListener('change', (st) => {
            if (st === 'active') {
              sub.remove();
              res();
            }
          });
        });
  if (!once) {
    once = active()
      .then(() => new Promise<void>((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))))
      .then(() => new Promise<void>((res) => setTimeout(res, 2500)));
  }
  return once.then(active);
}
