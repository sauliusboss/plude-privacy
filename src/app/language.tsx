import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen, s } from '../components/UI';
import { FloatLogo, Globe } from '../components/Icons';
import { C } from '../lib/theme';
import { DICT, Lang } from '../lib/i18n';
import { useApp } from '../lib/store';

const OPTIONS: { code: string; name: string; live: boolean }[] = [
  { code: 'lt', name: 'Lietuvių', live: true },
  { code: 'en', name: 'English', live: true },
  { code: 'ru', name: 'Русский', live: true },
  { code: 'pl', name: 'Polski', live: true },
];

export default function LanguageScreen() {
  const { lang, setPrefs, legalAccepted } = useApp();
  const pick = (code: Lang) => {
    setPrefs({ lang: code });
    router.replace(legalAccepted ? '/map' : '/legal');
  };
  return (
    <Screen ad={false} bg={C.surface}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            <FloatLogo size={30} dark={false} />
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', color: C.ink }}>Plūdė</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Globe size={24} />
          <Text style={s.h1}>Kalba · Language</Text>
        </View>
        <Text style={s.small}>{DICT.lt.chooseLanguageAll}</Text>
        <View style={{ gap: 10 }}>
          {OPTIONS.map((o) => {
            const selected = lang === o.code;
            return (
              <Pressable
                key={o.code}
                disabled={!o.live}
                onPress={() => pick(o.code as Lang)}
                accessibilityRole="button"
                accessibilityState={{ disabled: !o.live, selected }}
                style={{
                  height: 60,
                  borderRadius: 14,
                  borderWidth: selected ? 2 : 1,
                  borderColor: selected ? C.ink : C.line2,
                  backgroundColor: o.live ? C.surface : C.bg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 18,
                  opacity: o.live ? 1 : 0.55,
                }}
              >
                <Text style={{ fontSize: 18, fontWeight: '700', color: C.ink }}>{o.name}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.muted }}>{o.live ? o.code.toUpperCase() : `${o.code.toUpperCase()} · ${DICT[(lang ?? 'lt') as Lang].soon}`}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={s.small}>{DICT[(lang ?? 'lt') as Lang].changeLater}</Text>
      </ScrollView>
    </Screen>
  );
}
