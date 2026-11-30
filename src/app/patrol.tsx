import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { RealMap } from '../components/RealMap';
import { GpsNotice, useReportPlace } from '../components/PlaceStep';
import { Check, Shield } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { nearestWaterTo } from '../lib/data';

// Two taps: Patrol (on the map or in the menu), then "Yes, report". Only from where you are (1 km).
export default function PatrolConfirm() {
  const { t, addReport, showToast, pos: me, hasGps } = useApp();
  const { height } = useWindowDimensions();
  const place = useReportPlace();
  const w = nearestWaterTo(place.at);

  const confirm = () => {
    if (!place.ready) return;
    addReport({ type: 'patrol', waterId: w.id, lat: place.at.lat, lng: place.at.lng });
    showToast(t('reported'));
    router.replace('/map');
  };

  return (
    <Screen bg={C.land}>
      <View style={{ height: height * 0.42, overflow: 'hidden' }}>
        <RealMap
          reports={[{ id: 'preview', type: 'patrol', waterId: w.id, lat: place.at.lat, lng: place.at.lng, createdAt: 0, yes: 0, no: 0 }]}
          center={me}
          hasGps={hasGps}
          zoom={13}
          ring={hasGps ? me : undefined}
          onMapPress={place.move}
        />
      </View>
      <View style={{ flex: 1, marginTop: -24, backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, gap: 14 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line2 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.patrol, alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={28} color="#FFFFFF" width={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: C.ink }}>{t('patrolHere')}</Text>
            <Text style={[s.small, { fontSize: 15 }]}>{t('yourPlace', { p: w.name })}</Text>
          </View>
        </View>
        {place.ready ? (
          <>
            <Text style={s.small}>{t('patrolNote')}</Text>
            <Text style={s.small}>{t('movePin')}</Text>
            <Btn big kind="patrol" label={t('yesReport')} onPress={confirm} icon={<Check />} />
          </>
        ) : (
          <GpsNotice gpsOk={place.gpsOk} accuracy={place.accuracy} />
        )}
        <Btn kind="secondary" label={t('cancel')} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}
