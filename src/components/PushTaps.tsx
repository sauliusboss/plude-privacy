// Tapping a phone alert opens that report. Also shows alerts as banners while the app is open.
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { setupChannel } from '../lib/push';

export function PushTaps() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    setupChannel();
    const go = (r: Notifications.NotificationResponse | null) => {
      const id = r?.notification.request.content.data?.reportId;
      if (typeof id === 'string') setTimeout(() => router.push(`/card/${id}`), 400);
    };
    try {
      go(Notifications.getLastNotificationResponse());
    } catch {
      // not available
    }
    const sub = Notifications.addNotificationResponseReceivedListener(go);
    return () => sub.remove();
  }, []);
  return null;
}
