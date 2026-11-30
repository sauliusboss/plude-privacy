import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Screen, s } from '../components/UI';
import { BackIcon, Check } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { Key } from '../lib/i18n';
import { PLUS_FEATURES } from '../lib/plus-features';
import Constants from 'expo-constants';

const FREE: Key[] = ['aboutF1', 'aboutF2', 'aboutF3', 'aboutF4', 'aboutF5', 'aboutF6', 'aboutF7', 'aboutF8', 'aboutF9'];

// "Apie Plūdę": everything the app does, free next to Plūdė+.
export default function About() {
  const { t } = useApp();
  const Item = ({ k, plus }: { k: Key; plus?: boolean }) => (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: plus ? '#FFF1DC' : C.biteBg, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        <Check color={plus ? '#B86E00' : C.bite} size={14} />
      </View>
      <Text style={[s.body, { flex: 1 }]}>{t(k)}</Text>
    </View>
  );
  const version = Constants.expoConfig?.version ?? '';
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <Text style={[s.h1, { flex: 1 }]}>{t('aboutTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <View style={{ backgroundColor: C.ink, borderRadius: 16, padding: 16, gap: 6 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>Plūdė</Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: '#DCE7EC' }}>{t('aboutIntro')}</Text>
        </View>
        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10 }}>
          <Text style={s.section}>{t('aboutFreeH')}</Text>
          {FREE.map((k) => <Item key={k} k={k} />)}
        </View>
        <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: '#F2C98A' }}>
          <Text style={s.section}>{t('aboutPlusH')}</Text>
          {PLUS_FEATURES.map((k) => <Item key={k} k={k} plus />)}
          <Btn label={t('aboutPlusBtn')} onPress={() => router.push('/plus')} style={{ marginTop: 4 }} />
        </View>
        <Text style={s.small}>{t('aboutNote')}</Text>
        <Text style={[s.small, { textAlign: 'center' }]}>Plūdė {version} · UAB Nordsupply</Text>
      </ScrollView>
    </Screen>
  );
}
