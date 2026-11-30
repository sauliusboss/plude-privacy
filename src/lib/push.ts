// Alerts on the phone through Firebase Cloud Messaging, also when the app is closed.
// The server keeps this phone's push token, an approximate place (~1 km) and the alert settings (table push_targets).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Lang } from './i18n';
import { savePushTarget, deletePushTarget, ONLINE } from './server';

// Switched on in builds that include the Firebase config (google-services.json), see the workflows.
export const PUSH_AVAILABLE = Platform.OS === 'android' && ONLINE && process.env.EXPO_PUBLIC_PUSH === '1';

export async function setupChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('alerts', {
      name: 'Įspėjimai / Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
    });
  } catch {
    // channel exists
  }
}

// Ask for permission (Android 13+ shows a dialog). Returns the FCM token or null.
export async function getPushToken(ask: boolean): Promise<string | null> {
  if (!PUSH_AVAILABLE) return null;
  try {
    await setupChannel();
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && ask) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return null;
    const tok = await Notifications.getDevicePushTokenAsync();
    return typeof tok.data === 'string' ? tok.data : null;
  } catch {
    return null;
  }
}

export type PushSettings = {
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  types: string[];
  waters: string[];
  quiet: boolean;
  lang: Lang;
};

const round = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100); // ~1 km

let last = '';
let lastAt = 0;
export async function syncPush(on: boolean, s: PushSettings, ask = false): Promise<'on' | 'denied' | 'off' | 'failed'> {
  if (!PUSH_AVAILABLE) return 'failed';
  try {
    if (!on) {
      last = '';
      lastAt = 0;
      await deletePushTarget();
      return 'off';
    }
    const token = await getPushToken(ask);
    if (!token) return 'denied';
    const row = { token, lat: round(s.lat), lng: round(s.lng), radius_km: s.radiusKm, types: s.types, waters: s.waters.slice(0, 30), quiet: s.quiet, lang: s.lang };
    const key = JSON.stringify(row);
    // Same as last time: refresh at most twice a day so the server knows the phone is still in use.
    if (key === last && Date.now() - lastAt < 12 * 3600000) return 'on';
    await savePushTarget(row);
    last = key;
    lastAt = Date.now();
    return 'on';
  } catch {
    return 'failed';
  }
}
