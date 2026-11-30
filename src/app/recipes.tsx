import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen, s } from '../components/UI';
import { BackIcon, Search } from '../components/Icons';
import { C } from '../lib/theme';
import { useApp } from '../lib/store';
import { KINDS, RECIPES, RecipeKind, recipeFish, recipeFishName, recipesFor, searchRecipes } from '../lib/recipes';

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{ height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? C.ink : C.surface, borderWidth: 1, borderColor: on ? C.ink : C.line2 }}
    >
      <Text style={{ fontSize: 14, fontWeight: '600', color: on ? '#FFFFFF' : C.ink }}>{label}</Text>
    </Pressable>
  );
}

// "Receptai": the fish recipe book. Opened from the Mano tab, a fish in Rules or a catch (?fish=pike).
export default function Recipes() {
  const { t, langOrLt } = useApp();
  const params = useLocalSearchParams<{ fish?: string }>();
  const [fish, setFish] = useState<string | null>(params.fish ?? null);
  const [kind, setKind] = useState<RecipeKind | null>(null);
  const [q, setQ] = useState('');
  const fishList = useMemo(() => {
    const all = recipeFish();
    return fish && !all.includes(fish) ? [fish, ...all] : all;
  }, [fish]);

  const list = useMemo(() => {
    let l = fish ? recipesFor(fish) : RECIPES;
    if (kind) l = l.filter((r) => r.kind === kind);
    return searchRecipes(l, q, langOrLt);
  }, [fish, kind, q, langOrLt]);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 8, backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line }}>
        <Pressable onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityRole="button" accessibilityLabel={t('back')}>
          <BackIcon />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.h1}>{t('recipes')}</Text>
          <Text style={s.small}>{t('recipesSub', { n: RECIPES.length })}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingVertical: 12, gap: 10 }} keyboardShouldPersistTaps="handled">
        <View style={{ marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line2, backgroundColor: C.surface, paddingHorizontal: 12 }}>
          <Search />
          <TextInput value={q} onChangeText={setQ} placeholder={t('searchRecipe')} placeholderTextColor="#6B8290" style={{ flex: 1, fontSize: 15, color: C.ink }} accessibilityLabel={t('searchRecipe')} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <Chip label={t('allKinds')} on={!kind} onPress={() => setKind(null)} />
          {KINDS.map((k) => (
            <Chip key={k.id} label={k.name[langOrLt]} on={kind === k.id} onPress={() => setKind(kind === k.id ? null : k.id)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <Chip label={t('allFish')} on={!fish} onPress={() => setFish(null)} />
          {fishList.map((f) => (
            <Chip key={f} label={recipeFishName(f, langOrLt)} on={fish === f} onPress={() => setFish(fish === f ? null : f)} />
          ))}
        </ScrollView>

        {!fish && !kind && !q && <Text style={[s.small, { marginHorizontal: 16 }]}>{t('recipesIntro')}</Text>}

        <View style={{ marginHorizontal: 16, backgroundColor: C.surface, borderRadius: 14 }}>
          {list.length === 0 && <Text style={[s.small, { padding: 14 }]}>{t('noRecipes')}</Text>}
          {list.map((r, i) => (
            <Pressable
              key={r.id}
              onPress={() => router.push(`/recipe/${r.id}`)}
              accessibilityRole="button"
              style={{ minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.soft }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink }}>{r.name[langOrLt]}</Text>
                <Text style={s.small} numberOfLines={1}>
                  {KINDS.find((k) => k.id === r.kind)?.name[langOrLt]} · {t('recipeMins', { n: r.mins })} ·{' '}
                  {r.fish.map((f) => (f === 'any' ? t('anyFish') : recipeFishName(f, langOrLt).toLowerCase())).join(', ')}
                </Text>
              </View>
              <Text style={{ fontSize: 22, color: C.muted }}>›</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
