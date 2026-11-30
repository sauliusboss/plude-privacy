import React from 'react';
import { Pressable, ScrollView, Switch, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Screen, s } from '../components/UI';
import { RealMap } from '../components/RealMap';
import { CloseIcon, Download, Fish, Shield } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp, useHistory } from '../lib/store';

// Plūdė+ map layers: free for everyone during the test, 30 € a year from 1 March.
export default function LayersScreen() {
  const app = useApp();
  const { t, layers, setPrefs, reports, showToast, plus, allDepths, langOrLt } = app;
  const histPts = useHistory('patrol', plus && layers.patrolHistory);
  const bitePts = useHistory('bite', plus && layers.biteMap);
  const { height } = useWindowDimensions();
  const mapH = height * 0.36;
  const set = (k: keyof typeof layers, v: boolean) => setPrefs({ layers: { ...layers, [k]: v } });

  const Row = ({ icon, title, note, right, last }: { icon: React.ReactNode; title: string; note: string; right: React.ReactNode; last?: boolean }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: C.soft }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{title}</Text>
        <Text style={s.small}>{note}</Text>
      </View>
      {right}
    </View>
  );

  return (
    <Screen bg={C.surface}>
      <View style={{ height: mapH, overflow: 'hidden' }}>
        <RealMap reports={reports.filter((r) => r.type === 'patrol' || r.type === 'bite')} center={app.pos} hasGps={app.hasGps} history={histPts} biteHeat={bitePts} seaDepth={plus && !!layers.seaDepth} lakeDepth={plus && layers.lakeDepth !== false} zoom={app.hasGps ? 12 : 7} depths={layers.depthPins !== false ? allDepths : []} lang={langOrLt} />
        <Pressable onPress={() => router.back()} style={{ position: 'absolute', top: 12, left: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('close')}>
          <CloseIcon />
        </Pressable>
      </View>
      <ScrollView style={{ marginTop: -20, backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20 }} contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={s.h1}>{t('layersTitle')}</Text>
        <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 14 }}>
          {[t('liveReports'), t('iceLayer')].map((name, i) => (
            <View key={name} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: '600', color: C.ink }}>{name}</Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.muted }}>{t('free')}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: C.soft }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: C.ink }}>{t('depthPins')}</Text>
              <Text style={s.small}>{t('depthPinsNote')}</Text>
            </View>
            <Switch value={layers.depthPins !== false} onValueChange={(v) => set('depthPins', v)} accessibilityLabel={t('depthPins')} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>Plūdė+</Text>
          <View style={{ backgroundColor: C.okBg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.okFg }}>{plus ? t('freeTrial') : t('plusOnly')}</Text>
          </View>
        </View>
        <View style={{ borderWidth: 2, borderColor: C.patrol, borderRadius: 14 }}>
          <Row icon={<Shield />} title={t('patrolHistory')} note={t('patrolHistoryNote')} right={<Switch value={plus && layers.patrolHistory} onValueChange={(v) => (plus ? set('patrolHistory', v) : router.push('/plus'))} accessibilityLabel={t('patrolHistory')} />} />
          <Row icon={<Fish />} title={t('biteMap')} note={t('biteMapNote')} right={<Switch value={plus && layers.biteMap} onValueChange={(v) => (plus ? set('biteMap', v) : router.push('/plus'))} accessibilityLabel={t('biteMap')} />} />
          <Row icon={<Text style={{ fontSize: 16, fontWeight: '800', color: '#7A3E12', width: 24, textAlign: 'center' }}>m</Text>} title={t('lakeDepth')} note={`${t('lakeDepthNote')} ${t('lakeDepthLegend')}`} right={<Switch value={plus && layers.lakeDepth !== false} onValueChange={(v) => (plus ? set('lakeDepth', v) : router.push('/plus'))} accessibilityLabel={t('lakeDepth')} />} />
          <Row icon={<Text style={{ fontSize: 16, fontWeight: '800', color: '#1F4E80', width: 24, textAlign: 'center' }}>m</Text>} title={t('seaDepth')} note={t('seaDepthNote')} right={<Switch value={plus && !!layers.seaDepth} onValueChange={(v) => (plus ? set('seaDepth', v) : router.push('/plus'))} accessibilityLabel={t('seaDepth')} />} />
          <Row
            last
            icon={<Download />}
            title={t('offline')}
            note={t('offlineNote')}
            right={
              <View style={{ height: 40, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, justifyContent: 'center' }} accessibilityState={{ disabled: true }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted }}>{t('soon')}</Text>
              </View>
            }
          />
        </View>
        <Text style={s.small}>{t('priceNote')}</Text>
      </ScrollView>
    </Screen>
  );
}
