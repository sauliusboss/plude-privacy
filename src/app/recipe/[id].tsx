import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, s } from '../../components/UI';
import { BackIcon } from '../../components/Icons';
import { C } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { KINDS, recipeById, recipeFishName } from '../../lib/recipes';

export default function RecipePage() {
  const { t, langOrLt } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = recipeById(String(id));

  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
        <BackIcon />
      </Pressable>
      <Text style={[s.h1, { flex: 1 }]} numberOfLines={2}>
        {r ? r.name[langOrLt] : t('recipes')}
      </Text>
    </View>
  );
  if (!r)
    return (
      <Screen>
        {head}
        <Text style={[s.small, { padding: 16 }]}>{t('noRecipes')}</Text>
      </Screen>
    );

  const card = { backgroundColor: C.surface, borderRadius: 14, padding: 14, gap: 8 } as const;
  return (
    <Screen>
      {head}
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={s.small}>
          {KINDS.find((k) => k.id === r.kind)?.name[langOrLt]} · {t('recipeMins', { n: r.mins })} · {t('recipeServes', { n: r.serves })}
        </Text>

        <View style={card}>
          <Text style={s.section}>{t('ingredients')}</Text>
          {r.ing[langOrLt].map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              <Text style={{ fontSize: 16, color: C.muted }}>•</Text>
              <Text style={{ flex: 1, fontSize: 16, lineHeight: 23, color: C.ink }}>{x}</Text>
            </View>
          ))}
        </View>

        <View style={card}>
          <Text style={s.section}>{t('stepsTitle')}</Text>
          {r.steps[langOrLt].map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>{i + 1}</Text>
              </View>
              <Text style={{ flex: 1, fontSize: 16, lineHeight: 23, color: C.ink }}>{x}</Text>
            </View>
          ))}
        </View>

        {r.tip && (
          <View style={[card, { backgroundColor: C.okBg }]}>
            <Text style={[s.section, { color: C.okFg }]}>{t('tipTitle')}</Text>
            <Text style={{ fontSize: 15, lineHeight: 22, color: C.ink }}>{r.tip[langOrLt]}</Text>
          </View>
        )}
        {r.safety && (
          <View style={[card, { backgroundColor: C.hazardBg }]}>
            <Text style={{ fontSize: 15, lineHeight: 22, color: C.hazardInk }}>{t('recipeSafety')}</Text>
          </View>
        )}

        <View style={card}>
          <Text style={s.section}>{t('recipeFishTitle')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {r.fish.map((f) =>
              f === 'any' ? (
                <Text key={f} style={[s.small, { alignSelf: 'center' }]}>
                  + {t('anyFish')}
                </Text>
              ) : (
                <Pressable
                  key={f}
                  onPress={() => router.push(`/recipes?fish=${f}`)}
                  accessibilityRole="button"
                  style={{ height: 36, paddingHorizontal: 12, borderRadius: 18, justifyContent: 'center', borderWidth: 1, borderColor: C.line2, backgroundColor: C.bg }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: C.ink }}>{recipeFishName(f, langOrLt)} ›</Text>
                </Pressable>
              ),
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
