// Phone reminder 3 days before a permit ends. Works offline, no server, no cost.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

let ready = false;

async function ensureReady(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!ready) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('permits', {
        name: 'Leidimai / Permits',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    ready = true;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// Returns the reminder id, or null when the reminder date has already passed or reminders are not allowed.
export async function scheduleExpiryReminder(until: Date, title: string, body: string): Promise<string | null> {
  try {
    const when = new Date(until.getFullYear(), until.getMonth(), until.getDate() - 3, 9, 0, 0);
    if (when.getTime() <= Date.now()) return null;
    if (!(await ensureReady())) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'permits' },
    });
  } catch {
    return null;
  }
}

export async function cancelReminder(id?: string | null) {
  if (!id || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // already gone
  }
}
