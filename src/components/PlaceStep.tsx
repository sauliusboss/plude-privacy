// Reports can only be placed where you are: your GPS spot, movable up to 1 km.
import React, { useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { useApp } from '../lib/store';
import { distanceKm, Pos } from '../lib/geo';
import { C } from '../lib/theme';
import { Btn, s } from './UI';

export const MAX_KM = 1;
const MAX_ACCURACY_M = 200;

export function useReportPlace() {
  const { pos, hasGps, accuracy, showToast, t } = useApp();
  const [pin, setPin] = useState<Pos | null>(null);
  const web = Platform.OS === 'web'; // the web preview has no GPS
  const gpsOk = web || hasGps;
  const accOk = web || accuracy === null || accuracy <= MAX_ACCURACY_M;
  // If you walk away, the pin snaps back to you.
  const at = pin && distanceKm(pos, pin) <= MAX_KM ? pin : pos;
  const move = (p: Pos) => {
    if (distanceKm(pos, p) > MAX_KM) showToast(t('tooFar'));
    else setPin(p);
  };
  return { at, move, ready: gpsOk && accOk, gpsOk, accuracy };
}

export function GpsNotice({ gpsOk, accuracy }: { gpsOk: boolean; accuracy: number | null }) {
  const { t, askGps, showToast } = useApp();
  return (
    <View style={{ backgroundColor: C.warnBg, borderRadius: 14, padding: 14, gap: 10 }}>
      <Text style={[s.body, { color: C.warnFg, fontWeight: '600' }]}>
        {gpsOk ? t('weakGps', { m: Math.round(accuracy ?? 0) }) : t('needGps')}
      </Text>
      {!gpsOk && (
        <Btn
          label={t('turnOnGps')}
          onPress={async () => {
            if (!(await askGps())) showToast(t('gpsOff'));
          }}
        />
      )}
    </View>
  );
}
