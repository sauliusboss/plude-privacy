// Plūdė+: every ice-thickness report of one water body this season (live and archived), newest first.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { PlusBadge, s } from './UI';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { fmtDate } from '../lib/i18n';
import { iceBandLabel } from '../lib/format';
import { fetchIceHistory, IceEntry, ONLINE } from '../lib/server';
import { DEMO } from '../lib/config';

const DEMO_ICE: IceEntry[] = [
  { day: '', band: '10–15', yes: 3, no: 0 },
  { day: '', band: '5–10', yes: 2, no: 0 },
  { day: '', band: 'iki 5', yes: 1, no: 1 },
];

export function IceHistory({ waterId }: { waterId: string }) {
  const app = useApp();
  const { t, langOrLt, plus } = app;
  const [list, setList] = useState<IceEntry[] | null | 'loading'>('loading');

  useEffect(() => {
    if (!plus) return;
    let alive = true;
    if (!ONLINE) {
      // Test build without the server: three example days.
      const d = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
      setList(DEMO ? DEMO_ICE.map((x, i) => ({ ...x, day: d(2 + i * 4) })) : []);
      return;
    }
    fetchIceHistory(waterId)
      .then((l) => alive && setList(l))
      .catch(() => alive && setList(null));
    return () => {
      alive = false;
    };
  }, [waterId, plus]);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[s.section, { flex: 1 }]}>{t('iceHistTitle')}</Text>
        <PlusBadge />
      </View>
      <View style={{ backgroundColor: C.surface, borderRadius: 16, overflow: 'hidden' }}>
        {!plus ? (
          <Pressable onPress={() => router.push('/plus')} style={{ padding: 14 }} accessibilityRole="button">
            <Text style={s.body}>{t('iceHistPlus')} ›</Text>
          </Pressable>
        ) : list === 'loading' ? (
          <Text style={[s.small, { padding: 14 }]}>…</Text>
        ) : list === null ? (
          <Text style={[s.small, { padding: 14 }]}>{t('srvFailed')}</Text>
        ) : list.length === 0 ? (
          <Text style={[s.small, { padding: 14 }]}>{t('iceHistNone')}</Text>
        ) : (
          list.slice(0, 30).map((e, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <Text style={{ width: 96, fontSize: 14, color: C.muted }}>{fmtDate(langOrLt, new Date(e.day))}</Text>
              <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: C.ice }}>{iceBandLabel(e.band, langOrLt)} cm</Text>
              {e.yes > 0 && <Text style={{ fontSize: 13, color: C.okFg }}>✓ {e.yes}</Text>}
            </View>
          ))
        )}
      </View>
      {plus && <Text style={s.small}>{t('iceHistNote')}</Text>}
    </View>
  );
}
