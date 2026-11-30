import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check } from '../components/Icons';
import { RealMap } from '../components/RealMap';
import { GpsNotice, useReportPlace } from '../components/PlaceStep';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { nearestWaterTo } from '../lib/data';

// Mark a measured depth where you are (1 km rule, like every report). Free for everyone.
export default function DepthAdd() {
  const { t, langOrLt, depths, setPrefs, showToast, pos: me, hasGps } = useApp();
  const place = useReportPlace();
  const [v, setV] = useState('');
  const m = Number(v.replace(',', '.'));
  const ok = v.trim() !== '' && isFinite(m) && m >= 0.1 && m <= 80;

  const save = () => {
    if (!ok) return showToast(t('depthBad'));
    if (!place.ready) return;
    setPrefs({ depths: [{ id: `dp${Date.now()}`, lat: place.at.lat, lng: place.at.lng, m: Math.round(m * 10) / 10, at: Date.now() }, ...depths] });
    showToast(t('depthSaved'));
    router.replace('/map');
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('depthTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Text style={s.small}>{t('depthM')}</Text>
          <TextInput
            value={v}
            onChangeText={setV}
            keyboardType="decimal-pad"
            placeholder={langOrLt === 'en' ? '6.5' : '6,5'}
            placeholderTextColor="#8FA5AF"
            style={{ height: 56, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 14, fontSize: 22, fontWeight: '700', color: C.ink }}
            accessibilityLabel={t('depthM')}
          />
        </View>
        <View style={{ height: 240, borderRadius: 14, overflow: 'hidden' }}>
          <RealMap
            reports={[]}
            depths={ok ? [{ id: 'preview', lat: place.at.lat, lng: place.at.lng, m: Math.round(m * 10) / 10, at: 0 }] : []}
            lang={langOrLt}
            center={me}
            hasGps={hasGps}
            zoom={14}
            ring={hasGps ? me : undefined}
            onMapPress={place.move}
          />
        </View>
        {place.ready ? <Text style={s.small}>{t('movePin')}</Text> : <GpsNotice gpsOk={place.gpsOk} accuracy={place.accuracy} />}
        <Text style={s.small}>
          {nearestWaterTo(place.at).name} · {t('depthNote')}
        </Text>
        {place.ready && <Btn big kind="primary" label={t('depthAdd')} icon={<Check />} onPress={save} />}
      </ScrollView>
    </Screen>
  );
}
