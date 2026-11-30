import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, Btn, s } from '../components/UI';
import { BackIcon, Check } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { PRIVACY, TERMS } from '../lib/legal';

// Shown once at the first start (with "I agree"), and later from the Me tab.
export default function Legal() {
  const { t, langOrLt, legalAccepted, setPrefs } = useApp();
  const block = (title: string, secs: { h: string; p: string }[]) => (
    <View style={{ backgroundColor: C.surface, borderRadius: 14, padding: 16, gap: 10 }}>
      <Text style={{ fontSize: 20, fontWeight: '700', color: C.ink }}>{title}</Text>
      {secs.map((x) => (
        <View key={x.h} style={{ gap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.ink }}>{x.h}</Text>
          <Text style={[s.body, { fontSize: 15 }]}>{x.p}</Text>
        </View>
      ))}
    </View>
  );
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        {legalAccepted && (
          <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
            <BackIcon />
          </Pressable>
        )}
        <Text style={[s.h1, { flex: 1, paddingLeft: legalAccepted ? 0 : 8 }]}>{legalAccepted ? `${t('privacyTitle')} · ${t('termsTitle')}` : t('legalTitle')}</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {block(t('privacyTitle'), PRIVACY[langOrLt])}
        {block(t('termsTitle'), TERMS[langOrLt])}
        <Text style={s.small}>{t('legalDraft')}</Text>
        {!legalAccepted && (
          <Btn
            big
            kind="primary"
            label={t('accept')}
            icon={<Check />}
            onPress={() => {
              setPrefs({ legalAccepted: true });
              router.replace('/map');
            }}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
